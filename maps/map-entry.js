(() => {
  'use strict';

  const journey = window.ELandJourney;
  const $ = selector => document.querySelector(selector);
  const visitedKey = 'eland:map-visited';
  const communityShownKey = 'eland:community-sheet-shown';
  const nudgeKey = 'eland:zalo-nudge-count';
  const check = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>';
  const bookmark = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>';
  const gift = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h18v5H3zM5 14v7h14v-7M12 9v12M12 9H8a3 3 0 1 1 3-3zM12 9h4a3 3 0 1 0-3-3z"/></svg>';

  function makeDialog(className, screen, title, content) {
    const dialog = document.createElement('dialog');
    dialog.className = 'entry-dialog ' + className;
    dialog.dataset.screen = screen;
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = content;
    document.body.append(dialog);
    return dialog;
  }

  async function copyLink(input) {
    try {
      await navigator.clipboard.writeText(input.value);
      return true;
    } catch {
      input.focus();
      input.select();
      try { return document.execCommand('copy'); } catch { return false; }
    }
  }

  function init() {
    const params = new URLSearchParams(location.search);
    const stage = $('#stage');
    const key = $('#pins').dataset.unitTheme;
    if (!Object.hasOwn(journey.routes, key)) return false;
    const route = journey.routes[key];
    const requestedFlow = params.get('flow');
    const fromSavedLink = params.get('saved') === '1';
    const storedRole = journey.read('eland:onboarding-role');
    const role = ['parent', 'child'].includes(requestedFlow) ? requestedFlow
      : fromSavedLink && ['parent', 'child'].includes(storedRole) ? storedRole : null;
    const flow = role ?? (requestedFlow === 'signup' ? 'signup' : 'survey');
    if (key === 'pre-a1' && params.get('kiemthu') === '1') {
      window.addEventListener('wonderland:open-lesson', event => {
        const { unitId, lessonNumber } = event.detail;
        if (event.defaultPrevented || !journey.knownLesson(key, unitId, lessonNumber)) return;
        event.preventDefault();
        const lesson = new URL('./bai-1.html', location.href);
        lesson.search = new URLSearchParams({ map: key, unit: unitId, lesson: lessonNumber, flow, kiemthu: '1' });
        location.assign(lesson);
      });
      return false;
    }
    const firstVisit = journey.read(visitedKey) !== '1' && params.get('resume') !== '1';
    const track = (name, fields) => journey.track(name, { role, grade: route.grade, ...fields });
    const topbar = $('.topbar');
    const tools = document.createElement('div');
    tools.className = 'entry-map-tools';
    tools.innerHTML = `
      <button type="button" class="entry-save-trigger" data-track="save_link_open" aria-haspopup="dialog" aria-label="Lưu lộ trình">${bookmark} <span>Lưu lộ trình</span></button>
      <button type="button" class="entry-zalo-trigger" data-track="zalo_icon" aria-haspopup="dialog" aria-label="Nhóm Zalo">
        <img src="../assets/zalo.svg" alt="" width="29" height="29">
        <span class="entry-zalo-label">Nhóm Zalo</span><span class="entry-zalo-tick" hidden aria-label="Đã mở lời mời tham gia">${check}</span>
      </button>`;
    topbar.append(tools);
    const [saveTrigger, zaloTrigger] = tools.querySelectorAll('button');

    const savedUrl = journey.savedRouteUrl(key);
    journey.write('eland:grade', route.grade);
    journey.write('eland:map', key);

    const saveDialog = makeDialog('entry-save-dialog', 'save_link_sheet', 'Lưu lộ trình', `
      <form method="dialog"><button type="submit" class="entry-close" aria-label="Đóng" autofocus>×</button></form>
      <h2>Lưu lộ trình</h2>
      <p class="entry-subtitle">${route.label} · ${route.area}</p>
      <p>Lưu lại để tối nay con tiếp tục học tiếng Anh miễn phí, mở là vào thẳng bản đồ này.</p>
      <div class="entry-save-actions">
        <button type="button" class="entry-action entry-share" data-track="save_link_zalo">Gửi link vào Zalo</button>
        <button type="button" class="entry-action entry-copy" data-track="save_link_copy">Sao chép link</button>
        <button type="button" class="entry-action entry-home-trigger" data-track="save_link_home" aria-expanded="false">Thêm vào màn hình chính</button>
      </div>
      <div class="entry-share-fallback" hidden>
        <p role="status"></p>
        <input type="url" readonly aria-label="Link lộ trình">
        <a href="https://chat.zalo.me/" target="_blank" rel="noopener noreferrer" hidden>Mở Zalo để dán link</a>
      </div>
      <div class="entry-home-help" hidden>
        <p>Trong Facebook hoặc Zalo, mở menu ở góc trên và chọn <strong>Mở bằng trình duyệt</strong>.</p>
        <p><strong>iPhone</strong> <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 15V2m-4 4 4-4 4 4M7 9H4v12h16V9h-3"/></svg> Chia sẻ → Thêm vào màn hình chính.</p>
        <p><strong>Android</strong> Mở menu Chrome → Thêm vào màn hình chính.</p>
        <a target="_blank" rel="noopener noreferrer">Mở link lộ trình để thêm</a>
      </div>`);
    const copy = saveDialog.querySelector('.entry-copy');
    const fallback = saveDialog.querySelector('.entry-share-fallback');
    const linkInput = fallback.querySelector('input');
    const status = fallback.querySelector('p');
    const zaloWeb = fallback.querySelector('a');
    const homeTrigger = saveDialog.querySelector('.entry-home-trigger');
    const homeHelp = saveDialog.querySelector('.entry-home-help');
    linkInput.value = savedUrl.href;
    homeHelp.querySelector('a').href = savedUrl.href;

    function openSave() {
      copy.textContent = 'Sao chép link';
      fallback.hidden = true;
      homeHelp.hidden = true;
      homeTrigger.setAttribute('aria-expanded', 'false');
      saveDialog.showModal();
      track('web_save_link_view', { source: 'header' });
    }
    saveTrigger.addEventListener('click', openSave);
    saveDialog.addEventListener('close', () => track('web_save_link_close'));
    copy.addEventListener('click', async () => {
      track('web_save_link_click', { method: 'copy', source: 'header' });
      fallback.hidden = false;
      zaloWeb.hidden = true;
      const copied = await copyLink(linkInput);
      copy.textContent = copied ? 'Đã sao chép ✓' : 'Sao chép link';
      status.textContent = copied ? 'Đã sao chép link lộ trình.' : 'Chọn và sao chép link bên dưới.';
    });
    saveDialog.querySelector('.entry-share').addEventListener('click', async () => {
      track('web_save_link_click', { method: 'zalo_share', source: 'header' });
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Lộ trình ELand của con', url: savedUrl.href });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      fallback.hidden = false;
      zaloWeb.hidden = false;
      const copied = await copyLink(linkInput);
      status.textContent = copied ? 'Đã sao chép link. Bạn có thể gửi cho mình hoặc người đang ở nhà với con.'
        : 'Sao chép link rồi gửi qua Zalo cho mình hoặc người đang ở nhà với con.';
    });
    homeTrigger.addEventListener('click', () => {
      if (homeHelp.hidden) track('web_save_link_click', { method: 'home_screen', source: 'header' });
      homeHelp.hidden = !homeHelp.hidden;
      homeTrigger.setAttribute('aria-expanded', String(!homeHelp.hidden));
    });

    const joined = () => journey.read(journey.zaloJoinedKey) === '1';
    const zaloTick = zaloTrigger.querySelector('.entry-zalo-tick');
    zaloTrigger.hidden = firstVisit;
    function syncJoined() {
      zaloTick.hidden = !joined();
      if (joined()) hideNudge();
    }

    const nudge = document.createElement('p');
    nudge.className = 'entry-zalo-nudge';
    nudge.dataset.screen = 'zalo_nudge';
    nudge.hidden = true;
    nudge.setAttribute('role', 'status');
    nudge.textContent = 'Vào nhóm Zalo để được nhắc con học mỗi tối nhé!';
    topbar.append(nudge);
    let nudgeTimeout;
    function hideNudge() {
      clearTimeout(nudgeTimeout);
      nudge.hidden = true;
    }

    const zaloDialog = makeDialog('entry-zalo-dialog', 'zalo_group_card', 'Nhóm Zalo', `
      <form method="dialog"><button type="submit" class="entry-close" data-track="zalo_card_close" aria-label="Đóng thẻ nhóm Zalo" autofocus>×</button></form>
      <div class="entry-zalo-group">
        <img src="../assets/zalo-group-avatar.webp" alt="" width="52" height="52">
        <h2>ELand - Giúp Con Luyện Tiếng Anh Miễn Phí</h2>
      </div>
      <ul class="entry-benefits">
        <li>${check} Chia sẻ tài liệu tiếng Anh mới nhất</li>
        <li>${check} Dành riêng cho con lớp 1–9</li>
        <li>${check} Cùng con duy trì học mỗi ngày</li>
      </ul>
      <a class="entry-action entry-share" data-track="zalo_card_join" target="_blank" rel="noopener noreferrer">Tham gia nhóm</a>`);
    const zaloJoin = zaloDialog.querySelector('a');
    zaloJoin.href = journey.zaloGroupUrl;
    zaloTrigger.addEventListener('click', () => {
      hideNudge();
      zaloDialog.showModal();
      track('web_zalo_widget_open', { screen: 'map', screen_id: 'map' });
    });
    zaloDialog.addEventListener('close', () => track('web_zalo_widget_close', { screen: 'map', screen_id: 'map' }));
    zaloJoin.addEventListener('click', () => {
      journey.joinZalo('header', { role, grade: route.grade, screen: 'map', screen_id: 'map' });
      syncJoined();
      zaloDialog.close();
    });
    window.addEventListener('storage', event => {
      if (event.key === journey.zaloJoinedKey || event.key === null) syncJoined();
    });
    window.addEventListener('pageshow', syncJoined);
    syncJoined();

    if (!firstVisit) {
      track('web_zalo_widget_view', { screen: 'map', screen_id: 'map' });
      if (role === 'parent' && !joined()) {
        const test = params.get('zalo_test') === '1';
        let count = 0;
        try { count = Math.min(3, Number(sessionStorage.getItem(nudgeKey)) || 0); } catch {}
        function remind() {
          if (joined() || count >= 3) return;
          if (!document.hidden && !document.querySelector('dialog[open], #overlay:not([hidden])')) {
            nudge.hidden = false;
            nudgeTimeout = setTimeout(hideNudge, 6000);
            count++;
            try { sessionStorage.setItem(nudgeKey, String(count)); } catch {}
            track('web_zalo_nudge_show', { screen: 'map', count });
          }
          if (count < 3) setTimeout(remind, test ? 10000 : 300000);
        }
        if (count < 3) setTimeout(remind, test ? 10000 : 60000);
        document.addEventListener('click', hideNudge);
      }
    }

    function openCommunity() {
      journey.write(communityShownKey, '1');
      const title = 'Lộ trình ' + route.area + ' của con đã sẵn sàng!';
      const community = makeDialog('entry-community-dialog', 'community_sheet', title, `
        <form method="dialog"><button type="submit" value="close" class="entry-close" data-track="community_close" aria-label="Đóng" autofocus>×</button></form>
        <h2>${title}</h2>
        <p class="entry-subtitle">${route.label} · ~400 từ · chỉ 10 phút mỗi ngày</p>
        <p class="entry-community-intro">Vào cộng đồng ELand để không bỏ lỡ buổi học nào:</p>
        <ul class="entry-benefits">
          <li>${check} Nhắc con học mỗi tối, mở là vào đúng bản đồ này</li>
          <li>${check} Tài liệu tiếng Anh ${route.label.toLowerCase()} mới nhất, miễn phí</li>
          <li>${check} Dành riêng cho phụ huynh có con lớp 1–9</li>
        </ul>
        <a class="entry-action entry-share entry-join" data-track="community_join" target="_blank" rel="noopener noreferrer">
          <img src="../assets/zalo.svg" alt="" width="22" height="22"> Tham gia Cộng đồng ELand miễn phí
        </a>
        <form method="dialog"><button type="submit" value="learn_now" class="entry-text-action" data-track="community_learn_now">Con đang ở cạnh? Vào học ngay →</button></form>`);
      const join = community.querySelector('a');
      join.href = journey.zaloGroupUrl;
      join.addEventListener('click', () => {
        const copied = journey.joinZalo('community_sheet', { role, grade: route.grade }, key);
        community.close('join');
        syncJoined();
        copied.then(success => {
          if (!success) return;
          const toast = document.createElement('p');
          toast.className = 'entry-copy-confirmation';
          toast.setAttribute('role', 'status');
          toast.textContent = journey.copiedMessage;
          stage.append(toast);
          setTimeout(() => toast.remove(), 5000);
        });
      });
      community.addEventListener('close', () => {
        if (community.returnValue !== 'join') {
          track('web_community_sheet_close', { method: community.returnValue === 'learn_now' ? 'learn_now' : 'close' });
        }
        stage.querySelector('.entry-lesson-start')?.focus({ preventScroll: true });
      }, { once: true });
      community.showModal();
      track('web_community_sheet_view', { grade_group: route.grade });
    }

    let launching = false;
    function launchLesson(source, unit = 1, lessonNumber = 1) {
      if (launching) return;
      launching = true;
      if (source) track('web_map_unit1_click', { source });
      const lesson = new URL('./bai-1.html', location.href);
      lesson.search = new URLSearchParams({ map: key, unit, lesson: lessonNumber, flow });
      if (params.get('zalo_test') === '1') lesson.searchParams.set('zalo_test', '1');
      const current = new URL(location.href);
      current.searchParams.delete('first');
      current.searchParams.delete('saved');
      current.searchParams.set('resume', '1');
      history.replaceState(history.state, '', current);
      location.assign(lesson);
    }

    window.addEventListener('wonderland:open-lesson', event => {
      const { unitId, lessonNumber } = event.detail;
      if (event.defaultPrevented || !journey.knownLesson(key, unitId, lessonNumber)) return;
      event.preventDefault();
      launchLesson(null, unitId, lessonNumber);
    });

    if (firstVisit) {
      document.body.classList.add('entry-first-visit');
      stage.dataset.screen = 'map_spotlight';
      stage.removeAttribute('aria-describedby');
      stage.setAttribute('aria-label', 'Bản đồ ' + route.area + ', Unit 1');
      const pin = $('#pins [data-unit="1"]');
      pin.dataset.track = 'spotlight_unit1';
      pin.setAttribute('aria-label', 'Unit 1, có quà, vào bài 1');
      stage.insertAdjacentHTML('beforeend', `
        <div class="entry-wolf-guide ui">
          <img src="../assets/${journey.mascot('03')}" alt="" width="180" height="180">
          <div class="entry-speech">
            <strong>Sói</strong>
            <p>Chuông ${route.area} đang ngủ ở đây. Vào bài đầu tiên, mình có quà cho bạn!</p>
          </div>
        </div>
        <button type="button" class="entry-game entry-lesson-start ui" data-track="spotlight_start_lesson">Vào bài 1 →</button>`);
      const badge = document.createElement('span');
      badge.className = 'entry-gift-tag';
      badge.setAttribute('aria-hidden', 'true');
      badge.innerHTML = gift + ' Có quà';
      pin.append(badge);
      stage.addEventListener('click', event => {
        if (!event.target.closest('[data-unit="1"], .entry-lesson-start')) return;
        event.stopPropagation();
        launchLesson(event.target.closest('[data-unit="1"]') ? 'unit' : 'bottom_button');
      }, { capture: true });
    }

    if (fromSavedLink) {
      const welcome = makeDialog('entry-return-dialog', 'map_return', 'Chào mừng bạn quay lại!', `
        <img src="../assets/${journey.mascot('07')}" alt="" width="144" height="144">
        <h2>Chào mừng bạn quay lại!</h2>
        <p>Bản đồ ${route.area} của bạn đã sẵn sàng.</p>
        <form method="dialog"><button class="entry-game" data-track="return_continue" autofocus>Vào phiêu lưu</button></form>`);
      welcome.addEventListener('close', () => {
        const current = new URL(location.href);
        current.searchParams.delete('saved');
        history.replaceState(history.state, '', current);
        track('web_return_continue', { entry: 'saved_link' });
        (firstVisit ? $('#pins [data-unit="1"]') : stage).focus();
      }, { once: true });
      welcome.showModal();
      track('web_return_view', { entry: 'saved_link' });
    } else if (firstVisit && role === 'parent' && !joined() && journey.read(communityShownKey) !== '1') {
      openCommunity();
    }

    window.addEventListener('pageshow', event => {
      if (event.persisted && (launching || firstVisit && journey.read(visitedKey) === '1')) location.reload();
    });
    track('web_map_view', { first_visit: firstVisit, grade_group: route.grade });
    return firstVisit;
  }

  window.ELandMapEntry = { init };
})();
