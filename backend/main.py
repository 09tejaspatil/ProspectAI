"""
ProspectAI FastAPI Backend
- Deepgram transcription for audio/video files
- Groq LLM for fast conversation analysis & next-meeting briefing
- Conversation intelligence extraction with evidence
"""

import os
import json
import tempfile
import logging
import re
from pathlib import Path
from typing import Optional, List, Any, Dict
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

# Load environment variables from parent .env
env_path = Path(__file__).parent.parent / ".env"
load_dotenv(env_path)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("prospectai")
logger.setLevel(logging.INFO)
if not any(isinstance(h, logging.StreamHandler) for h in logger.handlers):
    sh = logging.StreamHandler()
    sh.setLevel(logging.INFO)
    sh.setFormatter(logging.Formatter("INFO:prospectai:%(message)s"))
    logger.addHandler(sh)

# ─────────────────────────────────────────────
# Configuration
# ─────────────────────────────────────────────
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY", "")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")

# Prioritized list of available Groq models
GROQ_MODELS = [
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
    "llama-3.3-70b-versatile",
]

async def get_active_ollama_model(client) -> str:
    """Auto-detect whichever LLM model is installed in the local Ollama instance."""
    try:
        res = await client.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=3.0)
        if res.status_code == 200:
            models = res.json().get("models", [])
            if models:
                available = [m.get("name") for m in models if m.get("name")]
                # If configured preference exists in downloaded models, use it
                for m_name in available:
                    if OLLAMA_MODEL in m_name:
                        return m_name
                # Otherwise, return the first available model
                return available[0]
    except Exception as e:
        logger.debug(f"Ollama tag detection: {e}")
    return OLLAMA_MODEL


# ─────────────────────────────────────────────
# Application
# ─────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 ProspectAI Backend starting...")
    logger.info(f"   Groq API: {'✅ configured' if GROQ_API_KEY else '❌ not set'}")
    logger.info(f"   Deepgram: {'✅ configured' if DEEPGRAM_API_KEY else '❌ not set'}")
    logger.info(f"   Ollama:   {OLLAMA_BASE_URL}")
    yield
    logger.info("ProspectAI Backend shutting down...")

