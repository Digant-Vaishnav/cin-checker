import { useEffect, useMemo, useRef, useState } from 'react';
import InputPanel from './components/InputPanel.jsx';
import Results from './components/Results.jsx';
import Logo from './components/Logo.jsx';
import CommonQuestions from './components/CommonQuestions.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import CinAnatomy from './components/CinAnatomy.jsx';
import { parseList } from './utils/identifierParser.js';
import { applyFix } from './utils/applyFix.js';
import { readShareLink, clearShareLink } from './utils/shareLink.js';
import { SAMPLE_BATCH } from './utils/sampleBatch.js';

export default function App() {
  // A shared link opens with its list already checked.
  const [text, setText] = useState(() => readShareLink() ?? ''); // what is in the box
  const [checked, setChecked] = useState(readShareLink); // what the results describe
  const resultsRef = useRef(null);

  const list = useMemo(() => (checked === null ? null : parseList(checked)), [checked]);
  const hasResults = list !== null && list.results.length > 0;

  // Another shared link pasted into the same tab does not reload the page.
  useEffect(() => {
    const openLink = () => {
      const shared = readShareLink();
      if (shared === null) return;
      setText(shared);
      setChecked(shared);
    };
    window.addEventListener('hashchange', openLink);
    return () => window.removeEventListener('hashchange', openLink);
  }, []);

  function check(value, { scroll = false } = {}) {
    setText(value);
    setChecked(value);
    if (scroll) requestAnimationFrame(showResults); // after the results are drawn
  }

  /** On a phone the results sit below the input, so bring them into view. */
  function showResults() {
    const top = resultsRef.current?.getBoundingClientRect().top;
    if (top === undefined || (top >= 0 && top < window.innerHeight / 2)) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultsRef.current.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <div className="mx-auto max-w-[90rem] px-5 sm:px-8">
      <div className="flex h-16 items-center justify-between gap-4 border-b border-ink">
        <Logo />
        <ThemeToggle />
      </div>

      <main className="lg:grid lg:grid-cols-[22.5rem_minmax(0,1fr)]">
        {/* Left: the input stays in view while the results scroll. */}
        <div className="lg:border-r lg:border-line lg:pr-8">
          <div className="pt-8 lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto lg:pb-8 lg:pl-1 lg:-ml-1 lg:pr-1 lg:-mr-1">
            <h1 className="font-serif text-[2.75rem] leading-[1.05] tracking-[-0.015em] text-balance">
              Check any CIN or LLPIN
            </h1>
            <p className="mt-3 text-pretty text-soft">
              Paste your list to see what each number means, and exactly what is wrong with the ones
              that fail.
            </p>
            <section aria-label="Your list" className="mt-6">
              <InputPanel
                text={text}
                onChange={setText}
                onCheck={check}
                onSample={() => check(SAMPLE_BATCH, { scroll: true })}
                onClear={() => {
                  setText('');
                  setChecked(null);
                  clearShareLink();
                }}
                isStale={hasResults && text !== checked}
                isSample={checked === SAMPLE_BATCH}
              />
            </section>
          </div>
        </div>

        {/* Right: a container, so its contents adapt to this column's width. */}
        <div className="@container mt-10 min-w-0 lg:mt-0 lg:py-8 lg:pl-8">
          <p role="status" className="sr-only">
            {hasResults &&
              `${list.summary.total} checked: ${list.summary.valid} valid, ${list.summary.warning} with warnings, ${list.summary.invalid} invalid.`}
          </p>

          {hasResults ? (
            <section
              ref={resultsRef}
              aria-labelledby="results-title"
              className="scroll-mt-4 transition-opacity duration-300 starting:opacity-0"
            >
              {/* A new key resets filters and open rows for each new check. */}
              <Results
                key={checked}
                results={list.results}
                summary={list.summary}
                canApply={text === checked}
                onApply={(result) => check(applyFix(checked, list.results, result))}
              />
            </section>
          ) : (
            <section aria-labelledby="example-title">
              <h2 id="example-title" className="font-serif text-3xl">
                How to read a CIN
              </h2>
              <p className="mt-2 mb-5 max-w-2xl text-soft">
                Every company’s CIN has 21 characters in six parts. This one belongs to Reliance
                Industries. Choose a part to see what it means.
              </p>
              <CinAnatomy onTry={(number) => check(number, { scroll: true })} />
              <p className="mt-5 max-w-2xl text-soft">
                LLPs have a shorter LLPIN instead, such as{' '}
                <span className="font-mono text-ink">AAA-1234</span>. It does not include a state,
                year or listing status.
              </p>
            </section>
          )}

          <CommonQuestions />
        </div>
      </main>

      <footer className="mt-10 border-t border-ink py-6 text-sm text-soft lg:mt-0">
        <p>
          Your list is checked in your browser. A number leaves this page only if you open it on
          FileSure or share a link.
        </p>
        <p className="mt-1">
          A take-home project made for FileSure. Not an official FileSure page.
        </p>
      </footer>
    </div>
  );
}
