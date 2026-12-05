/** Marca del museo: una espiral petroglifo que se abre, como el tiempo profundo. */
export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <circle cx="24" cy="24" r="22.5" stroke="currentColor" strokeOpacity=".35" />
    <path d="M24 24.5c0-1.4 1.1-2.4 2.4-2.2 1.9.3 2.8 2.4 2.1 4.1-1 2.5-4 3.4-6.3 2.3-3.2-1.5-4.1-5.5-2.5-8.5 2-3.9 7.1-5 10.8-2.8 4.6 2.7 5.8 8.8 3.1 13.2-3.3 5.3-10.4 6.6-15.5 3.3-6-3.9-7.4-12-3.5-17.9 4.4-6.7 13.6-8.2 20.2-3.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="38.6" cy="11.8" r="1.6" fill="currentColor" />
  </svg>;
}
