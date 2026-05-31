import { useEffect, useMemo, useRef, useState } from 'react'
import HireSenseLogo from './HireSenseLogo'
import { chatHelper, createSession, createUser, getDifficulties, getRoles } from '../api'
import type { RoleOption, User } from '../api'

type WarmupStepId =
  | 'background'
  | 'motivation'
  | 'goals'
  | 'userQuestions'
  | 'role'
  | 'difficulty'
  | 'confirm'

interface WarmupMessage {
  side: 'assistant' | 'user'
  content: string
}

interface WarmupInterviewProps {
  name: string
  onComplete: (user: User, sessionId: string, role: string, difficulty: string) => void
}

function AssistantBubble({
  children,
  initial,
}: {
  children: React.ReactNode
  initial: string
}) {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-hiresense-accent to-hiresense-accentDim flex items-center justify-center text-hiresense-dark font-bold">
        {initial}
      </div>
      <div className="bg-hiresense-card/50 border border-hiresense-border rounded-2xl rounded-tl-md px-4 py-3 flex-1">
        {children}
      </div>
    </div>
  )
}

function UserBubble({
  children,
  initial,
}: {
  children: React.ReactNode
  initial: string
}) {
  return (
    <div className="flex gap-4 flex-row-reverse items-start">
      <div className="bg-hiresense-accent/20 border border-hiresense-accent/30 rounded-2xl rounded-tr-md px-4 py-3 flex-1">
        {children}
      </div>
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-hiresense-accent to-hiresense-accentDim flex items-center justify-center text-hiresense-dark font-bold">
        {initial}
      </div>
    </div>
  )
}

