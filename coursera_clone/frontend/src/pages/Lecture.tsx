import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, CourseDetail, Item, itemPath, ServerProgress } from '../api'
import { CheckIcon, ChevronLeft, DownloadIcon, FileIcon, MenuIcon } from '../components/Icons'
import { LectureNav } from '../components/Sidebars'
import { Transcript } from '../components/Transcript'
import { VideoPlayer } from '../components/VideoPlayer'
import { useWatchTracker } from '../hooks/useWatchTracker'
import { flatItems, useCatalog, useCourse } from '../store'
import { fmtSize, store } from '../util'

function locate(course: CourseDetail, itemId: string) {
  const items = flatItems(course)
  const idx = items.findIndex((i) => i.id === itemId)
  const module = course.moduleList.find((m) => m.lessons.some((l) => l.items.some((i) => i.id === itemId)))
  const lesson = module?.lessons.find((l) => l.items.some((i) => i.id === itemId))
  const resource = course.resources.find((r) => r.id === itemId)
  return {
    item: idx >= 0 ? items[idx] : resource,
    prev: idx > 0 ? items[idx - 1] : undefined,
    next: idx >= 0 ? items[idx + 1] : undefined,
    module,
    lesson,
  }
}

function Toast({ text, onDone }: { text: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3500)
    return () => clearTimeout(t)
  }, [onDone])
  return (
    <div className="toast" role="status">
      <span className="toast-check">
        <CheckIcon size={14} />
      </span>
      {text}
    </div>
  )
}

function Notes({ itemId }: { itemId: string }) {
  const [body, setBody] = useState<string | null>(null)
  const [saved, setSaved] = useState(true)
  const timer = useRef<number>()
  useEffect(() => {
    setBody(null)
    api.note(itemId).then((n) => setBody(n.body))
  }, [itemId])
  if (body === null) return <p className="muted empty">Loading…</p>
  return (
    <div className="notes">
      <textarea
        value={body}
        placeholder="Write notes for this lecture. They are saved automatically."
        onChange={(e) => {
          const v = e.target.value
          setBody(v)
          setSaved(false)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => api.saveNote(itemId, v).then(() => setSaved(true)), 600)
        }}
      />
      <span className="muted small">{saved ? 'Saved' : 'Saving…'}</span>
    </div>
  )
}

function UpNext({ next, onGo, onCancel }: { next: Item; onGo: () => void; onCancel: () => void }) {
  const [n, setN] = useState(5)
  useEffect(() => {
    if (n <= 0) {
      onGo()
      return
    }
    const t = setTimeout(() => setN(n - 1), 1000)
    return () => clearTimeout(t)
  }, [n, onGo])
  return (
    <div className="upnext">
      <p className="small">Up next in {n}s</p>
      <h3>{next.title}</h3>
      <div className="upnext-btns">
        <button className="btn btn-primary" onClick={onGo}>
          Play now
        </button>
        <button className="btn btn-dark" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  )
}

function useLectureShell() {
  const [collapsed, setCollapsed] = useState<boolean>(store.get('navCollapsed', false))
  const [drawer, setDrawer] = useState(false)
  return {
    collapsed,
    setCollapsed: (c: boolean) => {
      setCollapsed(c)
      store.set('navCollapsed', c)
    },
    drawer,
    setDrawer,
  }
}

function Crumbs({ course, moduleIndex, title }: { course: CourseDetail; moduleIndex?: number; title: string }) {
  return (
    <p className="crumbs">
      <Link to={`/learn/${course.id}/home`}>{course.title}</Link>
      {moduleIndex && (
        <>
          {' › '}
          <Link to={`/learn/${course.id}/home/module/${moduleIndex}`}>Module {moduleIndex}</Link>
        </>
      )}
      {' › '}
      <span>{title}</span>
    </p>
  )
}

