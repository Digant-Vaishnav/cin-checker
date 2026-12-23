/**
 * identifierParser.js
 *
 * Reads Indian company numbers (CIN) and LLP numbers (LLPIN) and explains them.
 * No UI and no network calls: text goes in, plain objects come out.
 *
 *   parseIdentifier(text)  -> one result
 *   parseList(text)        -> { results, summary } for a pasted list
 *
 * Three kinds of message, from most to least serious:
 *   errors    the number cannot be right            -> status "invalid"
 *   warnings  possible, but unusual; worth a look   -> status "warning"
 *   notes     background information only            -> status not affected
 *
 * This checks the FORMAT only. A well-formed number may still belong to no
 * real company, and only the MCA register can confirm that.
 */

/* ------------------------------------------------------------------ */
/* 1. Reference data                                                   */
/* ------------------------------------------------------------------ */

const OLDER = (current) => `Older code. New companies in this state get ${current}.`;
const NEW_2026 = (office) => `Code for ${office}, in use since 16 February 2026.`;
const MERGED_UT =
  'This territory is now part of Dadra and Nagar Haveli and Daman and Diu.';

/** Characters 7-8. Really the registrar's code, so a state can have several. */
export const STATE_CODES = {
  AN: { name: 'Andaman and Nicobar Islands' },
  AP: { name: 'Andhra Pradesh' },
  AR: { name: 'Arunachal Pradesh' },
  AS: { name: 'Assam' },
  BR: { name: 'Bihar' },
  CH: { name: 'Chandigarh' },
  CT: { name: 'Chhattisgarh' },
  DC: { name: 'Delhi', note: NEW_2026('the Delhi-II registrar') },
  DD: { name: 'Daman and Diu', note: MERGED_UT },
  DL: { name: 'Delhi' },
  DN: { name: 'Dadra and Nagar Haveli', note: MERGED_UT },
  GA: { name: 'Goa' },
  GJ: { name: 'Gujarat' },
  HP: { name: 'Himachal Pradesh' },
  HR: { name: 'Haryana' },
  JH: { name: 'Jharkhand' },
  JK: { name: 'Jammu and Kashmir', note: 'Some older Ladakh companies also show JK.' },
  KA: { name: 'Karnataka' },
  KL: { name: 'Kerala' },
  LD: { name: 'Lakshadweep' },
  LH: { name: 'Ladakh' },
  ME: { name: 'Maharashtra', note: NEW_2026('the Nagpur registrar') },
  MH: { name: 'Maharashtra' },
  ML: { name: 'Meghalaya' },
  MN: { name: 'Manipur' },
  MP: { name: 'Madhya Pradesh' },
  MR: { name: 'Maharashtra', note: NEW_2026('the Mumbai-II registrar (Navi Mumbai)') },
  MZ: { name: 'Mizoram' },
  NL: { name: 'Nagaland' },
  OD: { name: 'Odisha' },
  OR: { name: 'Odisha', note: OLDER('OD') },
  PB: { name: 'Punjab' },
  PN: { name: 'Maharashtra', note: 'Code for the Pune registrar.' },
  PY: { name: 'Puducherry' },
  RJ: { name: 'Rajasthan' },
  SK: { name: 'Sikkim' },
  TG: { name: 'Telangana', note: OLDER('TS') },
  TN: { name: 'Tamil Nadu' },
  TR: { name: 'Tripura' },
  TS: { name: 'Telangana' },
  TZ: { name: 'Tamil Nadu', note: 'Code for the Coimbatore registrar.' },
  UP: { name: 'Uttar Pradesh' },
  UR: { name: 'Uttarakhand', note: OLDER('UT') },
  UT: { name: 'Uttarakhand' },
  UW: { name: 'Uttar Pradesh', note: NEW_2026('the Uttar Pradesh-II registrar (Noida)') },
  WB: { name: 'West Bengal' },
  WR: { name: 'West Bengal', note: NEW_2026('the Kolkata-II registrar') },
};

/** Codes people know from vehicles, GST or ISO lists, mapped to the CIN code. */
const STATE_CODE_HINTS = {
  UK: 'Uttarakhand is UT (older: UR)',
  UA: 'Uttarakhand is UT (older: UR)',
  CG: 'Chhattisgarh is CT',
  LA: 'Ladakh is LH',
};

