const assert = require('node:assert/strict');
const story = require('../js/story.js');
const rules = require('../js/rules.js');

const timed = story.chapters.flat().filter(scene => scene.timing);
assert.equal(timed.length, 29);
for (const { timing, choices } of timed) {
  assert.equal(timing.minutes.length, choices.length);
  assert(timing.minutes.every(minutes => Number.isInteger(minutes) && minutes > 0));
  assert.notEqual(...timing.minutes);
}

function pickByTime(state, turn, longer) {
  const chapter = story.focusedChapters[turn];
  const life = { ...state.life };
  for (const { id, timing } of chapter) {
    const [first, second] = timing?.minutes || [1, 2];
    life[id] = Number(longer ? second > first : second < first);
  }
  return { ...state, life, stage: 'event', line: 0, sceneIndex: 0 };
}

const start = rules.make();
const spare = pickByTime(start, 0, false);
const busy = pickByTime(start, 0, true);
assert.equal(rules.dailyTime(spare).rest, 1);
assert(rules.dailyTime(busy).remaining < 0);
assert(rules.dailyTime(busy).rest < 0);
const rushed = rules.choose(busy, 0);
const rested = rules.choose(spare, 0);
assert(rushed.stats[4] < rested.stats[4]);
assert(rushed.stats[2] > rested.stats[2]);
assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(rushed))), rushed);

// A posted version-six save keeps its settled values after the update.
const oldFeedback = rules.choose({ ...busy, timeFrom: 6 }, 0);
const restored = rules.restore({ ...oldFeedback, version: 6 });
assert.equal(restored.timeFrom, 1);
assert.deepEqual(restored.stats, oldFeedback.stats);
assert.deepEqual(restored.life, oldFeedback.life);

let state = start;
for (const choice of [0, 0, 0, 0, 0]) {
  state = rules.choose({ ...state, stage: 'event' }, choice);
}
const evening = { ...state, stats: [1, 1, 1, 1, 3] };
const restedEvening = rules.choose(pickByTime(evening, 5, false), 0);
const busyEvening = rules.choose(pickByTime(evening, 5, true), 0);
assert.equal(restedEvening.ddl.snapshot.stats[4], 4);
assert.equal(busyEvening.ddl.snapshot.stats[4], 1);
assert.equal(restedEvening.ddl.progress - busyEvening.ddl.progress, 1);
console.log('29 段日常的用时、机动预算、精力代价、DDL 带入和旧档兼容通过。');
