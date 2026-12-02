(function () {
  const times = ['18:15—18:45', '18:45—19:15', '19:15—19:45'];
  const cards = {
    office: { title: '赶助教答疑', detail: '只赶得上第一格。学业 +1，可补上翘课漏的例题。' },
    friend: { title: '陪林栀去取票', detail: '她只在第二格等你。赶上则联结 +2。' },
    club: { title: '去 C 楼帮忙布展', detail: '前两格都行，之后人散了。赶上则实践 +2。' },
    draft: { title: '写报告提纲', detail: '任意一格。晚上报告进度 +1。' },
    redo: { title: '重算已交的作业', detail: '任意一格。学业 +1，可补掉 AI 作业的漏洞。' },
    rest: { title: '回宿舍眯一会', detail: '任意一格。精力 +2。' }
  };

  function valid(slots) {
    if (!Array.isArray(slots) || slots.length !== times.length) return false;
    const scheduled = slots.filter(id => id !== null);
    return scheduled.every(id => Object.hasOwn(cards, id)) && new Set(scheduled).size === scheduled.length;
  }

  function move(slots, id, destination) {
    const source = slots.indexOf(id);
    if (!Object.hasOwn(cards, id) || destination < -1 || destination >= times.length ||
        !Number.isInteger(destination) || source === destination) return slots;
    const next = [...slots];
    if (source !== -1) next[source] = destination === -1 ? null : slots[destination];
    if (destination !== -1) next[destination] = id;
    return next;
  }

  function assess(life, slots) {
    const [first, second] = slots;
    const office = first === 'office';
    const club = first === 'club' || second === 'club';
    const friend = second === 'friend';
    const redo = slots.includes('redo');
    const draft = slots.includes('draft');
    const rest = slots.includes('rest');
    const skipped = life['early-class'] === 1;
    const usedAI = life['homework-submit'] === 1;
    const self = life['homework-submit'] === 0;
    const scores = [];
    if (draft) scores.push(['傍晚写了报告提纲', 1]);
    if (skipped) scores.push([office ? '答疑补上了早课的例题' : '翘课后漏掉了例题', office ? 0 : -1]);
    if (usedAI) scores.push([redo ? '重算过 AI 代写的题' : 'AI 代写的推导还没核对', redo ? 0 : -1]);
    const missed = [];
    if (slots.includes('office') && !office) missed.push('你赶到时助教已经走了。');
    if (slots.includes('club') && !club) missed.push('到 C 楼时，帮布展的人都散了。');
    if (slots.includes('friend') && !friend) missed.push('取票时段没对上，林栀先走了。');
    const moments = [
      skipped && '早八多睡了一会儿，精力 +2。',
      usedAI && '交完 AI 写的作业后提早收工，精力 +2。',
      self && '亲手写完的作业，学业 +1。',
      office && '赶上了助教，学业 +1。',
      club && '帮社团布完展，实践 +2。',
      friend && '陪林栀取到票，联结 +2。',
      redo && '重算了两道题，学业 +1。',
      rest && '补了半小时的觉，精力 +2。'
    ].filter(Boolean);
    return {
      delta: [Number(office) + Number(redo) + Number(self), club ? 2 : 0, friend ? 2 : 0, 0, 2 * (Number(skipped) + Number(usedAI) + Number(rest))],
      scores, missed, moments
    };
  }

  const planner = { times, cards, valid, move, assess };
  if (typeof module !== 'undefined') module.exports = planner;
  else window.WeekPlanner = planner;
})();
