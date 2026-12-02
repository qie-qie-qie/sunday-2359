const assert = require('node:assert/strict');
const rules = require('../js/rules.js');
const combat = require('../js/battle.js');

function route(letters) {
  let state = rules.make();
  for (const letter of letters) state = rules.choose({ ...state, stage: 'event' }, 'ABC'.indexOf(letter));
  return state;
}

const prepared = route('ABBBCC');
const delayed = route('BCACAA');
assert.equal(combat.setup(prepared.ddl).health, 96);
assert.equal(combat.setup(delayed.ddl).health, 132);
assert(combat.setup(prepared.ddl).damage > combat.setup(delayed.ddl).damage);
const start = combat.create(prepared.ddl);
const missed = combat.attack(start, prepared.ddl);
assert.equal(missed.enemyHp, start.enemyHp);
assert.equal(missed.cooldown, combat.COOLDOWN);
assert.equal(combat.attack(missed, prepared.ddl), missed);

let battle = start;
for (let i = 0; i < 160; i++) battle = combat.advance(battle, 0);
assert.equal(combat.rage(battle), 1);
assert(combat.evasiveRadius(battle) > combat.evasiveRadius(start));
assert(battle.hp < start.hp);
const warning = { ...start, x: 50, target: 50, tick: 800, until: 819, phase: 'warning' };
let escape = warning;
let freeze = warning;
for (let i = 0; i < 19; i++) {
  escape = combat.advance(escape, 1);
  freeze = combat.advance(freeze, 0);
}
assert.equal(escape.hp, start.hp);
assert.equal(freeze.hp, start.hp - 31);
const earlyWarning = combat.advance({ ...start, until: 1 }, 0);
const lateWarning = combat.advance({ ...start, tick: 799, until: 800 }, 0);
assert(lateWarning.until - lateWarning.tick < earlyWarning.until - earlyWarning.tick);
assert.equal(combat.advance({ ...start, tick: combat.LIMIT - 1 }, 0).result, 'time');
const exhausted = combat.advance({ ...start, hp: 1, phase: 'warning', until: 1 }, 0);
assert.equal(exhausted.result, 'out');
assert.deepEqual(combat.restore(exhausted, prepared.ddl), exhausted);
const watching = combat.chooseDefeat(exhausted, true);
assert.equal(watching.adRemaining, 10000);
assert.equal(combat.chooseDefeat(watching, false), watching);
const almost = combat.watch(watching, 9999, prepared.ddl);
assert.equal(almost.hp, 0);
assert.deepEqual(combat.restore(almost, prepared.ddl), almost);
const revived = combat.watch(almost, 1, prepared.ddl);
assert.equal(revived.hp, combat.setup(prepared.ddl).focus);
assert.equal(revived.enemyHp, exhausted.enemyHp);
assert.equal(revived.tick, exhausted.tick);
assert.equal(revived.result, '');
const failed = combat.chooseDefeat(exhausted, false);
assert.equal(failed.result, 'failed');
assert.deepEqual(combat.restore(failed, prepared.ddl), failed);


for (let i = 0; i < 729; i++) {
  const state = route(i.toString(3).padStart(6, '0').replace(/[012]/g, char => 'ABC'[char]));
  let fight = combat.create(state.ddl);
  while (!fight.result) {
    const distance = fight.enemyX - fight.x;
    if (Math.abs(distance) <= combat.RANGE && !fight.cooldown) fight = combat.attack(fight, state.ddl);
    const move = fight.phase === 'warning'
      ? (fight.target < 50 ? 1 : -1)
      : Math.abs(distance) > 20 ? Math.sign(distance) : 0;
    fight = combat.advance(fight, move);
  }
  assert.equal(fight.result, 'win');
  const persisted = { ...state, stage: 'battle', battle: fight };
  assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(persisted))), persisted);
}
const checkpoint = { ...prepared, stage: 'battle', battle };
assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(checkpoint))), checkpoint);
const { battle: absent, ...old } = prepared;
assert.equal(rules.restore({ ...old, version: 2 }).battle, null);
assert.throws(() => rules.restore({ ...prepared, stage: 'report', battle }));
console.log('战斗通过：准备加成、冷却、拖延升级、高压可躲、超时、存档；729 种开战配置均可获胜。');
