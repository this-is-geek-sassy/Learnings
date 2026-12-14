export interface ItemProgress {
  completed: boolean
  fraction: number
  position: number
  updatedAt: number | null
}

export interface Item {
  id: string
  type: 'video' | 'reading'
  title: string
  ext: string
  size: number
  url: string
  captions: string | null
  duration: number | null
  progress: ItemProgress
  moduleId: string
}

export interface Lesson {
  id: string
  title: string
  items: Item[]
}

export interface Module {
  id: string
  index: number
  title: string
  lessons: Lesson[]
  items: number
  completedItems: number
  totalSeconds: number
}

export interface CourseSummary {
  id: string
  title: string
  partner: string
  specialization: string | null
  provider: string
  providerName: string
  thumb: string
  modules: number
  videos: number
  readings: number
  items: number
  completedItems: number
  completedVideos: number
  totalSeconds: number
  progress: number
  lastAccessed: number | null
  resumeItemId: string | null
  resumeItemType: 'video' | 'reading' | null
  resumeItemTitle: string | null
  started: boolean
}

export interface CourseDetail extends CourseSummary {
  moduleList: Module[]
  resources: Item[]
}

export interface Provider {
  id: string
  name: string
  mounted: boolean
  courses: CourseSummary[]
}

export interface Catalog {
  providers: Provider[]
  mounted: boolean
  durationsPending: number
  completeFraction: number
}

export interface ServerProgress {
  itemId: string
  position: number
  duration: number
  ranges: [number, number][]
  watched: number
  completed: boolean
}

export interface SearchResult {
  courses: CourseSummary[]
  items: { id: string; type: 'video' | 'reading'; title: string; courseId: string; courseTitle: string; duration: number | null; completed: boolean }[]
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

export const api = {
  catalog: () => fetch('/api/catalog').then(json<Catalog>),
  course: (id: string) => fetch(`/api/courses/${id}`).then(json<CourseDetail>),
  search: (q: string) => fetch(`/api/search?q=${encodeURIComponent(q)}`).then(json<SearchResult>),
  progress: (itemId: string) => fetch(`/api/progress/${itemId}`).then(json<ServerProgress>),
  saveProgress: (itemId: string, body: { position: number; duration: number; ranges: [number, number][] }) =>
    fetch(`/api/progress/${itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    }).then(json<ServerProgress>),
  beaconProgress: (itemId: string, body: { position: number; duration: number; ranges: [number, number][] }) =>
    navigator.sendBeacon(`/api/progress/${itemId}`, new Blob([JSON.stringify(body)], { type: 'text/plain' })),
  setCompleted: (itemId: string, completed: boolean) =>
    fetch(`/api/progress/${itemId}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    }).then(json<ServerProgress>),
  note: (itemId: string) => fetch(`/api/notes/${itemId}`).then(json<{ body: string }>),
  saveNote: (itemId: string, body: string) =>
    fetch(`/api/notes/${itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    }),
  rescan: () => fetch('/api/rescan', { method: 'POST' }).then(json<{ courses: number }>),
  resetCourse: (id: string) => fetch(`/api/courses/${id}/reset`, { method: 'POST' }),
}

export function itemPath(courseId: string, item: { id: string; type: string }) {
  return `/learn/${courseId}/${item.type === 'video' ? 'lecture' : 'supplement'}/${item.id}`
}
