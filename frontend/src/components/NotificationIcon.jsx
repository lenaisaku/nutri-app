const PATHS = {
  goal: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>,
  over: <><path d="M12 3 2 20h20L12 3z" /><path d="M12 10v4M12 17.5v.5" /></>,
  message: <path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.5A8 8 0 1 1 21 12z" />,
  advisor: <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><path d="M16 11a3 3 0 1 0 0-6M18 20h3a5 5 0 0 0-4-4.9" /></>,
  plan: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4h6v3H9zM9 12h6M9 16h4" /></>,
  announcement: <><path d="M3 10v4h4l7 5V5L7 10H3z" /><path d="M17 9a4 4 0 0 1 0 6" /></>,
  bell: <><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2z" /><path d="M10 21h4" /></>,
}

export default function NotificationIcon({ type, size = 22 }) {
  return (
    <svg
      className={`nicon nicon--${PATHS[type] ? type : 'bell'}`}
      width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      {PATHS[type] ?? PATHS.bell}
    </svg>
  )
}