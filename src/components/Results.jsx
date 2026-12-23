import { useState } from 'react';
import CopyButton from './CopyButton.jsx';
import Icon from './Icons.jsx';
import SummaryBar, { FILTERS } from './SummaryBar.jsx';
import InsightsStrip from './InsightsStrip.jsx';
import ResultRow, { COLUMNS } from './ResultRow.jsx';
import { makeShareLink } from '../utils/shareLink.js';
import { downloadCsv } from '../utils/exportCsv.js';

const PAGE_SIZE = 100; // drawing thousands of rows at once would freeze a phone

export default function Results({ results, summary, onApply, canApply }) {
  const [filter, setFilter] = useState('total');
  const [limit, setLimit] = useState(PAGE_SIZE);
  // A single result opens by itself: there is nothing else to look at.
  const [open, setOpen] = useState(() => new Set(results.length === 1 ? [results[0]] : []));

  const shareLink = makeShareLink(results);

  const active = FILTERS.find((f) => f.key === filter);
  const matching = results.filter(active.test);
  const shown = matching.slice(0, limit);

  function selectFilter(key) {
    setFilter(key);
    setLimit(PAGE_SIZE);
  }

  function toggle(result) {
    const next = new Set(open);
    if (!next.delete(result)) next.add(result);
    setOpen(next);
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h2 id="results-title" className="font-serif text-3xl">
          Results
        </h2>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => downloadCsv(results)}
            className="inline-flex h-10 items-center gap-2 rounded border border-field/60 bg-card px-3.5 text-sm font-medium transition-colors hover:border-field hover:bg-mist"
          >
            <Icon name="download" /> Export CSV
          </button>
          {shareLink && <CopyButton value={shareLink} label="Copy link" />}
        </div>
      </div>

      <InsightsStrip results={results} />
      <SummaryBar summary={summary} active={filter} onSelect={selectFilter} />

      {matching.length === 0 ? (
        <div className="border-b border-line py-12 text-center">
          <p>
            No {active.label === 'LLPs' ? 'LLPs' : active.label.toLowerCase()}
            {active.key === 'valid' || active.key === 'invalid' ? ' numbers' : ''} in this list.
          </p>
          <button
            type="button"
            onClick={() => selectFilter('total')}
            className="mt-2 font-medium text-link underline underline-offset-4"
          >
            Show all
          </button>
        </div>
      ) : (
        <>
          <div
            aria-hidden="true"
            className={`sticky top-0 z-10 hidden border-b border-line bg-page py-2 text-sm text-soft @3xl:px-2 ${COLUMNS}`}
          >
            <span>Line</span>
            <span>Result</span>
            <span>Number</span>
            <span>Type</span>
            <span>Listing</span>
            <span>State</span>
            <span>Year</span>
          </div>
          <ul aria-label="Results" className="border-b border-ink">
            {shown.map((result) => (
              <ResultRow
                key={results.indexOf(result)}
                result={result}
                isOpen={open.has(result)}
                onToggle={() => toggle(result)}
                onApply={() => onApply(result)}
                canApply={canApply}
              />
            ))}
          </ul>
          {matching.length > limit && (
            <div className="flex flex-wrap items-center gap-4 pt-4 text-sm">
              <span className="text-soft">
                Showing {limit.toLocaleString('en-IN')} of {matching.length.toLocaleString('en-IN')}
              </span>
              <button
                type="button"
                onClick={() => setLimit(limit + PAGE_SIZE)}
                className="h-10 rounded border border-field/60 bg-card px-4 font-medium hover:border-field hover:bg-mist"
              >
                Show more
              </button>
            </div>
          )}
        </>
      )}

      <p className="mt-4 text-sm text-soft">
        This checks the format only. Open a valid number to look up the company before you rely on
        it.
      </p>
    </>
  );
}
