import { getInsights } from '../utils/insights.js';

const COLORS = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4'];
const colorOf = (group, i) => (group.isRest ? 'bg-chart-rest' : COLORS[i]);

function ShareBar({ title, note, groups }) {
  return (
    <div className="min-w-0">
      <h3 className="text-sm">
        <span className="font-medium">{title}</span> <span className="text-soft">{note}</span>
      </h3>

      {/* The list below says the same in words, so screen readers skip the bar. */}
      <div aria-hidden="true" className="mt-2.5 flex h-2.5 gap-0.5">
        {groups.map((group, i) => (
          <div
            key={group.label}
            title={`${group.label}: ${group.count} (${group.percent}%)`}
            style={{ flexGrow: group.count }}
            className={`min-w-1 basis-0 ${colorOf(group, i)}`}
          />
        ))}
      </div>

      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {groups.map((group, i) => (
          <li key={group.label} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2 shrink-0 ${colorOf(group, i)}`} />
            {group.label}
            <span className="font-semibold tabular-nums">{group.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What the batch is made of. Hidden when there is too little to compare. */
export default function InsightsStrip({ results }) {
  const insights = getInsights(results);
  if (!insights) return null;
  const { total, types, companies, states } = insights;

  return (
    <section
      aria-label="What is in this list"
      className={`grid gap-x-10 gap-y-5 border-t border-line py-5 ${states ? '@2xl:grid-cols-2' : ''}`}
    >
      {states && (
        <ShareBar
          title="States"
          note={`${companies.toLocaleString('en-IN')} valid ${companies === 1 ? 'company' : 'companies'}, no repeats`}
          groups={states}
        />
      )}
      <ShareBar
        title="Types"
        note={`${total.toLocaleString('en-IN')} valid numbers, no repeats`}
        groups={types}
      />
    </section>
  );
}
