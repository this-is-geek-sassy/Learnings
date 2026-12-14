import { useEffect, useRef, useState } from 'react'
import { fmtClock, store } from '../util'
import { Back10, CCIcon, FullscreenIcon, Fwd10, PauseIcon, PlayIcon, VolumeIcon } from './Icons'

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

interface Props {
  src: string
  captions: string | null
  startAt: number
  onVideo: (v: HTMLVideoElement | null) => void
  onEnded: () => void
  overlay?: React.ReactNode
  watchedRanges?: [number, number][]
}

export function VideoPlayer({ src, captions, startAt, onVideo, onEnded, overlay }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const vref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [speed, setSpeed] = useState<number>(store.get('speed', 1))
  const [volume, setVolume] = useState<number>(store.get('volume', 1))
  const [muted, setMuted] = useState(false)
  const [cc, setCc] = useState<boolean>(store.get('cc', false))
  const [speedOpen, setSpeedOpen] = useState(false)
  const [idle, setIdle] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const idleTimer = useRef<number>()

  useEffect(() => {
    onVideo(vref.current)
    return () => onVideo(null)
  }, [onVideo])

  // apply persisted settings
  useEffect(() => {
    const v = vref.current
    if (!v) return
    v.playbackRate = speed
    store.set('speed', speed)
  }, [speed])
  useEffect(() => {
    const v = vref.current
    if (!v) return
    v.volume = volume
    v.muted = muted
    store.set('volume', volume)
  }, [volume, muted])
  useEffect(() => {
    const v = vref.current
    if (!v) return
    const apply = () => {
      for (const t of Array.from(v.textTracks)) t.mode = cc ? 'showing' : 'hidden'
    }
    apply()
    v.textTracks.addEventListener?.('addtrack', apply)
    store.set('cc', cc)
    return () => v.textTracks.removeEventListener?.('addtrack', apply)
  }, [cc, captions])

  const showFlash = (s: string) => {
    setFlash(s)
    window.setTimeout(() => setFlash((f) => (f === s ? null : f)), 600)
  }
  const toggle = () => {
    const v = vref.current
    if (!v) return
    if (v.paused) v.play().catch(() => {})
    else v.pause()
  }
  const seekBy = (d: number) => {
    const v = vref.current
    if (!v) return
    v.currentTime = Math.max(0, Math.min((v.duration || 0) - 0.1, v.currentTime + d))
    showFlash(d > 0 ? `+${d}s` : `${d}s`)
  }
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else wrap.current?.requestFullscreen()
  }
  const changeSpeed = (d: number) => {
    const i = SPEEDS.indexOf(speed)
    const n = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, (i < 0 ? 2 : i) + d))]
    setSpeed(n)
    showFlash(`${n}x`)
  }

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          e.preventDefault()
          toggle()
          break
        case 'ArrowLeft':
        case 'j':
        case 'J':
          e.preventDefault()
          seekBy(e.key === 'ArrowLeft' ? -5 : -10)
          break
        case 'ArrowRight':
        case 'l':
        case 'L':
          e.preventDefault()
          seekBy(e.key === 'ArrowRight' ? 5 : 10)
          break
        case 'ArrowUp':
          e.preventDefault()
          setVolume((v) => Math.min(1, v + 0.1))
          break
        case 'ArrowDown':
          e.preventDefault()
          setVolume((v) => Math.max(0, v - 0.1))
          break
        case 'f':
        case 'F':
          fullscreen()
          break
        case 'm':
        case 'M':
          setMuted((m) => !m)
          break
        case 'c':
        case 'C':
          if (captions) setCc((c) => !c)
          break
        case '>':
          changeSpeed(1)
          break
        case '<':
          changeSpeed(-1)
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const poke = () => {
    setIdle(false)
    window.clearTimeout(idleTimer.current)
    idleTimer.current = window.setTimeout(() => setIdle(true), 2500)
  }

  const pct = dur ? (time / dur) * 100 : 0
  const bufPct = dur ? (buffered / dur) * 100 : 0

  return (
    <div
      ref={wrap}
      className={'player' + (playing && idle && !speedOpen ? ' idle' : '')}
      onMouseMove={poke}
      onMouseLeave={() => playing && setIdle(true)}
    >
      <video
        ref={vref}
        src={src}
        preload="metadata"
        playsInline
        onClick={toggle}
        onDoubleClick={fullscreen}
        onPlay={() => {
          setPlaying(true)
          poke()
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onProgress={(e) => {
          const b = e.currentTarget.buffered
          if (b.length) setBuffered(b.end(b.length - 1))
        }}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget
          setDur(v.duration)
          v.playbackRate = speed
          if (startAt > 3 && startAt < v.duration - 5) v.currentTime = startAt
          v.play().catch(() => {})
        }}
        onRateChange={(e) => setSpeed(e.currentTarget.playbackRate)}
        onEnded={onEnded}
        onError={() => setError('This video could not be played in your browser.')}
      >
        {captions && <track kind="subtitles" src={captions} srcLang="en" label="English" default={cc} />}
      </video>

      {!playing && !overlay && !error && (
        <button className="big-play" onClick={toggle} aria-label="Play">
          <PlayIcon size={38} />
        </button>
      )}
      {flash && <div className="flash">{flash}</div>}
      {error && <div className="player-error">{error}</div>}
      {overlay}

      <div className="controls" onClick={(e) => e.stopPropagation()}>
        <div className="scrub" style={{ ['--pct' as string]: `${pct}%`, ['--buf' as string]: `${bufPct}%` }}>
          <input
            type="range"
            min={0}
            max={dur || 0}
            step={0.1}
            value={time}
            onChange={(e) => {
              const v = vref.current
              if (v) v.currentTime = Number(e.target.value)
            }}
            aria-label="Seek"
          />
        </div>
        <div className="ctrl-row">
          <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause (k)' : 'Play (k)'}>
            {playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
          </button>
          <button onClick={() => seekBy(-10)} aria-label="Back 10 seconds" title="Back 10s (j)">
            <Back10 />
          </button>
          <button onClick={() => seekBy(10)} aria-label="Forward 10 seconds" title="Forward 10s (l)">
            <Fwd10 />
          </button>
          <div className="vol">
            <button onClick={() => setMuted((m) => !m)} aria-label="Mute" title="Mute (m)">
              <VolumeIcon muted={muted || volume === 0} />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setVolume(Number(e.target.value))
                setMuted(false)
              }}
              aria-label="Volume"
              style={{ ['--pct' as string]: `${(muted ? 0 : volume) * 100}%` }}
            />
          </div>
          <span className="time">
            {fmtClock(time)} / {fmtClock(dur)}
          </span>
          <span className="spacer" />
          <div className="speed">
            <button onClick={() => setSpeedOpen((o) => !o)} className="speed-btn" title="Playback speed (< >)">
              {speed}x
            </button>
            {speedOpen && (
              <div className="speed-menu" onMouseLeave={() => setSpeedOpen(false)}>
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    className={s === speed ? 'on' : ''}
                    onClick={() => {
                      setSpeed(s)
                      setSpeedOpen(false)
                    }}
                  >
                    {s === 1 ? 'Normal' : `${s}x`}
                  </button>
                ))}
              </div>
            )}
          </div>
          {captions && (
            <button onClick={() => setCc((c) => !c)} className={cc ? 'on' : ''} aria-label="Subtitles" title="Subtitles (c)">
              <CCIcon />
            </button>
          )}
          <button onClick={fullscreen} aria-label="Fullscreen" title="Fullscreen (f)">
            <FullscreenIcon />
          </button>
        </div>
      </div>
    </div>
  )
}
