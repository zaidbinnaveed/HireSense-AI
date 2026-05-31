# HireSense AI

An AI-powered mock interview platform that simulates real job interviews, adapts to your experience level and domain, and delivers honest performance feedback.

## Features

- **Realistic AI Interviewer** — Jordan, a senior hiring manager, conducts the interview in natural conversation
- **Domain-Specific** — Covers Frontend, Backend, Full Stack, ML, Data Science, DevOps, Mobile, Cybersecurity, Systems, and Product
- **Level-Adaptive** — Fresh Graduate, Mid-Level, Senior, and Principal tracks with different question depth and structure
- **Mixed Question Format** — Blend of technical questions (architecture, tradeoffs, problem solving) and behavioral/project questions
- **Live Streaming** — Real-time response streaming for a natural interview feel
- **Performance Report** — Detailed scorecard with grades, strengths, improvements, and verdict after each session

## Tech Stack

**Frontend**
- React + TypeScript + Vite
- Tailwind-compatible inline styles
- Google Fonts (Syne + Lora)

**Backend**
- FastAPI (Python)
- Groq API (LLaMA 3.3 70B)
- Server-Sent Events for streaming

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+
- Groq API key (free at console.groq.com)

### Backend Setup
```bash
cd api
pip install -r requirements.txt
```
Create a `.env` file in the `api/` folder:
```
GROQ_API_KEY=your_groq_api_key
```
```bash
python app.py
```
Backend runs at `http://localhost:8000`

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`

## Deployment

- **Frontend** — Vercel (set root directory to `frontend`)
- **Backend** — Railway (set root directory to `api`, add `GROQ_API_KEY` environment variable)

## License

MIT