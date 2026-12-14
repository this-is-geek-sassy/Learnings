import { CheckIcon } from './Icons'
import { hueOf, initials } from '../util'

/** Item status: green check when done, partial ring when started, empty ring otherwise. */
export function StatusIcon({ completed, fraction = 0, size = 22 }: { completed: boolean; fraction?: number; size?: number }) {
  if (completed) {
    return (
      <span className="status status-done" style={{ width: size, height: size }} title="Completed">
        <CheckIcon size={size * 0.62} />
      </span>
    )
  }
  const r = size / 2 - 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} className="status" aria-label={fraction > 0 ? `${Math.round(fraction * 100)}% watched` : 'Not started'}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line-strong)" strokeWidth="2" fill="none" />
      {fraction > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--blue)"
          strokeWidth="2.5"
          fill="none"
          strokeDasharray={`${c * Math.min(1, fraction)} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

export function ProgressBar({ value, thin }: { value: number; thin?: boolean }) {
  return (
    <div className={'pbar' + (thin ? ' thin' : '')} role="progressbar" aria-valuenow={Math.round(value * 100)}>
      <div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  )
}

export function ProgressRing({ value, size = 96 }: { value: number; size?: number }) {
  const r = size / 2 - 7
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} className="ring">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth="7" fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={value >= 1 ? 'var(--green)' : 'var(--blue)'}
        strokeWidth="7"
        fill="none"
        strokeDasharray={`${c * value} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray .6s ease' }}
      />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="ring-text">
        {Math.round(value * 100)}%
      </text>
    </svg>
  )
}

export function PartnerLogo({ name, size = 28 }: { name: string; size?: number }) {
  const h = hueOf(name)
  return (
    <span
      className="partner-logo"
      style={{ width: size, height: size, fontSize: size * 0.4, background: `hsl(${h} 55% 94%)`, color: `hsl(${h} 60% 32%)`, borderColor: `hsl(${h} 40% 85%)` }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

export function Thumb({ src, title }: { src: string; title: string }) {
  const h = hueOf(title)
  return (
    <div className="thumb" style={{ background: `linear-gradient(135deg, hsl(${h} 60% 35%), hsl(${(h + 40) % 360} 65% 50%))` }}>
      <span className="thumb-fallback">{initials(title)}</span>
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
      />
    </div>
  )
}
