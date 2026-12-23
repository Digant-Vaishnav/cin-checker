/** A tick above three code blocks: a number, checked part by part. */
export default function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-semibold tracking-tight">
      <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="size-7 text-link">
        <rect
          x="0.75"
          y="0.75"
          width="30.5"
          height="30.5"
          rx="3.25"
          className="fill-none stroke-link"
          strokeWidth="1.5"
        />
        <path
          d="M10 12.5l4.2 4.2L22.5 8"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 23.5h2M14 23.5h5M22.5 23.5h1"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      CIN checker
    </span>
  );
}
