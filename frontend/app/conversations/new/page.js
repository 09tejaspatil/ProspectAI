'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Upload,
  FileText,
  Mic,
  Video,
  X,
  Plus,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle,
  AlertCircle,
  Brain,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { CHANNELS } from '@/lib/utils';

function NewConversationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const [step, setStep] = useState(1); // 1: setup, 2: content, 3: processing, 4: results
  const [prospects, setProspects] = useState([]);
  const [salesReps, setSalesReps] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [prospectId, setProspectId] = useState(searchParams.get('prospectId') || '');
  const [salesRepId, setSalesRepId] = useState('');
  const [channel, setChannel] = useState('call');
  const [title, setTitle] = useState('');
  const [inputMode, setInputMode] = useState('text'); // text, upload
  const [rawContent, setRawContent] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  // Processing state
  const [processing, setProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [conversationId, setConversationId] = useState(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [pRes, sRes] = await Promise.all([
          fetch('/api/prospects'),
          fetch('/api/sales-reps'),
        ]);
        if (pRes.ok) {
          const data = await pRes.json();
          setProspects(data.prospects || []);
        }
        if (sRes.ok) {
          const data = await sRes.json();
          setSalesReps(data.salesReps || []);
          if (data.salesReps?.length === 1) {
            setSalesRepId(data.salesReps[0].id);
          }
        }
      } catch (err) {
        toast.error('Error', 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      const validTypes = ['audio/', 'video/', '.mp3', '.wav', '.m4a', '.mp4', '.webm', '.ogg'];
      const isValid = validTypes.some(t => file.type.startsWith(t) || file.name.endsWith(t));
      if (isValid || file.type.includes('audio') || file.type.includes('video')) {
        setUploadedFile(file);
        if (!title) setTitle(`${channel} recording - ${new Date().toLocaleDateString()}`);
      } else {
        toast.warning('Invalid File', 'Please upload an audio or video file (.mp3, .wav, .m4a, .mp4, .webm)');
      }
    }
  }, [channel, title]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      if (!title) setTitle(`${channel} recording - ${new Date().toLocaleDateString()}`);
    }
  };

  const handleSubmit = async () => {
    if (!prospectId || !salesRepId || !title.trim()) {
      toast.warning('Required', 'Please fill in all required fields');
      return;
    }
    if (inputMode === 'text' && !rawContent.trim()) {
      toast.warning('Required', 'Please enter conversation content');
      return;
    }
    if (inputMode === 'upload' && !uploadedFile) {
      toast.warning('Required', 'Please upload a file');
      return;
    }

    setStep(3);
    setProcessing(true);

    try {
      // Step 1: Create conversation record
      setProcessingStage('Creating conversation record...');
      const createRes = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospectId,
          salesRepId,
          channel,
          title: title.trim(),
          rawContent: inputMode === 'text' ? rawContent : null,
        }),
      });

      if (!createRes.ok) {
        throw new Error('Failed to create conversation');
      }

      const conversation = await createRes.json();
      setConversationId(conversation.id);

      if (inputMode === 'upload') {
        // Step 2: Upload file for transcription
        setProcessingStage('Uploading file for transcription...');
        const formData = new FormData();
        formData.append('file', uploadedFile);
        formData.append('conversationId', conversation.id);

        const uploadRes = await fetch('/api/conversations/upload', {
          method: 'POST',
          body: formData,
        });

        if (!uploadRes.ok) {
          const errData = await uploadRes.json().catch(() => ({}));
          throw new Error(errData.message || errData.error || 'File upload and transcription failed');
        }

        const uploadData = await uploadRes.json();
        setProcessingStage('Transcription complete. Analyzing...');
      } else {
        setProcessingStage('Text received. Analyzing conversation...');
      }

      // Step 3: Analyze conversation
      setProcessingStage('🧠 AI is analyzing the conversation...');
      const analyzeRes = await fetch('/api/conversations/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: conversation.id }),
      });

      if (analyzeRes.ok) {
        const result = await analyzeRes.json();
        setAnalysisResult(result);
        setProcessingStage('✅ Analysis complete!');
        setStep(4);
        toast.success('Complete', 'Conversation analyzed and memory updated!');
      } else {
        // Analysis might fail if FastAPI isn't running
        const errData = await analyzeRes.json().catch(() => ({}));
        setProcessingStage('⚠️ Analysis service unavailable');
        setStep(4);
        setAnalysisResult({ error: true, message: errData.message || 'Analysis service unavailable. Make sure the FastAPI backend is running.' });
        toast.warning('Partial Success', 'Conversation saved but analysis requires the backend service');
      }
    } catch (err) {
      console.error('Process error:', err);
      setProcessingStage('❌ Processing failed');
      toast.error('Error', err.message);
      setStep(2);
    } finally {
      setProcessing(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return prospectId && salesRepId && title.trim();
    if (step === 2) return inputMode === 'text' ? rawContent.trim() : uploadedFile;
    return false;
  };

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-inner">
          <div className="page-header-left">
            <div className="page-breadcrumb">
              <Link href="/">Dashboard</Link>
              <span className="page-breadcrumb-sep">/</span>
              <Link href="/conversations">Conversations</Link>
              <span className="page-breadcrumb-sep">/</span>
              <span>New</span>
            </div>
            <h1 className="page-title">New Conversation</h1>
            <p className="page-subtitle">
              Add a conversation to analyze and build prospect memory
            </p>
          </div>
        </div>
      </div>

      <div className="page-container" style={{ maxWidth: 800, margin: '0 auto' }}>
        {/* Progress Steps */}
        <div className="flex items-center gap-2 mb-8" style={{ justifyContent: 'center' }}>
          {[
            { num: 1, label: 'Setup' },
            { num: 2, label: 'Content' },
            { num: 3, label: 'Processing' },
            { num: 4, label: 'Results' },
          ].map((s, i) => (
            <div key={s.num} className="flex items-center gap-2">
              <div style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 600,
                background: step >= s.num ? 'var(--accent-blue)' : 'var(--bg-elevated)',
                color: step >= s.num ? 'white' : 'var(--text-tertiary)',
                border: `2px solid ${step >= s.num ? 'var(--accent-blue)' : 'var(--border-default)'}`,
                transition: 'all 0.3s ease',
              }}>
                {step > s.num ? <CheckCircle size={16} /> : s.num}
              </div>
              <span className="text-xs" style={{
                color: step >= s.num ? 'var(--text-primary)' : 'var(--text-tertiary)',
                fontWeight: step === s.num ? 600 : 400,
              }}>
                {s.label}
              </span>
              {i < 3 && (
                <div style={{
                  width: 40,
                  height: 2,
                  background: step > s.num ? 'var(--accent-blue)' : 'var(--border-default)',
                  borderRadius: 1,
                  transition: 'all 0.3s ease',
                }} />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Setup */}
        {step === 1 && (
          <div className="card stagger-item">
            <h2 className="card-title mb-6">Conversation Setup</h2>
            <div className="flex flex-col gap-5">
              <div className="input-group">
                <label className="input-label">Prospect *</label>
                <select className="input select" value={prospectId}
                  onChange={e => setProspectId(e.target.value)} required>
                  <option value="">Select prospect...</option>
                  {prospects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.company ? `(${p.company})` : ''}
                    </option>
                  ))}
                </select>
                {prospects.length === 0 && !loading && (
                  <p className="text-xs text-warning mt-1">
                    No prospects found. <Link href="/prospects" className="text-accent">Create one first</Link>.
                  </p>
                )}
              </div>

              <div className="input-group">
                <label className="input-label">Sales Representative *</label>
                <select className="input select" value={salesRepId}
                  onChange={e => setSalesRepId(e.target.value)} required>
                  <option value="">Select sales rep...</option>
                  {salesReps.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
                {salesReps.length === 0 && !loading && (
                  <p className="text-xs text-warning mt-1">
                    No sales reps found. <Link href="/organization" className="text-accent">Add one first</Link>.
                  </p>
                )}
              </div>

              <div className="grid-2" style={{ gap: 'var(--space-4)' }}>
                <div className="input-group">
                  <label className="input-label">Channel *</label>
                  <select className="input select" value={channel}
                    onChange={e => setChannel(e.target.value)}>
                    {Object.entries(CHANNELS).map(([key, val]) => (
                      <option key={key} value={key}>{val.icon} {val.label}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Title *</label>
                  <input type="text" className="input" placeholder="Discovery call with John"
                    value={title} onChange={e => setTitle(e.target.value)} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6" style={{ justifyContent: 'flex-end' }}>
              <Link href="/conversations" className="btn btn-secondary">
                <ArrowLeft size={16} /> Cancel
              </Link>
              <button className="btn btn-primary" disabled={!canProceed()}
                onClick={() => setStep(2)}>
                Next <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Content */}
        {step === 2 && (
          <div className="card stagger-item">
            <h2 className="card-title mb-2">Add Conversation Content</h2>
            <p className="text-sm text-secondary mb-6">
              Paste conversation text or upload an audio/video recording.
            </p>

            {/* Input Mode Toggle */}
            <div className="flex items-center gap-2 mb-6" style={{
              background: 'var(--bg-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: 4,
              width: 'fit-content',
            }}>
              <button
                className={`btn btn-sm ${inputMode === 'text' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setInputMode('text')}
              >
                <FileText size={14} /> Paste Text
              </button>
              <button
                className={`btn btn-sm ${inputMode === 'upload' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setInputMode('upload')}
              >
                <Upload size={14} /> Upload Recording
              </button>
            </div>

            {inputMode === 'text' ? (
              <div className="input-group">
                <label className="input-label">Conversation Text</label>
                <textarea
                  className="input"
                  rows={16}
                  placeholder={`Paste the conversation here...\n\nExample:\nSales Rep: Hi John, thanks for joining today's call.\nProspect: Thanks for having me. I've been looking at your platform.\nSales Rep: Great! What specific challenges are you facing?\nProspect: Our biggest pain point is lead tracking across channels...`}
                  value={rawContent}
                  onChange={e => setRawContent(e.target.value)}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                    lineHeight: 1.6,
                    resize: 'vertical',
                    minHeight: 300,
                  }}
                />
                <div className="flex items-center gap-2 mt-2 text-xs text-muted">
                  <span>{rawContent.length} characters</span>
                  <span>·</span>
                  <span>{rawContent.split(/\s+/).filter(Boolean).length} words</span>
                </div>
              </div>
            ) : (
              <div>
                <div
                  className={`flex flex-col items-center gap-4 ${dragOver ? 'drag-over' : ''}`}
                  style={{
                    border: `2px dashed ${dragOver ? 'var(--accent-blue)' : 'var(--border-default)'}`,
                    borderRadius: 'var(--radius-lg)',
                    padding: 'var(--space-12) var(--space-8)',
                    background: dragOver ? 'rgba(59, 130, 246, 0.05)' : 'var(--bg-subtle)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: 'center',
                  }}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('file-input').click()}
                >
                  {uploadedFile ? (
                    <>
                      <div style={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        background: 'var(--accent-green-soft)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <CheckCircle size={24} color="var(--green-500)" />
                      </div>
                      <div>
                        <p className="font-medium">{uploadedFile.name}</p>
                        <p className="text-xs text-tertiary mt-1">
                          {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={(e) => {
                        e.stopPropagation();
                        setUploadedFile(null);
                      }}>
                        <X size={14} /> Remove
                      </button>
                    </>
                  ) : (
                    <>
                      <div style={{
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        background: 'var(--accent-blue-soft)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <Upload size={24} color="var(--accent-blue)" />
                      </div>
                      <div>
                        <p className="font-medium">Drop your recording here</p>
                        <p className="text-sm text-tertiary mt-1">
                          or click to browse files
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="badge badge-gray"><Mic size={10} /> Audio</span>
                        <span className="badge badge-gray"><Video size={10} /> Video</span>
                      </div>
                      <p className="text-xs text-muted">
                        Supported: MP3, WAV, M4A, MP4, WebM, OGG
                      </p>
                    </>
                  )}
                </div>
                <input
                  id="file-input"
                  type="file"
                  accept="audio/*,video/*,.mp3,.wav,.m4a,.mp4,.webm,.ogg"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />
              </div>
            )}

            <div className="flex items-center gap-3 mt-6" style={{ justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>
                <ArrowLeft size={16} /> Back
              </button>
              <button className="btn btn-primary" disabled={!canProceed() || processing}
                onClick={handleSubmit}>
                <Sparkles size={16} />
                {inputMode === 'upload' ? 'Upload & Analyze' : 'Analyze Conversation'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Processing */}
        {step === 3 && (
          <div className="card stagger-item" style={{ textAlign: 'center', padding: 'var(--space-12)' }}>
            <div className="flex flex-col items-center gap-6">
              <div style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(139, 92, 246, 0.15))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'pulse 2s ease-in-out infinite',
              }}>
                <Brain size={36} color="var(--accent-blue)" />
              </div>
              <div>
                <h2 className="text-xl font-semibold mb-2">Processing Conversation</h2>
                <p className="text-sm text-secondary">{processingStage}</p>
              </div>
              <div style={{
                width: '100%',
                maxWidth: 300,
                height: 4,
                background: 'var(--bg-elevated)',
                borderRadius: 2,
                overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--accent-blue), var(--purple-500))',
                  borderRadius: 2,
                  animation: 'shimmer 2s ease-in-out infinite',
                  width: '60%',
                }} />
              </div>
              <p className="text-xs text-muted">
                This may take a moment depending on the content length...
              </p>
            </div>
          </div>
        )}

        {/* Step 4: Results */}
        {step === 4 && (
          <div className="stagger-item">
            {analysisResult?.error ? (
              <div className="card" style={{
                border: '1px solid var(--amber-500)',
                background: 'rgba(245, 158, 11, 0.05)',
              }}>
                <div className="flex items-center gap-3 mb-4">
                  <AlertCircle size={24} color="var(--amber-500)" />
                  <div>
                    <h2 className="font-semibold text-lg">Conversation Saved</h2>
                    <p className="text-sm text-secondary">
                      {analysisResult.message}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-secondary mb-4">
                  The conversation has been saved. You can analyze it later when the backend is running.
                  Start the FastAPI server with: <code className="text-xs" style={{
                    background: 'var(--bg-elevated)',
                    padding: '2px 6px',
                    borderRadius: 4,
                  }}>python -m uvicorn main:app --reload</code>
                </p>
                <div className="flex items-center gap-3">
                  <Link href={`/prospects/${prospectId}`} className="btn btn-primary">
                    View Prospect <ArrowRight size={16} />
                  </Link>
                  <button className="btn btn-secondary" onClick={() => {
                    setStep(1);
                    setRawContent('');
                    setUploadedFile(null);
                    setTitle('');
                    setAnalysisResult(null);
                  }}>
                    <Plus size={16} /> New Conversation
                  </button>
                </div>
              </div>
            ) : (
              <div className="card" style={{
                border: '1px solid var(--green-500)',
                background: 'rgba(34, 197, 94, 0.05)',
              }}>
                <div className="flex items-center gap-3 mb-6">
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: 'var(--accent-green-soft)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <CheckCircle size={24} color="var(--green-500)" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-lg">Analysis Complete!</h2>
                    <p className="text-sm text-secondary">
                      Memory has been updated with new insights.
                    </p>
                  </div>
                </div>

                {/* Summary */}
                {analysisResult?.summary && (
                  <div className="mb-4" style={{
                    padding: 'var(--space-4)',
                    background: 'var(--bg-subtle)',
                    borderRadius: 'var(--radius-md)',
                  }}>
                    <h3 className="text-xs font-semibold text-tertiary mb-2" style={{ textTransform: 'uppercase' }}>
                      Summary
                    </h3>
                    <p className="text-sm">{analysisResult.summary}</p>
                  </div>
                )}

                {/* Extracted Facts */}
                {analysisResult?.facts && analysisResult.facts.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-xs font-semibold text-tertiary mb-3" style={{ textTransform: 'uppercase' }}>
                      Extracted Facts ({analysisResult.facts.length})
                    </h3>
                    <div className="flex flex-col gap-2">
                      {analysisResult.facts.map((fact, i) => (
                        <div key={i} className="fact-card">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`badge badge-${fact.category === 'objection' || fact.category === 'risk' ? 'red' :
                              fact.category === 'commitment' ? 'green' :
                              fact.category === 'interest' ? 'blue' : 'gray'
                            }`} style={{ fontSize: 10 }}>
                              {fact.category}
                            </span>
                            {fact.confidence && (
                              <span className="text-xs text-muted">{fact.confidence}% confidence</span>
                            )}
                          </div>
                          <p className="text-sm">{fact.content}</p>
                          {fact.quotation && (
                            <p className="text-xs text-tertiary mt-1" style={{ fontStyle: 'italic' }}>
                              "{fact.quotation}"
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 mt-6">
                  <Link href={`/prospects/${prospectId}`} className="btn btn-primary">
                    <Brain size={16} /> View Memory <ArrowRight size={16} />
                  </Link>
                  <button className="btn btn-secondary" onClick={() => {
                    setStep(1);
                    setRawContent('');
                    setUploadedFile(null);
                    setTitle('');
                    setAnalysisResult(null);
                  }}>
                    <Plus size={16} /> Add Another
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default function NewConversationPage() {
  return (
    <Suspense fallback={
      <div className="page-container" style={{ paddingTop: 'var(--space-8)' }}>
        <div className="skeleton" style={{ height: 32, width: 200, marginBottom: 24 }} />
        <div className="skeleton skeleton-card" style={{ height: 400 }} />
      </div>
    }>
      <NewConversationContent />
    </Suspense>
  );
}
