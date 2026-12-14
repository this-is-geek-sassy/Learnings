import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, Catalog, CourseDetail, Item, ItemProgress } from './api'

interface Ctx {
  catalog: Catalog | null
  error: string | null
  refreshCatalog: () => Promise<void>
  courses: Record<string, CourseDetail>
  loadCourse: (id: string, force?: boolean) => Promise<CourseDetail | null>
  patchItem: (courseId: string, itemId: string, p: Partial<ItemProgress>) => void
}

const C = createContext<Ctx>(null as unknown as Ctx)

function recount(c: CourseDetail): CourseDetail {
  let total = 0
  let done = 0
  let doneVideos = 0
  const moduleList = c.moduleList.map((m) => {
    const its = m.lessons.flatMap((l) => l.items)
    const d = its.filter((i) => i.progress.completed).length
    total += its.length
    done += d
    doneVideos += its.filter((i) => i.type === 'video' && i.progress.completed).length
    return { ...m, completedItems: d }
  })
  return { ...c, moduleList, completedItems: done, completedVideos: doneVideos, progress: total ? done / total : 0 }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [courses, setCourses] = useState<Record<string, CourseDetail>>({})

  const refreshCatalog = useCallback(async () => {
    try {
      setCatalog(await api.catalog())
      setError(null)
    } catch (e) {
      setError(String(e))
    }
  }, [])

  useEffect(() => {
    refreshCatalog()
  }, [refreshCatalog])

  // Durations are probed in the background on first run: refresh until they are all in.
  useEffect(() => {
    if (!catalog?.durationsPending) return
    const t = setTimeout(refreshCatalog, 8000)
    return () => clearTimeout(t)
  }, [catalog, refreshCatalog])

  const loadCourse = useCallback(async (id: string) => {
    try {
      const c = await api.course(id)
      setCourses((cs) => ({ ...cs, [id]: c }))
      return c
    } catch {
      return null
    }
  }, [])

  const patchItem = useCallback((courseId: string, itemId: string, p: Partial<ItemProgress>) => {
    setCourses((cs) => {
      const c = cs[courseId]
      if (!c) return cs
      const patch = (i: Item) => (i.id === itemId ? { ...i, progress: { ...i.progress, ...p } } : i)
      const next: CourseDetail = {
        ...c,
        moduleList: c.moduleList.map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, items: l.items.map(patch) })) })),
        resources: c.resources.map(patch),
      }
      return { ...cs, [courseId]: recount(next) }
    })
  }, [])

  return (
    <C.Provider value={{ catalog, error, refreshCatalog, courses, loadCourse, patchItem }}>{children}</C.Provider>
  )
}

export const useCatalog = () => useContext(C)

/** Course detail with cache; refetches in the background on every mount. */
export function useCourse(id: string | undefined) {
  const ctx = useContext(C)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    if (!id) return
    setMissing(false)
    ctx.loadCourse(id).then((c) => !c && setMissing(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  return { course: id ? ctx.courses[id] : undefined, missing, patchItem: ctx.patchItem }
}

export function flatItems(c: CourseDetail): Item[] {
  return c.moduleList.flatMap((m) => m.lessons.flatMap((l) => l.items))
}

/** Last-touched unfinished item, else the next unfinished one after it, else the first unfinished. */
export function resumeItem(c: CourseDetail): Item | undefined {
  const items = flatItems(c)
  let last = -1
  let best = 0
  items.forEach((i, n) => {
    if ((i.progress.updatedAt ?? 0) > best) {
      best = i.progress.updatedAt ?? 0
      last = n
    }
  })
  if (last < 0) return items[0]
  if (!items[last].progress.completed) return items[last]
  return items.slice(last + 1).find((i) => !i.progress.completed) ?? items.find((i) => !i.progress.completed) ?? items[last]
}

export const isStarted = (c: CourseDetail) => flatItems(c).some((i) => i.progress.updatedAt)