app = FastAPI(
    title="ProspectAI Backend",
    description="Conversation intelligence and prospect memory system",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────
# Pydantic Models
# ─────────────────────────────────────────────
class ExistingFact(BaseModel):
    id: str
    category: str
    content: str

class AnalyzeRequest(BaseModel):
    conversation_id: str
    prospect_id: str
    prospect_name: str
    prospect_company: Optional[str] = None
    channel: str
    content: str
    existing_facts: List[ExistingFact] = []

class ExtractedFact(BaseModel):
    category: str
    subcategory: Optional[str] = None
    content: str
    quotation: Optional[str] = None
    source_location: Optional[str] = None
    confidence: int = 70
    status: str = "active"
    evidence_role: str = "supporting"
    existing_fact_id: Optional[str] = None
    change_type: Optional[str] = None
    reason: Optional[str] = None
    resolution: Optional[str] = None

class AnalysisResponse(BaseModel):
    summary: str
    sentiment: str = "neutral"
    key_topics: List[str] = []
    facts: List[ExtractedFact] = []
    next_steps: List[str] = []

class BriefingRequest(BaseModel):
    prospect_name: str
    prospect_company: Optional[str] = None
    prospect_title: Optional[str] = None
    status: Optional[str] = "active"
    facts: List[Dict[str, Any]] = []
    conversations_count: Optional[int] = 0

class BriefingResponse(BaseModel):
    executive_summary: str
    relationship_health: str # "strong", "moderate", "fragile", "at-risk"
    health_score: int # 0-100
    top_priorities: List[str] = []
    unresolved_objections: List[Dict[str, Any]] = []
    pending_commitments: List[Dict[str, Any]] = []
    suggested_talking_points: List[str] = []
    risk_factors: List[str] = []
    strategic_advice: str

# ─────────────────────────────────────────────
# Health Check
# ─────────────────────────────────────────────
@app.get("/")
async def health_check():
    import httpx
    active_ollama = OLLAMA_MODEL
    ollama_online = False
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            active_ollama = await get_active_ollama_model(client)
            ollama_online = True
    except Exception:
        pass

    return {
        "status": "healthy",
        "service": "ProspectAI Backend",
        "primary_llm": "Groq API (openai/gpt-oss-120b, qwen/qwen3.8-27b)",
        "groq_configured": bool(GROQ_API_KEY),
        "primary_transcription": "Deepgram Nova-3",
        "deepgram_configured": bool(DEEPGRAM_API_KEY),
        "offline_llm_fallback": {
            "provider": "Local Ollama",
            "url": OLLAMA_BASE_URL,
            "target_model": active_ollama,
            "service_online": ollama_online,
        },
        "supported_input_formats": [
            "audio (mp3, wav, m4a, ogg, flac)",
            "video (mp4, webm, mov, mkv)",
            "call_transcripts",
            "emails",
            "chat_logs",
            "meeting_notes"
        ],
    }

@app.get("/health")
async def health():
    return {"status": "ok"}

# ─────────────────────────────────────────────
# Transcription Endpoint
# ─────────────────────────────────────────────
@app.post("/api/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...),
    conversation_id: str = Form(...),
):
    """Transcribe audio/video using Deepgram or Groq Whisper fallback."""
    if not DEEPGRAM_API_KEY and not GROQ_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="Neither DEEPGRAM_API_KEY nor GROQ_API_KEY is configured."
        )

    logger.info(f"Transcribing file: {file.filename} for conversation {conversation_id}")

    content = await file.read()
    if not content or len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    transcript = ""
    duration_seconds = 0
    errors = []

    # ─────────────────────────────────────────────
    # Attempt 1: Deepgram (nova-2)
    # ─────────────────────────────────────────────
    if DEEPGRAM_API_KEY:
        try:
            logger.info("Attempting transcription with Deepgram (nova-2)...")
            from deepgram import DeepgramClient, PrerecordedOptions

            dg = DeepgramClient(api_key=DEEPGRAM_API_KEY)
            options = PrerecordedOptions(
                model="nova-2",
                smart_format=True,
                language="en",
                punctuate=True,
                diarize=True,
                paragraphs=True,
                utterances=True,
            )

            source = {"buffer": content}
            response = dg.listen.rest.v("1").transcribe_file(source, options)

            if hasattr(response, 'results') and response.results:
                channels = response.results.channels
                if channels and len(channels) > 0:
                    alternatives = channels[0].alternatives
                    if alternatives and len(alternatives) > 0:
                        if hasattr(alternatives[0], 'paragraphs') and alternatives[0].paragraphs:
                            paragraphs = alternatives[0].paragraphs.paragraphs
                            parts = []
                            for para in paragraphs:
                                speaker = f"Speaker {para.speaker + 1}" if hasattr(para, 'speaker') else "Speaker"
                                sentences = " ".join([s.text for s in para.sentences]) if hasattr(para, 'sentences') else ""
                                parts.append(f"{speaker}: {sentences}")
                            transcript = "\n\n".join(parts)
                        else:
                            transcript = alternatives[0].transcript or ""

                if hasattr(response.results, 'metadata'):
                    duration_seconds = int(getattr(response.results.metadata, 'duration', 0) or 0)

            if transcript:
                logger.info(f"Deepgram transcription succeeded: {len(transcript)} chars, {duration_seconds}s")
        except Exception as dg_err:
            logger.warning(f"Deepgram transcription failed: {dg_err}")
            errors.append(f"Deepgram: {str(dg_err)}")

    # ─────────────────────────────────────────────
    # Attempt 2: Groq Whisper Fallback (whisper-large-v3-turbo)
    # ─────────────────────────────────────────────
    if not transcript and GROQ_API_KEY:
        try:
            logger.info("Attempting transcription with Groq Whisper (whisper-large-v3-turbo)...")
            from groq import Groq

            groq_client = Groq(api_key=GROQ_API_KEY)
            clean_name = re.sub(r'[^\w\.-]', '_', file.filename or 'audio.mp3')
            if not any(clean_name.lower().endswith(ext) for ext in ['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.flac', '.mp4']):
                clean_name += '.mp3'
            mime_type = file.content_type or 'audio/mpeg'

            transcription_resp = groq_client.audio.transcriptions.create(
                file=(clean_name, content, mime_type),
                model="whisper-large-v3-turbo",
                response_format="verbose_json",
            )

            text = getattr(transcription_resp, "text", "") or ""
            dur = getattr(transcription_resp, "duration", 0) or 0

            segments = getattr(transcription_resp, "segments", None)
            if segments and isinstance(segments, list) and len(segments) > 0:
                parts = []
                for seg in segments:
                    seg_text = getattr(seg, "text", "") if hasattr(seg, "text") else (seg.get("text", "") if isinstance(seg, dict) else "")
                    seg_text = seg_text.strip()
                    if seg_text:
                        start_time = getattr(seg, "start", 0) if hasattr(seg, "start") else (seg.get("start", 0) if isinstance(seg, dict) else 0)
                        mins = int(start_time // 60)
                        secs = int(start_time % 60)
                        parts.append(f"[{mins:02d}:{secs:02d}] {seg_text}")
                transcript = "\n".join(parts) if parts else text
            else:
                transcript = text

            duration_seconds = int(dur or 0)
            if transcript:
                logger.info(f"Groq Whisper transcription succeeded: {len(transcript)} chars, {duration_seconds}s")
        except Exception as groq_err:
            logger.error(f"Groq Whisper transcription failed: {groq_err}")
            errors.append(f"Groq Whisper: {str(groq_err)}")

    if not transcript:
        logger.error(f"All transcription providers failed: {errors}")
        raise HTTPException(
            status_code=500,
            detail=f"Transcription failed across all engines. {' | '.join(errors)}"
        )

    logger.info(f"Transcription final result: {len(transcript)} chars, {duration_seconds}s")
    return {
        "transcription": transcript,
        "duration_seconds": duration_seconds,
        "conversation_id": conversation_id,
    }


# ─────────────────────────────────────────────
# Analysis Endpoint
# ─────────────────────────────────────────────
ANALYSIS_SYSTEM_PROMPT = """You are an expert sales intelligence analyst. Your job is to analyze sales conversations and extract structured intelligence that builds a complete, evidence-backed memory profile for the prospect.

IMPORTANT RULES:
1. Every fact MUST have a direct supporting quotation from the conversation.
2. Be precise — extract specific details, numbers, dates, tools, rather than vague generalizations.
3. Categorize facts accurately into the given categories.
4. Set confidence levels based on how clearly the fact was stated (85-100 for explicit statements, 60-84 for implied/inferred).
5. If existing facts are provided for this prospect, check if the new conversation reinforces, updates, contradicts, or resolves them:
   - If contradicting, set evidence_role: "contradicting", change_type: "contradicted", existing_fact_id: "<id>"
   - If updating, set change_type: "updated", existing_fact_id: "<id>"
   - If resolving an objection or question, set status: "resolved", change_type: "resolved", resolution: "...", existing_fact_id: "<id>"
6. Include source_location as approximate position in the conversation (e.g. "timestamp 02:15", "beginning", "middle", "paragraph 3").

CATEGORIES:
- interest: Features, benefits, or roadmap items the prospect is eager about
- objection: Hesitations, blockers, pricing concerns, or why they might not buy
- pain_point: Current frustrations, manual bottlenecks, or organizational struggles
- commitment: Specific agreements, promised follow-ups, or deadlines (who committed to what)
- risk: Deal risks, competitor mentions, compliance hurdles, or churn signals
- question: Key questions asked by the prospect that require answers
- decision_process: Who makes the decision, approval hierarchy, budget cycle, target timeline
- preference: Tooling preferences, communication frequency, deployment styles
- observation: Subtle demeanor shifts, urgency indicators, executive dynamics

Respond ONLY with valid JSON matching this exact structure:
{
  "summary": "2-3 sentence executive summary of the conversation",
  "sentiment": "positive|neutral|negative|mixed",
  "key_topics": ["topic1", "topic2", "topic3"],
  "facts": [
    {
      "category": "interest|objection|pain_point|commitment|risk|question|decision_process|preference|observation",
      "subcategory": "specific subcategory label",
      "content": "Clear statement of the fact",
      "quotation": "Exact direct quote from the transcript",
      "source_location": "approximate location in text",
      "confidence": 90,
      "status": "active",
      "evidence_role": "supporting",
      "existing_fact_id": null,
      "change_type": null,
      "reason": null,
      "resolution": null
    }
  ],
  "next_steps": ["action item 1", "action item 2"]
}"""

async def analyze_with_groq(content: str, prospect_name: str, prospect_company: str, channel: str, existing_facts: list) -> dict:
    """Analyze conversation using Groq API with model fallback."""
    import httpx

    existing_facts_text = ""
    if existing_facts:
        facts_list = "\n".join([f"- [{f['id']}] ({f['category']}) {f['content']}" for f in existing_facts])
        existing_facts_text = f"\n\nEXISTING ACTIVE FACTS for {prospect_name} (check if new conversation updates/contradicts/resolves any):\n{facts_list}"

    user_prompt = f"""Analyze this {channel} conversation with prospect {prospect_name}{f' from {prospect_company}' if prospect_company else ''}.
{existing_facts_text}

CONVERSATION TRANSCRIPT:
{content}

Extract all relevant intelligence as JSON according to system instructions."""

    last_error = None
    async with httpx.AsyncClient(timeout=60.0) as client:
        for model in GROQ_MODELS:
            try:
                response = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {GROQ_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "messages": [
                            {"role": "system", "content": ANALYSIS_SYSTEM_PROMPT},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.1,
                        "max_tokens": 4096,
                        "response_format": {"type": "json_object"},
                    },
                )

                if response.status_code == 200:
                    result = response.json()
                    content_text = result["choices"][0]["message"]["content"]
                    try:
                        return json.loads(content_text)
                    except json.JSONDecodeError:
                        match = re.search(r'\{.*\}', content_text, re.DOTALL)
                        if match:
                            return json.loads(match.group())
                        raise ValueError("Failed to parse JSON")
                else:
                    logger.warning(f"Groq model {model} returned status {response.status_code}")
                    last_error = response.text
            except Exception as e:
                logger.warning(f"Groq model {model} failed: {e}")
                last_error = str(e)

    raise HTTPException(status_code=502, detail=f"All Groq models failed: {last_error}")


async def analyze_with_ollama(content: str, prospect_name: str, prospect_company: str, channel: str, existing_facts: list) -> dict:
    """Fallback: analyze conversation using local Ollama."""
    import httpx

    existing_facts_text = ""
    if existing_facts:
        facts_list = "\n".join([f"- [{f['id']}] ({f['category']}) {f['content']}" for f in existing_facts])
        existing_facts_text = f"\n\nEXISTING FACTS:\n{facts_list}"

    user_prompt = f"""Analyze this {channel} conversation with {prospect_name}{f' from {prospect_company}' if prospect_company else ''}.
{existing_facts_text}

CONVERSATION:
{content}

Extract intelligence as JSON with: summary, sentiment, key_topics, facts (with category, content, quotation, confidence), next_steps."""

    async with httpx.AsyncClient(timeout=120.0) as client:
        target_model = await get_active_ollama_model(client)
        logger.info(f"Analyzing via Ollama fallback using model: {target_model}")
        response = await client.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={
                "model": target_model,
                "prompt": f"{ANALYSIS_SYSTEM_PROMPT}\n\n{user_prompt}",
                "stream": False,
                "format": "json",
                "options": {
                    "temperature": 0.1,
                    "num_predict": 4096,
                },
            },
        )

        if response.status_code == 200:
            result = response.json()
            return json.loads(result.get("response", "{}"))
        else:
            raise Exception(f"Ollama error: {response.status_code}")


