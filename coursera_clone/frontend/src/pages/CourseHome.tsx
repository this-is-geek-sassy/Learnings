import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, CourseDetail, Item, itemPath, Module } from '../api'
import { ProgressBar, ProgressRing, StatusIcon } from '../components/Bits'
import { ClockIcon, DownloadIcon, FileIcon, ReadingIcon, VideoIcon } from '../components/Icons'
import { CourseNav } from '../components/Sidebars'
import { isStarted, resumeItem, useCatalog, useCourse } from '../store'
import { fmtLong, fmtMinutes, fmtSize } from '../util'

type View = 'overview' | 'module' | 'resources' | 'info'

function ItemRow({ course, item, highlight }: { course: CourseDetail; item: Item; highlight: boolean }) {
  const p = item.progress
  return (
    <Link to={itemPath(course.id, item)} className={'item-row' + (highlight ? ' next' : '')}>
      <span className="ir-icon">{item.type === 'video' ? <VideoIcon /> : <ReadingIcon />}</span>
      <div className="ir-main">
        <span className="ir-title">{item.title}</span>
        <span className="ir-meta">
          {item.type === 'video' ? 'Video' : 'Reading'}
          {item.duration ? ` • ${fmtMinutes(item.duration)}` : ''}
          {!p.completed && p.fraction > 0.02 && ` • ${Math.round(p.fraction * 100)}% watched`}
        </span>
      </div>
      {highlight && !p.completed ? (
        <span className="btn btn-primary btn-sm">{p.fraction > 0 ? 'Resume' : 'Start'}</span>
      ) : (
        <StatusIcon completed={p.completed} fraction={p.fraction} />
      )}
    </Link>
  )
}

function leftSummary(m: Module) {
  const its = m.lessons.flatMap((l) => l.items)
  const vids = its.filter((i) => i.type === 'video' && !i.progress.completed)
  const reads = its.filter((i) => i.type === 'reading' && !i.progress.completed)
  const secs = vids.reduce((s, i) => s + (i.duration ?? 0) * (1 - i.progress.fraction), 0)
  const parts = []
  if (vids.length) parts.push(`${secs ? fmtLong(secs) : vids.length + ' videos'} of videos left`)
  if (reads.length) parts.push(`${reads.length} reading${reads.length > 1 ? 's' : ''} left`)
  return parts.length ? parts : ['All items completed']
}

