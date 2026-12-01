// The scoring rules, checked against the default rules.json. Run with: make test
import test from 'node:test';
import assert from 'node:assert/strict';
import rules from '../extension/rules.json' with {type: 'json'};
import '../extension/verdict.js';

type Data = Record<string, string>;
type Result = {id: string; color: string | null; reason: string; neutral?: boolean};
type Verdict = {color: string | null; score: number | null; reason: string; results: Result[]};
const {evaluate} = (globalThis as unknown as {ProfileSignalsVerdict: {evaluate: (config: unknown, data: Data) => Verdict}}).ProfileSignalsVerdict;

const verified = 'Identity: Verified by LinkedIn in April 2026';
const color = (data: Data) => evaluate(rules, data).color;

test('created before 2016, verified, 500+ connections is green', () => {
  assert.equal(color({created: 'May 2013', verification: verified, connections: '500+'}), 'green');
});

test('created in 2016 is no longer before 2016, so the hard gate caps it at yellow', () => {
  assert.equal(color({created: 'January 2016', verification: verified, connections: '500+'}), 'yellow');
});

test('created in 2020 is yellow even when every other rule is green', () => {
  const v = evaluate(rules, {created: 'March 2020', verification: verified, connections: '500+'});
  assert.equal(v.color, 'yellow');
  assert.match(v.reason, /Hard gate, Account created: 2020/);
});

test('created in 2022 is still yellow; red starts after 2022', () => {
  assert.equal(color({created: 'December 2022', verification: verified, connections: '500+'}), 'yellow');
  assert.equal(color({created: 'February 2023', verification: verified, connections: '500+'}), 'red');
});

test('Portuguese dates are read too', () => {
  assert.equal(color({created: 'maio de 2024'}), 'red');
});

test('an unchecked hard gate caps the result at yellow', () => {
  const v = evaluate(rules, {verification: verified, connections: '500+'});
  assert.equal(v.color, 'yellow');
  assert.match(v.reason, /not checked/);
});

test('a creator profile with followers only leaves connections out of the score', () => {
  const v = evaluate(rules, {created: 'May 2013', verification: verified, followers: '40,858,516'});
  assert.equal(v.color, 'green');
  assert.equal(v.results.find(r => r.id === 'connections')?.color, null);
});

test('an old account with 1 connection and no verification is red: age only limits (ADR-013)', () => {
  // created: weight 0, no points; verification yellow (3 x 0.5), connections red (3 x 0) = 1.5 / 6 = 25%
  const v = evaluate(rules, {created: 'July 2013', connections: '1', verification: 'Quiet doesn’t have any verifications yet.'});
  assert.equal(Math.round((v.score ?? 0) * 100), 25);
  assert.equal(v.color, 'red');
});

test('corner cases of the defaults: green only when every rule is green, age only caps (ADR-013)', () => {
  const none = 'No verifications';
  const cases: [string, Data, string | null][] = [
    ['old, 1 connection, verified', {created: 'July 2013', connections: '1', verification: verified}, 'yellow'],
    ['old, 500+, not verified', {created: 'July 2013', connections: '500+', verification: none}, 'yellow'],
    ['old, 500+, verified', {created: 'July 2013', connections: '500+', verification: verified}, 'green'],
    ['old, 50 connections, not verified', {created: 'July 2013', connections: '50', verification: none}, 'yellow'],
    ['old, 50 connections, verified', {created: 'July 2013', connections: '50', verification: verified}, 'yellow'],
    ['old, connections hidden, verified', {created: 'July 2013', verification: verified}, 'green'],
    ['old, connections hidden, not verified', {created: 'July 2013', verification: none}, 'yellow'],
    ['2019, 500+, verified: capped by age', {created: 'July 2019', connections: '500+', verification: verified}, 'yellow'],
    ['2024, 500+, verified: red by age', {created: 'July 2024', connections: '500+', verification: verified}, 'red'],
    ['no date read, 500+, verified: unchecked gate', {connections: '500+', verification: verified}, 'yellow']
  ];
  for (const [name, data, expected] of cases) assert.equal(color(data), expected, name);
});

test('a high score with one rule not green is yellow, and names that rule', () => {
  const v = evaluate(rules, {created: 'July 2013', connections: '500+', verification: 'No verifications'});
  assert.equal(Math.round((v.score ?? 0) * 100), 75);
  assert.equal(v.color, 'yellow');
  assert.match(v.reason, /Not every rule is green: Verifications, No verifications/);
});

test('with "green only when every rule is green" off, the score alone decides green', () => {
  const scoreOnly = {...rules, verdict: {...rules.verdict, greenOnlyIfAllGreen: false}};
  assert.equal(evaluate(scoreOnly, {created: 'July 2013', connections: '500+', verification: 'No verifications'}).color, 'green');
});

test('a passed age gate scores nothing and is shown as neutral', () => {
  const r = evaluate(rules, {created: 'July 2013', connections: '500+', verification: verified}).results.find(r => r.id === 'account-created');
  assert.equal(r?.color, 'green');
  assert.equal(r?.neutral, true);
});

test('a passed gate alone never makes a profile green', () => {
  const gateOnly = {...rules, rules: rules.rules.map(r => r.id === 'account-created' ? r : {...r, enabled: false})};
  assert.equal(evaluate(gateOnly, {created: 'July 2013'}).color, null);
  assert.equal(evaluate(gateOnly, {created: 'July 2019'}).color, 'yellow');
  assert.equal(evaluate(gateOnly, {created: 'July 2024'}).color, 'red');
});

test('"No verifications" and the sentences LinkedIn writes instead count as none shown', () => {
  for (const text of ['No verifications', 'Quiet doesn’t have any verifications yet.', "Quiet doesn't have any verifications yet.",
    'Quiet does not have any verifications yet.', 'Quiet ainda não tem verificações.', 'Nenhuma verificação']) {
    const v = evaluate(rules, {created: 'May 2013', verification: text, connections: '500+'});
    assert.equal(v.results.find(r => r.id === 'verification')?.color, 'yellow', text);
  }
});

test('a disabled rule is ignored, and a disabled gate no longer caps', () => {
  const custom = structuredClone(rules);
  (custom.rules.find(r => r.id === 'account-created') as {enabled?: boolean}).enabled = false;
  assert.equal(evaluate(custom, {verification: verified, connections: '500+'}).color, 'green');
});

test('rules keep their priority order in the results', () => {
  assert.deepEqual(evaluate(rules, {}).results.map(r => r.id), rules.rules.map(r => r.id));
});
