# ProspectAI - Intelligent Prospect Memory System

ProspectAI is an enterprise sales intelligence platform that extracts structured insights, pain points, objections, commitments, and risk factors from customer conversations across multiple channels (audio, video, meeting notes, and email transcripts).

---

## 🏗️ Architecture

- **Frontend**: [Next.js](https://nextjs.org) (App Router), React 19, Lucide Icons, Recharts, Tailwind / CSS
- **Database & ORM**: SQLite with [Prisma ORM](https://www.prisma.io)
- **Backend API**: [FastAPI](https://fastapi.tiangolo.com) (Python 3.10+)
- **Speech-to-Text**: [Deepgram Nova-2](https://deepgram.com)
- **Intelligence & LLM**: [Groq](https://groq.com) (Llama-3.3-70b-versatile, OpenAI GPT-OSS, Qwen) with fallback to Ollama / Google Gemini

---

## 🚀 Getting Started

### 1. Prerequisites

- **Node.js** (v18.x or v20.x+)
- **Python** (v3.10+)
- **Git**

### 2. Environment Variables

Copy `.env.example` to `.env` in the root directory:

```bash
cp .env.example .env
```

Fill in your API keys in `.env`:
- `GROQ_API_KEY`: [Get a free Groq API key](https://console.groq.com/)
- `DEEPGRAM_API_KEY`: [Get a free Deepgram API key](https://console.deepgram.com/)

---

## 🏃 Running Locally

You need two terminal windows open: one for the **Backend** and one for the **Frontend**.

### Terminal 1: Backend (FastAPI)

1. Open PowerShell and navigate to the backend directory:
   ```powershell
   cd backend
   ```

2. Activate the Python virtual environment:
   ```powershell
   .\venv\Scripts\activate
   ```
   *(If you haven't created the venv yet: `python -m venv venv` and `pip install -r requirements.txt`)*

3. Start the FastAPI server:
   ```powershell
   python main.py
   ```
   > FastAPI runs at: `http://localhost:8000` (Swagger docs: `http://localhost:8000/docs`)

---

### Terminal 2: Frontend (Next.js)

1. Open a second PowerShell terminal and navigate to the frontend directory:
   ```powershell
   cd frontend
   ```

2. Install dependencies (if first time):
   ```powershell
   npm install
   ```

3. Generate Prisma client & initialize database:
   ```powershell
   npx prisma generate
   npx prisma db push
   node prisma/seed.js
   ```

4. Start the Next.js development server:
   ```powershell
   npm run dev
   ```
   > Next.js runs at: `http://localhost:3000`

---

## 📁 Project Structure

```
├── backend/
│   ├── main.py              # FastAPI server & AI processing pipelines
│   ├── requirements.txt     # Python dependencies
│   └── venv/                # Python virtual environment (ignored by Git)
├── frontend/
│   ├── app/                 # Next.js App Router (pages and API routes)
│   ├── components/          # Reusable UI components
│   ├── lib/                 # Utility functions & API clients
│   ├── prisma/              # Prisma schema, SQLite database & seed script
│   └── package.json         # Node.js dependencies & scripts
├── .env.example             # Template for environment variables
├── .gitignore               # Ignored files (secrets, builds, node_modules)
└── README.md
```

---

## 🔒 Security Note

Never commit your `.env` file containing real API keys to Git. The `.gitignore` file is pre-configured to keep your credentials safe.

---

## 👨‍💻 Project Developers

ProspectAI is a collaborative B.Tech AIML Capstone Project.

- **Vaibhav** - Co-Developer
- **Tejas Deore** - Co-Developer
- **Shravan** - Co-Developer

Developed collaboratively to solve real-world sales
intelligence and customer relationship management challenges.
