import { useEffect, useState } from 'react';
import Icon from './Icons.jsx';

export default function CopyButton({ value, label = 'Copy' }) {
  const [state, setState] = useState('idle');

  useEffect(() => {
    if (state === 'idle') return undefined;
    const timer = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState('done');
    } catch {
      setState('failed'); // the browser refused, for example on an http page
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-10 items-center gap-2 rounded border border-field/60 bg-card px-3.5 text-sm font-medium text-ink transition-colors hover:border-field hover:bg-mist"
    >
      <Icon name={state === 'done' ? 'valid' : 'copy'} />
      <span aria-live="polite">
        {state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy' : label}
      </span>
    </button>
  );
}
