// Optical sizes differ even when the controls share a 16pt hit area.
const shapes = {
  search: (
    <>
      <circle cx="6.9" cy="6.9" r="5.1" strokeWidth="1.2" />
      <path d="m10.7 10.7 3.5 3.5" strokeWidth="1.7" />
    </>
  ),
  version: <path d="M2.1 8h11.6M9.2 3.6 13.6 8l-4.4 4.4" strokeWidth="1.7" />,
  unknown: (
    <>
      <circle cx="8" cy="8" r="7.45" strokeWidth="1.35" />
      <path d="M6.15 5.65C6.8 4 10 4 10 5.86 10 7.42 8 7.07 8 9" strokeWidth="1.35" />
      <circle cx="8" cy="11.1" r="0.8" fill="currentColor" stroke="none" />
    </>
  ),
  verified: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M7 0.6Q8-.4 9 .6L10.4 2H12.5Q14 2 14 3.5V5.6L15.4 7Q16.4 8 15.4 9L14 10.4V12.5Q14 14 12.5 14H10.4L9 15.4Q8 16.4 7 15.4L5.6 14H3.5Q2 14 2 12.5V10.4L.6 9Q-.4 8 .6 7L2 5.6V3.5Q2 2 3.5 2H5.6ZM5 7.8 7 10.8Q7.5 11.5 8.1 10.8L11.1 5.8Q11.5 5 10.8 4.8Q10.4 4.6 10 5.2L7.5 9.4 6 7.1Q5.6 6.5 5.1 6.9Q4.7 7.2 5 7.8Z"
    />
  ),
  cancel: (
    <>
      <circle cx="8" cy="8" r="7.4" fill="currentColor" stroke="none" />
      <path d="m5.35 5.35 5.3 5.3m0-5.3-5.3 5.3" stroke="white" strokeWidth="1.25" />
    </>
  ),
  refresh: <path d="M14.3 8.7a6 6 0 1 1-6-6h2.2M8 .6l2.8 2.6L8.2 6" />,
  settings: (
    <g strokeWidth="1">
      <path
        d="M7.2 2L8.3 2Q8.88 2 9 2.53L9.18 3.55Q9.33 4.17 9.87 3.89L10.88 3.32Q11.39 3.07 11.78 3.44L12.56 4.22Q12.97 4.63 12.68 5.09L12.08 5.94Q11.75 6.48 12.33 6.67L13.45 6.98Q13.99 7.16 14 7.7L14 8.8Q14 9.38 13.47 9.5L12.45 9.68Q11.83 9.83 12.11 10.37L12.68 11.38Q12.93 11.89 12.56 12.28L11.78 13.06Q11.37 13.47 10.91 13.18L10.06 12.58Q9.52 12.25 9.33 12.83L9.02 13.95Q8.84 14.49 8.3 14.5L7.2 14.5Q6.62 14.5 6.5 13.97L6.32 12.95Q6.17 12.33 5.63 12.61L4.62 13.18Q4.11 13.43 3.72 13.06L2.94 12.28Q2.53 11.87 2.82 11.41L3.42 10.56Q3.75 10.02 3.17 9.83L2.05 9.52Q1.51 9.34 1.5 8.8L1.5 7.7Q1.5 7.12 2.03 7L3.05 6.82Q3.67 6.67 3.39 6.13L2.82 5.12Q2.57 4.61 2.94 4.22L3.72 3.44Q4.13 3.03 4.59 3.32L5.44 3.92Q5.98 4.25 6.17 3.67L6.48 2.55Q6.66 2.01 7.2 2Z"
      />
      <circle cx="7.75" cy="8.25" r="2.02" />
    </g>
  ),
  power: <path d="M5.05 4.25a5.7 5.7 0 1 0 7.1 0M8.6 2.5V8" />,
  releases: <path d="M2.5 8.3a5.65 5.65 0 1 1 .9 2.6M1.2 7l1.35 1.6L4 7M8.2 5v3.4l1.95 2.1" />,
  network: (
    <>
      <rect x="1.25" y="7.35" width="3.3" height="6.25" rx="0.85" />
      <rect x="6.6" y="5.3" width="3.3" height="8.3" rx="0.85" />
      <rect x="12" y="3" width="3.3" height="10.6" rx="0.85" />
    </>
  ),
  window: (
    <>
      <rect x="2.15" y="3.1" width="13" height="9.8" rx="1.8" />
      <path d="M4 5h.1M5.8 5h.1M7.6 5h.1" />
    </>
  ),
  terminal: (
    <>
      <rect x="1" y="2.7" width="14" height="10.6" rx="1.4" />
      <path d="m3.5 5 2 1.3-2 1.4M6.5 8h2.2" />
    </>
  ),
  sort: <path d="M4.6 12.2V2m-3 3L4.6 2l3 3M11.6 2v10.2m-3-3 3 3 3-3" />,
  sparkle: (
    <path
      fill="currentColor"
      stroke="none"
      d="M10 5q.6 4.8 5.4 5.4-4.8.6-5.4 5.5-.6-4.9-5.4-5.5Q9.4 9.8 10 5ZM4 2q.4 3 3.1 3.4Q4.4 5.8 4 9 3.6 5.8.7 5.4 3.6 5 4 2ZM8.5 0q.4 1.9 2 2.1-1.6.3-2 2-.3-1.7-2-2Q8.2 2 8.5 0Z"
    />
  ),
};

export function PopoverGlyph({ name, size }: { name: keyof typeof shapes; size: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "terminal" ? 0.95 : 1.15}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name]}
    </svg>
  );
}

/** AppKit's small indeterminate spinner: twelve fading spokes. */
export function Spinner({ label }: { label?: string }) {
  return (
    <span className="pd-spinner" role={label ? "progressbar" : undefined} aria-label={label} aria-hidden={!label}>
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} style={{ transform: `rotate(${i * 30}deg)`, animationDelay: `${(i - 12) / 12}s` }} />
      ))}
    </span>
  );
}
