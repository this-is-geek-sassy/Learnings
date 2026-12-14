import { Link, useNavigate } from 'react-router-dom'
import { CourseSummary, itemPath } from '../api'
import { fmtLong, timeAgo } from '../util'
import { PartnerLogo, ProgressBar, Thumb } from './Bits'

/** Catalog grid card (Coursera "product card"). */
export function CourseCard({ c }: { c: CourseSummary }) {
  return (
    <Link to={`/learn/${c.id}/home`} className="card course-card">
      <Thumb src={c.thumb} title={c.title} />
      <div className="card-body">
        <div className="partner-row">
          <PartnerLogo name={c.partner} size={24} />
          <span>{c.partner}</span>
        </div>
        <h3 className="card-title">{c.title}</h3>
        {c.specialization && <p className="card-sub">{c.specialization}</p>}
        <div className="card-foot">
          {c.started ? (
            <>
              <ProgressBar value={c.progress} thin />
              <span className="muted small">{Math.round(c.progress * 100)}% complete</span>
            </>
          ) : (
            <span className="muted small">
              Course · {c.videos} videos{c.totalSeconds ? ` · ${fmtLong(c.totalSeconds)}` : ''}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

/** Wide "My Learning" row. */
export function LearningRow({ c }: { c: CourseSummary }) {
  const nav = useNavigate()
  const done = c.progress >= 1
  const resume = () => {
    if (c.resumeItemId && c.resumeItemType) nav(itemPath(c.id, { id: c.resumeItemId, type: c.resumeItemType }))
    else nav(`/learn/${c.id}/home`)
  }
  return (
    <div className="card learning-row">
      <Link to={`/learn/${c.id}/home`} className="lr-thumb">
        <Thumb src={c.thumb} title={c.title} />
      </Link>
      <div className="lr-body">
        <div className="partner-row">
          <PartnerLogo name={c.partner} size={22} />
          <span>{c.partner}</span>
        </div>
        <Link to={`/learn/${c.id}/home`} className="lr-title">
          {c.title}
        </Link>
        <p className="muted small">
          Course{c.specialization ? ` · ${c.specialization}` : ''}
          {c.lastAccessed ? ` · Last accessed ${timeAgo(c.lastAccessed)}` : ''}
        </p>
        <div className="lr-progress">
          <ProgressBar value={c.progress} />
          <span className="small">
            <b>{Math.round(c.progress * 100)}%</b> complete · {c.completedItems}/{c.items} items
          </span>
        </div>
        {!done && c.resumeItemTitle && (
          <p className="small muted lr-next">
            Next: <span className="strong">{c.resumeItemTitle}</span>
          </p>
        )}
      </div>
      <div className="lr-cta">
        <button className="btn btn-primary" onClick={resume}>
          {done ? 'Review' : 'Resume'}
        </button>
      </div>
    </div>
  )
}
