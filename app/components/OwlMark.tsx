// Quinn's mark: a friendly owl (a nod to wisdom / "wise counsel") whose left
// eye is the letter Q. Original artwork. Decorative — callers mark it hidden
// from assistive tech. Designed to sit on Quinn's coral background.
export default function OwlMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* ear tufts */}
      <path d="M15.5 11.5 L19 5.8 L22.6 12.2 Z" fill="#fff" />
      <path d="M32.5 11.5 L29 5.8 L25.4 12.2 Z" fill="#fff" />
      {/* head / body */}
      <ellipse cx="24" cy="24.8" rx="14" ry="15.4" fill="#fff" />
      {/* eye sockets */}
      <circle cx="18.6" cy="21.8" r="6.2" fill="#f2684b" />
      <circle cx="29.4" cy="21.8" r="6.2" fill="#f2684b" />
      {/* left eye = Q */}
      <circle cx="18.6" cy="21.8" r="3" fill="none" stroke="#fff" strokeWidth="1.6" />
      <path d="M20.5 23.7 L22.3 25.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      {/* right eye */}
      <circle cx="29.4" cy="21.8" r="2.4" fill="#fff" />
      {/* beak */}
      <path d="M24 25.8 L21.7 29 L26.3 29 Z" fill="#f2684b" />
    </svg>
  );
}
