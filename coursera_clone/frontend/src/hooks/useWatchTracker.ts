import { useEffect, useRef } from 'react'
import { api, ServerProgress } from '../api'

type Range = [number, number]

const FLUSH_MS = 5000
// A timeupdate gap bigger than this is a seek, not playback.
const MAX_STEP = 4

/**
 * Records which parts of a video were *actually played* (seeking does not count)
 * and periodically sends those ranges to the server. The server merges them and
 * marks the item complete once ≥90% of the duration has been watched.
 */
export function useWatchTracker(
  video: HTMLVideoElement | null,
  itemId: string,
  onServer: (p: ServerProgress) => void,
) {
  const pending = useRef<Range[]>([])
  const last = useRef<number | null>(null)
  const cb = useRef(onServer)
  cb.current = onServer

  useEffect(() => {
    if (!video) return
    pending.current = []
    last.current = null

    const payload = () => ({
      position: video.currentTime || 0,
      duration: isFinite(video.duration) ? video.duration : 0,
      ranges: pending.current.splice(0),
    })

    let inflight = false
    const flush = async () => {
      if (inflight || !video.duration) return
      inflight = true
      const body = payload()
      try {
        cb.current(await api.saveProgress(itemId, body))
      } catch {
        pending.current.push(...body.ranges) // retry next time
      } finally {
        inflight = false
      }
    }

    const onTime = () => {
      const t = video.currentTime
      if (!video.paused && !video.seeking && last.current != null) {
        const step = t - last.current
        if (step > 0 && step <= MAX_STEP * Math.max(1, video.playbackRate)) {
          const r = pending.current[pending.current.length - 1]
          if (r && Math.abs(r[1] - last.current) < 0.01) r[1] = t
          else pending.current.push([last.current, t])
        }
      }
      last.current = t
    }
    const onSeeking = () => {
      last.current = null
    }
    const onSeeked = () => {
      last.current = video.currentTime
    }
    const onPlay = () => {
      last.current = video.currentTime
    }

    video.addEventListener('timeupdate', onTime)
    video.addEventListener('seeking', onSeeking)
    video.addEventListener('seeked', onSeeked)
    video.addEventListener('play', onPlay)
    video.addEventListener('pause', flush)
    video.addEventListener('ended', flush)
    const iv = window.setInterval(() => !video.paused && flush(), FLUSH_MS)
    const onHide = () => {
      if (video.duration) api.beaconProgress(itemId, payload())
    }
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onVis)
    function onVis() {
      if (document.visibilityState === 'hidden') onHide()
    }

    return () => {
      video.removeEventListener('timeupdate', onTime)
      video.removeEventListener('seeking', onSeeking)
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', flush)
      video.removeEventListener('ended', flush)
      window.clearInterval(iv)
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onVis)
      // leaving this lecture (SPA navigation): save what we have
      if (video.duration && (pending.current.length || video.currentTime > 0)) {
        const body = payload()
        api.saveProgress(itemId, body).then(cb.current).catch(() => api.beaconProgress(itemId, body))
      }
    }
  }, [video, itemId])
}
