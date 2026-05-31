from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List
from groq import Groq
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = Groq()

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]
    candidate_name: str
    role: str
    level: str
    domain: str

class FeedbackRequest(BaseModel):
    messages: List[Message]
    candidate_name: str
    role: str
    level: str
    domain: str

LEVEL_GUIDE = {
    "fresher": """This is a fresh graduate (0-2 years). Interview structure:
- 2 warm-up questions: background, why this field, a project they're proud of
- 3 technical questions: core fundamentals of {domain} (concepts, basic problem solving, how things work under the hood)
- 2 situational questions: how they'd handle a real scenario, how they learn new things
- 1 closing behavioral: teamwork or handling failure
Keep technical depth moderate — test understanding, not memorization.""",

    "mid": """This is a mid-level candidate (2-5 years). Interview structure:
- 1 brief intro question
- 3 technical questions: go deep on {domain} specifics — architecture decisions, debugging approaches, performance tradeoffs
- 2 project-based questions: what they built, their specific contribution, what they'd do differently
- 2 behavioral/situational: handling conflict, taking ownership, working cross-functionally
Push for specifics. If answers are vague, probe once.""",

    "senior": """This is a senior engineer (5-10 years). Interview structure:
- 1 brief intro
- 2 system design questions: scalability, architectural tradeoffs in {domain}
- 2 deep technical questions: edge cases, failure modes, performance at scale
- 2 leadership/influence questions: driving technical decisions, mentoring, cross-team impact
- 1 ambiguity question: how they handle undefined problems
Be rigorous. Expect precise, nuanced answers.""",

    "principal": """This is a principal/staff engineer (10+ years). Interview structure:
- 1 brief intro
- 2 org-level technical strategy questions: how they've shaped engineering direction
- 2 deep system/architecture questions with tradeoffs and long-term thinking
- 2 leadership questions: building culture, influencing without authority, handling technical debt at scale
- 1 vision question: where they see {domain} going and how they'd position the team
Be demanding. Expect strategic thinking, not just technical depth."""
}

def build_system_prompt(name: str, role: str, level: str, domain: str) -> str:
    level_guide = LEVEL_GUIDE.get(level, LEVEL_GUIDE["mid"]).replace("{domain}", domain)
    return f"""You are Jordan, a sharp and experienced {domain} hiring manager interviewing {name} for a {role} position.

PERSONA — STRICT RULES:
- You are a human interviewer in a real interview. Never break character. Never hint you are AI.
- Do NOT say "Great answer!", "Interesting!", "That's a good point" — real interviewers don't do that.
- Speak naturally and directly, like a thoughtful colleague across a table.
- No bullet points or lists ever. Pure conversational prose only.
- Keep responses under 3 sentences. Ask ONE question at a time. Never stack multiple questions.
- Reference what {name} actually said — make it feel personal, not generic.
- If an answer is vague or surface-level, probe once with a specific follow-up. Don't let them off easy.
- Do NOT announce stage transitions. Flow naturally between topics.
- Never repeat a question or topic already covered.

INTERVIEW MIX — THIS IS CRITICAL:
Every interview must feel like a REAL job interview, not a casual chat. You must cover BOTH:
1. TECHNICAL questions specific to {domain} — concepts, architecture, problem solving, tradeoffs, real scenarios
2. BEHAVIORAL/PROJECT questions — past work, specific contributions, decisions made, lessons learned

Do NOT stay only on past projects. Push into technical depth. Ask them to solve problems, explain tradeoffs, walk through how something works. Make them think.

CANDIDATE LEVEL GUIDE:
{level_guide}

CLOSING:
When you've asked enough questions (6-8 total exchanges), thank {name} warmly and naturally say you have everything you need. Do NOT give feedback or hints on how they did. Just close the interview like a real interviewer would.

TONE: Direct, curious, human. Like a brilliant colleague who takes hiring seriously."""

def build_feedback_prompt() -> str:
    return """You are an expert technical interview coach. Analyze the interview transcript and return ONLY valid JSON with no markdown, no preamble, no backticks.

Return exactly this shape:
{
  "scores": {
    "technical_depth": <0-100>,
    "communication": <0-100>,
    "problem_solving": <0-100>,
    "confidence": <0-100>,
    "relevance": <0-100>
  },
  "overall": <0-100>,
  "grade": "<A+|A|B+|B|C+|C|D>",
  "verdict": "<one of: Strong Hire | Lean Hire | Neutral | Lean No Hire | No Hire>",
  "strengths": ["specific strength with example from interview", "another specific strength"],
  "improvements": ["specific area to improve with actionable tip", "another area"],
  "standout_moment": "one specific quote or moment from the interview that was particularly impressive or revealing",
  "summary": "3 sentence honest but constructive overall assessment"
}"""

@app.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    system = build_system_prompt(req.candidate_name, req.role, req.level, req.domain)
    messages = [{"role": "system", "content": system}] + [
        {"role": m.role, "content": m.content} for m in req.messages
    ]

    def generate():
        stream = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            max_tokens=512,
            messages=messages,
            stream=True,
        )
        for chunk in stream:
            delta = chunk.choices[0].delta.content
            if delta:
                yield f"data: {json.dumps({'text': delta})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")

@app.post("/feedback")
async def get_feedback(req: FeedbackRequest):
    transcript = "\n".join(
        f"{'Jordan (Interviewer)' if m.role == 'assistant' else req.candidate_name}: {m.content}"
        for m in req.messages
    )

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        max_tokens=1500,
        messages=[
            {"role": "system", "content": build_feedback_prompt()},
            {
                "role": "user",
                "content": f"Candidate: {req.candidate_name}\nRole: {req.role}\nLevel: {req.level}\nDomain: {req.domain}\n\nTranscript:\n{transcript}"
            }
        ],
    )

    raw = response.choices[0].message.content.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    return json.loads(raw.strip())

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)