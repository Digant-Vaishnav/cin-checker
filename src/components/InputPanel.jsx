import { useRef, useState } from 'react';
import { readListFile } from '../utils/readListFile.js';

const secondary =
  'h-11 flex-1 rounded border border-field/60 bg-card px-3 font-medium whitespace-nowrap text-ink transition-colors hover:border-field hover:bg-mist';

export default function InputPanel({
  text,
  onChange,
  onCheck,
  onSample,
  onClear,
  isStale,
  isSample,
}) {
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const filePicker = useRef(null);
  const box = useRef(null);
  const pasted = useRef(false);

  const lines = text.split('\n').filter((line) => line.trim()).length;

  function handleChange(event) {
    const value = event.target.value;
    setError(null);
    onChange(value);
    // A paste is checked straight away; typing waits for the button.
    if (pasted.current) onCheck(value);
    pasted.current = false;
  }

  async function openFile(file) {
    if (!file) return;
    try {
      const value = await readListFile(file);
      setError(null);
      onCheck(value, { scroll: true });
    } catch (problem) {
      setError(problem.message);
    }
  }

  function submit(event) {
    event?.preventDefault();
    if (!text.trim()) {
      setError('Paste at least one number, or try the sample batch.');
      box.current.focus();
      return;
    }
    onCheck(text, { scroll: true });
  }

  return (
    <form onSubmit={submit}>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor="numbers" className="font-medium">
          Numbers, one per line
        </label>
        {text && (
          <span className="flex items-baseline gap-3 text-sm text-soft tabular-nums">
            {lines.toLocaleString('en-IN')} {lines === 1 ? 'line' : 'lines'}
            <button
              type="button"
              className="-my-2 py-2 text-ink underline decoration-field underline-offset-4 hover:decoration-ink"
              onClick={() => {
                setError(null);
                onClear();
                box.current.focus();
              }}
            >
              Clear
            </button>
          </span>
        )}
      </div>

      <textarea
        id="numbers"
        ref={box}
        value={text}
        onChange={handleChange}
        onPaste={() => {
          pasted.current = true;
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit(event);
        }}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes('Files')) return;
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          setIsDragging(false);
          const [file] = event.dataTransfer.files;
          if (!file) return;
          event.preventDefault();
          openFile(file);
        }}
        rows={10}
        wrap="off"
        spellCheck={false}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        placeholder={'L17110MH1973PLC019786\nAAA-1234'}
        aria-invalid={error !== null}
        aria-describedby={error ? 'input-error' : undefined}
        className={`mt-2 block ruled-paper max-h-[60vh] min-h-32 w-full resize-y rounded border bg-card px-3 py-2 font-mono text-base leading-7 placeholder:text-soft/60 ${
          error ? 'border-bad' : isDragging ? 'border-link bg-mist' : 'border-field'
        }`}
      />

      {error && (
        <p id="input-error" role="alert" className="mt-2 text-sm font-medium text-bad">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="submit"
          className="h-11 w-full rounded bg-brand px-7 font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          Check
        </button>
        <button
          type="button"
          className={secondary}
          onClick={() => {
            setError(null);
            onSample();
          }}
        >
          Try sample batch
        </button>
        <button type="button" className={secondary} onClick={() => filePicker.current.click()}>
          Open CSV
        </button>
        <input
          ref={filePicker}
          type="file"
          accept=".csv,.txt,.tsv,text/csv,text/plain"
          aria-label="CSV or text file"
          hidden
          onChange={(event) => {
            openFile(event.target.files[0]);
            event.target.value = ''; // lets the same file be opened again
          }}
        />
      </div>

      {isStale && (
        <p role="status" className="mt-3 text-sm text-warn">
          You have changed the list. Press Check to update the results.
        </p>
      )}
      {isSample && !isStale && (
        <p className="mt-3 text-sm text-soft">
          Sample list. Reliance (line 1) and ANI Technologies (line 2) are real companies. The other
          numbers are examples.
        </p>
      )}
    </form>
  );
}
