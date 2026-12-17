(function () {
  'use strict';

  const headerActions = document.querySelector('.map-header-actions');
  const reportTrigger = headerActions?.querySelector('#map-report-open');
  if (!reportTrigger || document.querySelector('#map-attendance-open')) return;

  const storagePrefix = 'eland:attendance-calendar:v1:';
  const startKey = storagePrefix + 'start';
  const shownKey = storagePrefix + 'shown';
  const checkPrefix = storagePrefix + 'check:';
  const dayMs = 24 * 60 * 60 * 1000;
  const vietnamOffsetMs = 7 * 60 * 60 * 1000;
  const weekdayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const weekdayNames = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const rewardInterval = 7;
  const themes = { '07-': 'forest', '08-': 'sandstone', '09-': 'ocean' };
  const mapPrefix = location.pathname.split('/').pop().slice(0, 3);
  const memory = new Map();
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
  dialog.dataset.theme = themes[mapPrefix] || 'stars';
  dialog.setAttribute('aria-labelledby', 'map-attendance-title');
  dialog.innerHTML = `
    <div class="attendance-book">
      <header class="attendance-dialog-header">
        <div class="attendance-heading">
          <h2 class="attendance-content-title" id="map-attendance-title" tabindex="-1">Điểm danh</h2>
          <p class="attendance-month" id="map-attendance-month"></p>
        </div>
        <button type="button" class="attendance-close" aria-label="Đóng bảng điểm danh">×</button>
      </header>
      <div class="attendance-weekdays" aria-hidden="true"></div>
      <ol class="attendance-days" aria-labelledby="map-attendance-month"></ol>
      <p class="attendance-sr-only" role="status"></p>
    </div>`;
  document.body.append(dialog);

  const title = dialog.querySelector('#map-attendance-title');
  const close = dialog.querySelector('.attendance-close');
  const days = dialog.querySelector('.attendance-days');
  const monthTitle = dialog.querySelector('.attendance-month');
  const weekdays = dialog.querySelector('.attendance-weekdays');
  weekdays.innerHTML = weekdayLabels.map(label => `<span>${label}</span>`).join('');
  const status = dialog.querySelector('[role="status"]');
  const existingOverlay = document.querySelector('#overlay');
  let renderedState = '';
  let renderedDay;
  let midnightTimer;

  function vietnamDay() {
    return Math.floor((Date.now() + vietnamOffsetMs) / dayMs);
  }

  function read(key) {
    if (memory.has(key)) return memory.get(key);
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, value);
      memory.delete(key);
    } catch {
      // Keep this document usable if browser storage is blocked or full.
      memory.set(key, value);
    }
  }

  function storedStart() {
    const start = Number(read(startKey));
    return Number.isSafeInteger(start) && start > 0 ? start : null;
  }

  function loadState() {
    const day = vietnamDay();

    const keys = new Set(memory.keys());
    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        keys.add(localStorage.key(index));
      }
    } catch {
      // A blocked store still has the in-memory keys.
    }
    const recorded = [];
    for (const key of keys) {
      if (!key?.startsWith(checkPrefix) || read(key) !== '1') continue;
      const date = Number(key.slice(checkPrefix.length));
      if (Number.isSafeInteger(date) && date > 0 && date <= day) recorded.push(date);
    }
    recorded.sort((a, b) => a - b);
    const start = storedStart() ?? recorded[0] ?? day;
    return {
      day,
      start,
      checked: new Set(recorded),
      rewards: new Set(recorded.filter((_, index) => (index + 1) % rewardInterval === 0)),
      signature: `${start}:${day}:${recorded.join(',')}`,
    };
  }

  function renderTrigger(claimed) {
    const name = claimed ? 'Đã điểm danh – xem hành trình' : 'Điểm danh';
    trigger.dataset.attendanceState = claimed ? 'claimed' : 'pending';
    trigger.setAttribute('aria-label', name);
    trigger.title = claimed ? name : '';
  }

  function chestImage(claimed) {
    const chestState = claimed ? 'open' : 'closed';
    return `<img class="attendance-cell-chest" src="../assets/attendance-chest-${chestState}.webp" alt="" width="144" height="130">`;
  }

  function cellMarkup(number, date, today, checked, reward, missed) {
    const current = date === today;
    const weekday = weekdayNames[new Date(date * dayMs).getUTCDay()];
    const classes = ['attendance-day', current && 'attendance-today', checked && 'attendance-done',
      reward && 'attendance-gift', missed && 'attendance-missed'].filter(Boolean).join(' ');
    const confirmation = reward ? 'Đã nhận quà' : 'Đã điểm danh';
    const caption = current ? (checked ? confirmation : 'Hôm nay') : '';
    const label = `<span class="attendance-cell-main"><span class="attendance-day-number">${number}</span>${reward ? chestImage(checked) : ''}</span>`;
    const contents = label + (caption ? `<span class="attendance-cell-caption">${caption}</span>` : '') + (checked ? stamp : '');
    let hint = 'Chưa đến ngày';
    if (checked) hint = confirmation;
    else if (reward) hint = 'Dự kiến có quà';
    else if (date < today) hint = missed ? 'Đã bỏ lỡ' : 'Trước ngày bắt đầu';
    const cell = current && !checked
      ? `<button type="button" class="attendance-cell attendance-today-control" id="map-attendance-today" data-date="${date}" aria-label="Điểm danh hôm nay, ngày ${number}, ${weekday}${reward ? ', có quà' : ''}">${contents}</button>`
      : `<span class="attendance-cell">${contents}${current ? '' : `<span class="attendance-sr-only">${weekday}, ${hint}</span>`}</span>`;
    return `<li class="${classes}" data-day="${number}" data-date="${date}"${current ? ' aria-current="date"' : ''}>${cell}</li>`;
  }

  function currentMonth(day) {
    const current = new Date(day * dayMs);
    const year = current.getUTCFullYear();
    const month = current.getUTCMonth();
    const first = Date.UTC(year, month, 1) / dayMs;
    const next = Date.UTC(year, month + 1, 1) / dayMs;
    const offset = new Date(first * dayMs).getUTCDay();
    return { title: `Tháng ${month + 1}, ${year}`, first, next, offset };
  }

  function renderDays(state) {
    const month = currentMonth(state.day);
    const cellCount = Math.ceil((month.offset + month.next - month.first) / 7) * 7;
    monthTitle.textContent = month.title;
    let projected = state.checked.size;
    days.innerHTML = Array.from({ length: cellCount }, (_, index) => {
      const date = month.first - month.offset + index;
      const number = new Date(date * dayMs).getUTCDate();
      if (date < month.first || date >= month.next) {
        return `<li class="attendance-day attendance-outside" aria-hidden="true"><span class="attendance-cell">${number}</span></li>`;
      }
      const checked = state.checked.has(date);
      const missed = date >= state.start && date < state.day && !checked;
      // Forecast remaining dates in this month using all previous recorded days.
      const reward = date >= state.day && !checked
        ? ++projected % rewardInterval === 0
        : state.rewards.has(date);
      return cellMarkup(number, date, state.day, checked, reward, missed);
    }).join('');
  }

  function render(state) {
    renderTrigger(state.checked.has(state.day));
    if (!dialog.open) return;
    if (read(shownKey) !== String(state.day)) write(shownKey, String(state.day));
    if (renderedState === state.signature) return;
    if (renderedDay !== state.day) status.textContent = '';
    renderedDay = state.day;
    renderedState = state.signature;
    const activeToday = document.activeElement?.id === 'map-attendance-today';
    renderDays(state);
    if (activeToday) {
      (days.querySelector('#map-attendance-today') || close).focus({ preventScroll: true });
    }
  }

  function sync() {
    const state = loadState();
    render(state);
    clearTimeout(midnightTimer);
    const nextMidnight = (state.day + 1) * dayMs - vietnamOffsetMs;
    midnightTimer = setTimeout(sync, Math.max(0, nextMidnight - Date.now() + 10));
  }

  function markToday(event) {
    const button = event.target.closest('#map-attendance-today');
    if (!button || !dialog.open) return;
    const state = loadState();
    if (Number(button.dataset.date) !== state.day || state.checked.has(state.day)) {
      sync();
      return;
    }
    // Both tabs write the same value to the same calendar-day key.
    write(checkPrefix + state.day, '1');
    const result = loadState();
    render(result);
    status.textContent = result.rewards.has(state.day)
      ? 'Đã điểm danh và nhận quà!'
      : 'Đã điểm danh hôm nay!';
  }

  function open() {
    if (dialog.open || (existingOverlay && !existingOverlay.hidden)) return;
    const day = vietnamDay();
    if (!storedStart()) write(startKey, String(day));
    status.textContent = '';
    dialog.showModal();
    sync();
    title.focus({ preventScroll: true });
  }

  trigger.addEventListener('click', open);
  days.addEventListener('click', markToday);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => trigger.focus({ preventScroll: true }));
  dialog.addEventListener('keydown', event => event.stopPropagation());
  window.addEventListener('storage', event => {
    if (event.storageArea === localStorage && (event.key === null || event.key.startsWith(storagePrefix))) sync();
  });
  window.addEventListener('pageshow', sync);
  window.addEventListener('focus', sync);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync();
  });

  function autoOpen() {
    const params = new URLSearchParams(location.search);
    if (document.body.classList.contains('entry-first-visit') || params.get('resume') === '1' ||
        document.querySelector('.entry-dialog[open]')) return;
    const day = vietnamDay();
    if (read(shownKey) !== String(day) && read(checkPrefix + day) !== '1') open();
  }

  sync();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoOpen, { once: true });
  } else {
    autoOpen();
  }
})();
