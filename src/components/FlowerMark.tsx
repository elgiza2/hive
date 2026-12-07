/**
 * HIVE brand mark — the white geometric flower from Hamza's reference:
 * four rounded petals around a dark circle with a small sparkle.
 * Pure SVG, no image file, so it stays crisp at any size.
 */
export function FlowerMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label="HIVE flower mark"
    >
      {/* four rounded petals, pinwheel arrangement */}
      <g fill="currentColor">
        <path d="M50 6c10 0 18 7 18 16v12c0 6-4 10-10 10H42c-6 0-10-4-10-10V22c0-9 8-16 18-16Z" />
        <path d="M50 56c-6 0-10 4-10 10v12c0 9 8 16 18 16s18-7 18-16V66c0-6-4-10-10-10H50Z" />
        <path d="M6 50c0-10 7-18 16-18h12c6 0 10 4 10 10v16c0 6-4 10-10 10H22c-9 0-16-8-16-18Z" />
        <path d="M56 44c0-6 4-10 10-10h12c9 0 16 8 16 18s-7 18-16 18H66c-6 0-10-4-10-10V44Z" />
      </g>
      {/* dark center circle */}
      <circle cx="50" cy="50" r="13" fill="#0e0c0a" />
      {/* sparkle */}
      <path
        d="M50 43.5 51.8 48.2 56.5 50 51.8 51.8 50 56.5 48.2 51.8 43.5 50 48.2 48.2Z"
        fill="currentColor"
      />
    </svg>
  );
}
