import { useId, useState } from 'react';
import { parseIdentifier } from '../utils/identifierParser.js';

const EXAMPLE = 'L17110MH1973PLC019786'; // Reliance Industries
const { segments } = parseIdentifier(EXAMPLE);

/** What to say about each part. Values and positions come from the parser. */
const ABOUT = {
  listing: {
    name: 'Listing status',
    rule: 'L is listed on a stock exchange and U is unlisted. The letter changes when a company lists or delists.',
  },
  industry: {
    name: 'Industry code',
    meaning: 'Main business when the CIN was issued',
    rule: 'Always five digits. It often stays the same after a company changes its business.',
  },
  state: {
    name: 'State or registrar code',
    rule: 'Some states have more than one code. Newer ones include DC for the Delhi-II registrar, used since February 2026.',
  },
  year: {
    name: 'Year of incorporation',
    meaning: 'The year the company was formed',
    rule: 'It stays the same even if the company moves to another state or changes its type.',
  },
  type: {
    name: 'Company type',
    rule: 'Other common codes are PTC for private, OPC for one-person and NPL for not-for-profit companies.',
  },
  registration: {
    name: 'Registration number',
    meaning: 'Given by the registrar',
    rule: 'Always six digits, so shorter numbers start with zeros.',
  },
};

const positions = ({ start, end }) =>
  end - start === 1 ? `Character ${end}` : `Characters ${start + 1}–${end}`;

/** One CIN in six parts. Point at, tap or tab to a part to see what it means. */
export default function CinAnatomy({ onTry }) {
  const [active, setActive] = useState(segments[0].key);
  const id = useId();

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div
        role="group"
        aria-label={`The six parts of ${EXAMPLE}`}
        className="flex w-full divide-x divide-line border border-line bg-card font-mono text-[1.0625rem] font-medium @md:text-2xl @2xl:w-auto @2xl:text-3xl"
      >
        {segments.map(({ key, value }) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === active}
            aria-label={`${ABOUT[key].name}: ${value}`}
            aria-describedby={`${id}-${key}`}
            onMouseEnter={() => setActive(key)}
            onFocus={() => setActive(key)}
            onClick={() => setActive(key)}
            className={`h-14 min-w-6 grow border-b-2 px-0.5 transition-colors duration-150 focus-visible:-outline-offset-2 @md:px-2 @2xl:h-16 ${
              key === active ? 'border-b-brand bg-mist text-link' : 'border-b-transparent'
            }`}
          >
            {value}
          </button>
        ))}
      </div>

      {/* All six explanations share one grid cell, so the height never jumps.
          With room, the button moves up beside the strip and this goes last. */}
      <div className="grid w-full border border-line bg-card @2xl:order-last">
        {segments.map((segment) => {
          const { name, meaning, rule } = ABOUT[segment.key];
          return (
            <div
              key={segment.key}
              id={`${id}-${segment.key}`}
              className={`col-start-1 row-start-1 px-4 py-4 transition-[opacity,visibility] duration-200 ${
                segment.key === active ? '' : 'invisible opacity-0'
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                <h3 className="font-medium">{name}</h3>
                <p className="text-soft tabular-nums">{positions(segment)}</p>
              </div>
              <p className="mt-2 font-serif text-2xl leading-snug">
                <span className="font-mono text-xl font-medium text-link">{segment.value}</span>
                <span className="text-soft"> — </span>
                {meaning ?? segment.meaning}
              </p>
              <p className="mt-1.5 max-w-2xl text-pretty text-soft">{rule}</p>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onTry(EXAMPLE)}
        className="h-10 rounded border border-field/60 bg-card px-3.5 text-sm font-medium transition-colors hover:border-field hover:bg-mist"
      >
        Try this example
      </button>
    </div>
  );
}
