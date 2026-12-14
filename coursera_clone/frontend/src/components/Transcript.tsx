import { useEffect, useMemo, useRef, useState } from 'react'

interface Cue {
  start: number
  end: number
  text: string
}

function toSec(t: string): number {
  const p = t.trim().replace(',', '.').split(':').map(Number)
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]
}

export function parseVtt(src: string): Cue[] {
  const cues: Cue[] = []
  for (const block of src.replace(/\r/g, '').split(/\n\n+/)) {
    const lines = block.split('\n')
    const i = lines.findIndex((l) => l.includes('-->'))
    if (i < 0) continue
    const [a, b] = lines[i].split('-->')
    const text = lines
      .slice(i + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .trim()
    if (text) cues.push({ start: toSec(a), end: toSec(b.trim().split(' ')[0]), text })
  }
  return cues
}

/** Coursera-style interactive transcript: click a sentence to jump there. */
export function Transcript({ src, video }: { src: string | null; video: HTMLVideoElement | null }) {
  const [cues, setCues] = useState<Cue[] | null>(null)
  const [now, setNow] = useState(0)
  const [follow, setFollow] = useState(true)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setCues(null)
    if (!src) return
    fetch(src)
      .then((r) => r.text())
      .then((t) => setCues(parseVtt(t)))
      .catch(() => setCues([]))
  }, [src])

  useEffect(() => {
    if (!video) return
    const on = () => setNow(video.currentTime)
    video.addEventListener('timeupdate', on)
    return () => video.removeEventListener('timeupdate', on)
  }, [video])

  // group cues into paragraphs of ~6 like Coursera
  const paras = useMemo(() => {
    const out: { cue: Cue; idx: number }[][] = []
    cues?.forEach((cue, idx) => {
      if (idx % 6 === 0) out.push([])
      out[out.length - 1].push({ cue, idx })
    })
    return out
  }, [cues])

  const active = cues ? cues.findIndex((c) => now >= c.start && now < c.end) : -1

  useEffect(() => {
    if (!follow || active < 0 || !box.current) return
    const el = box.current.querySelector<HTMLElement>(`[data-i="${active}"]`)
    if (el) {
      const top = el.offsetTop - box.current.offsetTop - box.current.clientHeight / 3
      box.current.scrollTo({ top, behavior: 'smooth' })
    }
  }, [active, follow])

  if (!src) return <p className="muted empty">No transcript is available for this lecture.</p>
  if (!cues) return <p className="muted empty">Loading transcript…</p>
  if (!cues.length) return <p className="muted empty">The transcript is empty.</p>

  return (
    <div>
      <label className="follow">
        <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> Auto-scroll with video
      </label>
      <div className="transcript" ref={box}>
        {paras.map((p, i) => (
          <p key={i}>
            {p.map(({ cue, idx }) => (
              <span
                key={idx}
                data-i={idx}
                className={idx === active ? 'cue active' : 'cue'}
                onClick={() => {
                  if (video) {
                    video.currentTime = cue.start
                    video.play().catch(() => {})
                  }
                }}
              >
                {cue.text}{' '}
              </span>
            ))}
          </p>
        ))}
      </div>
    </div>
  )
}
