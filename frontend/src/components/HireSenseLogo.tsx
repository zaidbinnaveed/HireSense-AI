interface HireSenseLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

export default function HireSenseLogo({ size = 'lg', showTagline = false }: HireSenseLogoProps) {
  const sizes = {
    sm: 'text-xl',
    md: 'text-3xl',
    lg: 'text-5xl',
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <h1
          className={`font-display font-bold tracking-tight ${sizes[size]} bg-gradient-to-r from-[#00d4aa] via-[#00a885] to-[#00d4aa] bg-clip-text text-transparent`}
          style={{
            textShadow: '0 0 40px rgba(0, 212, 170, 0.3)',
            letterSpacing: '-0.02em',
          }}
        >
          HireSense
        </h1>
        <div
          className="absolute -inset-1 bg-gradient-to-r from-[#00d4aa]/20 to-[#00a885]/20 blur-xl -z-10 rounded-lg opacity-60"
          aria-hidden
        />
      </div>
      {showTagline && (
        <p className="text-hiresense-muted text-sm font-medium tracking-widest uppercase">
          Smart Interview Practice
        </p>
      )}
    </div>
  )
}