export default function WarmupInterview({ name, onComplete }: WarmupInterviewProps) {
  const parts = useMemo(() => name.trim().split(/\s+/).filter(Boolean), [name])
  const firstName = parts.length > 0 ? parts[0] : name
  const initial = (firstName[0] || 'H').toUpperCase()

  const [messages, setMessages] = useState<WarmupMessage[]>([])
  const [step, setStep] = useState<WarmupStepId>('background')
  const [input, setInput] = useState('')
  const [roles, setRoles] = useState<RoleOption[]>([])
  const [difficulties, setDifficulties] = useState<RoleOption[]>([])
  const [role, setRole] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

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

  const warmup = useMemo(
    () => ({
      greet: {
        intro: `Hi ${firstName} — welcome.\n\nI’m HireSense. I’ll keep this warm, structured, and professional.\n\nIf anything is unclear at any point, you’re always free to ask a question and I’ll explain before we move on.`,
      },
      background: {
        prompt: `To start, tell me a little bit about yourself.\n\nWhat’s your current background? (role, years of experience, and what you’ve been working on recently)`,
        placeholder: 'Example: CS graduate, 1 year as a frontend dev, recently building dashboards in React...',
      },
      motivation: {
        prompt: `Thanks for sharing that.\n\nWhat’s motivating you to interview right now? (new role, promotion, switching fields, leveling up, etc.)`,
        placeholder: 'Tell me what’s driving this interview prep.',
      },
      goals: {
        prompt: `That makes sense.\n\nWhat would a “great outcome” look like after today’s practice? Please be specific.\n\nExample:\n- stronger answers for behavioral questions\n- clearer system design explanations\n- better confidence under pressure`,
        placeholder: 'List 2–3 outcomes you want from this session.',
      },
      process: {
        prompt: `Perfect.\n\nHere’s how we’ll run today’s interview:\n\n1) Warm-up (what we’re doing now)\n2) A few structured interview questions\n3) Technical questions tailored to your role\n\nAfter each answer, I’ll give you clear feedback and one actionable tip.\n\nBefore we begin, do you have any questions for me — or anything you want me to adjust (tone, difficulty, pacing)?`,
        placeholder: 'Ask a question, or type “no” to continue.',
      },
    }),
    [name]
  )

  useEffect(() => {
    setMessages([
      {
        side: 'assistant',
        content: `${warmup.greet.intro}\n\n${warmup.background.prompt}`,
      },
    ])

    Promise.all([getRoles(), getDifficulties()])
      .then(([r, d]) => {
        setRoles(r)
        setDifficulties(d)
        if (r.length) setRole(r[0].value)
        if (d.length) setDifficulty(d[0].value)
      })
      .catch(() => setError('Failed to load interview options.'))
  }, [warmup.background.prompt])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, step, loading, error])

  const pushUserAnswer = (text: string) => {
    setMessages((m) => [...m, { side: 'user', content: text }])
  }

  const pushAssistant = (text: string) => {
    setMessages((m) => [...m, { side: 'assistant', content: text }])
  }

  const nextTextStep = async (answer: string) => {
    const trimmed = answer.trim()
    if (!trimmed) return

    // If user is asking to pause or wait, acknowledge and do not advance.
    if (isPauseLike(trimmed)) {
      pushUserAnswer(trimmed)
      setInput('')
      const pauseReply = await chatHelper(
        `The candidate just indicated they want to pause or wait with the message:\n"${trimmed}".\n\nRespond briefly like a calm human interviewer: acknowledge, reassure them that it is fine to take a moment, and state that you will wait until they are ready. Do NOT ask any new question and do not move on yet.`,
        'warmup',
        firstName,
        undefined,
      )
      pushAssistant(pauseReply.trim())
      // stay on the same step
      return
    }

    pushUserAnswer(answer)
    setInput('')

    if (step === 'background') {
      const reply = await chatHelper(
        `The candidate just described their background.\n\nWrite one short, natural sentence acknowledging you understood, then smoothly lead into the next question about their motivation. Do not repeat their words. Do not restate the question text; I will append it separately.`,
        'warmup',
        firstName,
        undefined,
      )
      pushAssistant(`${reply.trim()}\n\n${warmup.motivation.prompt}`)
      setStep('motivation')
      return
    }
    if (step === 'motivation') {
      const reply = await chatHelper(
        `The candidate just shared why they are interviewing.\n\nWrite one short, encouraging sentence that acknowledges their motivation, then transition to ask about what a great outcome from today would look like. Do not repeat their words. Do not restate the question text; I will append it separately.`,
        'warmup',
        firstName,
        undefined,
      )
      pushAssistant(`${reply.trim()}\n\n${warmup.goals.prompt}`)
      setStep('goals')
      return
    }
    if (step === 'goals') {
      const reply = await chatHelper(
        `The candidate just shared what they want from this practice.\n\nWrite one short, positive sentence acknowledging their goals, then transition into explaining briefly how the interview will run. Do not repeat their words. Do not restate the process text; I will append it separately.`,
        'warmup',
        firstName,
        undefined,
      )
      pushAssistant(`${reply.trim()}\n\n${warmup.process.prompt}`)
      setStep('userQuestions')
      return
    }
    if (step === 'userQuestions') {
      const normalized = answer.trim().toLowerCase()
      if (normalized === 'no' || normalized === 'nope' || normalized === 'nah') {
        pushAssistant(
          `Alright, ${firstName}.\n\nLet’s set the interview target now.\n\nChoose your role first.`
        )
        setStep('role')
      } else {
        const reply = await chatHelper(
          `The candidate asked a question about the interview or expectations:\n\n"${answer}".\n\nAnswer it clearly and reassuringly, as a human interviewer would. At the end, mention that they can ask more or type "no" to continue.`,
          'warmup',
          firstName,
          undefined,
        )
        pushAssistant(reply.trim())
        setStep('userQuestions')
      }
      return
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    const text = input.trim()
    if (!text) return
    if (step === 'background' || step === 'motivation' || step === 'goals' || step === 'userQuestions') {
      await nextTextStep(text)
    }
  }

  const startInterview = async () => {
    setLoading(true)
    setError('')
    try {
      const user = await createUser(name)
      const session = await createSession(user.id, role, difficulty)
      onComplete(user, session.session_id, role, difficulty)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start interview.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-screen">
      <header className="flex items-center justify-between px-6 py-4 border-b border-hiresense-border bg-hiresense-surface/80 backdrop-blur-xl">
        <HireSenseLogo size="sm" />
        <div className="flex items-center gap-3 text-sm text-hiresense-muted">
          <span>{name}</span>
          <span className="px-2 py-1 rounded-md bg-hiresense-card text-hiresense-accent">
            Warm-up
          </span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-3xl mx-auto w-full">
        {messages.map((msg, i) => (
          <div key={i}>
            {msg.side === 'assistant' ? (
              <AssistantBubble initial="H">
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
              </AssistantBubble>
            ) : (
              <UserBubble initial={initial}>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
              </UserBubble>
            )}
          </div>
        ))}

        {step === 'role' && (
          <AssistantBubble>
            <div className="space-y-3">
              <p className="whitespace-pre-wrap">
                Select the role you want to practice for.
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                {roles.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => {
                      setRole(r.value)
                      pushUserAnswer(r.label)
                      pushAssistant(
                        `Great. And what difficulty should we simulate for you, ${name}?`
                      )
                      setStep('difficulty')
                    }}
                    className="text-left px-4 py-3 rounded-xl bg-hiresense-surface border border-hiresense-border text-white hover:border-hiresense-accent transition-colors"
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </AssistantBubble>
        )}

        {step === 'difficulty' && (
          <AssistantBubble>
            <div className="space-y-3">
              <p className="whitespace-pre-wrap">Choose the difficulty level.</p>
              <div className="grid grid-cols-3 gap-2">
                {difficulties.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => {
                      setDifficulty(d.value)
                      pushUserAnswer(d.label)
                      pushAssistant(
                        `All set, ${name}.\n\nHere’s what will happen next:\n1) I’ll ask you interview questions one by one.\n2) After each answer, you’ll get feedback.\n3) We’ll keep the pace professional.\n\nWhen you’re ready, start the interview.`
                      )
                      setStep('confirm')
                    }}
                    className="py-3 rounded-xl font-medium transition-all bg-hiresense-surface border border-hiresense-border text-hiresense-muted hover:border-hiresense-accent hover:text-white"
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </AssistantBubble>
        )}

        {step === 'confirm' && (
          <AssistantBubble>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="px-2 py-1 rounded-md bg-hiresense-surface border border-hiresense-border text-white">
                  {role}
                </span>
                <span className="px-2 py-1 rounded-md bg-hiresense-surface border border-hiresense-border text-white">
                  {difficulty}
                </span>
              </div>
              {error && <p className="text-red-400 text-sm">{error}</p>}
              <button
                type="button"
                onClick={startInterview}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-hiresense-accent to-hiresense-accentDim text-hiresense-dark font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {loading ? 'Starting...' : 'Start Interview'}
              </button>
            </div>
          </AssistantBubble>
        )}

        <div ref={bottomRef} />
      </div>

      {(step === 'background' || step === 'motivation' || step === 'goals' || step === 'userQuestions') && (
        <div className="p-4 border-t border-hiresense-border bg-hiresense-surface/80 backdrop-blur-xl">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
            <div className="flex gap-3 p-2 rounded-2xl bg-hiresense-card border border-hiresense-border focus-within:border-hiresense-accent transition-colors">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e: any) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSubmit(e)
                  }
                }}
                placeholder={
                  step === 'background'
                    ? warmup.background.placeholder
                    : step === 'motivation'
                    ? warmup.motivation.placeholder
                    : step === 'goals'
                    ? warmup.goals.placeholder
                    : warmup.process.placeholder
                }
                rows={2}
                className="flex-1 bg-transparent px-4 py-3 text-sm leading-relaxed text-white placeholder-hiresense-muted resize-none focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="self-end px-5 py-2.5 rounded-xl bg-hiresense-accent text-hiresense-dark font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