@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_conversation(request: AnalyzeRequest):
    """Analyze a conversation and extract intelligence."""
    logger.info(f"Analyzing conversation {request.conversation_id} for {request.prospect_name}")

    existing_facts_dicts = [f.model_dump() for f in request.existing_facts]

    result = None
    if GROQ_API_KEY:
        try:
            result = await analyze_with_groq(
                request.content,
                request.prospect_name,
                request.prospect_company or "",
                request.channel,
                existing_facts_dicts,
            )
            logger.info("Analysis completed via Groq")
        except Exception as e:
            logger.warning(f"Groq analysis failed: {e}, attempting Ollama fallback...")

    if result is None:
        try:
            result = await analyze_with_ollama(
                request.content,
                request.prospect_name,
                request.prospect_company or "",
                request.channel,
                existing_facts_dicts,
            )
            logger.info("Analysis completed via Ollama")
        except Exception as e:
            logger.error(f"All analysis providers failed: {e}")
            raise HTTPException(
                status_code=503,
                detail="No analysis provider available. Configure Groq API key or start Ollama."
            )

    if not isinstance(result, dict):
        raise HTTPException(status_code=500, detail="Invalid analysis result format")

    return AnalysisResponse(
        summary=result.get("summary", "Analysis complete"),
        sentiment=result.get("sentiment", "neutral"),
        key_topics=result.get("key_topics", []),
        facts=[
            ExtractedFact(
                category=f.get("category", "observation"),
                subcategory=f.get("subcategory"),
                content=f.get("content", ""),
                quotation=f.get("quotation"),
                source_location=f.get("source_location"),
                confidence=min(100, max(0, f.get("confidence", 75))),
                status=f.get("status", "active"),
                evidence_role=f.get("evidence_role", "supporting"),
                existing_fact_id=f.get("existing_fact_id"),
                change_type=f.get("change_type"),
                reason=f.get("reason"),
                resolution=f.get("resolution"),
            )
            for f in result.get("facts", [])
            if f.get("content")
        ],
        next_steps=result.get("next_steps", []),
    )


