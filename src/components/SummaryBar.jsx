import Icon from './Icons.jsx';

/** Each filter is both a count and a button, so no number appears twice. */
export const FILTERS = [
  { key: 'total', label: 'All', test: () => true },
  {
    key: 'valid',
    label: 'Valid',
    icon: 'valid',
    color: 'text-good',
    test: (r) => r.status === 'valid',
  },
  {
    key: 'warning',
    label: 'Warnings',
    icon: 'warning',
    color: 'text-warn',
    test: (r) => r.status === 'warning',
  },
  {
    key: 'invalid',
    label: 'Invalid',
    icon: 'invalid',
    color: 'text-bad',
    test: (r) => r.status === 'invalid',
  },
  { key: 'companies', label: 'Companies', test: (r) => r.kind === 'CIN' },
  { key: 'llps', label: 'LLPs', test: (r) => r.kind === 'LLPIN' },
  { key: 'duplicates', label: 'Duplicates', test: (r) => r.duplicateOf !== null },
];

export default function SummaryBar({ summary, active, onSelect }) {
  return (
    <div
      role="group"
      aria-label="Show results"
      className="flex gap-x-5 overflow-x-auto border-t border-b border-t-ink border-b-line"
    >
      {FILTERS.map(({ key, label, icon, color }) => {
        const isActive = key === active;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(key)}
            className={`flex h-11 shrink-0 items-center gap-1.5 border-b-2 text-sm transition-colors focus-visible:-outline-offset-2 ${
              key === 'companies' ? '@3xl:ml-auto' : ''
            } ${isActive ? 'border-brand font-semibold text-ink' : 'border-transparent text-soft hover:text-ink'}`}
          >
            {icon && <Icon name={icon} className={`size-3.5 ${color}`} />}
            {label}
            <span className="text-ink tabular-nums">{summary[key].toLocaleString('en-IN')}</span>
          </button>
        );
      })}
    </div>
  );
}
