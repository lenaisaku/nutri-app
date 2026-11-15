export default function Logo({ light = false }) {
  return (
    <div className={`logo ${light ? 'logo--light' : ''}`}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <path d="M12 21c-4-2-7-5-7-9 0-3 2-5 5-5 1 0 2 .4 2 .4S13 7 14 7c3 0 5 2 5 5 0 4-3 7-7 9z" fill="currentColor" />
        <path d="M12 7c0-2 1-4 3-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>NutriApp</span>
    </div>
  )
}