const API_BASE = '/api'

export interface User {
  id: string
  name: string
  strengths: string[]
  weaknesses: string[]
}

export interface Session {
  session_id: string
  role: string
  difficulty: string
  is_completed: boolean
}

export interface Question {
  id: string
  text: string
  q_type: string
}

export interface Feedback {
  question_id: string
  clarity_score: number
  depth_score: number
  relevance_score: number
  confidence_score: number
  text_feedback: string
  improvement_tips: string[]
}

export interface Summary {
  total_questions: number
  average_score: number
  clarity_avg: number
  depth_avg: number
  relevance_avg: number
  confidence_avg: number
  strengths: unknown[]
  weaknesses: unknown[]
}

export type ChatPhase = 'warmup' | 'clarification' | 'general'

export interface RoleOption {
  value: string
  label: string
}

export async function createUser(name: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
  if (!res.ok) throw new Error('Failed to create user')
  return res.json()
}

export async function createSession(userId: string, role: string, difficulty: string): Promise<Session> {
  const res = await fetch(`${API_BASE}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: userId,
      role,
      difficulty,
      mode: 'mock',
    }),
  })
  if (!res.ok) throw new Error('Failed to create session')
  return res.json()
}

export async function getCurrentQuestion(sessionId: string): Promise<Question | null> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/question`)
  if (!res.ok) throw new Error('Failed to get question')
  const data = await res.json()
  return data
}

export async function submitAnswer(
  sessionId: string,
  text: string,
  duration: number = 0
): Promise<Feedback> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, duration }),
  })
  if (!res.ok) throw new Error('Failed to submit answer')
  return res.json()
}

export async function getSessionSummary(sessionId: string): Promise<Summary> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/summary`)
  if (!res.ok) throw new Error('Failed to get summary')
  return res.json()
}

export async function isSessionCompleted(sessionId: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/completed`)
  if (!res.ok) throw new Error('Failed to check session')
  const data = await res.json()
  return data.is_completed
}

export async function getRoles(): Promise<RoleOption[]> {
  const res = await fetch(`${API_BASE}/roles`)
  if (!res.ok) throw new Error('Failed to get roles')
  return res.json()
}

export async function getDifficulties(): Promise<RoleOption[]> {
  const res = await fetch(`${API_BASE}/difficulties`)
  if (!res.ok) throw new Error('Failed to get difficulties')
  return res.json()
}

export async function chatHelper(
  userInput: string,
  phase: ChatPhase,
  name?: string,
  context?: string
): Promise<string> {
  const res = await fetch(`${API_BASE}/chat-helper`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_input: userInput,
      phase,
      name,
      context,
    }),
  })
  if (!res.ok) {
    return "I'm here to clarify anything that feels confusing. Ask me a specific question and I'll explain before we move on."
  }
  const data = (await res.json()) as { reply: string }
  return data.reply
}
