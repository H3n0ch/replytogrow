/**
 * Brand mark: two speech bubbles whose inner sides cross into an infinity loop (replies that keep going).
 * Blue on the left, green on the right, one stroke with a small gap where it crosses. Same drawing as app/icon.svg.
 */
export const LOGO_PATH =
  "M21.35 13.7C23.4 17.2 26.5 19 29 19A8 8 0 0 0 31.74 18.52L37.5 22L35.55 15.59A8 8 0 0 0 37 11A8 8 0 0 0 29 3C26.5 3 23 5 20 11C17 17 13.5 19 11 19A8 8 0 0 1 8.26 18.52L2.5 22L4.45 15.59A8 8 0 0 1 3 11A8 8 0 0 1 11 3C13.5 3 17 5 18.65 8.3";

export function Logo({ className = "h-6 w-10" }: { className?: string }) {
  // Header and footer both render this; the gradient definitions are identical, so a shared id is safe.
  const grad = "rtg-logo-gradient";
  return (
    <svg aria-hidden viewBox="0 0 40 24" className={className} fill="none">
      <defs>
        <linearGradient id={grad} x1="2" y1="0" x2="38" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0b8ef3" />
          <stop offset="1" stopColor="#2ee85c" />
        </linearGradient>
      </defs>
      <path
        d={LOGO_PATH}
        stroke={`url(#${grad})`}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
