/** Small line icons. They are decorative, so screen readers skip them. */
const PATHS = {
  valid: 'M5 12.5l4.5 4.5L19 7.5',
  warning: 'M12 8v5m0 3.5v.01M12 3.5l9.5 16.5h-19z',
  invalid: 'M7 7l10 10M17 7L7 17',
  chevron: 'M6 9l6 6 6-6',
  download: 'M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14',
  external: 'M14 5h5v5M19 5l-8 8M17 14v5H5V7h5',
  dark: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
  light:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  copy: 'M9 9h10v11H9zM5 15V4h10',
};

export default function Icon({ name, className = 'size-4' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
