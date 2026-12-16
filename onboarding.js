'use strict';

const ZALO_GROUP_URL = 'https://zalo.me/g/ELAND_PLACEHOLDER';
const ROLE_KEY = 'eland:onboarding-role';
const PARENT_SELECTION_KEY = 'eland:parent-path';
const ZALO_JOINED_KEY = 'eland:zalo-joined';
const ONBOARDING_PANES = new Set(['role_select', 'parent_path', 'child_welcome', 'survey_grade']);
const DETAIL_LABELS = [
  ['Từ vựng', 'tu-vung'], ['Ngữ pháp', 'ngu-phap'], ['Nghe', 'nghe'],
  ['Nói', 'noi'], ['Thành quả', 'thanh-qua']
];

const ROUTES = [
  {
    "key": "pre-a1",
    "group": "1-3",
    "grade": "Lớp 1–3",
    "level": "Pre A1",
    "area": "Học viện Ánh Sao",
    "childArea": "Học viện Ánh Sao",
    "description": "Con mới làm quen tiếng Anh",
    "details": [
      "~400 từ quen thuộc: chào hỏi, số 1–20, màu sắc, đồ dùng học tập, đồ chơi, cơ thể, gia đình, quần áo, nhà cửa, đồ ăn, con vật, phương tiện, thể thao",
      "Câu ngắn: *I'm… · What's this? It's a… · I've got… · I like… · I can… · Where's the…?*",
      "Hiểu lời chào, câu hỏi ngắn và lời hướng dẫn trong lớp; nghe – chép từ và cụm từ",
      "Chào hỏi, giới thiệu tên, tuổi; tả đồ vật theo màu và kích thước; nói điều mình thích, mình làm được",
      "Con tự giới thiệu bản thân, đếm đến 20, gọi tên đồ vật quanh mình và hỏi – đáp bằng câu ngắn"
    ]
  },
  {
    "key": "a1",
    "group": "4-5",
    "grade": "Lớp 4–5",
    "level": "A1",
    "area": "Rừng Thì Thầm",
    "childArea": "Rừng Thì Thầm",
    "description": "Con đã biết từ, cần nói thành câu",
    "details": [
      "~400 từ: gia đình, ngoại hình, sinh hoạt hằng ngày, ngày trong tuần, nhà và thị trấn, sức khỏe, đồ ăn, con vật, thời tiết, chuyến đi",
      "Hiện tại đơn và tiếp diễn, *There is/are*, giới từ, *must / have to*, *Would you like…?*, so sánh hơn – nhất, quá khứ đơn",
      "Hiểu hội thoại ngắn về sinh hoạt, chỉ đường, thời tiết; nghe – chép cụm từ và câu",
      "Kể thói quen hằng ngày, tả người và nơi chốn, nhờ giúp đỡ, kể việc đã làm hôm qua",
      "Con giới thiệu gia đình và một ngày của mình, tả người – vật – nơi chốn, kể một câu chuyện ngắn ở thì quá khứ"
    ]
  },
  {
    "key": "pre-a2",
    "group": "6-7",
    "grade": "Lớp 6–7",
    "level": "Pre A2",
    "area": "Vương quốc Núi Pha Lê",
    "childArea": "Núi Pha Lê",
    "description": "Con đọc hiểu được, cần tự tin nghe nói",
    "details": [
      "~400 từ: quốc gia, môn học, ngày tháng, việc nhà, sở thích, thể thao, âm nhạc, nấu ăn, mua sắm, chỉ đường, du lịch, công nghệ, sức khỏe",
      "Hiện tại đơn và tiếp diễn, *like + V-ing*, quá khứ đơn đầy đủ, đếm được / không đếm được, so sánh, *should*, *be going to*",
      "Hiểu thông tin cá nhân, giờ giấc, giá cả, chỉ đường; nghe – chép câu",
      "Hỏi – đáp về bản thân và sở thích, chỉ đường, kể lại cuối tuần, đưa lời khuyên, lên kế hoạch cùng bạn",
      "Con tự tin trò chuyện về trường lớp, sở thích, kể một chuyến đi, mua sắm và hỏi đường bằng tiếng Anh"
    ]
  },
  {
    "key": "a2",
    "group": "8-9",
    "grade": "Lớp 8–9",
    "level": "A2",
    "area": "Thành phố Phiêu Lưu",
    "childArea": "Thành phố Phiêu Lưu",
    "description": "Con cần giao tiếp tự nhiên hơn",
    "details": [
      "~400 từ: cảm xúc, tính cách, hoạt động, dịch vụ trong thành phố, du lịch, nghề nghiệp, động vật, ẩm thực, tiền bạc, phim – sách, tương lai, sức khỏe",
      "Quá khứ tiếp diễn, bị động, mệnh đề quan hệ, hiện tại hoàn thành, *will / going to*, câu điều kiện loại 1",
      "Hiểu hội thoại và thông báo theo dạng bài A2 Key for Schools; nghe – chép thông tin chính",
      "Kể trải nghiệm, so sánh và lựa chọn, đề nghị lịch sự, nói về kế hoạch tương lai",
      "Con giao tiếp tự nhiên trong tình huống hằng ngày, kể trải nghiệm bằng nhiều thì, làm quen dạng bài A2 Key for Schools"
    ]
  }
];

