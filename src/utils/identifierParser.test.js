// Run with: npm test   (uses Node's built-in test runner, nothing to install)
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIdentifier, parseList, STATE_CODES, COMPANY_TYPES, CIN_SEGMENTS } from './identifierParser.js';

const now = new Date('2026-12-23T09:00:00Z');
const check = (text) => parseIdentifier(text, { now });
const codes = (list) => list.map((x) => x.code);

test('reference tables have the agreed size', () => {
  assert.equal(Object.keys(STATE_CODES).length, 47);
  assert.equal(Object.keys(COMPANY_TYPES).length, 13);
  assert.equal(CIN_SEGMENTS.reduce((n, s) => n + s.length, 0), 21);
});

test('decodes the CIN from the brief', () => {
  const r = check('L17110MH1973PLC019786');
  assert.equal(r.status, 'valid');
  assert.deepEqual(r.details, {
    entity: 'Company', listing: 'Listed', state: 'Maharashtra', stateCode: 'MH', year: 1973,
    companyType: 'Public limited company', companyTypeCode: 'PLC',
    industryCode: '17110', registrationNumber: '019786',
  });
});

test('real CINs found during research are never rejected', () => {
  for (const cin of [
    'L99999MH1863PLC000002', 'U72200TG1996PTC023236', 'U70200TS2024PTC183923',
    'U71100OD2024OPC045416', 'U72100TS2024NPL183918', 'U46596TS2024FTC185103',
    'U68200CT2024PTC015649', 'U70200UT2024PTC017145', 'U65990MH2019PLN332358',
    'L65999DL2006PLC153373', 'L01631KA2010PTC096843',
  ]) assert.equal(check(cin).valid, true, cin);
});

test('every state and type code is accepted', () => {
  for (const s of Object.keys(STATE_CODES)) assert.equal(check(`U72200${s}2026PLC000123`).status, 'valid', s);
  for (const t of Object.keys(COMPANY_TYPES)) assert.equal(check(`U72200MH2020${t}000123`).status, 'valid', t);
});

test('each bad segment gives exactly one error in the right place', () => {
  const cases = [
    ['X17110MH1973PLC019786', 'LISTING_UNKNOWN', 'listing', 0],
    ['L1711OMH1973PLC019786', 'WRONG_CHARACTER', 'industry', 5],
    ['L17110XX1973PLC019786', 'STATE_UNKNOWN', 'state', 6],
    ['L17110UK1973PLC019786', 'STATE_UNKNOWN', 'state', 6],
    ['L17110MH2027PLC019786', 'YEAR_FUTURE', 'year', 8],
    ['L17110MH0973PLC019786', 'YEAR_IMPOSSIBLE', 'year', 8],
    ['L17110MH1973ABC019786', 'TYPE_UNKNOWN', 'type', 12],
    ['L17110MH1973PLC01978X', 'WRONG_CHARACTER', 'registration', 20],
    ['L17110MH1973PLC19786', 'SEGMENT_LENGTH', 'registration', 15],
    ['L17110MH1973PLC0197866', 'SEGMENT_LENGTH', 'registration', 15],
    ['L1711MH1973PLC019786', 'SEGMENT_LENGTH', 'industry', 1],
    ['17110MH1973PLC019786', 'SEGMENT_MISSING', 'listing', 0],
    ['L17110MH1973PL019786', 'SEGMENT_LENGTH', 'type', 12],
    ['L17110MH197PLC019786', 'SEGMENT_LENGTH', 'year', 8],
  ];
  for (const [text, code, segment, start] of cases) {
    const r = check(text);
    assert.deepEqual(r.errors.map((e) => [e.code, e.segment, e.start]), [[code, segment, start]], text);
  }
});

test('several mistakes are all reported', () => {
  assert.deepEqual(codes(check('X17110ZZ2030ABC019786').errors),
    ['LISTING_UNKNOWN', 'STATE_UNKNOWN', 'YEAR_FUTURE', 'TYPE_UNKNOWN']);
});

test('suggests a fix but does not apply it', () => {
  for (const bad of ['L1711OMH1973PLC019786', 'L17110MH1973PLC19786', 'L17110MH1973PLCO19786', 'L1711OMH1973PLC19786']) {
    const r = check(bad);
    assert.equal(r.valid, false, bad);
    assert.equal(r.suggestion, 'L17110MH1973PLC019786', bad);
  }
  assert.equal(check('L17110XX1973PLC019786').suggestion, null);
});

