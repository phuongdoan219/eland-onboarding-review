(function () {
  'use strict';

  const headerActions = document.querySelector('.map-header-actions');
  const reportTrigger = headerActions?.querySelector('#map-report-open');
  if (!reportTrigger || document.querySelector('#map-attendance-open')) return;

  const storageKey = 'eland:preview-map-attendance-v1';
  const today = 7;
  const rewardInterval = 7;
  const stamp = '<span class="attendance-stamp-check" aria-hidden="true"><span class="attendance-tick"></span></span>';
  const trigger = document.createElement('button');
  trigger.id = 'map-attendance-open';
  trigger.className = 'map-attendance-trigger';
  trigger.type = 'button';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', 'map-attendance-dialog');
  trigger.innerHTML = `
    <svg class="attendance-trigger-label" viewBox="0 0 64 22" aria-hidden="true" focusable="false">
      <defs>
        <path id="map-attendance-caption-arc" d="M3 18 Q32 5 61 18"/>
        <linearGradient id="map-attendance-caption-fill" x2="0%" y2="100%">
          <stop offset="0" stop-color="#fff5c8"/>
          <stop offset="1" stop-color="#ffc85c"/>
        </linearGradient>
      </defs>
      <text text-anchor="middle"><textPath href="#map-attendance-caption-arc" startOffset="50%">Điểm danh</textPath></text>
    </svg>
    <span class="attendance-trigger-chest" aria-hidden="true">
      <img class="attendance-trigger-chest-open" src="../assets/attendance-chest-open.webp" alt="" width="144" height="130">
      <img class="attendance-trigger-chest-closed" src="../assets/attendance-chest-closed.webp" alt="" width="144" height="130">
    </span>`;
  reportTrigger.before(trigger);

  const dialog = document.createElement('dialog');
  dialog.id = 'map-attendance-dialog';
  dialog.className = 'attendance-dialog';
  dialog.setAttribute('aria-labelledby', 'map-attendance-title');
  dialog.innerHTML = `
    <div class="attendance-book">
      <header class="attendance-dialog-header">
        <div class="attendance-title-group">
          <span class="attendance-title-stamp" aria-hidden="true">✦</span>
          <h2 class="attendance-content-title" id="map-attendance-title" tabindex="-1">Hành trình điểm danh</h2>
        </div>
        <button type="button" class="attendance-close" aria-label="Đóng bảng điểm danh">×</button>
      </header>
      <ol class="attendance-days" aria-label="30 lượt điểm danh"></ol>
      <p class="attendance-sr-only" role="status"></p>
    </div>`;
  document.body.append(dialog);

  const title = dialog.querySelector('#map-attendance-title');
  const close = dialog.querySelector('.attendance-close');
  const days = dialog.querySelector('.attendance-days');
  const status = dialog.querySelector('[role="status"]');
  const existingOverlay = document.querySelector('#overlay');
  let state = readSession();

  function readSession() {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved === 'claimed' || saved === 'opened') return saved;
    } catch {
      // If storage is blocked, keep using this document's in-memory state.
    }
    return 'new';
  }

  function remember(nextState) {
    state = nextState;
    try {
      sessionStorage.setItem(storageKey, state);
    } catch {
      // The in-memory state keeps opening and checking in usable on this page.
    }
  }

  function renderTrigger() {
    const claimed = state === 'claimed';
    const name = claimed ? 'Đã điểm danh – xem hành trình' : 'Điểm danh';
    trigger.dataset.attendanceState = claimed ? 'claimed' : 'pending';
    trigger.setAttribute('aria-label', name);
    if (claimed) trigger.title = name;
  }

  function syncFromSession() {
    if (state === 'claimed' || readSession() !== 'claimed') return;
    state = 'claimed';
    renderTrigger();
    if (dialog.open) renderDays();
  }

  function giftIcon(claimed) {
    return `<span class="attendance-gift-art" aria-hidden="true"><i class="attendance-chest-body"></i><i class="attendance-chest-lid"></i><i class="attendance-chest-lock">✦</i>${claimed ? stamp : ''}</span>`;
  }

  function renderDays() {
    const completed = state === 'claimed' ? today : today - 1;
    days.innerHTML = Array.from({ length: 30 }, (_, index) => {
      const day = index + 1;
      const isToday = day === today;
      const checked = day <= completed;
      const hasReward = day % rewardInterval === 0;
      const row = Math.floor(index / 6);
      const reversed = row % 2 === 1;
      const indexInRow = index % 6;
      const endOfRow = indexInRow === 5;
      const column = reversed ? 6 - indexInRow : indexInRow + 1;
      const outgoingLink = reversed ? indexInRow > 0 : !endOfRow;
      const classes = ['day', checked && 'done', isToday && 'today',
        outgoingLink && 'branch', endOfRow && day < 30 && 'turn', reversed && 'left']
        .filter(Boolean).map(name => `attendance-${name}`).join(' ');
      const position = `style="grid-area:${row + 1}/${column}"`;
      const number = `<span class="attendance-day-number">${day}</span>`;
      const rewardStatus = checked ? 'Đã nhận quà' : 'Có quà tại mốc này';
      if (isToday) {
        const label = `<span class="attendance-cell-label">${number}<span class="attendance-today-word">${checked ? rewardStatus : 'Hôm nay'}</span></span>`;
        const content = checked
          ? `<span class="attendance-today-control">${label}${giftIcon(true)}</span>`
          : `<button type="button" class="attendance-today-control" id="map-attendance-today" aria-label="Điểm danh hôm nay, lượt ${day}, có quà">${label}${giftIcon(false)}</button>`;
        return `<li class="${classes}" ${position} aria-current="date">${content}</li>`;
      }
      if (hasReward) {
        return `<li class="${classes}" ${position}><span class="attendance-reward-static">${number}${giftIcon(checked)}</span><span class="attendance-sr-only">${rewardStatus}</span></li>`;
      }
      return `<li class="${classes}" ${position}><span class="attendance-seal">${number}${checked ? `${stamp}<span class="attendance-sr-only">Đã điểm danh</span>` : ''}</span></li>`;
    }).join('');
    days.querySelector('#map-attendance-today')?.addEventListener('click', markToday);
  }

  function markToday() {
    if (state === 'claimed') return;
    remember('claimed');
    renderTrigger();
    renderDays();
    days.querySelector('.attendance-today').classList.add('attendance-celebrate');
    status.textContent = `Đã điểm danh lượt ${today} và nhận quà!`;
    close.focus({ preventScroll: true });
  }

  function open() {
    if (dialog.open || (existingOverlay && !existingOverlay.hidden)) return;
    syncFromSession();
    renderDays();
    dialog.showModal();
    if (state === 'new') remember('opened');
    title.focus({ preventScroll: true });
  }

  trigger.addEventListener('click', open);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    trigger.focus({ preventScroll: true });
  });
  window.addEventListener('pageshow', syncFromSession);
  // The native dialog handles Tab and Escape. Map shortcuts stay behind it.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  renderTrigger();
  if (state === 'new') open();
})();
