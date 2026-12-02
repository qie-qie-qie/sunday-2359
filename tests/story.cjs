const assert = require('node:assert/strict');
const rules = require('../js/rules.js');
const story = require('../js/story.js');

assert.equal(story.chapters.flat().length, 31);
assert.equal(new Set(story.chapters.flat().map(scene => scene.id)).size, 31);

for (const pick of [0, 1]) {
  let state = rules.make();
  for (const [turn, chapter] of story.chapters.entries()) {
    state = { ...state, stage: 'interlude', sceneIndex: 0, line: 0 };
    for (const [index, scene] of chapter.entries()) {
      const stats = state.stats;
      assert.equal(rules.currentScene(state), scene);
      assert.equal(state.sceneIndex, index);
      assert(scene.lines.length >= 2);
      assert.equal(rules.chooseLife(state, pick), state);
      assert.equal(rules.nextScene(state), state);
      state = { ...state, line: scene.lines.length - 1 };
      assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(state))), state);
      state = rules.chooseLife(state, pick);
      assert.equal(story.picked(state, scene.id, pick), true);
      assert.equal(rules.chooseLife(state, 1 - pick), state);
      assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(state))), state);
      state = rules.nextScene(state);
      assert.equal(state.stats, stats);
      assert.equal(state.history.length, turn);
    }
    assert.equal(state.stage, 'event');
    state = rules.choose(state, pick);
  }
  assert.equal(Object.keys(state.life).length, 31);
  assert(story.aftermath(state)[1].includes(pick === 0 ? '句号' : '三个版本'));
  assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(state))), state);
}
const oldSave = { ...rules.make(), version: 3, stage: 'event', line: 2 };
assert.deepEqual(rules.restore(oldSave), { ...rules.make(), stage: 'event', line: 2 });
assert.throws(() => rules.restore({ ...rules.make(), stage: 'interlude', sceneIndex: 2 }));
console.log('31 段日常事件的两种回应、逐句存档、跨幕进度和旧存档通过。');