# ─────────────────────────────────────────────
# Next-Conversation Briefing Generator Endpoint
# ─────────────────────────────────────────────
BRIEFING_SYSTEM_PROMPT = """You are an elite sales strategist and deal coach. Your role is to synthesize all historical evidence and memory facts about a prospect into an executive pre-meeting briefing for a sales representative.

The briefing must prepare the sales rep to walk into their next interaction fully informed:
1. Executive Summary: Current status, dynamics, and what matters right now
2. Relationship Health: Assess deal health ("strong", "moderate", "fragile", "at-risk") and assign a 0-100 score
3. Top Priorities: The prospect's primary focus areas & buying signals
4. Unresolved Objections: Exact concerns still open, with practical talking scripts to overcome them
5. Pending Commitments: What promises or deliverables are currently owed by either party
6. Suggested Talking Points: High-impact questions and value pitches for the next conversation
7. Risk Factors: Critical red flags, competitor threats, or decision traps
8. Strategic Advice: A concluding directive for how the rep should steer the next meeting

Respond ONLY with valid JSON matching this schema:
{
  "executive_summary": "Crisp 2-3 sentence overview of where the deal stands",
  "relationship_health": "strong|moderate|fragile|at-risk",
  "health_score": 85,
  "top_priorities": ["priority 1", "priority 2", "priority 3"],
  "unresolved_objections": [
    {
      "objection": "The concern or pushback",
      "evidence": "Quotation or evidence reference",
      "recommended_handling": "Recommended talk track to answer it"
    }
  ],
  "pending_commitments": [
    {
      "commitment": "The commitment description",
      "owner": "Sales Rep or Prospect",
      "deadline": "Stated or implied timeframe"
    }
  ],
  "suggested_talking_points": ["talking point 1", "talking point 2", "talking point 3"],
  "risk_factors": ["risk 1", "risk 2"],
  "strategic_advice": "Actionable directive for the next interaction"
}"""

