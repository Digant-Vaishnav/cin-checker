import Icon from './Icons.jsx';
import CopyButton from './CopyButton.jsx';

// FileSure finds the company from the number and ignores the name in the link.
const fileSureUrl = (number) => `https://www.filesure.in/company/company/${number}`;

// MCA has no link for a single company, so its button copies the number instead.
const MCA_URL = 'https://www.mca.gov.in/';

const link = 'inline-flex h-10 items-center gap-2 rounded px-4 text-sm transition-colors';

/** Ways to find out who a correctly formatted number really belongs to. */
export default function LookupLinks({ number }) {
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <a
          href={fileSureUrl(number)}
          target="_blank"
          rel="noreferrer"
          className={`${link} bg-brand font-semibold text-white hover:bg-brand-dark`}
        >
          See the name on FileSure <Icon name="external" />
        </a>
        <a
          href={MCA_URL}
          target="_blank"
          rel="noreferrer"
          onClick={() => navigator.clipboard?.writeText(number).catch(() => {})}
          className={`${link} border border-field/60 bg-card font-medium hover:border-field hover:bg-mist`}
        >
          Search on MCA <Icon name="external" />
        </a>
        <CopyButton value={number} label="Copy number" />
      </div>
      <p className="mt-3 max-w-2xl text-sm text-soft">
        This page checks the format in your browser and does not know who the number belongs to.
        Search on MCA copies the number, ready to paste into its Master Data search. MCA may ask you
        to sign in.
      </p>
    </div>
  );
}
