import { academySamples } from './academy-samples.js';

const variants = {
  'Memory Boost': { multiple_choice: 'Trắc nghiệm', card_match: 'Ghép cặp' },
  'Word Challenge': { listen_choose_multi: 'Chọn nhiều', listen_choose: 'Chọn hình',
    listen_phrase_match: 'Ghép cụm', card_match: 'Lật thẻ' },
  'Word Practice': { listen_choose: 'Chọn từ', listen_choose_multi: 'Chọn nhiều' },
  'Grammar Practice': { listen_find_error: 'Sửa từ', multiple_choice: 'Trắc nghiệm', listen_choose: 'Nghe và chọn' },
  'Grammar Challenge': { listen_find_error: 'Sửa từ', listen_choose: 'Nghe và chọn' }
};

function lessonLink(unit, lesson, step) {
  const url = new URL(location.href);
  url.searchParams.set('unit', unit);
  url.searchParams.set('lesson', lesson);
  url.searchParams.set('buoc', step);
  url.searchParams.set('bangkiem', '1');
  url.searchParams.delete('practice');
  return url.href;
}

async function loadAcademy(current) {
  const lessons = [];
  for (let unit = 1; unit <= 3; unit++) {
    for (let lesson = 1; lesson <= 4; lesson++) {
      lessons.push(unit === current.unit && lesson === current.lesson ? current :
        fetch('../data/lessons/pre-a1/u'+unit+'-l'+lesson+'.json').then(response => {
          if (!response.ok) throw new Error('Không tải được dữ liệu bài học.');
          return response.json();
        }));
    }
  }
  return Promise.all([...lessons, ...academySamples]);
}

export function mountTestPanel({ root, fields, lesson, jumpToTestStep, previewAnswer }) {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = './lesson-test.css';
  document.head.append(css);

  const panel = document.createElement('details');
  panel.className = 'lesson-test';
  panel.open = new URLSearchParams(location.search).get('bangkiem') === '1';
  const oldVercel = new URL('https://eland-onboarding-web.vercel.app/maps/bai-1.html');
  oldVercel.search = new URLSearchParams({ map: fields.map, unit: fields.unit, lesson: fields.lesson });
  if (fields.role) oldVercel.searchParams.set('flow', fields.role);
  const testMap = new URL('./06d-map-noi-cau-20-unit.html', location.href);
  testMap.search = new URLSearchParams({ flow: fields.role ?? 'survey', kiemthu: '1' });
  panel.innerHTML = `
    <summary aria-label="Kiểm thử" title="Kiểm thử"><svg class="lesson-test-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6m-5 0v7l-5.2 8.2a1.8 1.8 0 0 0 1.5 2.8h11.4a1.8 1.8 0 0 0 1.5-2.8L14 10V3M8 15h8"/></svg></summary>
    <div class="lesson-test-panel" aria-label="Bảng kiểm thử">
      <p class="lesson-test-position" aria-live="polite"></p>
      <div class="lesson-test-actions">
        <button type="button" data-test-prev>Bước trước</button>
        <button type="button" data-test-next>Bước sau</button>
        <button type="button" data-test-result="correct">Chọn đúng</button>
        <button type="button" data-test-result="wrong">Chọn sai</button>
      </div>
      <nav class="lesson-test-links" aria-label="Đối chiếu bài học">
        <a href="${testMap.href}">Mở bản đồ kiểm thử</a>
        <a href="https://eland.edu.vn/map" target="_blank" rel="noopener noreferrer">Mở bài này trên website chính</a>
        ${fields.unit<=3?`<a href="${oldVercel.href}" target="_blank" rel="noopener noreferrer">Mở bài này trên link chính Vercel</a>`:''}
      </nav>
      <p class="lesson-test-status" role="status">Đang tải danh sách dạng bài…</p>
      <ol class="lesson-test-list" aria-label="Dạng bài Unit 1–5"></ol>
    </div>`;
  root.before(panel);
  document.body.classList.add('lesson-test-mode');
  const find = selector => panel.querySelector(selector);
  const previous = find('[data-test-prev]'), next = find('[data-test-next]');
  const status = find('.lesson-test-status');
  const list = find('.lesson-test-list');
  const results = [...panel.querySelectorAll('[data-test-result]')];
  const lessonIndex = () => academy?.findIndex(item => item.unit === fields.unit && item.lesson === fields.lesson);
  let cursor = 0, canPreview = false, academy;

  function update(step, hasAnswer) {
    cursor = step;
    canPreview = hasAnswer;
    find('.lesson-test-position').textContent =
      'Unit '+fields.unit+' · Bài '+fields.lesson+' · '+(fields.unit > 3
        ? 'Mẫu bước '+lesson.steps[cursor].index
        : 'Bước '+(cursor+1)+' / '+lesson.steps.length);
    previous.disabled = cursor === 0 && (!academy || lessonIndex() === 0);
    next.disabled = cursor === lesson.steps.length-1 && (!academy || lessonIndex() === academy.length-1);
    results.forEach(button => { button.disabled = !canPreview; });
    list.querySelectorAll('a').forEach(link => {
      const current = Number(link.dataset.unit) === fields.unit &&
        Number(link.dataset.lesson) === fields.lesson && Number(link.dataset.step) === cursor+1;
      if (current) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  }

  function move(offset) {
    const step = cursor+offset;
    if (step >= 0 && step < lesson.steps.length) {
      jumpToTestStep(step);
      return;
    }
    const adjacent = academy?.[lessonIndex()+offset];
    if (adjacent) location.href = lessonLink(adjacent.unit, adjacent.lesson, offset < 0 ? adjacent.steps.length : 1);
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  results.forEach(button => button.addEventListener('click', () => previewAnswer(button.dataset.testResult === 'correct')));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.open) {
      panel.open = false;
      panel.querySelector('summary').focus();
    }
  });
  list.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        Number(link.dataset.unit) !== fields.unit || Number(link.dataset.lesson) !== fields.lesson) return;
    event.preventDefault();
    jumpToTestStep(Number(link.dataset.step)-1);
  });
  loadAcademy(lesson).then(lessons => {
    academy = lessons;
    const catalog = new Map();
    for (const item of academy) {
      item.steps.forEach((step, i) => {
        const key = step.title+' · '+step.type;
        if (!catalog.has(key)) {
          const variant = variants[step.title]?.[step.type];
          const name = variant ? step.title+' · '+variant : step.title;
          catalog.set(key, { name, unit: item.unit, lesson: item.lesson, step: i+1, count: 0 });
        }
        catalog.get(key).count++;
      });
    }
    for (const { name, unit, lesson, step, count } of catalog.values()) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const occurrences = document.createElement('span');
      link.href = lessonLink(unit, lesson, step);
      link.dataset.unit = unit;
      link.dataset.lesson = lesson;
      link.dataset.step = step;
      link.append(name);
      occurrences.textContent = count+' lần';
      link.append(occurrences);
      row.append(link);
      list.append(row);
    }
    status.hidden = true;
    update(cursor, canPreview);
  }).catch(() => {
    status.textContent = 'Không tải được danh sách dạng bài. Hãy tải lại trang.';
  });
  return { update };
}
