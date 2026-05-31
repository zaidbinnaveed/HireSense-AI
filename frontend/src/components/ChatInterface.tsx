import { useEffect, useMemo, useRef, useState } from 'react'
import HireSenseLogo from './HireSenseLogo'
import {
  chatHelper,
  getCurrentQuestion,
  submitAnswer,
  getSessionSummary,
  isSessionCompleted,
} from '../api'
import type { Question, Feedback, Summary } from '../api'

interface ChatMessage {
  type: 'question' | 'answer' | 'feedback'
  content: string
  feedback?: Feedback
  timestamp?: Date
}

interface ChatInterfaceProps {
  sessionId: string
  userName: string
  role: string
  difficulty: string
  onComplete: (summary: Summary) => void
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  const pct = (score / 10) * 100
  const color = score >= 8 ? '#00d4aa' : score >= 6 ? '#00a885' : '#ff6b6b'
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-hiresense-muted">{label}</span>
        <span style={{ color }}>{score}/10</span>
      </div>
      <div className="h-1.5 bg-hiresense-surface rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )
}

export default function ChatInterface({
  sessionId,
  userName,
  role,
  difficulty,
  onComplete,
}: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [answerStart, setAnswerStart] = useState<number | null>(null)
  const [completed, setCompleted] = useState(false)
  const [clarifyingQuestions, setClarifyingQuestions] = useState<string[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const firstName = useMemo(() => {
    const parts = userName.trim().split(/\s+/).filter(Boolean)
    return parts.length > 0 ? parts[0] : userName
  }, [userName])
  const userInitial = (firstName[0] || 'Z').toUpperCase()

  const isPauseLike = (text: string) => {
    const t = text.trim().toLowerCase()
    if (!t) return false
    const phrases = [
      'wait',
      'hold on',
      'one sec',
      'one second',
      'give me a second',
      'give me a minute',
      'give me a min',
      'not ready',
      'can we pause',
      'can we stop',
      'pause',
      'hang on',
    ]
    return phrases.some((p) => t.includes(p))
  }

  const looksLikeQuestion = (text: string) => {
    const t = text.trim().toLowerCase()
    if (!t) return false
    if (t.endsWith('?')) return true
    const starters = [
      'what ',
      'why ',
      'how ',
      'when ',
      'where ',
      'who ',
      'is ',
      'are ',
      'am ',
      'do ',
      'does ',
      'did ',
      'can ',
      'could ',
      'should ',
      'would ',
      'will ',
      'i am confused',
      'i\'m confused',
      'i dont understand',
      'i don\'t understand',
      'can you explain',
      'could you explain',
      'explain ',
      'clarify ',
    ]
    return starters.some((s) => t.startsWith(s)) || t.includes('explain this') || t.includes('what does') || t.includes('difference between')
  }

  const answerClarification = async (userText: string) => {
    const t = userText.toLowerCase()
    const context = currentQuestion ? `Current interview question: ${currentQuestion.text}` : undefined
    const basePrompt = currentQuestion
      ? 'Please clarify this interview question and how the candidate should approach answering it.'
      : 'Please clarify the interview process or options in a simple, encouraging way.'
    const combined = `${basePrompt}\n\nUser message: ${userText}`
    return chatHelper(combined, 'clarification', firstName, context)
  }

  const fetchQuestion = async () => {
    const q = await getCurrentQuestion(sessionId)
    setCurrentQuestion(q)
    if (q) {
      setMessages((m) => [
        ...m,
        { type: 'question', content: q.text, timestamp: new Date() },
      ])
    }
    return q
  }

  useEffect(() => {
    setMessages([
      {
        type: 'question',
        content: `Alright ${firstName} — we’re starting the interview now.\n\nI’ll ask one question at a time. Take a moment to think, answer in your own words, and I’ll give you specific feedback after each response.`,
        timestamp: new Date(),
      },
    ])
    fetchQuestion().then((q) => {
      if (!q) {
        checkCompletion()
      }
    })
  }, [sessionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const checkCompletion = async () => {
    const done = await isSessionCompleted(sessionId)
    if (done) {
      setCompleted(true)
      const summary = await getSessionSummary(sessionId)
      onComplete(summary)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const raw = input.trim()
    if (!raw || loading) return

    // If user explicitly asks to pause or wait, acknowledge and do not advance.
    if (isPauseLike(raw)) {
      setInput('')
      setMessages((m) => [
        ...m,
        { type: 'answer', content: raw, timestamp: new Date() },
      ])
      const pauseReply = await chatHelper(
        `The candidate just indicated they want to pause or wait with the message:\n"${raw}".\n\nRespond briefly like a calm human interviewer: acknowledge, reassure them that it is fine to take a moment, and clearly say you will wait until they are ready. Do NOT ask the next question and do NOT advance the interview.`,
        'clarification',
        firstName,
        currentQuestion ? `Current question: ${currentQuestion.text}` : undefined,
      )
      setMessages((m) => [
        ...m,
        {
          type: 'question',
          content: pauseReply.trim(),
          timestamp: new Date(),
        },
      ])
      return
    }

    const isClarification = looksLikeQuestion(raw)

    // Handle clarifying questions at any time
    if (isClarification) {
      setClarifyingQuestions((prev) => [...prev, raw])
      setInput('')
      setMessages((m) => [
        ...m,
        { type: 'answer', content: raw, timestamp: new Date() },
      ])
      const reply = await answerClarification(raw)
      setMessages((m) => [
        ...m,
        {
          type: 'question',
          content: reply,
          timestamp: new Date(),
        },
      ])
      // Keep the current question in place; do not advance the interview.
      return
    }

    if (!currentQuestion) return

    const duration = answerStart ? (Date.now() - answerStart) / 1000 : 0
    setAnswerStart(null)

    const userAnswer = input.trim()
    setInput('')
    setMessages((m) => [
      ...m,
      { type: 'answer', content: userAnswer, timestamp: new Date() },
    ])
    setCurrentQuestion(null)
    setLoading(true)

    try {
      const feedback = await submitAnswer(sessionId, userAnswer, duration)
      setMessages((m) => [
        ...m,
        {
          type: 'feedback',
          content: feedback.text_feedback,
          feedback,
          timestamp: new Date(),
        },
      ])
      const nextQ = await fetchQuestion()
      if (!nextQ) {
        checkCompletion()
      } else {
        setAnswerStart(Date.now())
        inputRef.current?.focus()
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        { type: 'feedback', content: 'Something went wrong. Please try again.', timestamp: new Date() },
      ])
      setCurrentQuestion(await getCurrentQuestion(sessionId))
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  if (completed) return null

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-hiresense-border bg-hiresense-surface/80 backdrop-blur-xl">
        <HireSenseLogo size="sm" />
        <div className="flex items-center gap-4 text-sm text-hiresense-muted">
          <span>{userName}</span>
          <span className="px-2 py-1 rounded-md bg-hiresense-card text-hiresense-accent">
            {difficulty} {role}
          </span>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-3xl mx-auto w-full">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex items-start gap-4 ${
              msg.type === 'answer' ? 'flex-row-reverse' : ''
            }`}
          >
            {msg.type === 'answer' ? (
              <>
                <div
                  className="flex-1 bg-hiresense-accent/20 border border-hiresense-accent/30 rounded-2xl rounded-tr-md px-4 py-3"
                >
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                </div>
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-hiresense-accent to-hiresense-accentDim flex items-center justify-center text-hiresense-dark font-bold">
                  {userInitial}
                </div>
              </>
            ) : (
              <>
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-hiresense-accent to-hiresense-accentDim flex items-center justify-center text-hiresense-dark font-bold">
                  H
                </div>
                <div
                  className={`flex-1 ${
                    msg.type === 'feedback'
                      ? 'bg-hiresense-card/50 border border-hiresense-border rounded-2xl rounded-tl-md px-4 py-3'
                      : 'bg-transparent text-white'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                  {msg.type === 'feedback' && msg.feedback && (
                    <div className="mt-3 space-y-1 text-xs text-hiresense-muted">
                      <p>
                        <span className="font-semibold text-white">Clarity:</span> {msg.feedback.clarity_score}/10
                      </p>
                      <p>
                        <span className="font-semibold text-white">Depth:</span> {msg.feedback.depth_score}/10
                      </p>
                      <p>
                        <span className="font-semibold text-white">Relevance:</span> {msg.feedback.relevance_score}/10
                      </p>
                      <p>
                        <span className="font-semibold text-white">Confidence:</span> {msg.feedback.confidence_score}/10
                      </p>
                      {msg.feedback.improvement_tips.length > 0 && (
                        <p className="text-sm text-hiresense-accent mt-2">
                          Tip: {msg.feedback.improvement_tips[0]}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-hiresense-accent to-hiresense-accentDim flex items-center justify-center text-hiresense-dark font-bold">
              H
            </div>
            <div className="bg-hiresense-card/50 rounded-2xl px-4 py-3">
              <span className="animate-pulse">Analyzing your answer...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-hiresense-border bg-hiresense-surface/80 backdrop-blur-xl">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
          <div className="flex gap-3 p-2 rounded-2xl bg-hiresense-card border border-hiresense-border focus-within:border-hiresense-accent transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => !answerStart && currentQuestion && setAnswerStart(Date.now())}
              placeholder={currentQuestion ? 'Type your answer...' : 'Waiting for next question...'}
              disabled={!currentQuestion || loading}
              rows={2}
              className="flex-1 bg-transparent px-4 py-3 text-white placeholder-hiresense-muted resize-none focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading || !currentQuestion}
              className="self-end px-5 py-2.5 rounded-xl bg-hiresense-accent text-hiresense-dark font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
