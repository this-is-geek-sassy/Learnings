import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useCatalog } from '../store'
import { ChevronDown, SearchIcon } from './Icons'

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Lecturo home">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="var(--blue)" />
        <path d="M11 8v16h11" stroke="white" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>lecturo</span>
    </Link>
  )
}

export function TopNav() {
  const { catalog } = useCatalog()
  const [params] = useSearchParams()
  const loc = useLocation()
  const [q, setQ] = useState(loc.pathname === '/search' ? params.get('q') ?? '' : '')
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  useEffect(() => setOpen(false), [loc.pathname])

  return (
    <header className="topnav">
      <div className="topnav-inner">
        <Logo />
        <div className="explore" ref={ref}>
          <button className="btn btn-explore" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            Explore <ChevronDown size={14} />
          </button>
          {open && (
            <div className="explore-menu">
              <p className="menu-head">Providers</p>
              {catalog?.providers.map((p) => (
                <Link key={p.id} to={`/browse/${p.id}`} className="menu-item">
                  <span>{p.name}</span>
                  <span className="muted small">{p.courses.length} courses</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault()
            if (q.trim()) nav(`/search?q=${encodeURIComponent(q.trim())}`)
          }}
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="What do you want to learn?"
            aria-label="Search courses and lectures"
          />
          <button type="submit" aria-label="Search">
            <SearchIcon size={16} />
          </button>
        </form>
        <nav className="topnav-links">
          <NavLink to="/" end>
            My Learning
          </NavLink>
        </nav>
        <span className="avatar" title="You">
          {(localStorage.getItem('lecturo.initial') || 'S').slice(0, 1)}
        </span>
      </div>
    </header>
  )
}