function ModuleView({ course, m, resumeId }: { course: CourseDetail; m: Module; resumeId: string | null }) {
  const nav = useNavigate()
  const next = course.moduleList[m.index] // index is 1-based
  return (
    <>
      <p className="crumbs">
        <Link to={`/learn/${course.id}/home`}>{course.title}</Link> › Module {m.index}
      </p>
      <h1 className="module-title">{m.title}</h1>
      <div className="module-meta">
        <ClockIcon />
        {leftSummary(m).map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      <ProgressBar value={m.items ? m.completedItems / m.items : 0} thin />
      {m.lessons.map((l) => (
        <section key={l.id} className="lesson">
          <h2 className="lesson-title">{l.title || 'Lectures'}</h2>
          <p className="muted small lesson-sub">
            {l.items.filter((i) => i.type === 'video').length} videos
            {l.items.some((i) => i.type === 'reading') && ` · ${l.items.filter((i) => i.type === 'reading').length} readings`}
          </p>
          <div className="card item-list">
            {l.items.map((i) => (
              <ItemRow key={i.id} course={course} item={i} highlight={i.id === resumeId} />
            ))}
          </div>
        </section>
      ))}
      {next && (
        <div className="module-next">
          <button className="btn btn-outline" onClick={() => nav(`/learn/${course.id}/home/module/${next.index}`)}>
            Next module: {next.title} →
          </button>
        </div>
      )}
    </>
  )
}

function Overview({ course }: { course: CourseDetail }) {
  const nav = useNavigate()
  const resume = resumeItem(course)
  const started = isStarted(course)
  return (
    <>
      <div className="welcome card">
        <div>
          <p className="muted small">{course.specialization ?? course.providerName}</p>
          <h1>{started ? `Welcome back to ${course.title}` : `Welcome to ${course.title}`}</h1>
          {resume && (
            <p className="muted">
              {course.progress >= 1 ? 'You have completed this course 🎉' : started ? 'Pick up where you left off:' : 'Start with:'}{' '}
              <span className="strong">{resume.title}</span>
            </p>
          )}
        </div>
        {resume && (
          <button className="btn btn-primary btn-lg" onClick={() => nav(itemPath(course.id, resume))}>
            {course.progress >= 1 ? 'Review' : started ? 'Resume' : 'Start course'}
          </button>
        )}
      </div>

      <h2 className="section-title">Course Material</h2>
      <div className="module-cards">
        {course.moduleList.map((m) => {
          const done = m.items > 0 && m.completedItems === m.items
          return (
            <Link key={m.id} to={`/learn/${course.id}/home/module/${m.index}`} className="card module-card">
              <div className="mc-top">
                <span className="mc-num">Module {m.index}</span>
                {done ? <StatusIcon completed /> : <span className="muted small">{m.completedItems}/{m.items}</span>}
              </div>
              <h3>{m.title}</h3>
              <p className="muted small">
                {m.lessons.flatMap((l) => l.items).filter((i) => i.type === 'video').length} videos
                {m.totalSeconds ? ` · ${fmtLong(m.totalSeconds)}` : ''}
              </p>
              <ProgressBar value={m.items ? m.completedItems / m.items : 0} thin />
            </Link>
          )
        })}
      </div>
    </>
  )
}

function Resources({ course }: { course: CourseDetail }) {
  return (
    <>
      <h1 className="module-title">Resources</h1>
      <p className="muted">Notes, slides and other files that come with this course.</p>
      <div className="card item-list">
        {course.resources.map((r) => (
          <div key={r.id} className="item-row">
            <span className="ir-icon">
              <FileIcon />
            </span>
            <Link to={itemPath(course.id, r)} className="ir-main">
              <span className="ir-title">{r.title}</span>
              <span className="ir-meta">
                {r.ext.toUpperCase()} · {fmtSize(r.size)}
              </span>
            </Link>
            <a href={r.url} download className="icon-btn" title="Download">
              <DownloadIcon />
            </a>
          </div>
        ))}
      </div>
    </>
  )
}

function Info({ course }: { course: CourseDetail }) {
  const { refreshCatalog } = useCatalog()
  const { loadCourse } = useCatalog()
  return (
    <>
      <h1 className="module-title">Course Info</h1>
      <div className="card info-card">
        <dl>
          <dt>Offered by</dt>
          <dd>{course.partner}</dd>
          {course.specialization && (
            <>
              <dt>Part of</dt>
              <dd>{course.specialization}</dd>
            </>
          )}
          <dt>Library</dt>
          <dd>{course.providerName}</dd>
          <dt>Content</dt>
          <dd>
            {course.modules} modules · {course.videos} videos{course.readings ? ` · ${course.readings} readings` : ''}
          </dd>
          <dt>Total video time</dt>
          <dd>{fmtLong(course.totalSeconds)}</dd>
        </dl>
      </div>
      <button
        className="btn btn-ghost danger"
        onClick={async () => {
          if (!confirm(`Reset all progress for “${course.title}”? This clears ticks and resume positions.`)) return
          await api.resetCourse(course.id)
          await Promise.all([loadCourse(course.id), refreshCatalog()])
        }}
      >
        Reset course progress
      </button>
    </>
  )
}

export function CourseHome({ view }: { view: View }) {
  const { courseId, moduleIndex } = useParams()
  const { course, missing } = useCourse(courseId)
  const nav = useNavigate()
  if (missing) return <div className="wrap page-pad">This course could not be found. The library may have been rescanned.</div>
  if (!course) return <div className="page-loading">Loading course…</div>

  const m = view === 'module' ? course.moduleList[Number(moduleIndex) - 1] : undefined
  const resume = resumeItem(course)

  return (
    <div className="course-layout">
      <CourseNav course={course} activeModule={m?.id} />
      <main className="course-main">
        {view === 'overview' && <Overview course={course} />}
        {view === 'module' && (m ? <ModuleView course={course} m={m} resumeId={resume?.id ?? null} /> : <p>Module not found.</p>)}
        {view === 'resources' && <Resources course={course} />}
        {view === 'info' && <Info course={course} />}
      </main>
      <aside className="course-rail">
        <div className="card rail-card">
          <h3>Course progress</h3>
          <ProgressRing value={course.progress} />
          <p className="small">
            <b>{course.completedItems}</b> of {course.items} items completed
          </p>
          {resume && course.progress < 1 && (
            <>
              <p className="small muted rail-next">Up next</p>
              <p className="small strong">{resume.title}</p>
              <button className="btn btn-primary btn-block" onClick={() => nav(itemPath(course.id, resume))}>
                {isStarted(course) ? 'Resume' : 'Start'}
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