function readOnboardingStorage(store, key) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}

function writeOnboardingStorage(store, key, value) {
  try {
    window[store].setItem(key, value);
  } catch {
    // Browser storage may be unavailable in an embedded browser.
  }
}

function formatRouteDetail(copy) {
  const escaped = copy.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return escaped.replace(/\*([^*]+)\*/g, '<i>$1</i>');
}

function createELandOnboarding(root, openMap, params) {
  const stage = root.querySelector('.ob-stage');
  const grid = stage.querySelector('[data-route-grid]');
  const childRoutes = stage.querySelector('[data-child-routes]');
  const parentCta = stage.querySelector('[data-parent-cta]');
  const validation = stage.querySelector('[data-route-validation]');
  const dialog = root.querySelector('[data-route-dialog]');
  const zalo = root.querySelector('[data-zalo]');
  const zaloTrigger = zalo.querySelector('[data-zalo-toggle]');
  const zaloPanel = zalo.querySelector('[data-zalo-panel]');
  const zaloJoin = zalo.querySelector('[data-zalo-join]');
  const zaloTick = zalo.querySelector('[data-zalo-tick]');
  const nudge = root.querySelector('[data-zalo-nudge]');
  const reminderInterval = params.get('zalo_test') === '1' ? 10000 : 300000;

  let screen;
  let role = readOnboardingStorage('localStorage', ROLE_KEY);
  const savedSelection = readOnboardingStorage('sessionStorage', PARENT_SELECTION_KEY);
  let selected = ROUTES.find(route => route.key === savedSelection);
  let detailRoute;
  let joined = readOnboardingStorage('localStorage', ZALO_JOINED_KEY) === '1';
  let nudgeCount = 0;
  let nudgeTimeout;

  zaloJoin.href = ZALO_GROUP_URL;
  grid.innerHTML = ROUTES.map(route => `
    <div class="ob-route">
      <button type="button" class="ob-route-choice" data-select-route="${route.key}" aria-pressed="false">
        <img src="./assets/route-${route.key}-thumb.webp" alt="" width="60" height="61">
        <span class="ob-route-copy">
          <strong class="ob-route-grade">${route.grade}</strong>
          <span class="ob-route-level">${route.level} · ${route.area}</span>
          <span class="ob-route-description">${route.description}</span>
        </span>
        <span class="ob-radio" aria-hidden="true"></span>
      </button>
      <button type="button" class="ob-route-detail-open" data-open-route="${route.key}" aria-label="Xem chi tiết ${route.area}">Xem chi tiết ›</button>
    </div>`).join('');

  childRoutes.innerHTML = ROUTES.map(route => `
    <button type="button" class="ob-grade-card" data-child-route="${route.key}">
      <img src="./assets/route-${route.key}-thumb.webp" alt="" width="74" height="58">
      <span><strong>${route.grade}</strong><span>${route.childArea}</span></span>
    </button>`).join('');

  function track(name, fields = {}) {
    const knownRole = role === 'parent' || role === 'child' ? { role } : {};
    const details = { ...knownRole, ...fields };
    window.gtag?.('event', name, details);
    console.info('[track]', name, details);
  }

  function trackZalo(name) {
    track(name, { screen_id: screen, nudge_count: nudgeCount });
  }

  function closeNudge() {
    clearTimeout(nudgeTimeout);
    nudge.hidden = true;
    root.classList.remove('ob-reminding');
  }

  function closeZalo(restoreFocus = false) {
    if (zaloPanel.hidden) return;
    zaloPanel.hidden = true;
    zaloTrigger.setAttribute('aria-expanded', 'false');
    trackZalo('web_zalo_widget_close');
    if (restoreFocus) zaloTrigger.focus();
  }

  function remind() {
    if (zalo.hidden || dialog.open || !zaloPanel.hidden || document.hidden || joined) return;
    nudge.querySelector('span').textContent = screen === 'child_welcome' || screen === 'survey_grade'
      ? 'Nhờ ba mẹ vào nhóm Zalo để giữ hành trình nhé!'
      : 'Vào nhóm Zalo để được nhắc con học mỗi tối nhé!';
    nudge.hidden = false;
    root.classList.add('ob-reminding');
    nudgeCount += 1;
    trackZalo('web_zalo_nudge_show');
    nudgeTimeout = setTimeout(closeNudge, 6000);
  }

  const reminder = joined ? null : setInterval(remind, reminderInterval);

  function syncJoined() {
    zaloTick.hidden = !joined;
    if (joined) {
      clearInterval(reminder);
      closeNudge();
    }
  }

  document.addEventListener('click', event => {
    if (!zalo.contains(event.target)) closeZalo();
    if (!zalo.contains(event.target) && !nudge.contains(event.target)) closeNudge();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || dialog.open) return;
    closeNudge();
    closeZalo(true);
  });
  window.addEventListener('storage', event => {
    if (event.key === ZALO_JOINED_KEY && event.newValue === '1') {
      joined = true;
      syncJoined();
    }
  });

  zaloJoin.addEventListener('click', () => {
    joined = true;
    writeOnboardingStorage('localStorage', ZALO_JOINED_KEY, '1');
    syncJoined();
    trackZalo('web_zalo_join_click');
    closeZalo(true);
  });
  zaloTrigger.addEventListener('click', () => {
    closeNudge();
    if (!zaloPanel.hidden) {
      closeZalo(true);
      return;
    }
    zaloPanel.hidden = false;
    zaloTrigger.setAttribute('aria-expanded', 'true');
    trackZalo('web_zalo_widget_open');
  });
  zalo.querySelector('[data-zalo-close]').addEventListener('click', () => closeZalo(true));

  function updateSelection() {
    for (const button of grid.querySelectorAll('[data-select-route]')) {
      button.setAttribute('aria-pressed', String(button.dataset.selectRoute === selected?.key));
    }
    parentCta.classList.toggle('ob-waiting', !selected);
  }

  function selectRoute(route) {
    selected = route;
    writeOnboardingStorage('sessionStorage', PARENT_SELECTION_KEY, route.key);
    validation.hidden = true;
    updateSelection();
  }

  function showDetails(route) {
    closeNudge();
    closeZalo();
    detailRoute = route;
    dialog.dataset.area = route.key;
    dialog.querySelector('.ob-detail-cover').src = './assets/route-' + route.key + '-cover.webp';
    dialog.querySelector('h2').textContent = route.area;
    dialog.querySelector('.ob-level').textContent = route.level + ' · ' + route.grade;
    dialog.querySelector('dl').innerHTML = route.details.map((copy, index) => {
      const [label, icon] = DETAIL_LABELS[index];
      return `
        <div class="ob-detail-row">
          <dt><img src="./assets/icon-${icon}.webp" width="38" height="38" alt=""><strong>${label}:</strong></dt>
          <dd>${formatRouteDetail(copy)}</dd>
        </div>`;
    }).join('');
    dialog.showModal();
    track('web_parent_path_detail_open', { grade_group: route.group });
  }

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      dialog.close();
    }
  });

  function launchMap(route) {
    writeOnboardingStorage('localStorage', 'eland:grade', route.group);
    writeOnboardingStorage('localStorage', 'eland:map', route.key);
    openMap(role, route.key);
  }

  function handleButton(button, goTo) {
    if (button.hasAttribute('data-welcome-continue')) {
      track('web_onboarding_welcome_continue', { cta_text: button.textContent.trim() });
    } else if (button.hasAttribute('data-child-welcome-continue')) {
      track('web_child_welcome_cta_click');
    } else if (button.dataset.role) {
      role = button.dataset.role;
      writeOnboardingStorage('localStorage', ROLE_KEY, role);
      track('web_onboarding_role_select', { screen_id: 'role_select' });
      goTo(role === 'parent' ? 'parent_path' : 'child_welcome');
      return true;
    } else if (button.dataset.selectRoute) {
      const route = ROUTES.find(item => item.key === button.dataset.selectRoute);
      selectRoute(route);
      track('web_parent_path_select', { grade_group: route.group });
      return true;
    } else if (button.dataset.openRoute) {
      showDetails(ROUTES.find(item => item.key === button.dataset.openRoute));
      return true;
    } else if (button.hasAttribute('data-detail-choose')) {
      selectRoute(detailRoute);
      track('web_parent_path_detail_choose', { grade_group: detailRoute.group });
      dialog.close();
      grid.querySelector('[data-select-route="' + detailRoute.key + '"]').focus();
      return true;
    } else if (button === parentCta) {
      track('web_parent_cta_click', { grade_group: selected?.group ?? null, has_selection: Boolean(selected) });
      if (selected) {
        launchMap(selected);
      } else {
        validation.hidden = false;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          grid.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' },
            { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 260 });
        }
      }
      return true;
    } else if (button.dataset.childRoute) {
      const route = ROUTES.find(item => item.key === button.dataset.childRoute);
      const fields = { screen_id: 'survey_grade', grade_group: route.group };
      track('web_onboarding_answer_select', fields);
      track('web_onboarding_complete', fields);
      launchMap(route);
      return true;
    }
    return false;
  }

  function render(name) {
    const previous = screen;
    if (name !== previous) {
      if (dialog.open) dialog.close();
      closeZalo();
      closeNudge();
      validation.hidden = true;
    }
    screen = name;
    const inFlow = ONBOARDING_PANES.has(name);
    stage.hidden = !inFlow;
    root.classList.toggle('ob-in-flow', inFlow);
    zalo.hidden = !inFlow && name !== 'welcome';

    if (name === 'parent_path') {
      role = 'parent';
      updateSelection();
    } else if (name === 'child_welcome' || name === 'survey_grade') {
      role = 'child';
    }

    if (name === previous) return;
    if (name === 'child_welcome') track('web_child_welcome_view');
    else if (inFlow) track('web_onboarding_screen_view', { screen_id: name });
    if (!zalo.hidden) trackZalo('web_zalo_widget_view');
  }

  syncJoined();
  return { render, handleButton };
}
