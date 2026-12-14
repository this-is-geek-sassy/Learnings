import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { TopNav } from './components/TopNav'
import { Browse, Search } from './pages/Browse'
import { CourseHome } from './pages/CourseHome'
import { Banner, Home } from './pages/Home'
import { Lecture, Supplement } from './pages/Lecture'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (!pathname.includes('/lecture/') && !pathname.includes('/supplement/')) window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <TopNav />
      <Banner />
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/browse/:providerId" element={<Browse />} />
        <Route path="/search" element={<Search />} />
        <Route path="/learn/:courseId" element={<Navigate to="home" replace />} />
        <Route path="/learn/:courseId/home" element={<CourseHome view="overview" />} />
        <Route path="/learn/:courseId/home/module/:moduleIndex" element={<CourseHome view="module" />} />
        <Route path="/learn/:courseId/resources" element={<CourseHome view="resources" />} />
        <Route path="/learn/:courseId/info" element={<CourseHome view="info" />} />
        <Route path="/learn/:courseId/lecture/:itemId" element={<Lecture />} />
        <Route path="/learn/:courseId/supplement/:itemId" element={<Supplement />} />
        <Route path="*" element={<div className="wrap page-pad">Page not found.</div>} />
      </Routes>
    </>
  )
}
