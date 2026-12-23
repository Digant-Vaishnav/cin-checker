import Icon from './Icons.jsx';

const QUESTIONS = [
  [
    'What is the difference between a CIN and an LLPIN?',
    'A CIN identifies a company. It has 21 characters and shows the listing status, industry, state, year and company type. An LLPIN identifies a Limited Liability Partnership. It has three letters and four digits, and tells you nothing else about the LLP.',
  ],
  [
    'Does “valid” mean the company exists?',
    'No. It means the number is built correctly. Open a valid result and use “See the name on FileSure” to find out who it belongs to.',
  ],
  [
    'Can a company’s CIN change?',
    'Yes. It changes when a company lists or delists, moves to another state, or changes its type, for example from private to public. An older document may show an older CIN.',
  ],
  [
    'Why is my number marked with a warning?',
    'A warning means the number is unusual but possible. For example, One Person Companies began in 2014, but one can show an earlier year if it was converted from an older private company.',
  ],
];

export default function CommonQuestions() {
  return (
    <section aria-labelledby="questions-title" className="mt-12 border-t border-ink pt-8">
      <h2 id="questions-title" className="font-serif text-3xl">
        Common questions
      </h2>
      <div className="mt-3">
        {QUESTIONS.map(([question, answer]) => (
          <details key={question} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
              {question}
              <Icon
                name="chevron"
                className="size-5 text-soft transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <p className="max-w-2xl pr-9 pb-5 text-pretty text-soft">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
