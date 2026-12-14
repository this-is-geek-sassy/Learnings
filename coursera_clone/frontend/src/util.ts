export function fmtMinutes(seconds: number | null | undefined): string {
  if (!seconds) return ''
  const m = Math.max(1, Math.round(seconds / 60))
  return `${m} min`
}

export function fmtLong(seconds: number): string {
  if (!seconds) return '0 min'
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  if (h === 0) return `${m} min`
  return m ? `${h} hr ${m} min` : `${h} hr`
}

export function fmtClock(s: number): string {
  if (!isFinite(s) || s < 0) s = 0
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  const mm = h ? String(m).padStart(2, '0') : String(m)
  return `${h ? h + ':' : ''}${mm}:${String(sec).padStart(2, '0')}`
}

export function fmtSize(bytes: number): string {
  if (bytes > 1e9) return (bytes / 1e9).toFixed(1) + ' GB'
  if (bytes > 1e6) return (bytes / 1e6).toFixed(0) + ' MB'
  return Math.max(1, Math.round(bytes / 1e3)) + ' KB'
}

export function timeAgo(ts: number | null): string {
  if (!ts) return ''
  const d = Date.now() / 1000 - ts
  if (d < 60) return 'just now'
  if (d < 3600) return `${Math.floor(d / 60)} min ago`
  if (d < 86400) return `${Math.floor(d / 3600)} hr ago`
  const days = Math.floor(d / 86400)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

/** Deterministic pleasant color per string — for partner "logos". */
export function hueOf(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
  return h
}

export function initials(s: string): string {
  const words = s.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean)
  if (!words.length) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

export const store = {
  get<T>(k: string, fallback: T): T {
    try {
      const v = localStorage.getItem('lecturo.' + k)
      return v == null ? fallback : (JSON.parse(v) as T)
    } catch {
      return fallback
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem('lecturo.' + k, JSON.stringify(v))
    } catch {
      /* ignore */
    }
  },
}
