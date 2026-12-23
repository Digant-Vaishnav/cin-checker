import { useId, useState } from 'react';
import Icon from './Icons.jsx';
import ResultDetails from './ResultDetails.jsx';

const STATUS = {
  valid: { label: 'Valid', color: 'text-good' },
  warning: { label: 'Warning', color: 'text-warn' },
  invalid: { label: 'Invalid', color: 'text-bad' },
};

/**
 * Shared with the header row in Results.jsx so the columns line up.
 * @3xl looks at the width of the results area, not of the whole screen.
 */
export const COLUMNS =
  '@3xl:grid @3xl:grid-cols-[2rem_5.25rem_12.5rem_minmax(0,1fr)_4.25rem_7rem_2.5rem_1.25rem] @3xl:gap-x-3';

/** One value. Its label shows on phones; on desktop the header row has it. */
function Field({ label, value, isLlp }) {
  return (
    <div className="flex gap-3 text-sm @3xl:block">
      <dt className="w-16 shrink-0 text-soft @3xl:sr-only">{label}</dt>
      <dd className={value ? '' : 'text-soft'}>
        {value ?? (
          <>
            <span aria-hidden="true" className="hidden @3xl:inline">
              –
            </span>
            <span className="@3xl:sr-only">
              {isLlp ? 'Not included in an LLPIN' : 'Not readable'}
            </span>
          </>
        )}
      </dd>
    </div>
  );
}

export default function ResultRow({ result, isOpen, onToggle, onApply, canApply }) {
  const panelId = useId();
  const [hasOpened, setHasOpened] = useState(isOpen);
  if (isOpen && !hasOpened) setHasOpened(true);

  const { status, details, errors, warnings, kind } = result;
  const isLlp = kind === 'LLPIN';
  const badge = STATUS[status];

  const problems = errors.length ? errors : warnings;
  const problemTone = errors.length ? 'text-bad' : 'text-warn';
  const shownText = kind === 'UNKNOWN' ? result.raw.slice(0, 60) : result.normalized;

  return (
    <li className="border-b border-line last:border-b-0">
      {/* The button at the end covers the row, so the whole row is clickable. */}
      <div
        className={`relative py-3.5 transition-colors @3xl:hover:bg-mist @3xl:px-2 ${COLUMNS} @3xl:items-baseline`}
      >
        <div className="flex items-center justify-between @3xl:contents">
          <span
            className={`inline-flex items-baseline gap-1.5 justify-self-start text-sm font-semibold ${badge.color}`}
          >
            <Icon name={status} className="size-3.5 self-center" />
            {badge.label}
          </span>
          <span className="pr-8 text-sm text-soft tabular-nums @3xl:order-first @3xl:pr-0">
            <span className="@3xl:sr-only">Line </span>
            {result.line}
          </span>
        </div>

        <div className="mt-2 min-w-0 @3xl:contents">
          <p className="font-mono text-[0.9375rem] font-medium break-all">
            {shownText}
            {kind === 'UNKNOWN' && result.raw.length > 60 && '…'}
          </p>
          {(problems.length > 0 || result.duplicateOf !== null) && (
            // On wide layouts this is a note on its own line under the row.
            <div className="mt-1 text-sm @3xl:order-last @3xl:col-[3/-2]">
              {problems.length > 0 && (
                <p className={problemTone}>
                  {problems[0].message}
                  {problems.length > 1 && (
                    <span className="font-medium"> And {problems.length - 1} more.</span>
                  )}
                </p>
              )}
              {result.duplicateOf !== null && (
                <p className="text-soft">
                  {result.duplicateOf === result.line
                    ? 'Appears twice on this line'
                    : `Duplicate of line ${result.duplicateOf}`}
                </p>
              )}
            </div>
          )}
        </div>

        {details ? (
          <dl className="mt-3 space-y-1 @3xl:contents">
            <Field label="Type" value={details.companyType} />
            <Field label="Listing" value={details.listing} isLlp={isLlp} />
            <Field label="State" value={details.state} isLlp={isLlp} />
            <Field label="Year" value={details.year} isLlp={isLlp} />
          </dl>
        ) : (
          <div className="hidden @3xl:col-span-4 @3xl:block" />
        )}

        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={hasOpened ? panelId : undefined}
          aria-label={`Details for ${shownText}, line ${result.line}`}
          onClick={onToggle}
          className="absolute inset-0 focus-visible:-outline-offset-2"
        >
          <Icon
            name="chevron"
            className={`absolute top-3.5 right-0 size-5 text-soft @3xl:right-2 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* Details are created on first opening, then slide by changing row height. */}
      {hasOpened && (
        <div
          id={panelId}
          className={`grid transition-[grid-template-rows,opacity,visibility] duration-200 ease-out ${
            isOpen
              ? 'grid-rows-[1fr] starting:grid-rows-[0fr] starting:opacity-0'
              : 'invisible grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <ResultDetails result={result} onApply={onApply} canApply={canApply} />
          </div>
        </div>
      )}
    </li>
  );
}
