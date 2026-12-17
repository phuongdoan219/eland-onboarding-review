(() => {
  'use strict';

  const journey = window.ELandJourney;
  const $ = selector => document.querySelector(selector);
  const visitedKey = 'eland:map-visited';
  const saveShownKey = 'eland:save-link-shown';
  const bookmark = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>';
  const gift = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h18v5H3zM5 14v7h14v-7M12 9v12M12 9H8a3 3 0 1 1 3-3zM12 9h4a3 3 0 1 0-3-3z"/></svg>';

  function makeDialog(className, title, content) {
    const dialog = document.createElement('dialog');
    dialog.className = 'entry-dialog ' + className;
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
    const firstVisit = journey.read(visitedKey) !== '1' && params.get('resume') !== '1';
    const track = (name, fields) => journey.track(name, { role, grade: route.grade, ...fields });
    const topbar = $('.topbar');
    const tools = document.createElement('div');
    tools.className = 'entry-map-tools';
    tools.innerHTML = `
      <button type="button" class="entry-save-trigger" aria-haspopup="dialog" aria-label="Lưu lộ trình">${bookmark} <span>Lưu lộ trình</span></button>
      <button type="button" class="entry-zalo-trigger" aria-haspopup="dialog" aria-label="Nhóm Zalo">
        <img src="../assets/zalo.svg" alt="" width="29" height="29">
        <span>Nhóm Zalo</span>
      </button>`;
    topbar.append(tools);
    const [saveTrigger, zaloTrigger] = tools.querySelectorAll('button');

    const savedUrl = new URL('../', location.href);
    savedUrl.search = new URLSearchParams({ map: key, grade: route.grade, saved: '1' });
    journey.write('eland:grade', route.grade);
    journey.write('eland:map', key);

    const saveDialog = makeDialog('entry-save-dialog', 'Lộ trình của con đã sẵn sàng!', `
      <form method="dialog"><button type="submit" class="entry-close" aria-label="Đóng" autofocus>×</button></form>
      <h2>Lộ trình của con đã sẵn sàng!</h2>
      <p class="entry-subtitle">${route.label} · ${route.area}</p>
      <p>Lưu lại để tối nay con tiếp tục học tiếng Anh miễn phí, mở là vào thẳng bản đồ này.</p>
      <div class="entry-save-actions">
        <button type="button" class="entry-action entry-share">Gửi link vào Zalo</button>
        <button type="button" class="entry-action entry-copy">Sao chép link</button>
        <button type="button" class="entry-action entry-home-trigger" aria-expanded="false">Thêm vào màn hình chính</button>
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
      </div>
      <form method="dialog"><button type="submit" class="entry-text-action">Con đang ở cạnh? Vào học ngay →</button></form>`);
    const copy = saveDialog.querySelector('.entry-copy');
    const fallback = saveDialog.querySelector('.entry-share-fallback');
    const linkInput = fallback.querySelector('input');
    const status = fallback.querySelector('p');
    const zaloWeb = fallback.querySelector('a');
    const homeTrigger = saveDialog.querySelector('.entry-home-trigger');
    const homeHelp = saveDialog.querySelector('.entry-home-help');
    linkInput.value = savedUrl.href;
    homeHelp.querySelector('a').href = savedUrl.href;

    function openSave(source) {
      copy.textContent = 'Sao chép link';
      fallback.hidden = true;
      homeHelp.hidden = true;
      homeTrigger.setAttribute('aria-expanded', 'false');
      saveDialog.showModal();
      track('web_save_link_view', { source });
    }
    saveTrigger.addEventListener('click', () => openSave('map_header'));
    saveDialog.addEventListener('close', () => track('web_save_link_close'));
    copy.addEventListener('click', async () => {
      track('web_save_link_click', { method: 'copy' });
      fallback.hidden = false;
      zaloWeb.hidden = true;
      const copied = await copyLink(linkInput);
      copy.textContent = copied ? 'Đã sao chép ✓' : 'Sao chép link';
      status.textContent = copied ? 'Đã sao chép link lộ trình.' : 'Chọn và sao chép link bên dưới.';
    });
    saveDialog.querySelector('.entry-share').addEventListener('click', async () => {
      track('web_save_link_click', { method: 'zalo_share' });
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
      if (homeHelp.hidden) track('web_save_link_click', { method: 'home_screen' });
      homeHelp.hidden = !homeHelp.hidden;
      homeTrigger.setAttribute('aria-expanded', String(!homeHelp.hidden));
    });

    const zaloDialog = makeDialog('entry-zalo-dialog', 'Nhóm Zalo', `
      <form method="dialog"><button type="submit" class="entry-close" aria-label="Đóng" autofocus>×</button></form>
      <h2>Nhóm Zalo ELand</h2>
      <p>Tham gia nhóm để được nhắc con học mỗi tối.</p>
      <a class="entry-action entry-share" target="_blank" rel="noopener noreferrer">Tham gia nhóm</a>`);
    const zaloJoin = zaloDialog.querySelector('a');
    zaloJoin.href = journey.zaloGroupUrl;
    zaloTrigger.addEventListener('click', () => {
      zaloDialog.showModal();
      track('web_zalo_widget_open', { screen_id: 'map' });
    });
    zaloDialog.addEventListener('close', () => track('web_zalo_widget_close', { screen_id: 'map' }));
    zaloJoin.addEventListener('click', () => {
      journey.write('eland:zalo-joined', '1');
      track('web_zalo_join_click', { screen_id: 'map' });
      zaloDialog.close();
    });

    let launching = false;
    function launchLesson(source, unit = 1, lessonNumber = 1) {
      if (launching) return;
      launching = true;
      if (source) track('web_map_unit1_click', { source });
      const lesson = new URL('./bai-1.html', location.href);
      lesson.search = new URLSearchParams({ map: key, unit, lesson: lessonNumber, flow });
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
      stage.removeAttribute('aria-describedby');
      stage.setAttribute('aria-label', 'Bản đồ ' + route.area + ', Unit 1');
      const pin = $('#pins [data-unit="1"]');
      pin.setAttribute('aria-label', 'Unit 1, có quà, vào bài 1');
      stage.insertAdjacentHTML('beforeend', `
        <div class="entry-wolf-guide ui">
          <img src="../assets/${journey.mascot('03')}" alt="" width="180" height="180">
          <div class="entry-speech">
            <strong>Sói</strong>
            <p>Chuông ${route.area} đang ngủ ở đây. Vào bài đầu tiên, mình có quà cho bạn!</p>
          </div>
        </div>
        <button type="button" class="entry-game entry-lesson-start ui">Vào bài 1 →</button>`);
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
      const welcome = makeDialog('entry-return-dialog', 'Chào mừng bạn quay lại!', `
        <img src="../assets/${journey.mascot('07')}" alt="" width="144" height="144">
        <h2>Chào mừng bạn quay lại!</h2>
        <p>Bản đồ ${route.area} của bạn đã sẵn sàng.</p>
        <form method="dialog"><button class="entry-game" autofocus>Vào phiêu lưu</button></form>`);
      welcome.addEventListener('close', () => {
        const current = new URL(location.href);
        current.searchParams.delete('saved');
        history.replaceState(history.state, '', current);
        track('web_return_continue', { entry: 'saved_link' });
        (firstVisit ? $('#pins [data-unit="1"]') : stage).focus();
      }, { once: true });
      welcome.showModal();
      track('web_return_view', { entry: 'saved_link' });
    } else if (firstVisit && role === 'parent' && journey.read(saveShownKey) !== '1') {
      journey.write(saveShownKey, '1');
      openSave('map_parent');
    }

    window.addEventListener('pageshow', event => {
      if (event.persisted && (launching || firstVisit && journey.read(visitedKey) === '1')) location.reload();
    });
    track('web_map_view', { first_visit: firstVisit });
    return firstVisit;
  }

  window.ELandMapEntry = { init };
})();