test('odd combinations warn, never fail', () => {
  const cases = [
    ['U72200MH1995OPC123456', ['OPC_BEFORE_2014']],
    ['U72200MH2014OPC123456', []],
    ['L72200MH2015PTC123456', ['LISTED_PRIVATE']],
    ['L72200MH2015OPC123456', ['LISTED_OPC']],
    ['L72200MH2015NPL123456', ['LISTED_NPL']],
    ['L72200MH1849PLC123456', ['YEAR_VERY_OLD']],
    ['L74899DL1993GOI054155', []],
    ['U72200DC1990PLC123456', []], // moved to a new registrar: normal
  ];
  for (const [text, expected] of cases) {
    const r = check(text);
    assert.equal(r.valid, true, text);
    assert.deepEqual(codes(r.warnings), expected, text);
    assert.equal(r.status, expected.length ? 'warning' : 'valid', text);
  }
});

test('LLPIN rules', () => {
  for (const t of ['AAA-1234', 'AAA1234', 'aaa 1234', 'AAA–1234', ' AAA - 1234 ']) {
    const r = check(t);
    assert.equal(r.normalized, 'AAA-1234', t);
    assert.equal(r.status, 'valid', t);
    assert.equal(r.details.entity, 'LLP');
    assert.equal(r.details.state, null);
  }
  assert.deepEqual(codes(check('AAA-0000').warnings), ['LLPIN_ZERO']);
  for (const t of ['AA-1234', 'AAAA-1234', 'AAA-123', 'AAA-12345', 'AAA12345', 'A1A-1234']) {
    const r = check(t);
    assert.equal(r.kind, 'LLPIN', t);
    assert.equal(r.errors.length, 1, t);
  }
  assert.equal(check('AAA-123O').suggestion, 'AAA-1230');
});

test('messages point at what the user sees', () => {
  const r = check('AAA-12X4');
  assert.equal(r.normalized[r.errors[0].start], 'X');
  assert.equal(r.errors[0].message, 'Character 7 is the letter X, but the serial number uses only digits.');
  assert.deepEqual(codes(check('L17110MHABCDPLC019786').errors), ['SEGMENT_WRONG_KIND']);
  assert.deepEqual(codes(check('L17110MH1973PLC019786'.repeat(2)).errors), ['CIN_LENGTH']);
});

test('messy but correct input is cleaned up', () => {
  for (const t of [
    'l17110mh1973plc019786', '  L17110 MH 1973 PLC 019786 ', 'L-17110-MH-1973-PLC-019786',
    'CIN: L17110MH1973PLC019786', '1. L17110MH1973PLC019786', '"L17110MH1973PLC019786",',
    '\u200BL17110MH1973PLC019786\uFEFF', 'Ｌ17110MH1973PLC019786',
  ]) {
    const r = check(t);
    assert.equal(r.valid, true, t);
    assert.equal(r.normalized, 'L17110MH1973PLC019786', t);
  }
});

test('foreign look-alike letters are caught', () => {
  assert.equal(check('L17110\u041CH1973PLC019786').valid, false); // Cyrillic Em
});

test('other text gets a useful message', () => {
  const cases = [
    ['', 'EMPTY'], ['   ', 'EMPTY'], [null, 'EMPTY'], ['Reliance Industries Limited', 'NOT_RECOGNISED'],
    ['constructor', 'NOT_RECOGNISED'], ['F06994', 'OTHER_ID'], ['27AAACR5055K1Z7', 'OTHER_ID'],
    ['AAACR5055K', 'OTHER_ID'], ['00001234', 'OTHER_ID'], ['A1'.repeat(5000), 'TOO_LONG'], ['L17110', 'CIN_LENGTH'],
  ];
  for (const [text, code] of cases) assert.deepEqual(codes(check(text).errors), [code], String(text).slice(0, 30));
});

test('the year changes at midnight in India, not UTC', () => {
  const cin = 'U72200MH2027PTC123456';
  assert.equal(parseIdentifier(cin, { now: new Date('2026-12-31T18:29:00Z') }).valid, false);
  assert.equal(parseIdentifier(cin, { now: new Date('2026-12-31T18:31:00Z') }).valid, true);
});

test('lists: line numbers, blanks, duplicates and totals', () => {
  const { results, summary } = parseList('L17110MH1973PLC019786\r\n\r\naaa1234\nAAA-1234\nhello', { now });
  assert.deepEqual(results.map((r) => [r.line, r.status, r.duplicateOf]),
    [[1, 'valid', null], [3, 'valid', null], [4, 'valid', 3], [5, 'invalid', null]]);
  assert.deepEqual(summary, { total: 4, valid: 3, warning: 0, invalid: 1, companies: 1, llps: 2, duplicates: 1 });
  assert.equal(parseList('', { now }).summary.total, 0);
});

