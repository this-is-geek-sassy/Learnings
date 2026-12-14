import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, SearchResult, itemPath } from '../api'
import { StatusIcon } from '../components/Bits'
import { CourseCard } from '../components/CourseCard'
import { ReadingIcon, VideoIcon } from '../components/Icons'
import { useCatalog } from '../store'
import { fmtLong, fmtMinutes } from '../util'

export function Browse() {
  const { providerId } = useParams()
  const { catalog } = useCatalog()
  const [filter, setFilter] = useState<string | null>(null)
  useEffect(() => setFilter(null), [providerId])
  if (!catalog) return <div className="page-loading">Loading…</div>
  const p = catalog.providers.find((x) => x.id === providerId)
  if (!p) return <div className="wrap page-pad">Unknown provider.</div>

  const specs = Array.from(new Set(p.courses.map((c) => c.specialization ?? 'Other courses')))
  const shown = p.courses.filter((c) => !filter || (c.specialization ?? 'Other courses') === filter)
  const groups = specs
    .map((s) => ({ s, cs: shown.filter((c) => (c.specialization ?? 'Other courses') === s) }))
    .filter((g) => g.cs.length)

  return (
    <div>
      <section className="browse-hero">
        <div className="wrap">
          <p className="crumbs">
            <Link to="/">Home</Link> › Browse
          </p>
          <h1>{p.name}</h1>
          <p>
            {p.courses.length} courses · {p.courses.reduce((s, c) => s + c.videos, 0)} videos ·{' '}
            {fmtLong(p.courses.reduce((s, c) => s + c.totalSeconds, 0))} of learning
          </p>
        </div>
      </section>
      <div className="wrap page-pad">
        {specs.length > 1 && (
          <div className="chips">
            <button className={!filter ? 'chip on' : 'chip'} onClick={() => setFilter(null)}>
              All
            </button>
            {specs.map((s) => (
              <button key={s} className={filter === s ? 'chip on' : 'chip'} onClick={() => setFilter(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        {groups.map((g) => (
          <section key={g.s} className="browse-row">
            {specs.length > 1 && <h2 className="section-title">{g.s}</h2>}
            <div className="grid">
              {g.cs.map((c) => (
                <CourseCard key={c.id} c={c} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

export function Search() {
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const [res, setRes] = useState<SearchResult | null>(null)
  useEffect(() => {
    setRes(null)
    api.search(q).then(setRes)
  }, [q])
  return (
    <div className="wrap page-pad">
      <h1 className="page-title">Results for “{q}”</h1>
      {!res ? (
        <p className="muted">Searching…</p>
      ) : (
        <>
          {res.courses.length > 0 && (
            <section className="browse-row">
              <h2 className="section-title">Courses</h2>
              <div className="grid">
                {res.courses.map((c) => (
                  <CourseCard key={c.id} c={c} />
                ))}
              </div>
            </section>
          )}
          <section className="browse-row">
            <h2 className="section-title">Lectures {res.items.length ? `(${res.items.length})` : ''}</h2>
            {res.items.length ? (
              <div className="card result-list">
                {res.items.map((i) => (
                  <Link key={i.id} to={itemPath(i.courseId, i)} className="result">
                    {i.type === 'video' ? <VideoIcon /> : <ReadingIcon />}
                    <div>
                      <span className="strong">{i.title}</span>
                      <span className="muted small">
                        {i.courseTitle} · {i.type === 'video' ? 'Video' : 'Reading'}
                        {i.duration ? ` • ${fmtMinutes(i.duration)}` : ''}
                      </span>
                    </div>
                    <StatusIcon completed={i.completed} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="muted">No lectures match.</p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
