import CopyButton from './CopyButton.jsx';

/** A likely correction. It changes nothing until the visitor presses Apply. */
export default function SuggestionBox({ suggestion, line, onApply, canApply }) {
  return (
    <div className="border border-line bg-card p-4">
      <p className="text-sm text-soft">Did you mean this? Check it against your document first.</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span className="mr-2 font-mono text-lg font-semibold break-all">{suggestion}</span>
        <CopyButton value={suggestion} />
        <button
          type="button"
          onClick={onApply}
          disabled={!canApply}
          aria-label={`Apply ${suggestion} to line ${line}`}
          className="h-10 rounded bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
        >
          Apply
        </button>
        {!canApply && (
          <span className="text-sm text-soft">Press Check first to update the list.</span>
        )}
      </div>
    </div>
  );
}
