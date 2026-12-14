import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { CourseDetail, Item, itemPath } from '../api'
import { fmtMinutes } from '../util'
import { StatusIcon } from './Bits'
import { BookIcon, CheckIcon, ChevronDown, ChevronLeft, ChevronRight, FileIcon, InfoIcon, ReadingIcon, VideoIcon } from './Icons'

/** Left nav on the course home ("Course Material" + modules). */
export function CourseNav({ course, activeModule }: { course: CourseDetail; activeModule?: string }) {
  const [open, setOpen] = useState(true)
  return (
    <aside className="course-nav">
      <div className="cn-head">
        <p className="muted small">{course.partner}</p>
        <h2>{course.title}</h2>
      </div>
      <nav>
        <button className="cn-section" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <BookIcon />
          <span>Course Material</span>
          <ChevronDown size={16} className={'chev' + (open ? '' : ' closed')} />
        </button>
        {open && (
          <ul className="cn-modules">
            {course.moduleList.map((m) => {
              const done = m.items > 0 && m.completedItems === m.items
              return (
                <li key={m.id}>
                  <NavLink
                    to={`/learn/${course.id}/home/module/${m.index}`}
                    className={() => 'cn-module' + (activeModule === m.id ? ' active' : '')}
                  >
                    <span>Module {m.index}</span>
                    {done && (
                      <span className="mini-check" title="Module completed">
                        <CheckIcon size={11} />
                      </span>
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        )}
        {course.resources.length > 0 && (
          <NavLink to={`/learn/${course.id}/resources`} className="cn-section link">
            <FileIcon />
            <span>Resources</span>
          </NavLink>
        )}
        <NavLink to={`/learn/${course.id}/info`} className="cn-section link">
          <InfoIcon />
          <span>Course Info</span>
        </NavLink>
      </nav>
    </aside>
  )
}

function ItemLine({ courseId, item, active }: { courseId: string; item: Item; active: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest' })
  }, [active])
  return (
    <Link ref={ref} to={itemPath(courseId, item)} className={'ln-item' + (active ? ' active' : '')}>
      <StatusIcon completed={item.progress.completed} fraction={item.progress.fraction} size={20} />
      <div>
        <span className="ln-title">{item.title}</span>
        <span className="ln-meta">
          {item.type === 'video' ? <VideoIcon size={14} /> : <ReadingIcon size={14} />}
          {item.type === 'video' ? 'Video' : 'Reading'}
          {item.duration ? ` • ${fmtMinutes(item.duration)}` : ''}
        </span>
      </div>
    </Link>
  )
}

/** Left nav while watching: modules as an accordion, current one expanded. */
export function LectureNav({
  course,
  currentId,
  collapsed,
  onCollapse,
}: {
  course: CourseDetail
  currentId: string
  collapsed: boolean
  onCollapse: (c: boolean) => void
}) {
  const current = course.moduleList.find((m) => m.lessons.some((l) => l.items.some((i) => i.id === currentId)))
  const [openId, setOpenId] = useState<string | undefined>(current?.id)
  useEffect(() => setOpenId(current?.id), [current?.id])

  if (collapsed) {
    return (
      <aside className="lecture-nav collapsed">
        <button className="ln-toggle" onClick={() => onCollapse(false)} aria-label="Show menu" title="Show menu">
          <ChevronRight />
        </button>
      </aside>
    )
  }

  return (
    <aside className="lecture-nav">
      <div className="ln-top">
        <Link to={`/learn/${course.id}/home`} className="ln-course">
          {course.title}
        </Link>
        <button className="ln-toggle" onClick={() => onCollapse(true)} aria-label="Hide menu" title="Hide menu">
          <ChevronLeft />
        </button>
      </div>
      <div className="ln-scroll">
        {course.moduleList.map((m) => {
          const open = openId === m.id
          return (
            <section key={m.id} className={'ln-module' + (open ? ' open' : '')}>
              <button className="ln-mhead" onClick={() => setOpenId(open ? undefined : m.id)} aria-expanded={open}>
                <div>
                  <span className="ln-mnum">Module {m.index}</span>
                  <span className="ln-mtitle">{m.title}</span>
                </div>
                <span className="ln-mcount">
                  {m.completedItems === m.items ? (
                    <span className="mini-check">
                      <CheckIcon size={11} />
                    </span>
                  ) : (
                    `${m.completedItems}/${m.items}`
                  )}
                </span>
                <ChevronDown size={16} className={'chev' + (open ? '' : ' closed')} />
              </button>
              {open &&
                m.lessons.map((l) => (
                  <div key={l.id} className="ln-lesson">
                    {l.title && <p className="ln-ltitle">{l.title}</p>}
                    {l.items.map((i) => (
                      <ItemLine key={i.id} courseId={course.id} item={i} active={i.id === currentId} />
                    ))}
                  </div>
                ))}
            </section>
          )
        })}
      </div>
    </aside>
  )
}
