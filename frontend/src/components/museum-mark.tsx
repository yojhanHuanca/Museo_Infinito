export function MuseumMark({ className = "" }: { className?: string }) {
  return <svg className={`museum-mark ${className}`} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <circle cx="24" cy="24" r="21" stroke="currentColor" strokeOpacity=".34" />
    <g className="mark-orbit" stroke="currentColor" strokeWidth="1.6">
      <path d="M7 24c0-5.3 6-9.4 11-5.2l12 10.4C35 33.4 41 29.3 41 24s-6-9.4-11-5.2L18 29.2C13 33.4 7 29.3 7 24Z" />
      <circle cx="24" cy="24" r="7.2" strokeOpacity=".34" />
    </g>
    <path className="mark-ray" d="M24 2v6M24 40v6M2 24h6m32 0h6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="24" cy="24" r="2.1" fill="currentColor" />
  </svg>;
}
