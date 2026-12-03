(function () {
  const events = window.GameEvents;
  const rules = window.GameRules;
  const dialogue = window.GameDialogue;
  const story = window.WeekStory;
  const planner = window.WeekPlanner;
  const endings = window.GameEndings;
  const art = window.GameArt;
  const battleView = window.DDLBattleView;
  const combat = window.DDLBattle;
  const screen = document.querySelector('#screen');
  const dialog = document.querySelector('#dialog');
  const warning = document.querySelector('#warning');
  const toast = document.querySelector('#toast');
  const saveKey = 'sunday2359.save';
  const settingsKey = 'sunday2359.reduceMotion';
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const goalIdeas = ['给重要的功课留一段完整时间', '答应别人的事，按约定完成', '给自己留一点安静的时间'];
  const nextIdeas = ['给一件重要的事预留半小时', '领任务前，先说清能做哪一段', '留一段时间给朋友或自己'];
  let view = 'title';
  let state = null;
  let manualMotion = false;
  let battleSession = null;
  let stopPlanner;
  let toastTimer;
  let posterURL;
  let posterBlob;
  let linkFeedback = false;

  function escape(value) {
    return String(value).replace(/[&<>"']/g, character =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  }
  function warn(message) {
    warning.textContent = message;
    warning.hidden = !message;
  }
  function notify(message) {
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 3200);
  }
  function read() {
    try {
      manualMotion = localStorage.getItem(settingsKey) === 'true';
      const raw = localStorage.getItem(saveKey);
      if (!raw) return;
      try {
        state = rules.restore(JSON.parse(raw));
      } catch {
        warn('这份存档已损坏或版本不兼容。开始新游戏后会创建一份新存档。');
      }
    } catch {
      warn('浏览器无法读取本地存储。你可以继续试玩，刷新或关闭页面可能丢失进度。');
    }
  }
  function save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(state));
      warn('');
    } catch {
      warn('浏览器无法保存进度。你可以在当前页面继续，刷新或关闭页面可能丢失进度。');
    }
  }
  function reduced() {
    return manualMotion || systemMotion.matches;
  }
  function button(label, action, style = '') {
    return `<button type="button" class="btn ${style}" data-action="${action}">${label}</button>`;
  }
  function heading(title, meta = '') {
    return `${meta ? `<div class="meta">${meta}</div>` : ''}<h1 tabindex="-1">${title}</h1>`;
  }
  function timing(entry) {
    return `行动 ${entry.hours} 小时，休息 ${entry.rest} 小时`;
  }
  function signed(n) {
    return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0';
  }
  function clearView() {
    battleSession?.dispose();
    stopPlanner?.();
    stopPlanner = undefined;
    battleSession = null;
    if (posterURL) URL.revokeObjectURL(posterURL);
    posterURL = null;
    posterBlob = null;
  }
  function focusScreen() {
    screen.querySelector('h1')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function show(stage) {
    battleSession?.pause();
    state = { ...state, stage, line: 0, sceneIndex: 0 };
    save();
    view = 'game';
    render();
  }
  function start() {
    state = rules.make();
    show('intro');
  }
  function ruleText() {
    return `<ul class="rule-list">
      <li>课程报告在周日 23:59 截止。你为它预留的最后时段是周五 21:59—23:59。</li>
      <li>每幕有一点课间和路上的机动时间。花久一点能当场处理一件事；剩至少 5 分钟会补 1 点精力，超出则每 6 分钟扣 1 点精力（不足 6 分钟也算，最多扣 3 点）。</li>
      <li>六个主时段各有 2 小时，每回合选一项行动。前面的日常片段会留下不同的对话和后续。未使用的时间自动休息，每小时恢复 1 点精力。时间无法留到下一回合。</li>
      <li>先结算行动精力，并限制在 0—10，再加休息恢复并再次限制在范围内。精力为 0 也能继续。上课、三餐和正常睡眠发生在回合之外。</li>
      <li>学业、实践、联结、自省各为 0—20，记下这局经历。报告结果和成长称号分别结算。</li>
      <li>周五傍晚有三个各半小时的日程格。早点排答疑、按时到大礼堂，或者把时间留给工作和补觉。这 90 分钟单独安排，结果会进入报告和战斗。</li>
      <li>大战 DDL 中靠近纸团怪，用「专注击」，看到预警就移动。每 8 秒怪物变强。战斗结果记入手账。</li>
      <li>最后一回合以进入时的准备和精力计算报告进度。3 点及以上完整提交，2 点提交核心版，0 或 1 点保留草稿并发出说明。</li>
    </ul>`;
  }
  function meters() {
    return state.stats.map((value, index) => {
      const limit = index === 4 ? 10 : 20;
      const label = rules.labels[index];
      return `<div class="meter-row ${index === 4 ? 'energy' : ''}"><span>${label}</span><meter min="0" max="${limit}" value="${value}" aria-label="${label}"></meter><span>${value}/${limit}</span></div>`;
    }).join('');
  }
  function journalMarkup() {
    const totals = rules.totals(state);
    const log = state.history.map((entry, index) =>
      `<li><small>${events[index].day} · ${timing(entry)}</small>${entry.note}</li>`).join('');
    const scheduleReport = state.scheduleLocked ? planner.assess(state.life, state.schedule) : null;
    return `<div class="journal-panels">
        <section class="panel"><h2>本局成长</h2>${meters()}</section>
        <section class="panel"><h2>日程记录</h2><div class="hours">已安排 ${totals.action + totals.rest}/12 小时 · 行动 ${totals.action} · 休息 ${totals.rest}</div>
        ${log ? `<ol class="log">${log}</ol>` : '<p class="hours">做出第一个选择后，记录会出现在这里。</p>'}
        ${scheduleReport ? `<details><summary>周五傍晚日程</summary>
          <ul class="rule-list">${state.schedule.map((id, i) => `<li>${planner.times[i]} · ${planner.cards[id].title}</li>`).join('')}</ul>
          <p>${[...scheduleReport.moments, ...scheduleReport.missed].join('')}</p>
        </details>` : ''}
        ${state.battle?.result ? `<p class="hours">大战 DDL · ${battleView.results[state.battle.result]}</p>` : ''}</section></div>`;
  }
  function timeline(turn, done) {
    return `<ol class="timeline" aria-label="第 ${turn + 1} 回合，共 6 回合">${events.map((event, index) =>
      `<li class="${index < turn || (index === turn && done) ? 'done' : index === turn ? 'current' : ''}" title="${event.day}" ${index === turn ? 'aria-current="step"' : ''}></li>`).join('')}</ol>`;
  }
  function goalForm(isRevision) {
    return `<div class="inset goal-form">
      ${isRevision ? `<p>你原先写下的是：${state.originalGoal ? '“' + escape(state.originalGoal) + '”' : '还没写下具体目标'}。</p>` : ''}
      <label for="goal">本周最想保住的事 <small>（可选，最多 36 字，会出现在后面的对话里）</small></label>
      <input id="goal" data-input="goal" type="text" maxlength="36" value="${escape(state.goal)}" placeholder="写下一句，或从下面挑一句">
      <select data-input="goal-idea" aria-label="选择一个本周目标">
        <option value="">从例句中选择</option>${goalIdeas.map(idea => `<option>${idea}</option>`).join('')}
      </select>
    </div>`;
  }
  function sceneLines(turn) {
    return dialogue.resolve(dialogue.scenes[turn], state);
  }
  function activeBeat() {
    const { stage, history } = state;
    const turn = history.length;
    if (stage === 'intro') return { lines: dialogue.intro, turn: 0, title: '序章 · 空白的六格' };
    if (stage === 'interlude') {
      const scene = rules.currentScene(state);
      const lines = dialogue.resolve(scene.lines, state);
      if (story.done(state, scene.id)) {
        const [, speaker, reply] = scene.choices[state.life[scene.id]];
        lines.push([speaker, reply]);
      }
      return { lines, turn, title: scene.title, place: scene.place, time: scene.time };
    }
    if (stage === 'event') {
      const place = turn === 1 ? '北馆二层 · 林栀发来消息' : undefined;
      return { lines: sceneLines(turn), turn, title: events[turn].title, place };
    }
    if (stage === 'feedback' || stage === 'ddl') {
      const entry = history.at(-1);
      const lines = dialogue.response(entry);
      const place = turn === 2 ? { listen: '桃李园 · 紫荆操场', partner: '北馆二层 · 桃李园', spark: '紫荆操场' }[entry.record] : undefined;
      return { lines, turn: turn - 1, title: events[turn - 1].title, place, done: true };
    }
    if (stage === 'report') {
      return { lines: dialogue.report(state, endings.reportDetail), turn: 5, title: '提交之后', done: true };
    }
    return null;
  }
  function isQuick() { return state.pace === 'short'; }

  function stageMarkup({ lines, turn, title, place, time, done = false }, body = '', digest) {
    const event = events[turn];
    const index = Math.min(state.line, lines.length - 1);
    const displayed = digest || [lines[index]];
    const lastSpeaker = displayed.at(-1)[0];
    const portrait = displayed.findLast(([speaker]) => ['lin', 'chen', 'xu', 'zhou'].includes(speaker))?.[0];
    const script = displayed.map(([speaker, line]) => `<div class="vn-utterance">
          ${digest && speaker === 'narrator' ? '' : `<span class="speaker speaker-${speaker}">${dialogue.people[speaker]}</span>`}
          <p>${escape(line)}</p></div>`).join('');
    const backdrop = place ? [/图书馆|北馆/, /食堂|桃李园|紫荆操场/, /活动室|C 楼/, /自习室/, /展板/, /寝室|宿舍|公寓/].findIndex(pattern => pattern.test(place)) : -1;
    return `<section class="vn ${digest ? 'vn-compact' : ''}" data-scene="${backdrop === -1 ? turn : backdrop}" data-speaker="${lastSpeaker}">
      <div class="vn-landscape">
        <div class="vn-hud">
          <p class="vn-time">${time || (state.stage === 'intro' ? '周三中午' : event.day + ' · ' + event.time)}</p>
          <div class="vn-progress">${timeline(turn, done)}<span>${turn + 1} / 6</span></div>
        </div>
        ${portrait ? `<div class="vn-character portrait-${portrait}" aria-hidden="true"></div>` : ''}
        <div class="vn-location"><span>${place || dialogue.places[turn]}</span><h1 tabindex="-1">${title}</h1></div>
      </div>
      <div class="vn-script">
        <article class="vn-line" aria-live="polite" aria-atomic="true">${script}</article>
        ${body}
      </div>
    </section>`;
  }
  function continueLine(label = '继续对话') {
    return `<div class="vn-controls">${button(label, 'line', 'primary')}<span class="vn-key" aria-hidden="true">空格也可继续</span></div>`;
  }
  function timeSummary(daily, final = false) {
    const { spent, budget, remaining, rest, delta } = daily;
    const balance = remaining < 0 ? `超出 ${-remaining} 分钟` : `还剩 ${remaining} 分钟`;
    const effects = final ? delta.map((value, index) => value ? rules.labels[index] + ' ' + signed(value) : '').filter(Boolean) : [];
    const context = final && rest > 0 ? '留出了喘口气的时间' : final && rest < 0 ? '从休息里挤出了时间' : '';
    return `<div class="vn-time-budget ${remaining < 0 ? 'over-budget' : ''}">
      <strong>机动时间 ${spent} / ${budget} 分钟</strong><span>${balance}</span>
      ${effects.length ? `<small>${context ? context + ' · ' : ''}${effects.join(' · ')}</small>` : ''}</div>`;
  }
  function interludeMarkup() {
    const beat = activeBeat();
    const scene = rules.currentScene(state);
    const timeTracked = state.history.length >= state.timeFrom;
    const ledger = timeTracked ? timeSummary(rules.dailyTime(state)) : '';
    if (story.done(state, scene.id)) {
      return stageMarkup(beat, `${ledger}<div class="vn-controls">${button('接着看', 'side-next', 'primary')}</div>`,
        isQuick() ? beat.lines.slice(-1) : undefined);
    }
    if (!isQuick() && state.line < scene.lines.length - 1) return stageMarkup(beat, continueLine());
    const options = scene.choices.map(([line, , , stakes], index) => {
      let note = stakes;
      if (timeTracked && scene.timing) {
        const { minutes, gain } = scene.timing;
        note = `占 ${minutes[index]} 分钟 · ${minutes[index] > minutes[1 - index] ? rules.labels[gain] + ' +1' : '给后面的事留时间'}`;
      }
      return `<button type="button" class="choice side-choice" data-side="${index}">${escape(line)}${note ? `<small class="choice-risk">${escape(note)}</small>` : ''}</button>`;
    }).join('');
    return stageMarkup(beat, `${ledger}<div class="choice-list" aria-label="选择你的回应">${options}</div>`,
      isQuick() ? beat.lines : undefined);
  }
  function eventMarkup() {
    const beat = activeBeat();
    const { turn, lines } = beat;
    const atChoice = isQuick() || state.line >= lines.length - 1;
    const daily = rules.dailyTime(state);
    const energy = Math.max(0, Math.min(10, state.stats[4] + daily.delta[4]));
    const e6 = turn === 5;
    const preparation = e6 && (isQuick() || state.line >= 2) ? `<details class="inset prepare" ${atChoice ? '' : 'open'}>
      <summary>桌上的五条准备记录</summary><ol class="rule-list">${state.history.map(entry => `<li>${entry.note}</li>`).join('')}</ol>
      ${state.scheduleLocked ? `<p>傍晚排了：${state.schedule.map(id => planner.cards[id].title).join('、')}。</p>` : ''}
      <p>进入最后时段的精力是 ${energy}/10。行动卡将参考提纲、核对笔记、协作、傍晚排程和当前成长值。</p>
    </details>` : '';
    if (!atChoice) return stageMarkup(beat, preparation + continueLine());
    const options = events[turn].choices.map((choice, index) =>
      `<button type="button" class="choice" data-choice="${index}"><span class="letter">${choice.letter}</span><span>${dialogue.replies[choice.record][0]}</span><span class="hours">${choice.hours} 小时</span></button>`).join('');
    return stageMarkup(beat, `${daily.recorded ? timeSummary(daily, true) : ''}${preparation}
      ${turn === 4 && rules.has(state, 'priority') ? goalForm(true) : ''}
      <div class="choice-list" aria-label="选择你的回应">${options}</div>
      <p class="vn-hint">本回合 2 小时，余下时间自动休息。进入主时段时精力 ${energy}/10。</p>`,
      isQuick() ? lines.filter((_, index) => index !== 2) : undefined);
  }
  function feedback(entry, includeStory = true) {
    const gains = Array.from({ length: 5 }, (_, index) => {
      const diff = entry.after[index] - entry.before[index];
      return diff ? `<li class="${diff < 0 ? 'minus' : ''}">${rules.labels[index]} ${signed(diff)}</li>` : '';
    }).join('');
    const limited = entry.after[4] - entry.afterAction[4];
    return `${includeStory ? `<p class="scene">${entry.feedback}</p>` : ''}
      <ul class="changes" aria-label="本回合净变化">${gains || '<li>成长值与精力净变化 0</li>'}</ul>
      <div class="inset"><p><strong>日程</strong> · ${timing(entry)}，剩余可用时间 0 小时</p>
        <p><strong>精力</strong> · ${entry.before[4]} → ${entry.afterAction[4]} → ${entry.after[4]}（行动 ${signed(entry.delta[4])}，休息恢复 ${limited}${limited !== entry.rest ? '，达到精力上限' : ''}）</p>
        <p><strong>记下一笔</strong> · ${entry.note}</p>
      </div>`;
  }
  function feedbackMarkup() {
    const beat = activeBeat();
    if (!isQuick() && state.line < beat.lines.length - 1) return stageMarkup(beat, continueLine());
    const entry = state.history.at(-1);
    const next = state.history.length === 5 ? '排周五晚上的日程' : '进入下一幕';
    const daily = rules.dailyTime(state, state.history.length - 1);
    const details = (daily.recorded ? timeSummary(daily, true) : '') + feedback(entry, false);
    return stageMarkup(beat, `${isQuick() ? '<details><summary>成长与日程记录</summary>' + details + '</details>' : details}${entry.record === 'priority' ? goalForm(false) : ''}
      <div class="vn-controls">${button(next, 'next', 'primary')}</div>`, isQuick() ? beat.lines.slice(1) : undefined);
  }
  function scoreList() {
    return `<ul class="score-list">${state.ddl.scores.map(([label, points]) =>
      `<li><span>${label}</span><strong>${signed(points)}</strong></li>`).join('')}</ul>`;
  }
  function ddlMarkup() {
    const beat = activeBeat();
    if (!isQuick() && state.line < beat.lines.length - 1) return stageMarkup(beat, continueLine());
    return stageMarkup(beat, `<div class="vn-controls">${button('进入大战 DDL', 'battle', 'primary')}</div>`,
      isQuick() ? beat.lines.slice(1) : undefined);
  }
  function reportMarkup() {
    const beat = activeBeat();
    if (!isQuick() && state.line < beat.lines.length - 1) return stageMarkup(beat, continueLine());
    const entry = state.history.at(-1);
    const totals = rules.totals(state);
    return stageMarkup(beat, `<div class="inset"><strong>${rules.reports[state.ddl.report]} · 最终进度 ${state.ddl.progress} 点</strong>
      <p>行动 ${totals.action} 小时 · 自由休息 ${totals.rest} 小时</p>
      ${state.battle?.result ? `<p>大战 DDL · ${battleView.results[state.battle.result]}</p>` : ''}</div>
      <details><summary>回看行动卡与最后时段</summary>${scoreList()}${feedback(entry)}</details>
      <div class="vn-controls">${button('查看结局海报', 'poster', 'primary')}</div>`, isQuick() ? beat.lines : undefined);
  }
  function posterMarkup() {
    const content = endings.content(state);
    return `<section class="panel poster-layout">
      <div id="poster-preview">
        <canvas id="poster" class="poster-img" role="img" aria-label="${escape(content.title + '。' + content.quote + ' 报告结果：' + rules.reports[state.ddl.report] + '。' + rules.labels.slice(0,4).map((label, i) => label + state.stats[i]).join('，') + '。经历：' + content.notes.join('、'))}"></canvas>
        <p class="hours">海报支持下载，也可在图片生成后长按保存。</p>
      </div>
      <div>${heading(content.title, state.battle?.result === 'failed' ? '大战 DDL · 游戏失败' : '本周手账 · 成长称号')}
        <blockquote class="inset">“${content.quote}”</blockquote>
        <p>${content.story}</p>
        <p><strong>报告结果 · ${rules.reports[state.ddl.report]}</strong><br>${endings.reportDetail[state.ddl.report]}</p>
        <div class="actions">${button('查看结语', 'reflection', 'primary')}
          <a class="download" id="download" download="周日2359-${content.title}.png" hidden>下载 PNG 海报</a>
          ${button('重排周五傍晚', 'replay-friday')}
          ${button('复制游戏链接', 'copy')}<button type="button" class="btn" data-action="share" hidden>系统分享</button>
        </div>
        <p class="hours" id="poster-status" role="status">正在生成 PNG 海报…</p>
        ${location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname) ? '<p class="hours">当前是本地预览地址。同学需要使用部署后的网页地址才能打开游戏。</p>' : ''}
      </div></section>`;
  }
  function makePoster() {
    const canvas = screen.querySelector('#poster');
    const download = screen.querySelector('#download');
    const status = screen.querySelector('#poster-status');
    const share = screen.querySelector('[data-action="share"]');
    try {
      art.poster(canvas, state, endings.content(state));
      canvas.toBlob(blob => {
        if (!canvas.isConnected) return;
        if (!blob) { status.textContent = '海报图片生成失败。返回后重新打开海报可再试一次。'; return; }
        posterBlob = blob;
        posterURL = URL.createObjectURL(blob);
        const img = new Image();
        img.className = 'poster-img';
        img.alt = canvas.getAttribute('aria-label');
        img.width = canvas.width;
        img.height = canvas.height;
        img.onload = () => { if (canvas.isConnected) canvas.replaceWith(img); };
        img.src = posterURL;
        download.href = posterURL;
        download.hidden = false;
        status.textContent = 'PNG 已生成 · 1040 × 1400';
        share.hidden = typeof navigator.share !== 'function';
      }, 'image/png');
    } catch {
      status.textContent = '当前浏览器无法生成海报图片。';
    }
  }
  function endingLines() {
    const content = endings.content(state);
    const paragraphs = [['narrator', content.story], ...content.reflection.map(line => ['you', line])];
    const note = story.aftermath(state);
    if (note) paragraphs.push(note);
    if (state.goal && rules.has(state, 'priority')) {
      paragraphs.push(['you', `这一周我想保住的是“${state.goal}”。下周还愿意为它留出哪一段？`]);
    }
    return paragraphs;
  }
  function reflectionMarkup() {
    const lines = endingLines();
    const complete = state.line >= lines.length;
    const last = state.line >= lines.length - 1;
    const controls = `<div class="vn-controls">
      ${last ? '' : button('继续结语', 'line', 'primary')}
      ${complete ? '' : button('显示全文', 'reveal')}
      ${button('返回海报', 'poster', last ? 'primary' : '')}</div>`;
    const next = last && state.outcome === 4 && state.battle?.result !== 'failed' ? `<div class="inset goal-form"><label for="next-idea">下周想继续或调整的一件事</label>
      <select id="next-idea" data-input="reflection"><option value="">选一件愿意试的事</option>
      ${nextIdeas.map(idea => `<option ${idea === state.reflection ? 'selected' : ''}>${idea}</option>`).join('')}
      </select></div>` : '';
    if (complete) return `<section class="panel single page-turn">
      ${heading('给下一周的你', '手账结语')}
      <div class="reflection-text">${lines.map(([speaker, line]) => `<p><strong>${dialogue.people[speaker]}</strong>　${escape(line)}</p>`).join('')}</div>
      ${next}${controls}</section>`;
    return stageMarkup({ lines, turn: 5, title: '给下一周的你', done: true }, next + controls);
  }
  function titleMarkup() {
    return `<section class="vn-cover">
      <div class="vn-cover-copy"><div class="kicker">校园视觉小说</div>
        <h1 tabindex="-1">周日 <span>23:59</span></h1>
        <p>周三到周五，有人等你回消息，有人等你交报告。</p>
        <div class="actions">${button('开始新游戏', 'new', 'primary')}${state ? button('继续游戏', 'continue') : ''}</div>
      </div>
    </section>`;
  }
  function introMarkup() {
    const beat = activeBeat();
    return stageMarkup(beat, `<div class="pace-choice">
      <div>${button('开始重点剧情', 'start-short', 'primary')}<small>18 段日常，铺垫和选项一起看</small></div>
      <div>${button('开始完整剧情', 'start-full')}<small>31 段日常，逐句看完整故事</small></div>
    </div><p class="vn-hint">两种模式都有时间预算、六个主事件、周五排程和 DDL 战斗。</p>`, beat.lines);
  }
  function openJournal() {
    const beat = activeBeat();
    const seen = beat ? (isQuick() || state.stage === 'intro' ? [...beat.lines] : beat.lines.slice(0, state.line + 1)) : [];
    if (beat && ['feedback', 'ddl'].includes(state.stage)) seen.unshift(...sceneLines(beat.turn));
    if (state.stage === 'reflection') seen.push(...endingLines().slice(0, state.line + 1));
    const moments = story.chapters.flatMap((chapter, turn) => chapter.filter(scene => story.done(state, scene.id)).map(scene => {
      const index = state.life[scene.id];
      const [selected] = scene.choices[index];
      const minutes = turn >= state.timeFrom ? scene.timing?.minutes[index] : undefined;
      return `<li><strong>${scene.title}</strong>${minutes ? ` · ${minutes} 分钟` : ''}<p>${escape(selected)}</p></li>`;
    }));
    const sideLog = moments.length ? `<details><summary>日常选择（${moments.length}）</summary><ol class="transcript">${moments.join('')}</ol></details>` : '';
    const transcript = seen.length ? `<details open><summary>本幕已读对话</summary><ol class="transcript">
      ${seen.map(([speaker, line]) => `<li><strong>${dialogue.people[speaker]}</strong><p>${escape(line)}</p></li>`).join('')}
      </ol></details>` : '';
    openDialog('本周手账', journalMarkup() + transcript + sideLog + button('关闭', 'close', 'primary'));
  }
  function advanceLine() {
    state.line++;
    save();
    render(true);
  }
  function render(advanceFocus = false) {
    clearView();
    document.body.dataset.reduce = reduced();
    document.querySelector('[data-action="journal"]').hidden = view !== 'game';
    if (view === 'title') {
      screen.innerHTML = titleMarkup();
    } else {
      const markup = { intro: introMarkup, interlude: interludeMarkup, planner: () => '<section id="planner" class="panel planner"></section>', event: eventMarkup, feedback: feedbackMarkup, ddl: ddlMarkup, battle: () => battleView.markup(state.ddl), report: reportMarkup, poster: posterMarkup, reflection: reflectionMarkup };
      screen.innerHTML = markup[state.stage]();
      if (state.stage === 'battle') {
        battleSession = battleView.mount(screen.querySelector('#battle'), state.ddl, () => state.battle, (battle, checkpoint) => {
          state.battle = battle;
          if (checkpoint) save();
        });
      }
      if (state.stage === 'planner') {
        stopPlanner = window.WeekPlannerView.mount(screen.querySelector('#planner'), () => state, (id, destination) => {
          const schedule = planner.move(state.schedule, id, destination);
          if (schedule !== state.schedule) { state.schedule = schedule; save(); }
        }, () => {
          const next = rules.lockSchedule(state);
          if (next !== state) { state = next; save(); render(); }
        });
      }
      if (state.stage === 'poster') makePoster();
    }
    if (advanceFocus) {
      const next = screen.querySelector('[data-action="line"], [data-action="next"], [data-action="side-next"]');
      (next || screen.querySelector('h1'))?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: 'nearest' });
    } else {
      focusScreen();
    }
  }
  function openDialog(title, body) {
    battleSession?.pause();
    dialog.innerHTML = `<h2 id="dialog-title">${title}</h2>${body}`;
    if (!dialog.open) dialog.showModal();
  }
  function openSettings() {
    openDialog('设置', `<label class="check-control"><input type="checkbox" data-input="motion" ${manualMotion ? 'checked' : ''}>减少动态效果</label>
      <p class="hours">设备设置了减少动态效果时，游戏也会直接显示动画后的内容。</p>
      <div class="actions">${view === 'game' ? button('返回标题', 'home') : ''}${state ? button('重新开始', 'new') : ''}${button('关闭', 'close', 'primary')}</div>`);
  }
  function copyFallback(link) {
    openDialog('复制游戏链接', `<p>可选中下面的地址手动复制。</p><input class="link-input" readonly aria-label="游戏链接" value="${escape(link)}">${button('关闭', 'close', 'primary')}`);
    const input = dialog.querySelector('input');
    input.focus();
    input.select();
  }
  async function copy() {
    if (linkFeedback) return;
    linkFeedback = true;
    const link = location.href;
    try {
      await navigator.clipboard.writeText(link);
      notify('游戏链接已复制');
    } catch {
      const input = document.createElement('textarea');
      input.value = link;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Manual copy remains available. */ }
      input.remove();
      screen.querySelector('[data-action="copy"]')?.focus({ preventScroll: true });
      if (copied) notify('游戏链接已复制');
      else copyFallback(link);
    } finally {
      linkFeedback = false;
    }
  }
  async function share() {
    const control = screen.querySelector('[data-action="share"]');
    control.disabled = true;
    const title = '周日 23:59';
    try {
      const png = new File([posterBlob], '周日2359.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [png] })) await navigator.share({ title, files: [png] });
      else if (location.protocol === 'https:' || location.protocol === 'http:') await navigator.share({ title, url: location.href });
      else notify('当前环境无法分享游戏链接，可以下载海报。');
    } catch (error) {
      if (error.name !== 'AbortError') notify('系统分享未完成。仍可下载海报或复制链接。');
    } finally {
      control.disabled = false;
    }
  }

  document.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (!control) return;
    if (control.dataset.side !== undefined && view === 'game') {
      const next = rules.chooseLife(state, Number(control.dataset.side));
      if (next !== state) { state = next; save(); render(true); }
      return;
    }
    if (control.dataset.choice !== undefined && view === 'game' && state.stage === 'event' && (isQuick() || state.line >= dialogue.scenes[state.history.length].length - 1)) {
      const next = rules.choose(state, Number(control.dataset.choice));
      if (next !== state) {
        state = next;
        save();
        render();
      }
      return;
    }
    switch (control.dataset.action) {
      case 'home': if (dialog.open) dialog.close(); view = 'title'; render(); break;
      case 'continue': if (state) { view = 'game'; render(); } break;
      case 'new':
        if (!state) start();
        else openDialog('重新开始？', `<p>重新开始会清除本局进度和结局海报。</p><div class="actions">${button('取消', 'close')}${button('清除进度并开始', 'restart', 'danger')}</div>`);
        break;
      case 'restart': dialog.close(); start(); break;
      case 'start-short':
      case 'start-full':
        if (state?.stage !== 'intro') break;
        state.pace = control.dataset.action === 'start-short' ? 'short' : 'full';
        show('interlude');
        break;
      case 'next':
        if (state.stage === 'feedback' && state.history.length === 1) {
          state.originalGoal = state.goal.trim();
        }
        show(state.stage === 'feedback' && state.history.length === 5 ? 'planner' : 'interlude');
        break;
      case 'side-next': {
        const next = rules.nextScene(state);
        if (next !== state) { state = next; save(); render(true); }
        break;
      }
      case 'battle': show('battle'); break;
      case 'battle-fail': {
        if (!state.battle) break;
        const next = combat.chooseDefeat(state.battle, false);
        if (next !== state.battle) {
          state.battle = next;
          show('poster');
        }
        break;
      }
      case 'battle-leave':
        if (state.battle && !state.battle.result) {
          state.battle = { ...state.battle, result: 'retreat', message: '你收起了手账，回到课程平台。' };
        }
        show('report');
        break;
      case 'poster': show('poster'); break;
      case 'replay-friday':
        openDialog('回到周五傍晚？', `<p>你会保留排程之前的选择，从傍晚改排日程。当前的周五晚间进度和结局会被替换。</p>
          <div class="actions">${button('取消', 'close')}${button('回到排程', 'confirm-friday', 'primary')}</div>`);
        break;
      case 'confirm-friday': {
        const next = rules.replayFriday(state);
        if (next !== state) { dialog.close(); state = next; save(); render(); }
        break;
      }
      case 'reflection': show('reflection'); break;
      case 'line': advanceLine(); break;
      case 'reveal': state.line = endingLines().length; save(); render(); break;
      case 'journal': openJournal(); break;
      case 'rules': openDialog('游戏规则', ruleText() + button('关闭', 'close', 'primary')); break;
      case 'settings': openSettings(); break;
      case 'close': dialog.close(); break;
      case 'copy': copy(); break;
      case 'share': share(); break;
      default: break;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.repeat || view !== 'game' || event.altKey || event.ctrlKey || event.metaKey ||
        document.querySelector('dialog[open]') ||
        event.target.closest?.('input, select, textarea, summary, a, [contenteditable]')) return;
    if (isQuick() && ['1', '2', '3'].includes(event.key)) {
      const choices = screen.querySelectorAll('[data-side], [data-choice]');
      const choice = choices[Number(event.key) - 1];
      if (choice) { event.preventDefault(); choice.click(); }
      return;
    }
    if (![' ', 'Enter'].includes(event.key) || event.target.closest?.('button')) return;
    const target = screen.querySelector(isQuick()
      ? '[data-action="line"], [data-action="side-next"], [data-action="next"], [data-action="battle"], [data-action="poster"]'
      : '[data-action="line"]');
    if (target) { event.preventDefault(); target.click(); }
  });
  document.addEventListener('input', event => {
    const input = event.target;
    if (input.dataset.input === 'goal') {
      state.goal = input.value.slice(0, 36);
      save();
    }
  });
  document.addEventListener('change', event => {
    const input = event.target;
    switch (input.dataset.input) {
      case 'goal-idea':
        if (input.value) {
          state.goal = input.value;
          screen.querySelector('#goal').value = input.value;
          save();
        }
        break;
      case 'reflection': state.reflection = input.value; save(); break;
      case 'motion':
        manualMotion = input.checked;
        document.body.dataset.reduce = reduced();
        try { localStorage.setItem(settingsKey, String(manualMotion)); }
        catch { notify('设置仅在当前页面生效。'); }
        break;
      default: break;
    }
  });
  systemMotion.addEventListener('change', () => {
    document.body.dataset.reduce = reduced();
  });
  read();
  render();
})();
