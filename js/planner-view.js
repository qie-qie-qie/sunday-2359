(function () {
  const planner = window.WeekPlanner;
  const names = ['学业', '实践', '联结', '自省', '精力'];

  function mount(host, getState, onMove, onConfirm) {
    let selected = null;
    let drag = null;
    let suppressClick = false;
    const ctrl = new AbortController();
    const { signal } = ctrl;

    function card(id) {
      const { title, detail } = planner.cards[id];
      return `<button type="button" class="plan-card" data-plan-card="${id}" aria-pressed="${selected === id}">
        <span class="plan-grip" data-grip aria-hidden="true">⠿</span>
        <span><strong>${title}</strong><small>${detail}</small></span></button>`;
    }

    function draw(focus) {
      const { life, schedule, stats } = getState();
      const { delta, scores, missed } = planner.assess(life, schedule);
      const changes = delta.map((points, index) => {
        const actual = Math.min(index === 4 ? 10 - stats[index] : 20 - stats[index], points);
        return actual ? `<li>${names[index]} +${actual}</li>` : '';
      }).join('');
      const progress = scores.reduce((sum, [, points]) => sum + points, 0);
      const count = schedule.filter(Boolean).length;
      host.innerHTML = `<div class="meta">周五傍晚 · 你只有 90 分钟</div>
        <h1 tabindex="-1">今晚先做哪三件？</h1>
        <p class="plan-intro">拖动卡片进日程，排好的卡片也能换位置。手机可拖左侧圆点，或先点卡片再点时间格。</p>
        <div class="plan-board">
          <section class="plan-agenda" aria-label="周五傍晚日程">
            ${planner.times.map((time, i) => `<div class="plan-slot" data-plan-slot="${i}">
              <button type="button" class="plan-slot-top" data-plan-place="${i}" ${selected ? '' : 'disabled'} aria-label="把选中的活动放进 ${time}">
                <strong>${time}</strong><span>${schedule[i] ? '替换 / 对调' : '放到这里'}</span>
              </button>
              ${schedule[i] ? card(schedule[i]) : '<div class="plan-empty">空位</div>'}</div>`).join('')}
          </section>
          <section class="plan-tray" data-plan-slot="-1" aria-label="待排任务">
            <div class="plan-tray-head"><h2>待排任务</h2>
              <button type="button" data-plan-place="-1" class="btn" ${selected && schedule.includes(selected) ? '' : 'disabled'}>放回待排</button></div>
            <div class="plan-pool">${Object.keys(planner.cards).filter(id => !schedule.includes(id)).map(card).join('')}</div>
          </section>
        </div>
        <section class="inset plan-preview" aria-label="安排预览">
          <h2>按这个顺序会怎样</h2>
          <ul class="changes">${changes}<li class="${progress < 0 ? 'minus' : ''}">报告准备 ${progress >= 0 ? '+' : '−'}${Math.abs(progress)}</li></ul>
          ${scores.length ? `<ul class="plan-notes">${scores.map(([label, points]) => `<li>${label}${points ? '（' + (points > 0 ? '+' : '−') + Math.abs(points) + '）' : ''}</li>`).join('')}</ul>` : ''}
          ${missed.length ? `<ul class="plan-notes plan-conflict">${missed.map(note => `<li>${note}</li>`).join('')}</ul>` : ''}
        </section>
        <div class="actions"><button type="button" class="btn primary" data-plan-confirm ${count === 3 ? '' : 'disabled'}>就这么排</button>
          <span class="hours">已排 ${count}/3 件</span></div>`;
      if (focus) host.querySelector(focus)?.focus({ preventScroll: true });
    }

    function drop(id, destination) {
      selected = null;
      onMove(id, destination);
      draw(`[data-plan-card="${id}"]`);
    }

    host.addEventListener('click', event => {
      if (suppressClick) return;
      const control = event.target.closest('button');
      if (!control) return;
      if (control.hasAttribute('data-plan-confirm')) onConfirm();
      else if (control.dataset.planCard) {
        const id = control.dataset.planCard;
        selected = selected === id ? null : id;
        draw(`[data-plan-card="${id}"]`);
      } else if (selected && control.dataset.planPlace !== undefined) {
        drop(selected, Number(control.dataset.planPlace));
      }
    }, { signal });

    host.addEventListener('pointerdown', event => {
      const control = event.target.closest('[data-plan-card]');
      if (!control || event.button !== 0 ||
          (event.pointerType === 'touch' && !event.target.closest('[data-grip]'))) return;
      drag = { id: control.dataset.planCard, pointer: event.pointerId, x: event.clientX, y: event.clientY, ghost: null };
    }, { signal });

    function targetAt(x, y) {
      const target = document.elementFromPoint(x, y)?.closest('[data-plan-slot]');
      return target && host.contains(target) ? target : null;
    }
    function clearDrag() {
      drag?.ghost?.remove();
      drag = null;
      host.querySelector('.plan-hover')?.classList.remove('plan-hover');
    }

    document.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.pointer) return;
      if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 6) {
        drag.ghost = document.createElement('span');
        drag.ghost.className = 'plan-ghost';
        drag.ghost.textContent = planner.cards[drag.id].title;
        document.body.append(drag.ghost);
      }
      if (!drag.ghost) return;
      drag.ghost.style.left = event.clientX + 'px';
      drag.ghost.style.top = event.clientY + 'px';
      host.querySelector('.plan-hover')?.classList.remove('plan-hover');
      targetAt(event.clientX, event.clientY)?.classList.add('plan-hover');
    }, { signal });

    document.addEventListener('pointerup', event => {
      if (event.pointerId !== drag?.pointer) return;
      const { id, ghost } = drag;
      if (!ghost) { clearDrag(); return; }
      const target = targetAt(event.clientX, event.clientY);
      clearDrag();
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
      if (target) drop(id, Number(target.dataset.planSlot));
    }, { signal });
    document.addEventListener('pointercancel', event => { if (event.pointerId === drag?.pointer) clearDrag(); }, { signal });
    host.addEventListener('dragstart', event => event.preventDefault(), { signal });
    window.addEventListener('blur', clearDrag, { signal });

    draw();
    return () => { clearDrag(); ctrl.abort(); };
  }
  window.WeekPlannerView = { mount };
})();
