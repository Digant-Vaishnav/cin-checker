import Icon from './Icons.jsx';
import Breakdown from './Breakdown.jsx';
import SuggestionBox from './SuggestionBox.jsx';
import LookupLinks from './LookupLinks.jsx';

function Message({ icon, tone, children }) {
  return (
    <li className={`flex gap-2 ${tone}`}>
      <Icon name={icon} className="mt-0.5 size-4" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

/** What an opened row shows. */
export default function ResultDetails({ result, onApply, canApply }) {
  const { errors, warnings, notes, suggestion, valid, normalized, line } = result;

  return (
    <div className="space-y-4 bg-mist px-4 py-5">
      <Breakdown result={result} />

      {errors.length + warnings.length + notes.length > 0 && (
        <ul className="space-y-1.5 text-sm">
          {errors.map((e, i) => (
            <Message key={`e${i}`} icon="invalid" tone="text-bad">
              {e.message}
            </Message>
          ))}
          {warnings.map((w, i) => (
            <Message key={`w${i}`} icon="warning" tone="text-warn">
              {w.message}
            </Message>
          ))}
          {notes.map((n, i) => (
            <li
              key={`n${i}`}
              className={`text-soft ${errors.length + warnings.length > 0 ? 'pl-6' : ''}`}
            >
              {n.message}
            </li>
          ))}
        </ul>
      )}

      {suggestion && (
        <SuggestionBox suggestion={suggestion} line={line} onApply={onApply} canApply={canApply} />
      )}
      {valid && <LookupLinks number={normalized} />}
    </div>
  );
}
