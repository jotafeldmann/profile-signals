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

test('an account a year old or more, verified, 500+ connections is green', () => {
  assert.equal(color({age: '~161 months', verification: verified, connections: '500+'}), 'green');
  assert.equal(color({age: '~12 months', verification: verified, connections: '500+'}), 'green');
});

test('an account created in the last 12 months is red, whatever else it shows (ADR-015)', () => {
  for (const age of ['~0 months', '~1 month', '~11 months']) {
    const v = evaluate(rules, {age, verification: verified, connections: '500+'});
    assert.equal(v.color, 'red', age);
    assert.match(v.reason, /Hard gate, Account age: ~\d+ months?, below 12/);
  }
});

test('two years old, verified, 500+ is green: no fixed year makes recent accounts red', () => {
  assert.equal(color({age: '~24 months', verification: verified, connections: '500+'}), 'green');
});

test('an unchecked hard gate caps the result at yellow', () => {
  const v = evaluate(rules, {verification: verified, connections: '500+'});
  assert.equal(v.color, 'yellow');
  assert.match(v.reason, /not checked/);
});

test('a creator profile with followers only leaves connections out of the score', () => {
  const v = evaluate(rules, {age: '~161 months', verification: verified, followers: '40,858,516'});
  assert.equal(v.color, 'green');
  assert.equal(v.results.find(r => r.id === 'connections')?.color, null);
});

test('an old account with 1 connection and no verification is red: age only limits (ADR-013)', () => {
  // age: weight 0, no points; verification yellow (3 x 0.5), connections red (3 x 0) = 1.5 / 6 = 25%
  const v = evaluate(rules, {age: '~161 months', connections: '1', verification: 'Quiet doesn’t have any verifications yet.'});
  assert.equal(Math.round((v.score ?? 0) * 100), 25);
  assert.equal(v.color, 'red');
});

test('corner cases of the defaults: green only when every rule is green, age only caps (ADR-013)', () => {
  const none = 'No verifications';
  const cases: [string, Data, string | null][] = [
    ['old, 1 connection, verified', {age: '~161 months', connections: '1', verification: verified}, 'yellow'],
    ['old, 500+, not verified', {age: '~161 months', connections: '500+', verification: none}, 'yellow'],
    ['old, 500+, verified', {age: '~161 months', connections: '500+', verification: verified}, 'green'],
    ['old, 50 connections, not verified', {age: '~161 months', connections: '50', verification: none}, 'yellow'],
    ['old, 50 connections, verified', {age: '~161 months', connections: '50', verification: verified}, 'yellow'],
    ['old, connections hidden, verified', {age: '~161 months', verification: verified}, 'green'],
    ['old, connections hidden, not verified', {age: '~161 months', verification: none}, 'yellow'],
        ['5 months old, 500+, verified: red by age', {age: '~5 months', connections: '500+', verification: verified}, 'red'],
    ['2 years old, 500+, verified', {age: '~24 months', connections: '500+', verification: verified}, 'green'],
    ['no date read, 500+, verified: unchecked gate', {connections: '500+', verification: verified}, 'yellow']
  ];
  for (const [name, data, expected] of cases) assert.equal(color(data), expected, name);
});

test('a high score with one rule not green is yellow, and names that rule', () => {
  const v = evaluate(rules, {age: '~161 months', connections: '500+', verification: 'No verifications'});
  assert.equal(Math.round((v.score ?? 0) * 100), 75);
  assert.equal(v.color, 'yellow');
  assert.match(v.reason, /Not every rule is green: Verifications, No verifications/);
});

test('with "green only when every rule is green" off, the score alone decides green', () => {
  const scoreOnly = {...rules, verdict: {...rules.verdict, greenOnlyIfAllGreen: false}};
  assert.equal(evaluate(scoreOnly, {age: '~161 months', connections: '500+', verification: 'No verifications'}).color, 'green');
});

test('a passed age gate scores nothing and is shown as neutral', () => {
  const r = evaluate(rules, {age: '~161 months', connections: '500+', verification: verified}).results.find(r => r.id === 'account-age');
  assert.equal(r?.color, 'green');
  assert.equal(r?.neutral, true);
});

test('a passed gate alone never makes a profile green', () => {
  const gateOnly = {...rules, rules: rules.rules.map(r => r.id === 'account-age' ? r : {...r, enabled: false})};
  assert.equal(evaluate(gateOnly, {age: '~161 months'}).color, null);
  assert.equal(evaluate(gateOnly, {age: '~11 months'}).color, 'red');
  });

test('"No verifications" and the sentences LinkedIn writes instead count as none shown', () => {
  for (const text of ['No verifications', 'Quiet doesn’t have any verifications yet.', "Quiet doesn't have any verifications yet.",
    'Quiet does not have any verifications yet.', 'Quiet ainda não tem verificações.', 'Nenhuma verificação']) {
    const v = evaluate(rules, {age: '~161 months', verification: text, connections: '500+'});
    assert.equal(v.results.find(r => r.id === 'verification')?.color, 'yellow', text);
  }
});

test('a disabled rule is ignored, and a disabled gate no longer caps', () => {
  const custom = structuredClone(rules);
  (custom.rules.find(r => r.id === 'account-age') as {enabled?: boolean}).enabled = false;
  assert.equal(evaluate(custom, {verification: verified, connections: '500+'}).color, 'green');
});

test('rules keep their priority order in the results', () => {
  assert.deepEqual(evaluate(rules, {}).results.map(r => r.id), rules.rules.map(r => r.id));
});
