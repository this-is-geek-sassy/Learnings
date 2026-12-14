type P = { size?: number; className?: string }

const svg = (size: number, className: string | undefined, children: React.ReactNode, vb = '0 0 24 24') => (
  <svg width={size} height={size} viewBox={vb} fill="none" className={className} aria-hidden="true">
    {children}
  </svg>
)

export const PlayIcon = ({ size = 20, className }: P) =>
  svg(size, className, <path d="M8 5.5v13l10.5-6.5L8 5.5z" fill="currentColor" />)
export const PauseIcon = ({ size = 20, className }: P) =>
  svg(size, className, <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />)
export const VideoIcon = ({ size = 20, className }: P) =>
  svg(
    size,
    className,
    <>
      <rect x="2.75" y="5.75" width="18.5" height="12.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 9.2v5.6l4.6-2.8L10 9.2z" fill="currentColor" />
    </>,
  )
export const ReadingIcon = ({ size = 20, className }: P) =>
  svg(
    size,
    className,
    <>
      <path d="M6 3.75h8.5L18.25 7.5v12.75H6V3.75z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 11h6M9 14h6M9 17h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>,
  )
export const CheckIcon = ({ size = 16, className }: P) =>
  svg(size, className, <path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />)
export const ChevronDown = ({ size = 16, className }: P) =>
  svg(size, className, <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />)
export const ChevronRight = ({ size = 16, className }: P) =>
  svg(size, className, <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />)
export const ChevronLeft = ({ size = 16, className }: P) =>
  svg(size, className, <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />)
export const SearchIcon = ({ size = 18, className }: P) =>
  svg(
    size,
    className,
    <>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>,
  )
export const MenuIcon = ({ size = 20, className }: P) =>
  svg(size, className, <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />)
export const CloseIcon = ({ size = 20, className }: P) =>
  svg(size, className, <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />)
export const Back10 = ({ size = 22, className }: P) =>
  svg(
    size,
    className,
    <>
      <path d="M12 5a7 7 0 1 1-6.6 4.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 2.5v5L8.5 5 12 2.5z" fill="currentColor" />
      <text x="12" y="15.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="currentColor" fontFamily="sans-serif">10</text>
    </>,
  )
export const Fwd10 = ({ size = 22, className }: P) =>
  svg(
    size,
    className,
    <>
      <path d="M12 5a7 7 0 1 0 6.6 4.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 2.5v5L15.5 5 12 2.5z" fill="currentColor" />
      <text x="12" y="15.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="currentColor" fontFamily="sans-serif">10</text>
    </>,
  )
export const VolumeIcon = ({ size = 22, className, muted }: P & { muted?: boolean }) =>
  svg(
    size,
    className,
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5z" fill="currentColor" />
      {muted ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M15.5 8.8a4.5 4.5 0 0 1 0 6.4M18 6.5a8 8 0 0 1 0 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </>,
  )
export const CCIcon = ({ size = 22, className }: P) =>
  svg(
    size,
    className,
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <text x="12" y="15" textAnchor="middle" fontSize="7" fontWeight="700" fill="currentColor" fontFamily="sans-serif">CC</text>
    </>,
  )
export const FullscreenIcon = ({ size = 22, className }: P) =>
  svg(size, className, <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />)
export const DownloadIcon = ({ size = 18, className }: P) =>
  svg(size, className, <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />)
export const FileIcon = ({ size = 18, className }: P) =>
  svg(size, className, <path d="M6 3.75h8.5L18.25 7.5v12.75H6V3.75z M14 3.75V8h4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />)
export const ClockIcon = ({ size = 16, className }: P) =>
  svg(
    size,
    className,
    <>
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>,
  )
export const BookIcon = ({ size = 18, className }: P) =>
  svg(size, className, <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H19v14H5.5A1.5 1.5 0 0 0 4 19.5v-14zM4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />)
export const InfoIcon = ({ size = 18, className }: P) =>
  svg(
    size,
    className,
    <>
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 11v5.5M12 7.6v.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>,
  )
export const NoteIcon = ({ size = 18, className }: P) =>
  svg(size, className, <path d="M5 4h14v11l-5 5H5V4zm9 16v-5h5M8.5 8.5h7M8.5 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />)
