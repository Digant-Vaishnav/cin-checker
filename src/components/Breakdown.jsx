/** Short captions for the parts whose value has no plain-English meaning. */
const CAPTIONS = {
  industry: 'Business activity',
  year: 'Year formed',
  registration: 'Given by the registrar',
  prefix: 'Given in sequence',
  serial: 'Given in sequence',
};

const TONES = {
  good: 'bg-card',
  warn: 'bg-warn-tint',
  bad: 'bg-bad-tint text-bad',
};

/** The number cut into its parts, as one ruled strip. A broken part is red. */
export default function Breakdown({ result }) {
  const { segments, errors, warnings, kind } = result;
  if (segments.length === 0) return null;

  // Exact positions of single wrong characters, so they can be underlined.
  const wrongChars = new Set(
    errors.filter((e) => e.code === 'WRONG_CHARACTER').map((e) => e.start),
  );

  return (
    <ol
      aria-label="Parts of the number"
      className={`grid gap-px border border-line bg-line ${
        kind === 'CIN'
          ? 'grid-cols-2 @md:grid-cols-3 @3xl:grid-cols-[0.95fr_1.05fr_1.05fr_1.2fr_1.35fr_1.25fr]'
          : 'max-w-md grid-cols-2'
      }`}
    >
      {segments.map((segment) => {
        const hasWarning = warnings.some((w) => w.segment === segment.key);
        const tone = !segment.ok ? 'bad' : hasWarning ? 'warn' : 'good';
        return (
          <li key={segment.key} className={`min-w-0 px-3 py-2.5 ${TONES[tone]}`}>
            <p className={`text-xs ${tone === 'bad' ? '' : 'text-soft'}`}>{segment.label}</p>
            <p className="mt-1 font-mono text-lg font-semibold break-all">
              {segment.value
                ? [...segment.value].map((char, i) => (
                    <span
                      key={i}
                      className={
                        wrongChars.has(segment.start + i)
                          ? 'underline decoration-2 underline-offset-4'
                          : ''
                      }
                    >
                      {char}
                    </span>
                  ))
                : '—'}
            </p>
            <p className="mt-0.5 text-sm">
              {!segment.ok
                ? segment.value
                  ? 'Problem here'
                  : 'Missing'
                : (CAPTIONS[segment.key] ?? segment.meaning)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
