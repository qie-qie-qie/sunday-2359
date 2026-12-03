const assert = require('node:assert/strict');
const rules = require('../js/rules.js');
const events = require('../js/events.js');

const samples = {
  ABBACA: [[8, 1, 2, 5, 4], 4, 1, 10, 2],
  BABCAB: [[0, 7, 6, 3, 2], 4, 2, 10, 2],
  CACBBB: [[1, 1, 6, 7, 6], 3, 3, 8, 4],
  ABBBCC: [[5, 1, 2, 6, 7], 3, 0, 8, 4],
  BCACAA: [[2, 8, 1, 3, 2], 2, 4, 10, 2]
};
const counts = Array(5).fill(0);
const reports = Array(3).fill(0);
let zeroEnergyTurns = 0;

for (let number = 0; number < 3 ** 6; number++) {
  const route = Array.from(number.toString(3).padStart(6, '0'), Number);
  const name = route.map(index => 'ABC'[index]).join('');
  let state = rules.make();
  let finalSnapshot;
  for (const [turn, index] of route.entries()) {
    const before = state.stats.slice();
    const records = state.history.map(entry => entry.record);
    if (turn === 5) finalSnapshot = { stats: before, records };
    if (before[4] === 0) zeroEnergyTurns++;
    const expected = events[turn].choices[index];
    state = rules.choose({ ...state, stage: 'event' }, index);
    assert.equal(state.history.length, turn + 1, name);
    assert.equal(rules.choose(state, index), state, name);
    const entry = state.history.at(-1);
    assert.equal(entry.record, expected.record, name);
    assert.equal(entry.hours + entry.rest, 2, name);
    assert.deepEqual(entry.before, before, name);
    assert.equal(entry.after[4], Math.min(10, Math.max(0, Math.min(10, before[4] + expected.delta[4])) + entry.rest), name);
    state.stats.forEach((value, i) => assert(Number.isInteger(value) && value >= 0 && value <= (i === 4 ? 10 : 20), name));
    assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(state))), state, name);
  }
  const { action, rest } = rules.totals(state);
  assert.equal(action + rest, 12, name);
  assert.deepEqual(state.ddl.snapshot, finalSnapshot, name);
  const [a, c, , s, e] = finalSnapshot.stats;
  const got = record => finalSnapshot.records.includes(record);
  const base = Number(got('outline')) + Number(got('check')) - Number(e <= 2);
  const options = [
    2 + Number(a >= 4),
    2 + Number(got('partner') || got('split')) + Number(c >= 4),
    1 + Number(s >= 5)
  ];
  assert.equal(state.ddl.progress, Math.max(0, base + options[route[5]]), name);
  const [A, C, R, S] = state.stats;
  const qualifies = [
    route[5] === 2 && S >= 6,
    state.ddl.progress >= 3 && A >= 6,
    C >= 5 && R >= 3 && got('split'),
    R >= 5,
    true
  ];
  const matched = qualifies.map((yes, index) => yes && !qualifies.slice(0, index).some(Boolean));
  assert.equal(matched.filter(Boolean).length, 1, name);
  assert.equal(state.outcome, matched.indexOf(true), name);
  assert.equal(state.ddl.report, state.ddl.progress >= 3 ? 2 : state.ddl.progress === 2 ? 1 : 0, name);
  counts[state.outcome]++;
  reports[state.ddl.report]++;
  if (samples[name]) assert.deepEqual([state.stats, state.ddl.progress, state.outcome, action, rest], samples[name], name);
}
assert.deepEqual(counts, [177, 58, 31, 112, 351]);
assert(reports.every(count => count > 0));
assert(zeroEnergyTurns > 0);
const currentSave = rules.choose({ ...rules.make(), stage: 'event', line: 3 }, 1);
const { line, ...legacySave } = currentSave;
assert.deepEqual(rules.restore({ ...legacySave, version: 1 }), { ...currentSave, pace: 'full', timeFrom: 1 });
assert.equal(rules.restore({ ...currentSave, line: 2 }).line, 2);
assert.throws(() => rules.restore({ ...currentSave, line: -1 }));
assert.throws(() => rules.restore({ ...rules.make(), version: -1 }));
assert.throws(() => rules.restore({ ...rules.make(), stats: [400, 0, 0, 0, 6] }));
console.log('729 条路线、5 条指定样例全部通过。');
console.table(rules.endings.map((结局, index) => ({ 结局, 路线数: counts[index] })));
console.log('报告路线数（草稿／核心版／完整）', reports);