function BottomNav({ course, prev, next, completed, onToggle }: { course: CourseDetail; prev?: Item; next?: Item; completed: boolean; onToggle: () => void }) {
  const nav = useNavigate()
  return (
    <div className="lecture-actions">
      <button className={'btn ' + (completed ? 'btn-done' : 'btn-outline')} onClick={onToggle}>
        {completed ? (
          <>
            <CheckIcon size={16} /> Completed
          </>
        ) : (
          'Mark as completed'
        )}
      </button>
      <span className="spacer" />
      {prev && (
        <button className="btn btn-ghost" onClick={() => nav(itemPath(course.id, prev))}>
          <ChevronLeft size={16} /> Previous
        </button>
      )}
      {next ? (
        <button className="btn btn-primary" onClick={() => nav(itemPath(course.id, next))}>
          Go to next item →
        </button>
      ) : (
        <button className="btn btn-primary" onClick={() => nav(`/learn/${course.id}/home`)}>
          Back to course home
        </button>
      )}
    </div>
  )
}

export function Lecture() {
  const { courseId, itemId } = useParams()
  const { course, missing, patchItem } = useCourse(courseId)
  const { refreshCatalog } = useCatalog()
  const shell = useLectureShell()
  const nav = useNavigate()
  const [video, setVideo] = useState<HTMLVideoElement | null>(null)
  const [tab, setTab] = useState<'transcript' | 'notes' | 'downloads'>(store.get('lectureTab', 'transcript'))
  const [toast, setToast] = useState<string | null>(null)
  const [ended, setEnded] = useState(false)
  const [autoplay, setAutoplay] = useState<boolean>(store.get('autoplay', true))
  const [startAt, setStartAt] = useState<number | null>(null)
  const wasCompleted = useRef(false)

  const loc = course && itemId ? locate(course, itemId) : undefined
  const item = loc?.item

  // fetch resume position each time the lecture changes
  useEffect(() => {
    if (!itemId) return
    setStartAt(null)
    setEnded(false)
    shell.setDrawer(false)
    api
      .progress(itemId)
      .then((p) => {
        wasCompleted.current = p.completed
        setStartAt(p.completed ? 0 : p.position)
      })
      .catch(() => setStartAt(0))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId])

  const onServer = useCallback(
    (p: ServerProgress) => {
      if (!courseId) return
      const fraction = p.duration ? Math.min(1, p.watched / p.duration) : 0
      patchItem(courseId, p.itemId, { completed: p.completed, fraction, position: p.position, updatedAt: Date.now() / 1000 })
      if (p.itemId === itemId && p.completed && !wasCompleted.current) {
        wasCompleted.current = true
        setToast('Nice work! This lecture is now complete.')
        refreshCatalog()
      }
    },
    [courseId, itemId, patchItem, refreshCatalog],
  )
  useWatchTracker(video, itemId ?? '', onServer)

  const goNext = useCallback(() => {
    if (course && loc?.next) nav(itemPath(course.id, loc.next))
  }, [course, loc?.next, nav])

  if (missing) return <div className="wrap page-pad">This course could not be found.</div>
  if (!course || !itemId) return <div className="page-loading">Loading…</div>
  if (!item) return <div className="wrap page-pad">This lecture could not be found.</div>

  const toggleComplete = async () => {
    const p = await api.setCompleted(item.id, !item.progress.completed)
    wasCompleted.current = p.completed
    patchItem(course.id, item.id, { completed: p.completed, fraction: p.completed ? item.progress.fraction : 0, updatedAt: Date.now() / 1000 })
    refreshCatalog()
  }

  return (
    <div className={'lecture-layout' + (shell.collapsed ? ' nav-collapsed' : '') + (shell.drawer ? ' drawer-open' : '')}>
      <div className="drawer-scrim" onClick={() => shell.setDrawer(false)} />
      <LectureNav course={course} currentId={item.id} collapsed={shell.collapsed && !shell.drawer} onCollapse={shell.setCollapsed} />
      <main className="lecture-main">
        <div className="lecture-top">
          <button className="icon-btn drawer-btn" onClick={() => shell.setDrawer(true)} aria-label="Course menu">
            <MenuIcon />
          </button>
          <Crumbs course={course} moduleIndex={loc?.module?.index} title={item.title} />
        </div>

        {item.type === 'video' ? (
          startAt === null ? (
            <div className="player player-loading" />
          ) : (
            <VideoPlayer
              key={item.id}
              src={item.url}
              captions={item.captions}
              startAt={startAt}
              onVideo={setVideo}
              onEnded={() => setEnded(true)}
              overlay={
                ended && autoplay && loc?.next ? (
                  <UpNext next={loc.next} onGo={goNext} onCancel={() => setEnded(false)} />
                ) : undefined
              }
            />
          )
        ) : (
          <ReadingFrame item={item} />
        )}

        <div className="lecture-head">
          <div>
            <h1>{item.title}</h1>
            {loc?.lesson?.title && <p className="muted">{loc.lesson.title}</p>}
          </div>
          {item.type === 'video' && (
            <label className="autoplay">
              <input
                type="checkbox"
                checked={autoplay}
                onChange={(e) => {
                  setAutoplay(e.target.checked)
                  store.set('autoplay', e.target.checked)
                }}
              />
              <span className="switch" /> Autoplay
            </label>
          )}
        </div>

        <BottomNav course={course} prev={loc?.prev} next={loc?.next} completed={item.progress.completed} onToggle={toggleComplete} />

        {item.type === 'video' && (
          <>
            <div className="tabs lecture-tabs" role="tablist">
              {(['transcript', 'notes', 'downloads'] as const).map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  className={tab === t ? 'on' : ''}
                  onClick={() => {
                    setTab(t)
                    store.set('lectureTab', t)
                  }}
                >
                  {t[0].toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
            <div className="tab-panel">
              {tab === 'transcript' && <Transcript src={item.captions} video={video} />}
              {tab === 'notes' && <Notes itemId={item.id} />}
              {tab === 'downloads' && <Downloads course={course} item={item} />}
            </div>
            <p className="muted small kbd-help">
              Shortcuts: <kbd>Space</kbd>/<kbd>K</kbd> play · <kbd>J</kbd>/<kbd>L</kbd> ±10s · <kbd>←</kbd>/<kbd>→</kbd> ±5s · <kbd>&lt;</kbd>/
              <kbd>&gt;</kbd> speed · <kbd>C</kbd> captions · <kbd>F</kbd> fullscreen · <kbd>M</kbd> mute
            </p>
          </>
        )}
      </main>
      {toast && <Toast text={toast} onDone={() => setToast(null)} />}
    </div>
  )
}

function Downloads({ course, item }: { course: CourseDetail; item: Item }) {
  return (
    <div className="downloads">
      <a href={item.url} download className="dl-row">
        <DownloadIcon /> <span>Lecture video ({item.ext.toUpperCase()}, {fmtSize(item.size)})</span>
      </a>
      {item.captions && (
        <a href={item.captions} download className="dl-row">
          <DownloadIcon /> <span>Subtitles (WebVTT)</span>
        </a>
      )}
      {course.resources.length > 0 && (
        <>
          <p className="small muted dl-head">Course resources</p>
          {course.resources.map((r) => (
            <a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="dl-row">
              <FileIcon /> <span>{r.title}</span> <span className="muted small">{r.ext.toUpperCase()}</span>
            </a>
          ))}
        </>
      )}
    </div>
  )
}

function ReadingFrame({ item }: { item: Item }) {
  return (
    <div className="reading">
      <iframe src={item.url} title={item.title} />
      <a href={item.url} target="_blank" rel="noreferrer" className="small reading-open">
        Open in new tab ↗
      </a>
    </div>
  )
}

/** Readings are marked complete as soon as they're opened. */
export function Supplement() {
  const { courseId, itemId } = useParams()
  const { course, patchItem } = useCourse(courseId)
  const { refreshCatalog } = useCatalog()
  const done = useRef<string | null>(null)
  useEffect(() => {
    if (!course || !itemId || done.current === itemId) return
    const it = locate(course, itemId).item
    if (!it || it.type !== 'reading') return
    done.current = itemId
    if (!it.progress.completed) {
      api.setCompleted(itemId, true).then(() => {
        patchItem(course.id, itemId, { completed: true, fraction: 1, updatedAt: Date.now() / 1000 })
        refreshCatalog()
      })
    }
  }, [course, itemId, patchItem, refreshCatalog])
  return <Lecture />
}
