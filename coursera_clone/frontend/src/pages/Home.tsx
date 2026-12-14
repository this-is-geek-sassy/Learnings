import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CourseCard, LearningRow } from '../components/CourseCard'
import { useCatalog } from '../store'
import { fmtLong } from '../util'

export function Banner() {
  const { catalog, error } = useCatalog()
  if (error) return <div className="banner warn">Could not reach the Lecturo server ({error}). Is it running?</div>
  if (!catalog) return null
  const off = catalog.providers.filter((p) => !p.mounted)
  if (!off.length) return null
  return (
    <div className="banner warn">
      {catalog.mounted ? 'Some course folders are' : 'Your course drive is'} not available: {off.map((p) => p.name).join(', ')}. Plug in /
      mount the drive, then use <b>Rescan library</b> at the bottom of the home page.
    </div>
  )
}

export function Home() {
  const { catalog, refreshCatalog } = useCatalog()
  const [tab, setTab] = useState<'progress' | 'completed'>('progress')
  const [scanning, setScanning] = useState(false)
  if (!catalog) return <div className="page-loading">Loading your courses…</div>

  const all = catalog.providers.flatMap((p) => p.courses)
  const started = all.filter((c) => c.started && c.progress < 1).sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))
  const completed = all.filter((c) => c.progress >= 1)
  const itemsDone = all.reduce((s, c) => s + c.completedItems, 0)
  const list = tab === 'progress' ? started : completed

  return (
    <div className="home">
      <section className="home-hero">
        <div className="wrap">
          <h1>Welcome back</h1>
          <p className="muted">
            {all.length} courses in your library · {itemsDone} items completed
            {catalog.durationsPending > 0 && ` · indexing ${catalog.durationsPending} videos…`}
          </p>
        </div>
      </section>

      <div className="wrap">
        <section className="my-learning">
          <h2 className="section-title">My Learning</h2>
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'progress'} className={tab === 'progress' ? 'on' : ''} onClick={() => setTab('progress')}>
              In Progress <span className="count">{started.length}</span>
            </button>
            <button role="tab" aria-selected={tab === 'completed'} className={tab === 'completed' ? 'on' : ''} onClick={() => setTab('completed')}>
              Completed <span className="count">{completed.length}</span>
            </button>
          </div>
          {list.length ? (
            <div className="learning-list">
              {list.map((c) => (
                <LearningRow key={c.id} c={c} />
              ))}
            </div>
          ) : (
            <div className="empty-card">
              {tab === 'progress' ? (
                <>
                  <h3>Nothing in progress yet</h3>
                  <p className="muted">Pick a course below and start the first lecture. It will show up here with your progress.</p>
                </>
              ) : (
                <>
                  <h3>No completed courses yet</h3>
                  <p className="muted">A course is completed when every lecture in it is ticked.</p>
                </>
              )}
            </div>
          )}
        </section>

        {catalog.providers
          .filter((p) => p.courses.length)
          .map((p) => (
            <section key={p.id} className="browse-row">
              <div className="row-head">
                <div>
                  <h2 className="section-title">{p.name}</h2>
                  <p className="muted small">
                    {p.courses.length} courses · {fmtLong(p.courses.reduce((s, c) => s + c.totalSeconds, 0))} of video
                  </p>
                </div>
                <Link to={`/browse/${p.id}`} className="link-strong">
                  Show all
                </Link>
              </div>
              <div className="grid">
                {p.courses.slice(0, 8).map((c) => (
                  <CourseCard key={c.id} c={c} />
                ))}
              </div>
            </section>
          ))}

        <footer className="home-foot">
          <button
            className="btn btn-ghost"
            disabled={scanning}
            onClick={async () => {
              setScanning(true)
              await fetch('/api/rescan', { method: 'POST' })
              await refreshCatalog()
              setScanning(false)
            }}
          >
            {scanning ? 'Rescanning…' : 'Rescan library'}
          </button>
          <span className="muted small">Lectures are marked complete after {Math.round(catalog.completeFraction * 100)}% of the video has been watched.</span>
        </footer>
      </div>
    </div>
  )
}