const RARE = 'Rare company type.';

/** Characters 13-15. isPrivate drives the "listed but private" warning. */
export const COMPANY_TYPES = {
  PLC: { name: 'Public limited company', isPrivate: false },
  PTC: { name: 'Private limited company', isPrivate: true },
  OPC: { name: 'One Person Company', isPrivate: true },
  NPL: { name: 'Not-for-profit company (Section 8)', isPrivate: false },
  GOI: { name: 'Central government company', isPrivate: false },
  SGC: { name: 'State government company', isPrivate: false },
  FTC: { name: 'Private subsidiary of a foreign company', isPrivate: true },
  PLN: { name: 'Public Nidhi company', isPrivate: false },
  FLC: {
    name: 'Financial leasing company (public)',
    isPrivate: false,
    note: `${RARE} Some sources read FLC as a public subsidiary of a foreign company.`,
  },
  GAP: { name: 'Guarantee and association company (public)', isPrivate: false, note: RARE },
  GAT: { name: 'Guarantee and association company (private)', isPrivate: true, note: RARE },
  ULL: { name: 'Unlimited liability company (public)', isPrivate: false, note: RARE },
  ULT: { name: 'Unlimited liability company (private)', isPrivate: true, note: RARE },
};

/** The six parts of a CIN, in order. The lengths add up to 21. */
export const CIN_SEGMENTS = [
  { key: 'listing', label: 'Listing status', length: 1, kind: 'letter' },
  { key: 'industry', label: 'Industry code', length: 5, kind: 'digit' },
  { key: 'state', label: 'State code', length: 2, kind: 'letter' },
  { key: 'year', label: 'Year of incorporation', length: 4, kind: 'digit' },
  { key: 'type', label: 'Company type', length: 3, kind: 'letter' },
  { key: 'registration', label: 'Registration number', length: 6, kind: 'digit' },
];

const CIN_LENGTH = 21;
const OPC_START_YEAR = 2014; // One Person Companies became legal on 1 April 2014
const OLDEST_EXPECTED_YEAR = 1850; // our own cut-off; real CINs go back to 1863
const LONGEST_NEAR_CIN = 27; // longer than this is not a CIN with a slip in it
const MAX_SINGLE_LENGTH = 100; // beyond this, a line is not one identifier

