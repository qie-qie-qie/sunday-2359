(function () {
  const TICK_MS = 50;
  const LIMIT = 48 * 1000 / TICK_MS;
  const RAGE_INTERVAL = 8 * 1000 / TICK_MS;
  const COOLDOWN = 42;
  const RANGE = 34;
  const AD_MS = 10000;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function setup(ddl) {
    const records = ddl.snapshot.records;
    const preparation = Number(records.includes('outline')) + Number(records.includes('check')) +
      Number(records.includes('partner') || records.includes('split'));
    return {
      preparation, pressure: 3 - preparation, health: 96 + (3 - preparation) * 12,
      focus: 56 + ddl.snapshot.stats[4] * 3, damage: 24 + ddl.progress * 2
    };
  }

  function create(ddl) {
    const { health, focus } = setup(ddl);
    return {
      tick: 0, x: 20, enemyX: 79, hp: focus, enemyHp: health, cooldown: 0,
      phase: 'hunt', until: 34, target: 20, facing: 1, swing: 0,
      result: '', message: '专注击的距离有限。先靠近纸团怪，再留意地面的预警。'
    };
  }

  function rage(battle) {
    return Math.min(5, Math.floor(battle.tick / RAGE_INTERVAL));
  }

  function evasiveRadius(battle) {
    return 8.5 + rage(battle) * 1.7;
  }

  function attack(battle, ddl) {
    if (battle.result || battle.cooldown > 0) return battle;
    const hit = Math.abs(battle.enemyX - battle.x) <= RANGE;
    const enemyHp = Math.max(0, battle.enemyHp - (hit ? setup(ddl).damage : 0));
    return {
      ...battle, enemyHp, cooldown: COOLDOWN, swing: 8,
      facing: battle.enemyX >= battle.x ? 1 : -1,
      result: enemyHp === 0 ? 'win' : '',
      message: hit ? (enemyHp === 0 ? '最后一团乱掉的纸散开了。' : '专注击命中！留意下一次落点。')
        : '离纸团怪太远。靠近一点，再用专注击。'
    };
  }

  function advance(battle, movement) {
    if (battle.result) return battle;
    const next = {
      ...battle, tick: Math.min(LIMIT, battle.tick + 1), cooldown: Math.max(0, battle.cooldown - 1),
      swing: Math.max(0, battle.swing - 1)
    };
    if (movement) {
      next.x = clamp(next.x + movement * 1.25, 5, 95);
      next.facing = Math.sign(movement);
    }
    const level = rage(next);
    if (next.tick % RAGE_INTERVAL === 0) next.message = '拖延加深：纸团怪的预警缩短，落点范围和伤害增加。';
    if (next.phase === 'hunt') {
      const step = 0.55 + level * 0.09;
      const distance = next.x - next.enemyX;
      if (Math.abs(distance) > 15) next.enemyX = clamp(next.enemyX + Math.sign(distance) * step, 7, 93);
      if (next.tick >= next.until) {
        next.phase = 'warning';
        next.target = next.x;
        next.until = next.tick + 24 - level;
        next.message = '纸团怪锁定了地上的位置！走出预警区域。';
      }
    } else if (next.phase === 'warning' && next.tick >= next.until) {
      next.phase = 'impact';
      next.until = next.tick + 9;
      const hit = Math.abs(next.x - next.target) <= evasiveRadius(next);
      if (hit) next.hp = Math.max(0, next.hp - 11 - level * 4);
      next.message = hit ? '被纸页打中了。下一次看到预警就移动。' : '成功避开落点！有距离就可以回击。';
    } else if (next.phase === 'impact' && next.tick >= next.until) {
      next.phase = 'hunt';
      next.until = next.tick + 24 - level * 2;
    }
    if (!next.hp) {
      next.result = 'out';
      next.message = '专注耗尽。';
    } else if (next.tick >= LIMIT) {
      next.result = 'time';
      next.message = '倒计时结束。回到课程平台处理已经完成的内容。';
    }
    return next;
  }

  function chooseDefeat(battle, watchAd) {
    if (battle.result !== 'out' || battle.adRemaining !== undefined) return battle;
    return watchAd
      ? { ...battle, adRemaining: AD_MS }
      : { ...battle, result: 'failed', message: '你结束了这次挑战，获得称号「ddl之敌」。' };
  }

  function watch(battle, elapsed, ddl) {
    if (battle.result !== 'out' || battle.adRemaining === undefined) return battle;
    const remaining = battle.adRemaining - elapsed;
    if (remaining > 0) return { ...battle, adRemaining: remaining };
    const { adRemaining, ...previous } = battle;
    return {
      ...previous, hp: setup(ddl).focus, result: '', phase: 'hunt', until: battle.tick + 26,
      message: '已满血复活！纸团怪的体力和拖延强度保持原样。'
    };
  }

  function restore(data, ddl) {
    if (!data || !ddl) throw new Error('invalid encounter');
    const { focus, health } = setup(ddl);
    const bounded = (value, min, max, integer = true) =>
      Number.isFinite(value) && (!integer || Number.isInteger(value)) && value >= min && value <= max;
    if (!bounded(data.tick, 0, LIMIT) || !bounded(data.hp, 0, focus) ||
        !bounded(data.enemyHp, 0, health) || !bounded(data.cooldown, 0, COOLDOWN) ||
        !bounded(data.until, 0, LIMIT + 34) || !bounded(data.swing, 0, 8) ||
        !bounded(data.x, 5, 95, false) || !bounded(data.enemyX, 7, 93, false) ||
        !bounded(data.target, 5, 95, false) || ![-1, 1].includes(data.facing) ||
        !['hunt', 'warning', 'impact'].includes(data.phase) ||
        !['', 'win', 'out', 'failed', 'time', 'retreat'].includes(data.result) || typeof data.message !== 'string' ||
        (data.result === 'win') !== (data.enemyHp === 0) ||
        (['out', 'failed'].includes(data.result) !== (data.hp === 0)) ||
        (data.adRemaining !== undefined && (data.result !== 'out' || !bounded(data.adRemaining, 1, AD_MS))) ||
        (data.result === 'time' && data.tick !== LIMIT)) throw new Error('invalid encounter state');
    return { ...data, message: data.message.slice(0, 90) };
  }

  const battle = { TICK_MS, LIMIT, COOLDOWN, RANGE, setup, create, rage, evasiveRadius, attack, advance, chooseDefeat, watch, restore };
  if (typeof module !== 'undefined') module.exports = battle;
  else window.DDLBattle = battle;
})();
