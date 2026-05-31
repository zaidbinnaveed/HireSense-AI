import HireSenseLogo from './HireSenseLogo'
import type { Summary } from '../api'

interface SummaryScreenProps {
  summary: Summary
  userName: string
  role: string
  difficulty: string
  onRestart: () => void
}

export default function SummaryScreen({
  summary,
  userName,
  role,
  difficulty,
  onRestart,
}: SummaryScreenProps) {
  const avgScore = summary.average_score
  const scoreColor =
    avgScore >= 8 ? 'text-hiresense-accent' : avgScore >= 6 ? 'text-amber-400' : 'text-red-400'

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-8">
        <div className="text-center">
          <HireSenseLogo size="lg" showTagline />
        </div>

        <div className="bg-hiresense-card border border-hiresense-border rounded-2xl p-8 space-y-6">
          <h2 className="text-2xl font-display font-semibold text-center">
            Interview Complete
          </h2>
          <p className="text-hiresense-muted text-center">
            {difficulty} {role} — Great work, {userName}!
          </p>

          <div className="text-center py-6">
            <p className="text-sm text-hiresense-muted mb-1">Average Score</p>
            <p className={`text-5xl font-display font-bold ${scoreColor}`}>
              {avgScore.toFixed(1)}
              <span className="text-2xl text-hiresense-muted">/10</span>
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-hiresense-muted">Questions answered</span>
              <span className="text-white">{summary.total_questions}</span>
            </div>
            <div className="pt-2 border-t border-hiresense-border/60 space-y-1">
              <p className="text-hiresense-muted text-xs uppercase tracking-wide">Evaluation metrics</p>
              <p>
                <span className="font-medium text-white">Clarity:</span>{' '}
                <span className="text-hiresense-muted">{summary.clarity_avg.toFixed(1)}/10</span>
              </p>
              <p>
                <span className="font-medium text-white">Depth:</span>{' '}
                <span className="text-hiresense-muted">{summary.depth_avg.toFixed(1)}/10</span>
              </p>
              <p>
                <span className="font-medium text-white">Relevance:</span>{' '}
                <span className="text-hiresense-muted">{summary.relevance_avg.toFixed(1)}/10</span>
              </p>
              <p>
                <span className="font-medium text-white">Confidence:</span>{' '}
                <span className="text-hiresense-muted">{summary.confidence_avg.toFixed(1)}/10</span>
              </p>
            </div>
          </div>

          {summary.strengths && Array.isArray(summary.strengths) && summary.strengths.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-hiresense-accent mb-2">Strengths</h3>
              <ul className="text-sm text-hiresense-muted space-y-1">
                {summary.strengths.flat().slice(0, 3).map((s: unknown, i: number) => (
                  <li key={i}>• {Array.isArray(s) ? s.join(', ') : String(s)}</li>
                ))}
              </ul>
            </div>
          )}

          {summary.weaknesses && Array.isArray(summary.weaknesses) && summary.weaknesses.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-amber-400 mb-2">Areas to Improve</h3>
              <ul className="text-sm text-hiresense-muted space-y-1">
                {summary.weaknesses.flat().slice(0, 3).map((w: unknown, i: number) => (
                  <li key={i}>• {Array.isArray(w) ? w.join(', ') : String(w)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <button
          onClick={onRestart}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-hiresense-accent to-hiresense-accentDim text-hiresense-dark font-semibold hover:opacity-90 transition-opacity"
        >
          Start New Interview
        </button>
      </div>
    </div>
  )
}