@app.post("/api/briefing", response_model=BriefingResponse)
async def generate_briefing(request: BriefingRequest):
    """Generate structured pre-meeting briefing from persistent prospect memory."""
    logger.info(f"Generating briefing for {request.prospect_name}")

    facts_summary = "\n".join([
        f"- [{f.get('status', 'active').upper()}] ({f.get('category')}) {f.get('content')} [Confidence: {f.get('confidence', 70)}%]"
        for f in request.facts
    ])

    user_prompt = f"""Generate a comprehensive next-conversation briefing for:
Prospect: {request.prospect_name}
Title: {request.prospect_title or 'N/A'}
Company: {request.prospect_company or 'N/A'}
Status: {request.status}
Total Recorded Interactions: {request.conversations_count}

KNOWLEDGE BASE & PERSISTENT MEMORY FACTS:
{facts_summary if facts_summary else "No recorded memory facts yet. Provide a discovery briefing."}

Provide a tactical, evidence-informed briefing in JSON format."""

    result = None
    if GROQ_API_KEY:
        import httpx
        async with httpx.AsyncClient(timeout=60.0) as client:
            for model in GROQ_MODELS:
                try:
                    response = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {GROQ_API_KEY}",
                            "Content-Type": "application/json",
                        },
                        json={
                            "model": model,
                            "messages": [
                                {"role": "system", "content": BRIEFING_SYSTEM_PROMPT},
                                {"role": "user", "content": user_prompt},
                            ],
                            "temperature": 0.2,
                            "max_tokens": 3000,
                            "response_format": {"type": "json_object"},
                        },
                    )
                    if response.status_code == 200:
                        content_text = response.json()["choices"][0]["message"]["content"]
                        try:
                            result = json.loads(content_text)
                            break
                        except json.JSONDecodeError:
                            match = re.search(r'\{.*\}', content_text, re.DOTALL)
                            if match:
                                result = json.loads(match.group())
                                break
                except Exception as e:
                    logger.warning(f"Groq briefing model {model} failed: {e}")

    if not result:
        # Fallback heuristic generator if LLM unavailable
        active_objections = [f for f in request.facts if f.get('category') == 'objection' and f.get('status') == 'active']
        active_commitments = [f for f in request.facts if f.get('category') == 'commitment']
        active_interests = [f for f in request.facts if f.get('category') == 'interest']
        active_risks = [f for f in request.facts if f.get('category') == 'risk']

        result = {
            "executive_summary": f"Persistent memory profile for {request.prospect_name} at {request.prospect_company or 'target account'}. Currently tracking {len(request.facts)} verified memory points.",
            "relationship_health": "moderate" if active_objections else "strong",
            "health_score": 75 if not active_objections else 60,
            "top_priorities": [f.get('content') for f in active_interests[:3]] or ["Understand core workflow requirements", "Identify key decision makers"],
            "unresolved_objections": [
                {
                    "objection": o.get('content', ''),
                    "evidence": "Extracted from prior interaction",
                    "recommended_handling": "Acknowledge the concern, provide concrete proof metrics or client case studies."
                } for o in active_objections[:3]
            ],
            "pending_commitments": [
                {
                    "commitment": c.get('content', ''),
                    "owner": "Account Team",
                    "deadline": "Next scheduled follow-up"
                } for c in active_commitments[:3]
            ],
            "suggested_talking_points": [
                f"Review status on: {i.get('content')}" for i in active_interests[:2]
            ] + ["Confirm decision timeline and technical evaluation milestones"],
            "risk_factors": [r.get('content') for r in active_risks[:2]] or ["Budget approval cycle pending"],
            "strategic_advice": "Focus the next conversation on verifying unresolved objections and demonstrating measurable ROI."
        }

    return BriefingResponse(
        executive_summary=result.get("executive_summary", ""),
        relationship_health=result.get("relationship_health", "moderate"),
        health_score=result.get("health_score", 75),
        top_priorities=result.get("top_priorities", []),
        unresolved_objections=result.get("unresolved_objections", []),
        pending_commitments=result.get("pending_commitments", []),
        suggested_talking_points=result.get("suggested_talking_points", []),
        risk_factors=result.get("risk_factors", []),
        strategic_advice=result.get("strategic_advice", ""),
    )


# ─────────────────────────────────────────────
# Run
# ─────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("FASTAPI_PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
