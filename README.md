# HireSense AI

**An LLM-powered mock interviewer that adapts to your seniority and domain, streams the conversation in real time, and ends with a structured hiring-panel scorecard.**

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Groq](https://img.shields.io/badge/LLM-Llama%203.3%2070B%20on%20Groq-F55036)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

## From interview to feedback

1. **Choose a role and level.** The interviewer follows a plan tailored to that combination.
2. **Answer a question.** Jordan can ask for detail when an answer is vague. The [client](frontend/) renders the conversation as it streams.
3. **End the session.** The [API](api/app.py) sends the full transcript through a separate evaluation pass. The client turns structured JSON into grades and feedback.

For a useful practice session, retry the same role and level with a more specific example. Compare the feedback on both answers.

## Features

- **Level-adaptive interview plans.** Separate structures for Fresh Graduate, Mid-Level, Senior, and Principal: warm-ups and fundamentals for juniors, system design and org-level strategy for senior tracks.
- **Ten domains.** Frontend, Backend, Full Stack, ML, Data Science, DevOps, Mobile, Cybersecurity, Systems, and Product.
- **Streamed responses.** Tokens arrive over Server-Sent Events, so the interviewer "talks" as it generates.
- **Structured evaluation.** Five 0–100 scores (technical depth, communication, problem solving, confidence, relevance), an overall score, a letter grade, a hiring verdict from *Strong Hire* to *No Hire*, strengths, improvements, and a standout moment quoted from the transcript.
- **Persona guardrails.** The system prompt forbids generic praise ("Great answer!") and breaking character, which keeps feedback honest.

## How it works

```mermaid
sequenceDiagram
    participant U as Candidate (React)
    participant A as FastAPI
    participant L as Llama 3.3 70B (Groq)
    U->>A: POST /chat/stream (history, role, level, domain)
    A->>L: system prompt built from level plan + persona rules
    L-->>A: token stream
    A-->>U: text/event-stream
    Note over U,A: repeat for each turn
    U->>A: POST /feedback (full transcript)
    A->>L: evaluator prompt, JSON-only schema
    L-->>A: scorecard JSON
    A-->>U: scores, grade, verdict, strengths, improvements
```

## Getting started

**Prerequisites:** Python 3.10+, Node.js 18+, and a free [Groq API key](https://console.groq.com).

```bash
git clone https://github.com/zaidbinnaveed/HireSense-AI.git
cd HireSense-AI
```

**Backend**

```bash
cd api
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # then add GROQ_API_KEY
uvicorn app:app --reload --port 8000
```

**Frontend** (in a second terminal)

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173.

## Configuration

| Variable | Where | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | `api/.env` | Required. Authenticates calls to Groq. |
| `VITE_API_URL` | `frontend/.env` | Backend URL. Defaults to `http://localhost:8000`. |

## Deployment

- **Frontend:** Vercel, root directory `frontend`, with `VITE_API_URL` pointing at the deployed API.
- **Backend:** Railway (or any container host), root directory `api`, with `GROQ_API_KEY` set.

## Project structure

```text
api/
├── app.py            FastAPI app: /chat/stream (SSE) and /feedback
└── requirements.txt
frontend/
└── src/
    ├── pages/        Landing, Interview, Results
    ├── hooks/        useChat: streaming client and session state
    └── components/   shared UI
legacy/cli/           earlier rule-based terminal version with a fixed question bank
```

## Limitations

- Scores come from an LLM judge and have not been calibrated against human interviewer ratings.
- Sessions are held in the browser only; nothing is persisted server-side.
- CORS is open (`*`) for local development and should be restricted before a public deployment.

## License

[MIT](LICENSE) © Zaid Bin Naveed