/** Characters that are easily typed or scanned in place of each other. */
const LETTER_TO_DIGIT = { O: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', B: '8' };
const DIGIT_TO_LETTER = { 0: 'O', 1: 'I', 2: 'Z', 5: 'S', 8: 'B' };

/* ------------------------------------------------------------------ */
/* 2. Small helpers                                                    */
/* ------------------------------------------------------------------ */

const isDigit = (c) => c >= '0' && c <= '9';
const isLetter = (c) => c >= 'A' && c <= 'Z';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const clip = (s, max = 40) => (s.length > max ? `${s.slice(0, max)}…` : s);

/** The current year in India, wherever the visitor's computer is. */
function indianYear(now) {
  return new Date(now.getTime() + 5.5 * 60 * 60 * 1000).getUTCFullYear();
}

/** "the letter O", "the number 0" or `"#"`. */
function describeChar(c) {
  if (isLetter(c)) return `the letter ${c}`;
  if (isDigit(c)) return `the number ${c}`;
  return `"${c}"`;
}

/** Removes invisible characters, unifies dashes and capitalises a-z. */
function tidy(raw) {
  return String(raw ?? '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    // Only a-z: toUpperCase() would turn some foreign letters into English ones.
    .replace(/[a-z]/g, (c) => c.toUpperCase())
    .trim();
}

/** Drops what often surrounds a pasted number: bullets, "CIN:", quotes. */
function stripWrapping(text) {
  return text
    .replace(/^(?:\d{1,4}[.)]\s+|[-*•]\s+)/, '')
    .replace(/^["'([]+/, '')
    .replace(/^(?:CIN|LLPIN)(?:\s*(?:NO\.?|NUMBER))?\s*[:=-]\s*/, '')
    .replace(/["')\],;.]+$/, '')
    .trim();
}

/** Spaces and hyphens are only separators, so they are ignored. */
const compact = (text) => text.replace(/[\s-]/g, '');

/* ------------------------------------------------------------------ */
/* 3. Which kind of number is it?                                      */
/* ------------------------------------------------------------------ */

/** Other Indian IDs that people paste by mistake. */
const OTHER_IDS = [
  [/^F\d{4,5}$/, 'a foreign company number (FCRN)'],
  [/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/, 'a GST number (GSTIN)'],
  [/^[A-Z]{5}\d{4}[A-Z]$/, 'a PAN'],
  [/^\d{8}$/, 'a director number (DIN)'],
];

function classify(cleaned) {
  const value = compact(cleaned);
  const digits = (value.match(/\d/g) || []).length;
  const letters = (value.match(/[A-Z]/g) || []).length;

  const other = OTHER_IDS.find(([pattern]) => pattern.test(value));
  if (other) return { kind: 'UNKNOWN', other: other[1] };

  // A CIN, possibly cut short: starts like one, or has about the right size.
  if (/^[LU]\d{4}/.test(value)) return { kind: 'CIN' };
  if (value.length >= 15 && value.length <= LONGEST_NEAR_CIN && digits >= 8 && letters >= 2) {
    return { kind: 'CIN' };
  }

  // An LLPIN, possibly with a slip in it.
  const sevenMixed = /^[A-Z0-9]{7}$/.test(value) && digits >= 2 && letters >= 1;
  const lettersThenDigits = /^[A-Z]{1,5}\d{2,6}$/.test(value);
  const hyphenated = /^[A-Z0-9]{2,4}-[A-Z0-9]{3,5}$/.test(cleaned) && digits >= 2;
  if (sevenMixed || lettersThenDigits || hyphenated) return { kind: 'LLPIN' };

  return { kind: 'UNKNOWN' };
}

/* ------------------------------------------------------------------ */
/* 4. Checking one segment                                             */
/* ------------------------------------------------------------------ */

/**
 * Checks length and character kind, for CIN and LLPIN segments alike.
 * Returns an array of errors; empty means the shape is right.
 */
function checkShape(segment) {
  const { key, label, length, kind, value, start } = segment;
  const unit = kind === 'digit' ? 'digit' : 'letter';
  const base = { segment: key, start, end: start + value.length };

  if (value.length === 0) {
    return [{ ...base, code: 'SEGMENT_MISSING', message: `${label} is missing. It should be ${plural(length, unit)}.` }];
  }

  const errors = [];
  const isRight = kind === 'digit' ? isDigit : isLetter;
  const swaps = kind === 'digit' ? LETTER_TO_DIGIT : DIGIT_TO_LETTER;

  // One or two wrong characters: name each one and where it is.
  // More than that: the whole part is wrong, so say so once.
  const wrongCount = [...value].filter((char) => !isRight(char)).length;
  if (wrongCount > 2) {
    return [{
      ...base,
      code: 'SEGMENT_WRONG_KIND',
      message: `${label} "${clip(value)}" should be ${plural(length, unit)}.`,
    }];
  }
  [...value].forEach((char, i) => {
    if (isRight(char)) return;
    const swap = swaps[char];
    const hint = swap ? ` Did you mean ${describeChar(swap)}?` : '';
    errors.push({
      segment: key,
      start: start + i,
      end: start + i + 1,
      code: 'WRONG_CHARACTER',
      message: `Character ${start + i + 1} is ${describeChar(char)}, but the ${label[0].toLowerCase()}${label.slice(1)} uses only ${unit}s.${hint}`,
    });
  });

  if (value.length !== length) {
    errors.push({
      ...base,
      code: 'SEGMENT_LENGTH',
      message: `${label} "${clip(value)}" has ${plural(value.length, 'character')}. It needs ${length}.`,
    });
  }
  return errors;
}

/** Checks what a well-shaped CIN segment says. */
function checkMeaning(segment, currentYear) {
  const { key, value, start } = segment;
  const at = { segment: key, start, end: start + value.length };
  const out = { errors: [], warnings: [], notes: [], meaning: null };
  const add = (list, code, message) => out[list].push({ ...at, code, message });

  switch (key) {
    case 'listing':
      if (value === 'L') out.meaning = 'Listed';
      else if (value === 'U') out.meaning = 'Unlisted';
      else add('errors', 'LISTING_UNKNOWN', `The first letter is ${value}. It must be L (listed) or U (unlisted).`);
      break;

    case 'industry':
      out.meaning = `Industry code ${value}`;
      if (value === '00000') add('warnings', 'INDUSTRY_ZERO', 'Industry code 00000 does not describe any business activity.');
      break;

    case 'state': {
      const state = STATE_CODES[value];
      if (state) {
        out.meaning = state.name;
        if (state.note) add('notes', 'STATE_NOTE', state.note);
      } else {
        const hint = STATE_CODE_HINTS[value] ? ` In a CIN, ${STATE_CODE_HINTS[value]}.` : '';
        add('errors', 'STATE_UNKNOWN', `"${value}" is not a state code used in CINs.${hint}`);
      }
      break;
    }

    case 'year': {
      const year = Number(value);
      if (year > currentYear) add('errors', 'YEAR_FUTURE', `The year ${value} is in the future.`);
      else if (year < 1000) add('errors', 'YEAR_IMPOSSIBLE', `"${value}" is not a real year of incorporation.`);
      else {
        out.meaning = value;
        if (year < OLDEST_EXPECTED_YEAR) {
          add('warnings', 'YEAR_VERY_OLD', `The year ${value} is unusually early for an Indian company. Check for a typing mistake.`);
        }
      }
      break;
    }

    case 'type': {
      const type = COMPANY_TYPES[value];
      if (type) {
        out.meaning = type.name;
        if (type.note) add('notes', 'TYPE_NOTE', type.note);
      } else add('errors', 'TYPE_UNKNOWN', `"${value}" is not a company type used in CINs.`);
      break;
    }

    case 'registration':
      out.meaning = `Registration number ${value}`;
      if (value === '000000') add('warnings', 'REGISTRATION_ZERO', 'Registration number 000000 is unlikely to have been issued.');
      break;
  }
  return out;
}

/** Parts that are fine alone but odd together. Always warnings, never errors. */
function checkCombinations(values) {
  const warnings = [];
  const type = COMPANY_TYPES[values.type];

  if (values.type === 'OPC' && Number(values.year) < OPC_START_YEAR) {
    warnings.push({
      code: 'OPC_BEFORE_2014',
      segment: 'type',
      message: `One Person Companies began in ${OPC_START_YEAR}, but the year here is ${values.year}. This is possible if an older private company was converted.`,
    });
  }
  if (values.listing === 'L' && values.type === 'OPC') {
    warnings.push({
      code: 'LISTED_OPC',
      segment: 'listing',
      message: 'Marked as listed, but a One Person Company has a single member, so its shares cannot trade publicly. Check this number carefully.',
    });
  } else if (values.listing === 'L' && type?.isPrivate) {
    warnings.push({
      code: 'LISTED_PRIVATE',
      segment: 'listing',
      message: 'Marked as listed, but private companies cannot list their shares. This can happen if the company listed its debt.',
    });
  } else if (values.listing === 'L' && values.type === 'NPL') {
    warnings.push({
      code: 'LISTED_NPL',
      segment: 'listing',
      message: 'Marked as listed, which is unusual for a not-for-profit company.',
    });
  }
  return warnings;
}

/* ------------------------------------------------------------------ */
/* 5. CIN                                                              */
/* ------------------------------------------------------------------ */

/** Turns six strings into segments with their positions. */
function toSegments(values) {
  let start = 0;
  return CIN_SEGMENTS.map((spec, i) => {
    const segment = { ...spec, value: values[i], start };
    start += values[i].length;
    return segment;
  });
}

/** Cut at the official positions. Any extra characters go to the last part. */
function cutByPosition(value) {
  let start = 0;
  return toSegments(
    CIN_SEGMENTS.map(({ length }, i) => {
      const isLast = i === CIN_SEGMENTS.length - 1;
      const part = value.slice(start, isLast ? undefined : start + length);
      start += length;
      return part;
    }),
  );
}

/** Cut wherever letters change to digits. Finds a missing or extra character. */
function cutByPattern(value) {
  const m = /^([A-Z]*)(\d+)([A-Z]+)(\d+)([A-Z]+)(\d+)$/.exec(value);
  return m ? toSegments(m.slice(1)) : null;
}

function evaluateCin(segments, currentYear) {
  const all = { errors: [], warnings: [], notes: [] };
  const checked = segments.map((segment) => {
    const shape = checkShape(segment);
    const result = shape.length
      ? { errors: shape, warnings: [], notes: [], meaning: null }
      : checkMeaning(segment, currentYear);
    all.errors.push(...result.errors);
    all.warnings.push(...result.warnings);
    all.notes.push(...result.notes);
    return {
      key: segment.key,
      label: segment.label,
      value: segment.value,
      start: segment.start,
      end: segment.start + segment.value.length,
      ok: result.errors.length === 0,
      meaning: result.meaning,
    };
  });
  return { ...all, segments: checked, badSegments: checked.filter((s) => !s.ok).length };
}

/**
 * One missing character shifts everything after it, so fixed positions alone
 * would report five errors for one slip. We cut the number both ways and keep
 * the reading with fewer broken segments.
 */
function readCin(value, currentYear) {
  const byPosition = evaluateCin(cutByPosition(value), currentYear);
  const pattern = cutByPattern(value);
  if (!pattern) return byPosition;
  const byPattern = evaluateCin(pattern, currentYear);
  return byPattern.badSegments < byPosition.badSegments ? byPattern : byPosition;
}

/** Swaps look-alikes and restores leading zeros. Null unless the result is valid. */
function suggestCin(reading, currentYear) {
  const fixed = reading.segments
    .map(({ key, value }) => {
      const { kind, length } = CIN_SEGMENTS.find((s) => s.key === key);
      const swaps = kind === 'digit' ? LETTER_TO_DIGIT : DIGIT_TO_LETTER;
      const isRight = kind === 'digit' ? isDigit : isLetter;
      const text = [...value].map((c) => (isRight(c) ? c : swaps[c] ?? c)).join('');
      return key === 'registration' && text ? text.padStart(length, '0') : text;
    })
    .join('');
  if (fixed.length !== CIN_LENGTH) return null;
  return readCin(fixed, currentYear).errors.length === 0 ? fixed : null;
}

function parseCin(value, currentYear) {
  const reading = readCin(value, currentYear);
  let { errors, segments } = reading;

  // Too broken to split sensibly: one clear message beats six confusing ones.
  const tooLong = value.length > LONGEST_NEAR_CIN;
  if (tooLong || (value.length !== CIN_LENGTH && reading.badSegments >= 4)) {
    const diff = CIN_LENGTH - value.length;
    errors = [{
      code: 'CIN_LENGTH',
      segment: null,
      start: 0,
      end: value.length,
      message: `A CIN has ${CIN_LENGTH} characters. This has ${value.length}, so ${plural(Math.abs(diff), 'character')} ${Math.abs(diff) === 1 ? 'is' : 'are'} ${diff > 0 ? 'missing' : 'extra'}.`,
    }];
    segments = [];
  }

  const part = Object.fromEntries(segments.map((s) => [s.key, s]));
  const good = (key) => (part[key]?.ok ? part[key].value : null);
  const values = Object.fromEntries(CIN_SEGMENTS.map(({ key }) => [key, good(key)]));
  const complete = errors.length === 0;

  return {
    normalized: value,
    segments,
    details: {
      entity: 'Company',
      listing: part.listing?.meaning ?? null,
      state: part.state?.meaning ?? null,
      stateCode: values.state,
      year: values.year ? Number(values.year) : null,
      companyType: part.type?.meaning ?? null,
      companyTypeCode: values.type,
      industryCode: values.industry,
      registrationNumber: values.registration,
    },
    errors,
    warnings: segments.length
      ? [...reading.warnings, ...(complete ? checkCombinations(values) : [])]
      : [],
    notes: segments.length ? reading.notes : [],
    suggestion: complete ? null : suggestCin(reading, currentYear),
  };
}

/* ------------------------------------------------------------------ */
/* 6. LLPIN                                                            */
/* ------------------------------------------------------------------ */

const LLPIN_SEGMENTS = [
  { key: 'prefix', label: 'First part', length: 3, kind: 'letter' },
  { key: 'serial', label: 'Serial number', length: 4, kind: 'digit' },
];

function parseLlpin(cleaned) {
  const value = compact(cleaned);

  // Split at a typed hyphen, else where letters turn to digits, else after 3.
  const hyphen = /^([A-Z0-9]+)-([A-Z0-9]+)$/.exec(cleaned);
  const natural = /^([A-Z]+)(\d+)$/.exec(value);
  const [prefix, serial] = hyphen
    ? hyphen.slice(1)
    : natural && value.length !== 7
      ? natural.slice(1)
      : [value.slice(0, 3), value.slice(3)];

  const errors = [];
  const segments = [prefix, serial].map((text, i) => {
    const spec = LLPIN_SEGMENTS[i];
    const start = i === 0 ? 0 : prefix.length + 1; // +1 for the hyphen
    const found = checkShape({ ...spec, value: text, start });
    errors.push(...found);
    return {
      key: spec.key,
      label: spec.label,
      value: text,
      start,
      end: start + text.length,
      ok: found.length === 0,
      meaning: null,
    };
  });

  const warnings = [];
  if (errors.length === 0 && serial === '0000') {
    warnings.push({
      code: 'LLPIN_ZERO',
      segment: 'serial',
      message: 'The serial number 0000 is unlikely to have been issued.',
    });
  }

  // Offer a fix only when swapping look-alikes gives a correct LLPIN.
  const swap = (text, table) => [...text].map((c) => table[c] ?? c).join('');
  const fixed = `${swap(prefix, DIGIT_TO_LETTER)}-${swap(serial, LETTER_TO_DIGIT)}`;

  return {
    // Positions in segments and errors refer to this text, hyphen included.
    normalized: `${prefix}-${serial}`,
    segments,
    details: {
      entity: 'LLP',
      // An LLPIN does not contain these, so null here means "not in the number".
      listing: null,
      state: null,
      stateCode: null,
      year: null,
      companyType: 'Limited Liability Partnership',
      companyTypeCode: null,
      industryCode: null,
      registrationNumber: null,
    },
    errors,
    warnings,
    notes: errors.length
      ? []
      : [{
          code: 'LLPIN_NO_DETAILS',
          segment: null,
          message: 'An LLPIN does not contain a state, year or listing status.',
        }],
    suggestion: errors.length && /^[A-Z]{3}-\d{4}$/.test(fixed) ? fixed : null,
  };
}

/* ------------------------------------------------------------------ */
/* 7. Public functions                                                 */
/* ------------------------------------------------------------------ */

function parseUnknown(cleaned, other) {
  const [code, message] = !cleaned
    ? ['EMPTY', 'Nothing to check. Paste a CIN or LLPIN.']
    : other
      ? ['OTHER_ID', `This looks like ${other}, not a CIN or LLPIN.`]
      : cleaned.length > MAX_SINGLE_LENGTH
        ? ['TOO_LONG', 'This line is too long to be one CIN or LLPIN. Put each number on its own line.']
        : ['NOT_RECOGNISED', 'This does not look like a CIN (21 characters, such as L17110MH1973PLC019786) or an LLPIN (such as AAA-1234).'];
  return {
    normalized: clip(cleaned, MAX_SINGLE_LENGTH),
    segments: [],
    details: null,
    errors: [{ code, segment: null, start: 0, end: 0, message }],
    warnings: [],
    notes: [],
    suggestion: null,
  };
}

/**
 * Checks one CIN or LLPIN.
 * @param {string} raw            what the user typed
 * @param {{ now?: Date }} [opts] pass a fixed date in tests
 */
export function parseIdentifier(raw, { now = new Date() } = {}) {
  const cleaned = stripWrapping(tidy(raw));
  const { kind, other } =
    cleaned.length > MAX_SINGLE_LENGTH ? { kind: 'UNKNOWN' } : classify(cleaned);

  let result;
  if (kind === 'CIN') result = parseCin(compact(cleaned), indianYear(now));
  else if (kind === 'LLPIN') result = parseLlpin(cleaned);
  else result = parseUnknown(cleaned, other);

  const valid = result.errors.length === 0;
  return {
    raw: String(raw ?? ''),
    kind,
    valid,
    status: !valid ? 'invalid' : result.warnings.length ? 'warning' : 'valid',
    ...result,
  };
}

/* Finding numbers inside a longer line ------------------------------ */

// Neither side may touch another letter or digit, in any language.
const NOT_AFTER = '(?<![\\p{L}\\p{N}])';
const NOT_BEFORE = '(?![\\p{L}\\p{N}])';

/** 21 letters and digits together, with at least one of each. */
const WHOLE_CIN = `${NOT_AFTER}(?=[A-Z]*\\d)(?=\\d*[A-Z])[A-Z0-9]{21}${NOT_BEFORE}`;
/** Three letters and four digits. Longer codes such as INV-2024-001 do not count. */
const WHOLE_LLPIN = `(?<![\\p{L}\\p{N}]-)${NOT_AFTER}[A-Z]{3}-?\\d{4}${NOT_BEFORE}(?!-[A-Z0-9])`;
/** Close to a CIN in size. Kept, so that a broken CIN is reported, not lost. */
const NEAR_CIN = `${NOT_AFTER}[A-Z0-9]{15,${LONGEST_NEAR_CIN}}${NOT_BEFORE}`;

const WHOLE = new RegExp(`${WHOLE_CIN}|${WHOLE_LLPIN}`, 'gu');
const WHOLE_OR_NEAR = new RegExp(`${NEAR_CIN}|${WHOLE_LLPIN}`, 'gu');

/** NOV-2024 has the shape of an LLPIN, but beside a real number it is a date. */
const MONTH_AND_YEAR = /^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)-?(19|20)\d\d$/;

/**
 * A stray character after a number may be part of it: "AAA-1234 5".
 * One character always counts. Two or three count only when nothing follows,
 * so that the date in "L17110MH1973PLC019786 30 June" is left alone.
 */
const LEFTOVER = /^ +(?:[A-Z0-9](?![\p{L}\p{N}])|(?=[A-Z]*\d)[A-Z0-9]{2,3}(?=\s*(?:$|[,;|)\]])))/u;

/**
 * Finds the numbers in one line, whatever text surrounds them.
 * With none to pull out, the whole line is returned and checked as it is.
 */
function splitLine(line) {
  const text = tidy(line);
  // A short line of only letters, digits, spaces and hyphens may be one CIN typed
  // with gaps, so near misses are not pulled out of it.
  const mayBeOneNumber =
    compact(text).length <= LONGEST_NEAR_CIN && /^[A-Z0-9 -]*$/.test(stripWrapping(text));
  let matches = [...text.matchAll(mayBeOneNumber ? WHOLE : WHOLE_OR_NEAR)].filter(
    ([value]) => classify(value).kind !== 'UNKNOWN',
  );

  const notDates = matches.filter(([value]) => !MONTH_AND_YEAR.test(value));
  if (notDates.length > 0) matches = notDates;
  if (matches.length === 0) return { items: [line.trim()], ignoredText: false };

  let rest = text;
  const items = matches.map((match) => {
    const end = match.index + match[0].length;
    const item = match[0] + (LEFTOVER.exec(text.slice(end))?.[0] ?? '');
    rest = rest.replace(item, ' ');
    return item;
  });
  return { items, ignoredText: /[\p{L}\p{N}]/u.test(rest.replace(/^\s*\d{1,4}[.)]?\s|\b(CIN|LLPIN)\b/g, ' ')) };
}

/**
 * Checks a pasted list. Blank lines are skipped, and numbers are picked out of
 * lines that hold other text as well.
 * Each result also has `line` (1-based) and `duplicateOf` (the line where the
 * same number first appeared, or null).
 */
export function parseList(text, opts = {}) {
  const now = opts.now ?? new Date();
  const firstSeen = new Map();
  const results = [];

  String(text ?? '').split(/\r\n|\r|\n/).forEach((lineText, i) => {
    if (!tidy(lineText)) return;
    const { items, ignoredText } = splitLine(lineText);
    for (const item of items) {
      const result = parseIdentifier(item, { now });
      if (ignoredText) {
        result.notes = [...result.notes, {
          code: 'TEXT_IGNORED',
          segment: null,
          message: 'Found inside a longer line. The other text was not checked.',
        }];
      }
      const key = result.normalized;
      results.push({ ...result, line: i + 1, duplicateOf: firstSeen.get(key) ?? null });
      if (!firstSeen.has(key)) firstSeen.set(key, i + 1);
    }
  });

  const count = (test) => results.filter(test).length;
  return {
    results,
    summary: {
      total: results.length,
      valid: count((r) => r.status === 'valid'),
      warning: count((r) => r.status === 'warning'),
      invalid: count((r) => r.status === 'invalid'),
      companies: count((r) => r.kind === 'CIN'),
      llps: count((r) => r.kind === 'LLPIN'),
      duplicates: count((r) => r.duplicateOf !== null),
    },
  };
}
