const assert = require('node:assert/strict');
const rules = require('../js/rules.js');
const story = require('../js/story.js');

assert.equal(story.chapters.flat().length, 31);
assert.equal(new Set(story.chapters.flat().map(scene => scene.id)).size, 31);

for (const pick of [0, 1]) {
  let state = { ...rules.make(), pace: 'full' };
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
assert.deepEqual(rules.restore(oldSave), { ...rules.make(), stage: 'event', line: 2, pace: 'full', timeFrom: 1 });
assert.throws(() => rules.restore({ ...rules.make(), stage: 'interlude', sceneIndex: 2 }));
let focused = rules.make();
for (const chapter of story.focusedChapters) {
  focused = { ...focused, stage: 'interlude', sceneIndex: 0, line: 0 };
  for (const scene of chapter) {
    assert.equal(rules.currentScene(focused), scene);
    assert.equal(focused.line, 0);
    focused = rules.chooseLife(focused, 1);
    assert.equal(story.picked(focused, scene.id, 1), true);
    focused = rules.nextScene(rules.restore(JSON.parse(JSON.stringify(focused))));
  }
  assert.equal(focused.stage, 'event');
  focused = rules.choose(focused, 1);
}
assert.equal(Object.keys(focused.life).length, 18);
assert.equal(focused.life['early-class'], 1);
assert.equal(focused.life['homework-submit'], 1);
console.log('重点和完整模式的事件顺序、分支记录、跨幕进度和旧存档通过。');
