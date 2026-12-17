(() => {
  'use strict';

  const journey = window.ELandJourney;
  const settings = fetch(new URL('../data/reward-config.json', document.currentScript.src))
    .then(response => response.ok ? response.json() : null)
    .catch(() => null);
  const star = '<span aria-hidden="true">★</span>';
  const asset = item => '../' + item.anh;
  let bagDialog;

  function starCount() {
    return Object.values(journey.rewardLedger()).reduce((total, reward) => total + (reward.stars || 0), 0);
  }

  function refreshCounters() {
    document.querySelectorAll('[data-star-count]').forEach(counter => {
      const count = starCount();
      counter.lastElementChild.textContent = String(count);
      counter.setAttribute('aria-label', count + ' sao');
    });
  }

  function record(id, create) {
    const update = () => {
      const ledger = journey.rewardLedger();
      const reward = create(ledger[id]);
      if (!reward) return;
      journey.write(journey.rewardKey, JSON.stringify({ ...ledger, [id]: reward }));
      return reward;
    };
    return navigator.locks ? navigator.locks.request(journey.rewardKey, update) : Promise.resolve(update());
  }

  function match(config, fields, step, kind) {
    const scope = ['map', 'unit', 'lesson'];
    return config?.man_tang_thuong
      .filter(rule => rule.loai === kind && scope.every(key => rule[key] === '*' || rule[key] === fields[key]) &&
        (rule.sau_buoc === step || (kind === 'sao' && rule.sau_buoc === 'bai_tap')))
      .sort((a, b) => specificity(b) - specificity(a))[0];

    function specificity(rule) {
      return scope.filter(key => rule[key] !== '*').length + (rule.sau_buoc === step ? 4 : 0);
    }
  }

  function rewardId(fields, suffix) {
    return [fields.map, fields.unit, fields.lesson, suffix].join(':');
  }

  async function grantStep(fields, step) {
    const rule = match(await settings, fields, step, 'sao');
    if (!Number.isInteger(rule?.so_luong) || rule.so_luong <= 0) return;
    const reward = await record(rewardId(fields, 'sao:' + step), prior => prior ? null : { stars: rule.so_luong });
    if (!reward) return;
    journey.track('web_lesson_reward_stars', { ...fields, step, quantity: reward.stars });
    const counter = document.querySelector('[data-star-count]');
    refreshCounters();
    if (!counter) return;
    document.querySelector('.reward-toast')?.remove();
    const toast = document.createElement('div');
    toast.className = 'reward-toast';
    toast.setAttribute('role', 'status');
    toast.textContent = '+' + reward.stars + ' sao';
    document.body.append(toast);
    const to = counter.getBoundingClientRect(), from = toast.getBoundingClientRect();
    const dx = to.left + (to.width - from.width) / 2 - from.left;
    const dy = to.top + (to.height - from.height) / 2 - from.top;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTimeout(() => toast.remove(), 1050);
    } else {
      const flight = toast.animate([
        { opacity: 1, transform: 'none', offset: .64 },
        { opacity: 0, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.35)' }
      ], 1250);
      flight.finished.then(() => toast.remove(), () => toast.remove());
    }
  }

  function draw(table) {
    const eligible = table.filter(row => journey.items.has(row.item_id) && row.trong_so > 0);
    let random = Math.random() * eligible.reduce((sum, row) => sum + row.trong_so, 0);
    return eligible.find(row => (random -= row.trong_so) < 0)?.item_id;
  }

  async function grantLesson(fields) {
    const config = await settings;
    const rule = match(config, fields, 'xong_bai', 'tui_mu');
    if (!rule || !journey.items.has(rule.item_id)) return;
    const id = rewardId(fields, 'tui_mu');
    await record(id, prior => {
      if (prior) return null;
      const item = draw(config.xac_suat[rule.item_id] || []);
      return item ? { bag: rule.item_id, item, claimed: false } : null;
    });
    showPending();
  }

  async function showPending() {
    await journey.itemsReady;
    if (bagDialog?.open) return;
    const pending = Object.entries(journey.rewardLedger()).find(([, reward]) => reward.bag && !reward.claimed);
    if (!pending) return;
    const [id, reward] = pending;
    const bag = journey.items.get(reward.bag), item = journey.items.get(reward.item);
    if (!bag || !item) return;
    const dialog = document.createElement('dialog');
    bagDialog = dialog;
    dialog.className = 'reward-dialog reward-bag';
    dialog.dataset.screen = 'lesson_reward_bag';
    dialog.setAttribute('aria-labelledby', 'reward-bag-title');
    dialog.innerHTML = `
      <form method="dialog"><button class="reward-close" aria-label="Đóng">×</button></form>
      <h2 id="reward-bag-title">${bag.ten}</h2>
      <div class="reward-bag-stage" data-phase="dong">
        <img class="reward-bag-art" src="${asset(bag)}" alt="">
        <img class="reward-item-art" src="${asset(item)}" alt="" hidden>
      </div>
      <div class="reward-item-label" aria-live="polite" hidden><strong>${item.ten}</strong><span>${item.do_hiem}</span></div>
      <button type="button" class="entry-game" data-track="reward_bag_open" autofocus>Mở túi</button>`;
    const stage = dialog.querySelector('.reward-bag-stage');
    const button = dialog.querySelector('[data-track]');
    const art = dialog.querySelector('.reward-bag-art');
    let timer;
    button.addEventListener('click', async () => {
      if (stage.dataset.phase === 'mo') {
        button.disabled = true;
        const claimed = await record(id, prior => prior && !prior.claimed ? { ...prior, claimed: true } : null);
        if (claimed) journey.track('web_reward_item_claim', { reward_id: id, item_id: item.id });
        dialog.close();
        showPending();
        return;
      }
      stage.dataset.phase = 'lac';
      art.src = '../' + bag.trang_thai.lac;
      button.disabled = true;
      journey.track('web_reward_bag_open', { reward_id: id, bag_id: bag.id });
      timer = setTimeout(() => {
        stage.dataset.phase = 'mo';
        art.src = '../' + bag.trang_thai.mo;
        dialog.querySelector('.reward-item-art').hidden = false;
        dialog.querySelector('.reward-item-label').hidden = false;
        button.textContent = 'Cất vào tủ đồ';
        button.dataset.track = 'reward_item_claim';
        button.disabled = false;
        button.focus();
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 180 : 700);
    });
    dialog.addEventListener('close', () => { clearTimeout(timer); dialog.remove(); });
    document.body.append(dialog);
    dialog.showModal();
  }

  function mountWardrobe(tools) {
    const counter = document.createElement('span');
    counter.className = 'reward-counter';
    counter.dataset.starCount = '';
    counter.innerHTML = star + '<b></b>';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'reward-wardrobe-trigger';
    trigger.dataset.track = 'wardrobe_open';
    trigger.setAttribute('aria-label', 'Tủ đồ');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.innerHTML = '<img src="../assets/rewards/wardrobe.webp" width="31" height="31" alt=""><span>Tủ đồ</span>';
    tools.append(counter, trigger);
    refreshCounters();
    trigger.addEventListener('click', openWardrobe);
  }

  async function openWardrobe() {
    await journey.itemsReady;
    if (document.querySelector('.reward-wardrobe[open]')) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'reward-dialog reward-wardrobe';
    dialog.dataset.screen = 'wardrobe';
    dialog.setAttribute('aria-labelledby', 'wardrobe-title');
    let tab = 'skin', selected = journey.equippedSkin() || journey.basicSkin;

    function render() {
      const owned = journey.inventory(), equipped = journey.equippedSkin();
      const activeItem = journey.items.get(selected);
      const cards = [...journey.items.values()].filter(item => item.loai === tab);
      dialog.innerHTML = `
        <form method="dialog"><button class="reward-close" aria-label="Đóng">×</button></form>
        <h2 id="wardrobe-title">Tủ đồ của Sói</h2>
        <div class="reward-tabs" role="group" aria-label="Ngăn tủ">
          <button type="button" data-wardrobe-tab="skin" aria-pressed="${tab === 'skin'}">Trang phục</button>
          <button type="button" data-wardrobe-tab="nguyen_lieu" aria-pressed="${tab === 'nguyen_lieu'}">Nguyên liệu</button>
        </div>
        <div class="reward-wardrobe-content">
          ${tab === 'skin' && activeItem ? `<div class="reward-wardrobe-detail ${owned[selected] ? '' : 'is-locked'}">
            <img src="../${activeItem.tu_the.chao}" alt="">
            <strong>${activeItem.ten}</strong><span>${activeItem.do_hiem}</span>
            <button type="button" class="entry-game" data-equip ${!owned[selected] || equipped === selected ? 'disabled' : ''}>
              ${equipped === selected ? 'Đang mặc' : owned[selected] ? 'Mặc' : 'Chưa sở hữu'}
            </button></div>` : ''}
          <div class="reward-items">${cards.length ? cards.map(item => {
            const status = tab !== 'skin' ? '×' + (owned[item.id] || 0) :
              item.id === equipped ? '✓ Đang mặc' : owned[item.id] ? 'Đã có' :
                '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> Chưa có';
            const info = `<img src="${asset(item)}" alt=""><strong>${item.ten}</strong><small>${status}</small>`;
            return tab === 'skin' ? `<button type="button" data-item="${item.id}" aria-pressed="${selected === item.id}" class="${owned[item.id] ? '' : 'is-locked'}">${info}</button>` : `<div>${info}</div>`;
          }).join('') : '<p role="status">Chưa tải được tủ đồ. Hãy thử mở lại.</p>'}</div>
        </div>`;
    }

    dialog.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.wardrobeTab) {
        tab = button.dataset.wardrobeTab;
        render();
        dialog.querySelector('[data-wardrobe-tab="' + tab + '"]').focus();
      } else if (button.dataset.item) {
        selected = button.dataset.item;
        render();
        dialog.querySelector('[data-item="' + selected + '"]').focus();
      } else if (button.hasAttribute('data-equip')) {
        journey.equipSkin(selected);
        journey.track('web_wardrobe_equip', { item_id: selected });
        render();
        dialog.querySelector('[data-item="' + selected + '"]').focus();
      }
    });
    dialog.addEventListener('close', () => dialog.remove());
    render();
    document.body.append(dialog);
    dialog.showModal();
    journey.track('web_wardrobe_view');
  }

  window.addEventListener('storage', event => {
    if (event.key === journey.rewardKey) refreshCounters();
  });
  window.ELandRewards = { grantStep, grantLesson, showPending, mountWardrobe, starCount, refreshCounters };
})();