test('lists: several per line, names alongside, leftovers not hidden', () => {
  const run = (t) => parseList(t, { now }).results;
  assert.equal(run('AAA-1234, AAB-5678; L17110MH1973PLC019786').length, 3);
  assert.equal(run('Reliance Industries Ltd\tL17110MH1973PLC019786')[0].valid, true);
  assert.equal(run('AAA-1234 5')[0].valid, false);
  assert.equal(run('L17110MH1973PLC019786 7')[0].valid, false);
});

test('lists: numbers are found inside messy text', () => {
  const found = (t) => parseList(t, { now }).results.map((r) => [r.normalized, r.status]);
  const tata = ['L28920MH1945PLC004520', 'valid'];
  const cases = [
    ['Tata Motors Limited: L28920MH1945PLC004520 (Listed, Public, Maharashtra, 1945)', [tata]],
    ['Tata Motors (1945) L28920MH1945PLC004520', [tata]],
    ['CIN:L28920MH1945PLC004520, incorporated 1/9/1945', [tata]],
    ['L28920MH1945PLC004520 1945', [tata]],
    ['L28920MH1945PLC004520 30 June 2026', [tata]],
    ['1 L28920MH1945PLC004520', [tata]],
    ['1\tTata Motors\tL28920MH1945PLC004520\t2', [tata]],
    ['L28920MH1945PLC004520 (Nov-2024)', [tata]],
    ['1,"Tata Motors Ltd",l28920mh1945plc004520,400001', [tata]],
    ['Tata L28920MH1945PLC004520 and Foo LLP (AAA1234), 2019', [tata, ['AAA-1234', 'valid']]],
    ['NOV-2024', [['NOV-2024', 'valid']]],
  ];
  for (const [text, expected] of cases) assert.deepEqual(found(text), expected, text);
});

test('lists: slips are never hidden by the search', () => {
  const run = (t) => parseList(t, { now }).results;
  for (const t of ['AAA-1234 5', 'AAA-1234 56', 'AAA-1234 X', 'L17110MH1973PLC019786 7', 'Reliance (1973): L17110MH1973PLC019786 7']) {
    assert.deepEqual(run(t).map((r) => r.valid), [false], t);
  }
  // One digit short, inside text: reported exactly, and never dropped.
  const [short] = run('Tata Motors Limited: L28920MH1945PLC00452 (Listed, 1945)');
  assert.equal(short.suggestion, 'L28920MH1945PLC004520'.replace('004520', '000452'));
  assert.deepEqual(run('L28920MH1945PLC00452 / L17110MH1973PLC019786').map((r) => r.valid), [false, true]);
  // A short name beside a broken CIN does not get mixed into it.
  for (const t of ['X,L17110MH1973PLC19786', 'Tata\tL17110MH1973PLC19786', 'Tata: L17110MH1973PLC19786']) {
    assert.deepEqual(run(t).map((r) => [r.normalized, r.suggestion]), [['L17110MH1973PLC19786', 'L17110MH1973PLC019786']], t);
  }
  // A CIN typed with spaces is still read as one number.
  for (const t of ['L17110MH1973PLC 019786', 'L17110MH1973PLC01978 6', 'L 17110 MH 1973 PLC 019786', 'CIN: L17110MH1973PLC 019786', '"L17110MH1973PLC 019786",']) {
    assert.deepEqual(run(t).map((r) => r.valid), [true], t);
  }
  assert.deepEqual(run('Invoice INV-2024-001 for 2019').map((r) => r.valid), [false]);
});

test('lists: says when other text was ignored', () => {
  const noted = (t) => parseList(t, { now }).results[0].notes.some((n) => n.code === 'TEXT_IGNORED');
  assert.equal(noted('Tata Motors: L28920MH1945PLC004520 (1945)'), true);
  assert.equal(noted('1. CIN: L28920MH1945PLC004520'), false);
  assert.equal(noted('L28920MH1945PLC004520'), false);
});

test('10,000 lines are quick', () => {
  const t0 = performance.now();
  assert.equal(parseList('L17110MH1973PLC019786\n'.repeat(10000), { now }).summary.total, 10000);
  assert.ok(performance.now() - t0 < 2000);
});
