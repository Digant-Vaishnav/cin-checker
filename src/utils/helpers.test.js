import test from 'node:test';
import assert from 'node:assert/strict';
import { parseList } from './identifierParser.js';
import { applyFix } from './applyFix.js';
import { toCsv } from './exportCsv.js';
import { getInsights, groupByShare } from './insights.js';
import { makeShareLink, readShareLink } from './shareLink.js';
import { readListFile } from './readListFile.js';
import { SAMPLE_BATCH } from './sampleBatch.js';

const now = new Date('2026-12-23T09:00:00Z');

test('the sample batch shows every kind of result', () => {
  const { summary } = parseList(SAMPLE_BATCH, { now });
  assert.deepEqual(summary, { total: 10, valid: 6, warning: 1, invalid: 3, companies: 8, llps: 2, duplicates: 1 });
});

test('applying a fix changes only that number', () => {
  const fix = (text, i) => {
    const { results } = parseList(text, { now });
    return applyFix(text, results, results[i]);
  };
  assert.equal(fix('AAA-1234\nl1711omh1973plc019786\n\nhello', 1), 'AAA-1234\nL17110MH1973PLC019786\n\nhello');
  assert.equal(fix('Reliance l1711omh1973plc019786', 0), 'Reliance L17110MH1973PLC019786');
  assert.equal(fix('AAA-1234, L1711OMH1973PLC019786', 1), 'AAA-1234, L17110MH1973PLC019786');
});

test('CSV escapes quotes and blocks formulas', () => {
  const { results } = parseList('=HYPERLINK("http://x")', { now });
  const csv = toCsv(results);
  assert.match(csv, /"'=HYPERLINK\(""http:\/\/x""\)"/);
  assert.equal(csv.split('\r\n').length, 2);
});

test('insights skip invalid numbers and repeats', () => {
  const insights = getInsights(parseList(SAMPLE_BATCH, { now }).results);
  assert.equal(insights.total, 6);
  assert.equal(insights.companies, 4);
  assert.deepEqual(insights.states.map((g) => [g.label, g.percent]), [['Maharashtra', 50], ['Delhi', 25], ['Karnataka', 25]]);
  assert.equal(getInsights(parseList('AAA-1234\nAAA-1234\nhello', { now }).results), null);
  assert.equal(getInsights(parseList('AAA-1234\nAAA-1235', { now }).results).states, null);
});

test('shares always add up to 100 and small groups are folded', () => {
  assert.deepEqual(groupByShare(['a', 'b', 'c']).map((g) => g.percent), [34, 33, 33]);
  const many = groupByShare([...'aaabbccdefg']);
  assert.equal(many.length, 5);
  assert.equal(many[4].label, '3 others');
  assert.equal(many.reduce((sum, g) => sum + g.percent, 0), 100);
});

test('a shared link brings back the same numbers', () => {
  const { results } = parseList('AAA-1234\nReliance: L17110MH1973PLC019786 (1973)\nhello, "world" #1', { now });
  const link = makeShareLink(results, 'https://example.com/?a=1#old');
  assert.ok(link.startsWith('https://example.com/?a=1#list=AAA-1234,L17110MH1973PLC019786,'));
  const back = parseList(readShareLink(new URL(link).hash), { now }).results;
  assert.deepEqual(back.map((r) => [r.normalized, r.status]), results.map((r) => [r.normalized, r.status]));
  assert.equal(readShareLink('#list=%E0%A4%A'), null);
  assert.equal(readShareLink('#other'), null);
  assert.equal(makeShareLink(Array(101).fill(results[0]), 'https://example.com/'), null);
});

test('files: column names are dropped, wrong types are explained', async () => {
  const file = (name, text) => new File([text], name);
  assert.equal(await readListFile(file('a.csv', '\uFEFFName,CIN\r\nTata,L28920MH1945PLC004520\r\n')), 'Tata,L28920MH1945PLC004520');
  assert.equal(await readListFile(file('a.txt', 'AAA-1234\nAAB-5678')), 'AAA-1234\nAAB-5678');
  await assert.rejects(readListFile(file('a.xlsx', 'x')), /Save it as CSV/);
  await assert.rejects(readListFile(file('a.csv', ' ')), /empty/);
});
