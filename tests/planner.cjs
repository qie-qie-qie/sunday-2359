const assert = require('node:assert/strict');
const rules = require('../js/rules.js');
const planner = require('../js/planner.js');

const life = { 'early-class': 1, 'homework-submit': 1 };
const clean = planner.assess({}, ['office', 'friend', 'draft']);
assert.deepEqual(clean.delta, [1, 0, 2, 0, 0]);
const missed = planner.assess(life, ['draft', 'office', 'club']);
assert.equal(missed.missed.length, 2);
assert.equal(missed.scores.reduce((sum, [, value]) => sum + value, 0), -1);
const recovered = planner.assess(life, ['office', 'draft', 'redo']);
assert.deepEqual(recovered.delta, [2, 0, 0, 0, 4]);
assert.equal(recovered.scores.reduce((sum, [, value]) => sum + value, 0), 1);
assert.equal(planner.assess({ 'homework-submit': 0 }, ['draft', 'friend', 'rest']).delta[0], 1);

let state = { ...rules.make(), life };
for (const index of [1, 2, 2, 2, 0]) state = rules.choose({ ...state, stage: 'event' }, index);
state = { ...state, stage: 'planner' };
assert.equal(rules.lockSchedule(state), state);
state.schedule = planner.move(state.schedule, 'office', 0);
assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(state))), state);
state.schedule = planner.move(state.schedule, 'draft', 1);
assert.deepEqual(planner.move(state.schedule, 'office', 1), ['draft', 'office', null]);
assert.deepEqual(planner.move(state.schedule, 'draft', -1), ['office', null, null]);
assert.equal(planner.valid(['office', 'office', 'draft']), false);
const weak = rules.lockSchedule({ ...state, schedule: ['draft', 'office', 'club'] });
const strong = rules.lockSchedule({ ...state, schedule: ['office', 'draft', 'redo'] });
assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(strong))), strong);
assert.equal(rules.lockSchedule(strong), strong);
const expected = [weak, strong].map(run => rules.choose({ ...run, stage: 'event' }, 0));
assert.deepEqual(expected.map(run => run.ddl.report), [0, 2]);
for (const run of expected) assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(run))), run);

// An older save already at Thursday's first scene keeps the same dialogue after insertion.
let legacy = rules.make();
for (const index of [0, 0]) legacy = rules.choose({ ...legacy, stage: 'event' }, index);
legacy = { ...legacy, version: 4, stage: 'interlude', sceneIndex: 0, line: 1 };
assert.equal(rules.currentScene(rules.restore(legacy)).id, 'after-invite');
console.log('排程通过：时段冲突、互换、恢复旧存档、两种取舍实际改变报告结果。');
