(function () {
  const combat = window.DDLBattle;
  const results = {
    win: '击退了纸团怪',
    out: '专注耗尽',
    failed: '游戏失败',
    time: '时间到',
    retreat: '提前收手'
  };

  function markup(ddl) {
    const { pressure, health, focus, damage } = combat.setup(ddl);
    return `<section class="battle-panel" id="battle">
      <header class="battle-head">
        <div><div class="meta">周五 21:59 · 最后一幕</div><h1 tabindex="-1">大战 DDL</h1></div>
        <span class="battle-status" data-rage>拖延强度 0</span>
      </header>
      <div class="battle-meters">
        <label><span>我的专注 <output data-focus></output></span><progress data-player-bar max="${focus}" value="${focus}"></progress></label>
        <output class="battle-time" data-time aria-label="剩余时间">0:48</output>
        <label><span>纸团怪 <output data-enemy></output></span><progress data-enemy-bar max="${health}" value="${health}"></progress></label>
      </div>
      <div class="battle-field">
        <canvas width="900" height="370" aria-hidden="true"></canvas>
        <div class="battle-overlay" data-overlay>
          <p class="battle-overlay-title" data-overlay-title>纸团怪出现了</p>
          <p data-overlay-hint>按住左右移动。地面出现预警时走开，再靠近按「专注击」。每过 8 秒，纸团怪会变强。</p>
          <button type="button" class="btn primary" data-battle="play">开始战斗</button>
          <button type="button" class="btn" data-action="battle-leave">跳过挑战</button>
        </div>
      </div>
      <p class="battle-message" data-message aria-live="polite"></p>
      <div class="battle-controls">
        <div class="battle-move" aria-label="移动">
          <button type="button" data-move="-1" aria-label="向左移动"><span aria-hidden="true">‹</span><small>左移</small></button>
          <button type="button" data-move="1" aria-label="向右移动"><span aria-hidden="true">›</span><small>右移</small></button>
        </div>
        <button type="button" class="battle-skill" data-battle="attack"><strong>专注击</strong><small data-cooldown>就绪</small></button>
        <button type="button" class="btn battle-pause" data-battle="pause">暂停</button>
      </div>
      <p class="battle-keyboard">触屏按住方向键 · 键盘用 A / D 或方向键移动，空格释放技能</p>
      <details class="battle-prep"><summary>开战前的准备</summary>
        <p>提纲、核对笔记和协作记录每缺一类，纸团怪开场多 12 点体力。本局缺 ${pressure} 类，纸团怪体力 ${health}，专注击伤害 ${damage}。</p>
        <p>战斗结果写入本局记录。课程平台仍按报告进度判定提交结果。</p>
      </details>
      <dialog class="revival-modal" data-revival aria-labelledby="revival-title">
        <div data-defeat>
          <h2 id="revival-title">专注耗尽</h2>
          <p>要满血复活，还是结束这次挑战？</p>
          <div class="actions">
            <button type="button" class="btn primary" data-revive autofocus>看广告复活</button>
            <button type="button" class="btn" data-action="battle-fail">游戏失败</button>
          </div>
        </div>
        <div data-ad hidden>
          <p class="meta">游戏内彩蛋</p>
          <h2 id="revival-slogan" tabindex="-1">大学生素养哪家强，清华学堂找谢洋</h2>
          <img src="assets/revival-ad.jpg" alt="复活广告展示的照片">
          <p class="revival-time">剩余 <output data-ad-time aria-live="off">10</output> 秒，结束后自动复活</p>
        </div>
      </dialog>
    </section>`;
  }

  function path(ctx, points, fill, stroke, width = 2) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function oval(ctx, x, y, w, h, color) {
    ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  }
  function box(ctx, x, y, w, h, radius, color) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color; ctx.fill();
  }
  function paper(ctx, x, y, angle, hue) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    path(ctx, [[-22,-26],[12,-26],[21,-13],[21,26],[-21,26]], hue, '#694f52', 2);
    path(ctx, [[-12,-7],[11,-7],[-10,1],[13,1],[-8,9],[8,9]], null, '#9e7771', 2);
    ctx.restore();
  }
  function draw(canvas, b) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const floor = 303;
    const scale = value => width * value / 100;
    ctx.clearRect(0, 0, width, canvas.height);
    const floorGradient = ctx.createLinearGradient(0, floor - 25, 0, canvas.height);
    floorGradient.addColorStop(0, '#14292b00');
    floorGradient.addColorStop(.48, '#14292beb');
    floorGradient.addColorStop(1, '#101f26');
    ctx.fillStyle = floorGradient;
    ctx.fillRect(0, floor - 25, width, 93);
    path(ctx, [[0, floor + 18], [width, floor + 18]], null, '#edc68f85', 2);
    if (b.phase !== 'hunt') {
      const radius = scale(combat.evasiveRadius(b));
      const x = scale(b.target);
      const impact = b.phase === 'impact';
      oval(ctx, x, floor + 8, radius, 21, impact ? '#ff8e6aac' : '#d14d476e');
      path(ctx, [[x-radius, floor+8],[x+radius, floor+8]], null, impact ? '#ffb39a' : '#ffa488', 4);
      path(ctx, [[x-radius,floor+19],[x-radius,floor-2],[x+radius,floor-2],[x+radius,floor+19]], null, '#ffd0a0', 2);
      if (impact) {
        paper(ctx, x-17, floor-31, -.5, '#ffcca0');
        paper(ctx, x+28, floor-55, .7, '#ffd9ad');
      }
    }

    const opponent = scale(b.enemyX);
    const level = combat.rage(b);
    oval(ctx, opponent, floor + 12, 65 + level * 3, 13, '#111b258a');
    ctx.save();
    ctx.translate(opponent, floor - 51);
    ctx.scale(1 + level * .045, 1 + level * .045);
    paper(ctx, -41, -24, -.55, '#e9c6a5');
    paper(ctx, 41, -17, .55, '#e8c4a4');
    paper(ctx, 19, -59, .27, '#ffe2b9');
    paper(ctx, -20, -51, -.18, '#f8d7b1');
    path(ctx, [[-54,6],[-48,-25],[-22,-41],[19,-40],[51,-18],[53,12],[34,36],[-34,37]], '#d9aa8e', '#61454e', 4);
    path(ctx, [[-37,8],[-20,-16],[-3,1],[-10,24]], '#f3c9a7', '#977269', 2);
    path(ctx, [[35,-19],[16,-24],[22,-9],[48,-6]], '#f4d4b3', '#977269', 2);
    path(ctx, [[-27,-8],[-10,-2],[1,-10]], null, '#412e40', 6);
    path(ctx, [[10,-10],[21,-3],[34,-10]], null, '#412e40', 6);
    path(ctx, [[-7,15],[6,9],[18,15]], null, '#513747', 4);
    ctx.restore();

    const you = scale(b.x);
    oval(ctx, you, floor + 12, 36, 10, '#101d2580');
    ctx.save();
    ctx.translate(you, floor - 9); ctx.scale(b.facing, 1);
    path(ctx, [[-16,-26],[-17,6],[-4,7],[-1,-13],[5,7],[19,6],[15,-28]], '#253849', '#142332', 3);
    path(ctx, [[-23,-23],[-23,-53],[-10,-68],[12,-69],[24,-54],[19,-21]], '#5b9687', '#142d33', 3);
    oval(ctx, -2, -60, 24, 27, '#35675f');
    oval(ctx, 7, -64, 15, 17, '#f3cfa7');
    path(ctx, [[-13,-66],[-5,-82],[16,-77],[23,-64],[5,-70]], '#273140', null);
    oval(ctx, 15, -64, 2.4, 3, '#3c2f37');
    box(ctx, 12, -45, 24, 25, 3, '#f8db9c');
    path(ctx, [[17,-38],[29,-38],[17,-32],[27,-32]], null, '#8b6e46', 2);
    if (b.swing && document.body.dataset.reduce !== 'true') {
      const alpha = Math.min(.95, b.swing / 6);
      ctx.globalAlpha = alpha;
      path(ctx, [[16,-63],[98,-87],[223,-67],[290,-49],[142,-48],[45,-31]], '#fcd881', '#fff4ca', 3);
      path(ctx, [[27,-26],[110,-37],[196,-37],[119,-24]], '#e7b468', null);
    }
    ctx.restore();
  }

  function mount(host, ddl, getBattle, onChange) {
    const find = selector => host.querySelector(selector);
    const canvas = find('canvas');
    const overlay = find('[data-overlay]');
    const play = find('[data-battle="play"]');
    const leave = find('[data-action="battle-leave"]');
    const skill = find('[data-battle="attack"]');
    const pauseButton = find('[data-battle="pause"]');
    const message = find('[data-message]');
    const moves = [...host.querySelectorAll('[data-move]')];
    const focusNumber = find('[data-focus]');
    const enemyNumber = find('[data-enemy]');
    const focusBar = find('[data-player-bar]');
    const enemyBar = find('[data-enemy-bar]');
    const timer = find('[data-time]');
    const level = find('[data-rage]');
    const cooldown = find('[data-cooldown]');
    const controller = new AbortController();
    const signal = controller.signal;
    const keys = new Map();
    const pointers = new Map();
    let running = false;
    let interval;
    let adTimer;
    let adStartedAt;
    const modal = find('[data-revival]');
    const adTime = find('[data-ad-time]');
    const initial = combat.create(ddl);

    function paint() {
      const state = getBattle();
      const battle = state || initial;
      draw(canvas, battle);
      focusNumber.value = battle.hp;
      enemyNumber.value = battle.enemyHp;
      focusBar.value = battle.hp;
      enemyBar.value = battle.enemyHp;
      const seconds = Math.ceil((combat.LIMIT - battle.tick) * combat.TICK_MS / 1000);
      timer.value = '0:' + String(seconds).padStart(2, '0');
      const rage = combat.rage(battle);
      level.textContent = '拖延强度 ' + rage;
      host.dataset.battleLevel = rage;
      cooldown.textContent = battle.cooldown ? (battle.cooldown * combat.TICK_MS / 1000).toFixed(1) + ' 秒' : '就绪';
      skill.disabled = !running;
      skill.classList.toggle('cooling', Boolean(battle.cooldown));
      pauseButton.disabled = !running;
      moves.forEach(button => { button.disabled = !running; });
      if (message.textContent !== battle.message) message.textContent = battle.message;
      overlay.hidden = running;
      if (!running) {
        const completed = Boolean(battle.result);
        find('[data-overlay-title]').textContent = results[battle.result] || (state ? '战斗已暂停' : '纸团怪出现了');
        find('[data-overlay-hint]').textContent = completed
          ? '现在可以回到课程平台，查看这一周的报告结果。'
          : state ? '暂停期间，拖延强度和技能冷却都停在原处。'
            : '按住左右移动，走出地面预警。靠近后按「专注击」。每过 8 秒，纸团怪都会变强。';
        play.textContent = state ? '继续战斗' : '开始战斗';
        play.hidden = completed;
        leave.textContent = completed ? '查看报告' : state ? '结束挑战，查看报告' : '跳过挑战';
      }
      syncDefeat(battle);
    }
    function syncDefeat(battle) {
      if (battle.result !== 'out') {
        if (modal.open) modal.close();
        return;
      }
      const watching = battle.adRemaining !== undefined;
      find('[data-defeat]').hidden = watching;
      find('[data-ad]').hidden = !watching;
      modal.setAttribute('aria-labelledby', watching ? 'revival-slogan' : 'revival-title');
      if (watching) adTime.textContent = Math.ceil(battle.adRemaining / 1000);
      const wasOpen = modal.open;
      if (!wasOpen) modal.showModal();
      if (watching) {
        if (!wasOpen) {
          find('#revival-slogan').focus({ preventScroll: true });
        }
        beginAdTimer();
      }
    }
    function beginAdTimer() {
      if (adTimer !== undefined || document.hidden) return;
      adStartedAt = performance.now();
      adTimer = setInterval(tickAd, 100);
    }
    function pauseAd() {
      if (adTimer === undefined) return;
      clearInterval(adTimer);
      adTimer = undefined;
      onChange(getBattle(), true);
    }
    function tickAd() {
      if (document.hidden) { pauseAd(); return; }
      const elapsed = Math.floor(performance.now() - adStartedAt);
      adStartedAt += elapsed;
      const battle = getBattle();
      const next = combat.watch(battle, elapsed, ddl);
      if (next.adRemaining === undefined) {
        clearInterval(adTimer);
        adTimer = undefined;
        onChange(next, true);
        playBattle();
        return;
      }
      const newSecond = Math.ceil(next.adRemaining / 1000);
      onChange(next, newSecond !== Number(adTime.textContent));
      adTime.textContent = newSecond;
    }
    function pause() {
      if (!running) return;
      running = false;
      clearInterval(interval);
      keys.clear();
      pointers.clear();
      onChange(getBattle(), true);
      paint();
    }
    function update(next, checkpoint = false) {
      onChange(next, checkpoint || Boolean(next.result));
      if (next.result) {
        pause();
        if (next.result !== 'out') leave.focus({ preventScroll: true });
      } else paint();
    }
    function playBattle() {
      if (running || getBattle()?.result) return;
      if (!getBattle()) onChange(initial, true);
      running = true;
      interval = setInterval(() => {
        const direction = [...pointers.values()].at(-1) || [...keys.values()].at(-1) || 0;
        const next = combat.advance(getBattle(), direction);
        update(next, next.tick % 10 === 0);
      }, combat.TICK_MS);
      paint();
      canvas.scrollIntoView({ block: 'nearest' });
      skill.focus({ preventScroll: true });
    }
    function attack() {
      if (!running) return;
      const battle = getBattle();
      const next = combat.attack(battle, ddl);
      if (next !== battle) update(next, true);
    }
    find('[data-revive]').addEventListener('click', () => {
      const battle = getBattle();
      const next = combat.chooseDefeat(battle, true);
      if (next !== battle) {
        onChange(next, true);
        paint();
        find('#revival-slogan').focus({ preventScroll: true });
      }
    }, { signal });
    modal.addEventListener('cancel', event => event.preventDefault(), { signal });
    play.addEventListener('click', playBattle, { signal });
    pauseButton.addEventListener('click', () => { pause(); play.focus({ preventScroll: true }); }, { signal });
    skill.addEventListener('click', attack, { signal });
    moves.forEach(button => {
      const direction = Number(button.dataset.move);
      button.addEventListener('pointerdown', event => {
        if (!running || event.button !== 0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, direction);
      }, { signal });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(type, event => { pointers.delete(event.pointerId); }, { signal });
      }
      button.addEventListener('click', event => {
        if (running && event.detail === 0) update(combat.advance(getBattle(), direction), true);
      }, { signal });
    });
    const direction = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 };
    document.addEventListener('keydown', event => {
      if (!running || event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input, textarea, select, dialog')) return;
      if (direction[event.code]) {
        keys.set(event.code, direction[event.code]);
        event.preventDefault();
      }
      if (event.code === 'Space' && (!event.target.closest?.('button') || event.target === skill)) {
        event.preventDefault();
        if (!event.repeat) attack();
      }
    }, { signal });
    document.addEventListener('keyup', event => { keys.delete(event.code); }, { signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { pause(); pauseAd(); }
      else if (getBattle()?.adRemaining !== undefined) beginAdTimer();
    }, { signal });
    window.addEventListener('blur', pause, { signal });
    window.addEventListener('pagehide', () => { pause(); pauseAd(); }, { signal });
    paint();
    return { pause, dispose() { pause(); pauseAd(); controller.abort(); if (modal.open) modal.close(); } };
  }

  window.DDLBattleView = { markup, mount, results };
})();
