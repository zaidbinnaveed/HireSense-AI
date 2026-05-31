import { useState } from 'react'
import HireSenseLogo from './HireSenseLogo'

interface OnboardingProps {
  onName: (name: string) => void
}

export default function Onboarding({ onName }: OnboardingProps) {
  const [name, setName] = useState('')

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onName(name.trim())
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <HireSenseLogo size="lg" showTagline />
        </div>

        <form onSubmit={handleNameSubmit} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-hiresense-muted mb-2">
              Let’s start with your name.
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-4 py-3 rounded-xl bg-hiresense-surface border border-hiresense-border text-white placeholder-hiresense-muted focus:outline-none focus:ring-2 focus:ring-hiresense-accent focus:border-transparent transition-all"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-hiresense-accent to-hiresense-accentDim text-hiresense-dark font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continue
          </button>
        </form>
      </div>
    </div>
  )
}
