(function () {
  const events = typeof module !== 'undefined' ? require('./events.js') : window.GameEvents;
  const combat = typeof module !== 'undefined' ? require('./battle.js') : window.DDLBattle;
  const story = typeof module !== 'undefined' ? require('./story.js') : window.WeekStory;
  const planner = typeof module !== 'undefined' ? require('./planner.js') : window.WeekPlanner;
  const version = 7;
  const labels = ['学业', '实践', '联结', '自省', '精力'];
  const endings = ['重新掌舵', '稳步深耕', '一起成事', '有来有往', '下一页待续'];
  const reports = ['保留草稿', '核心版提交', '完整提交'];
  const clamp = (number, max) => Math.min(max, Math.max(0, number));
  const has = (state, record) => state.history.some(entry => entry.record === record);
  const make = () => ({
    version, stage: 'intro', stats: [0, 0, 0, 0, 6], history: [], goal: '', originalGoal: '',
    ddl: null, outcome: null, reflection: '', line: 0, battle: null, life: {}, sceneIndex: 0, schedule: [null, null, null], scheduleLocked: false, pace: 'short', timeFrom: 0
  });

  function planDDL(state, index) {
    const snapshot = { stats: [...state.stats], records: state.history.map(entry => entry.record) };
    const [academic, practice, , reflection, energy] = snapshot.stats;
    const includes = record => snapshot.records.includes(record);
    const scores = [
      ['方案基础进度', index === 2 ? 1 : 2],
      ['已有报告提纲', Number(includes('outline'))],
      ['已有核对笔记', Number(includes('check'))]
    ];
    if (index === 0) scores.push(['进入回合时学业 ≥ 4', Number(academic >= 4)]);
    if (index === 1) {
      scores.push(['有共同学习或分工交接记录', Number(includes('partner') || includes('split'))]);
      scores.push(['进入回合时实践 ≥ 4', Number(practice >= 4)]);
    }
    if (index === 2) scores.push(['进入回合时自省 ≥ 5', Number(reflection >= 5)]);
    scores.push(['进入回合时精力 ≤ 2', -1 * Number(energy <= 2) || 0]);
    if (state.scheduleLocked) scores.push(...planner.assess(state.life, state.schedule).scores);
    const progress = Math.max(0, scores.reduce((sum, [, points]) => sum + points, 0));
    return { snapshot, scores, progress, report: progress >= 3 ? 2 : progress === 2 ? 1 : 0 };
  }

  function getEnding(state) {
    const [academic, practice, connection, reflection] = state.stats;
    if (has(state, 'resize') && reflection >= 6) return 0;
    if (state.ddl.report === 2 && academic >= 6) return 1;
    if (practice >= 5 && connection >= 3 && has(state, 'split')) return 2;
    if (connection >= 5) return 3;
    return 4;
  }

  function choose(state, index) {
    if (state.stage !== 'event') return state;
    const turn = state.history.length;
    const choice = events[turn]?.choices[index];
    if (!choice) return state;
    const daily = dailyTime(state, turn);
    const before = daily.recorded
      ? state.stats.map((value, i) => clamp(value + daily.delta[i], i === 4 ? 10 : 20))
      : state.stats;
    const ddl = turn === 5 ? planDDL({ ...state, stats: before }, index) : null;
    const rest = 2 - choice.hours;
    const afterAction = before.map((value, i) => clamp(value + choice.delta[i], i === 4 ? 10 : 20));
    const stats = [...afterAction];
    stats[4] = clamp(stats[4] + rest, 10);
    const entry = { ...choice, rest, before, afterAction, after: stats };
    const next = { ...state, stats, ddl, history: [...state.history, entry], stage: ddl ? 'ddl' : 'feedback', line: 0 };
    if (ddl) next.outcome = getEnding(next);
    return next;
  }

  function chapterAt(pace, turn) {
    return (pace === 'short' ? story.focusedChapters : story.chapters)[turn];
  }

  function dailyTime(state, turn = state.history.length) {
    const scenes = chapterAt(state.pace, turn)?.filter(scene => scene.timing) || [];
    const budget = scenes.reduce((sum, scene) => sum + Math.min(...scene.timing.minutes), state.pace === 'short' ? 7 : 10);
    const delta = [0, 0, 0, 0, 0];
    let spent = 0;
    let recorded = 0;
    if (turn >= state.timeFrom) {
      for (const scene of scenes) {
        const index = state.life[scene.id];
        if (index === undefined) continue;
        recorded++;
        const { minutes, gain } = scene.timing;
        spent += minutes[index];
        if (minutes[index] > minutes[1 - index]) delta[gain]++;
      }
    }
    const remaining = budget - spent;
    const rest = !recorded ? 0 : remaining >= 5 ? 1 : remaining < 0 ? -Math.min(3, Math.ceil(-remaining / 6)) : 0;
    delta[4] += rest;
    return { budget, spent, remaining, rest, recorded, count: scenes.length, delta };
  }

  function currentScene(state) {
    return state.stage === 'interlude' ? chapterAt(state.pace, state.history.length)?.[state.sceneIndex] : undefined;
  }

  function chooseLife(state, index) {
    const scene = currentScene(state);
    if (!scene || (state.pace !== 'short' && state.line !== scene.lines.length - 1) || story.done(state, scene.id) || !scene.choices[index]) return state;
    return { ...state, life: { ...state.life, [scene.id]: index }, line: scene.lines.length };
  }

  function nextScene(state) {
    const scene = currentScene(state);
    if (!scene || !story.done(state, scene.id)) return state;
    const sceneIndex = state.sceneIndex + 1;
    return sceneIndex < chapterAt(state.pace, state.history.length).length
      ? { ...state, sceneIndex, line: 0 }
      : { ...state, stage: 'event', sceneIndex: 0, line: 0 };
  }

  function applySchedule(state) {
    const { delta } = planner.assess(state.life, state.schedule);
    const stats = state.stats.map((value, i) => clamp(value + delta[i], i === 4 ? 10 : 20));
    return { ...state, stats, scheduleLocked: true };
  }

  function lockSchedule(state) {
    if (state.stage !== 'planner' || state.history.length !== 5 || state.scheduleLocked ||
        !planner.valid(state.schedule) || state.schedule.includes(null)) return state;
    return { ...applySchedule(state), stage: 'interlude', sceneIndex: 0, line: 0 };
  }

  function replayFriday(state) {
    if (!['poster', 'reflection'].includes(state.stage) || state.history.length !== 6) return state;
    const history = state.history.slice(0, 5);
    const later = new Set(story.chapters[5].map(scene => scene.id));
    const life = Object.fromEntries(Object.entries(state.life).filter(([id]) => !later.has(id)));
    return {
      ...state, stage: 'planner', history, life, stats: [...history.at(-1).after],
      scheduleLocked: false, sceneIndex: 0, line: 0, ddl: null, battle: null, outcome: null, reflection: ''
    };
  }

  function totals(state) {
    return state.history.reduce((sum, entry) => ({
      action: sum.action + entry.hours,
      rest: sum.rest + entry.rest
    }), { action: 0, rest: 0 });
  }

  function restore(data) {
    if (!data || ![1, 2, 3, 4, 5, 6, version].includes(data.version) || !Array.isArray(data.history) || data.history.length > 6) {
      throw new Error('unsupported save');
    }
    const count = data.history.length;
    const allowed = count === 0 ? ['intro', 'interlude', 'event'] :
      count === 6 ? ['ddl', 'battle', 'report', 'poster', 'reflection'] : ['interlude', 'event', 'feedback'];
    if (count === 5 && data.version >= 5) allowed.push('planner');
    if (!allowed.includes(data.stage) || typeof data.goal !== 'string' || typeof data.reflection !== 'string' ||
        typeof data.originalGoal !== 'string' || data.version >= 2 && (!Number.isInteger(data.line) || data.line < 0)) {
      throw new Error('invalid save');
    }
    const pace = data.version >= 6 ? data.pace : 'full';
    if (!['short', 'full'].includes(pace)) throw new Error('invalid reading pace');
    const timeFrom = data.version === version ? data.timeFrom
      : count + Number(['interlude', 'event'].includes(data.stage));
    if (!Number.isInteger(timeFrom) || timeFrom < 0 || timeFrom > 6) throw new Error('invalid timing history');
    let replay = { ...make(), pace, timeFrom };
    let { life, sceneIndex, schedule, scheduleLocked } = replay;
    if (data.version >= 4) {
      ({ life, sceneIndex } = data);
      const visible = count + Number(['event', 'interlude'].includes(data.stage));
      const ids = new Set((pace === 'short' ? story.focusedChapters : story.chapters).slice(0, visible).flat().map(scene => scene.id));
      if (!life || typeof life !== 'object' || Array.isArray(life) ||
          Object.entries(life).some(([id, index]) => !ids.has(id) || ![0, 1].includes(index)) ||
          !Number.isInteger(sceneIndex) || sceneIndex < 0) throw new Error('invalid story progress');
    }
    if (data.version >= 5) {
      ({ schedule, scheduleLocked } = data);
      if (!planner.valid(schedule) || typeof scheduleLocked !== 'boolean' ||
          (scheduleLocked && (count < 5 || schedule.includes(null) || ['planner', 'feedback'].includes(data.stage))) ||
          (!scheduleLocked && data.stage !== 'planner' && schedule.some(id => id !== null))) {
        throw new Error('invalid schedule');
      }
    }
    if (data.stage === 'interlude') {
      if (data.version === 4 && count === 2) sceneIndex++;
      const chapter = chapterAt(pace, count);
      const scene = chapter?.[sceneIndex];
      if (data.version < 4 || !scene || data.line > scene.lines.length ||
          story.done({ life }, scene.id) !== (data.line === scene.lines.length) ||
          chapter.some((entry, i) => (i < sceneIndex && (pace === 'short' || entry.id !== 'early-class') && !Object.hasOwn(life, entry.id)) ||
            (i > sceneIndex && Object.hasOwn(life, entry.id)))) throw new Error('invalid story scene');
    }
    replay = { ...replay, life, schedule };
    for (const entry of data.history) {
      const index = ['A', 'B', 'C'].indexOf(entry?.letter);
      if (index < 0) throw new Error('invalid choice');
      replay = choose({ ...replay, stage: 'event' }, index);
      if (scheduleLocked && replay.history.length === 5) replay = applySchedule(replay);
    }
    if (JSON.stringify(data.stats) !== JSON.stringify(replay.stats) || data.outcome !== replay.outcome ||
        JSON.stringify(data.ddl) !== JSON.stringify(replay.ddl) ||
        data.history.some((entry, index) => entry.record !== replay.history[index].record)) {
      throw new Error('invalid settlement');
    }
    const battle = data.version >= 3 && data.battle ? combat.restore(data.battle, replay.ddl) : null;
    if ((data.stage === 'battle' && data.version < 3) ||
        (battle && !['battle', 'report', 'poster', 'reflection'].includes(data.stage)) ||
        (battle && data.stage !== 'battle' && !battle.result)) throw new Error('invalid battle stage');
    return { ...replay, battle, sceneIndex, stage: data.stage, line: data.version === 1 ? 0 : data.line,
      goal: data.goal.slice(0, 36), originalGoal: data.originalGoal.slice(0, 36), reflection: data.reflection.slice(0, 50) };
  }

  const rules = { version, labels, endings, reports, make, has, choose, currentScene, chooseLife, nextScene, dailyTime, lockSchedule, replayFriday, planDDL, getEnding, totals, restore };
  if (typeof module !== 'undefined') module.exports = rules;
  else window.GameRules = rules;
})();
