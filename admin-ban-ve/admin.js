'use strict';

const screen = document.querySelector('#screen');
const sidebar = document.querySelector('#sidebar');
const itemDialog = document.querySelector('#item-dialog');
const previewDialog = document.querySelector('#preview-dialog');
const toast = document.querySelector('#toast');
const itemTypes = { nguyen_lieu: 'Nguyên liệu', skin: 'Skin', tui_mu: 'Túi mù' };
const skinTypes = ['Thường', 'Di sản', 'Chủ đề', 'Dị bản', 'Khởi đầu (quà Bài 1, code sẵn)'];
const maps = ['Học viện Ánh Sao', 'Rừng Thì Thầm', 'Sa mạc', 'Thành phố biển', 'Mọi map'];
const mapLabels = { 'Sa mạc': 'Sa mạc Cát Đỏ', 'Thành phố biển': 'Thành phố Trên Sóng' };
const lessonMap = maps[0];
const poses = {
  chao: 'Chào', cho: 'Chờ', dung: 'Đúng', sai: 'Sai', 'xong-bai': 'Xong bài', thumb: 'Ảnh tủ đồ',
};
const bagStages = { dong: 'Đóng', lac: 'Lắc', mo: 'Mở' };
const rates = {
  nguyen_lieu_1_sao: 'Nguyên liệu ⭐',
  nguyen_lieu_2_sao: 'Nguyên liệu ⭐⭐',
  nguyen_lieu_3_sao: 'Nguyên liệu ⭐⭐⭐ (đồ riêng của map)',
  skin_chu_de: 'Skin chủ đề', skin_di_ban: 'Skin dị bản',
};
const starModes = {
  first: { label: 'Lần đầu học', preview: 'Lần đầu', minimum: 1, defaultValue: 2 },
  review: { label: 'Ôn lại cả bài', preview: 'Ôn lại cả bài', minimum: 0, defaultValue: 1 },
  mistakes: { label: 'Ôn câu sai', preview: 'Ôn câu sai', minimum: 0, defaultValue: 1 },
};
const mistakesHint = 'Chỉ thưởng khi bước ngay trước màn này có câu được ôn.';
const sections = [
  ['', [['🏠', 'Tổng quan', 'tong-quan']]],
  ['Nội dung', [
    ['🌍', 'Thế giới'], ['🗺️', 'Chặng'], ['📚', 'Đơn vị'], ['📖', 'Bài học', 'bai-hoc'],
    ['🎁', 'Thư viện item', 'thu-vien-item'], ['✏️', 'Bài tập'], ['🖼️', 'Thư viện media'],
  ]],
  ['Giảng dạy', [['👨‍🏫', 'Lớp học'], ['📊', 'Báo cáo']]],
  ['Quản trị', [
    ['📈', 'Bộ chỉ số'], ['🚩', 'Báo sự cố'], ['🧪', 'Tài khoản kiểm thử'],
    ['💳', 'Thanh toán'], ['👥', 'Người dùng'],
  ]],
];
const lessons = [
  ['1', 'Khám phá', 'Từ vựng', 15], ['2', 'Giải mã', 'Ngữ pháp', 15],
  ['3', 'Rèn luyện', 'Nghe', 20], ['4', 'Tỏa sáng', 'Nói', 25],
];
const steps = [
  { id: 'video', type: 'Video', title: 'Watch the Story' },
  { id: 'quiz', type: 'Trắc nghiệm', title: 'Quick Check' },
  { id: 'reward', type: 'Màn tặng thưởng', title: 'Túi mù thường', reward: true },
  { id: 'bank1', type: 'Bảng từ vựng', title: 'Word Bank' },
  { id: 'discovery', type: 'Nghe và chọn', title: 'Word Discovery' },
  { id: 'bank2', type: 'Bảng từ vựng', title: 'Word Bank' },
  { id: 'practice', type: 'Nghe và chọn', title: 'Word Practice' },
  { id: 'challenge', type: 'Nghe và chọn nhiều từ', title: 'Word Challenge' },
];

let library;
let defaults;
let toastTimer;
let previewTimer;
let selectedStep = '';
let draggedStep = '';
let rewardDraft;
let nextRewardId = 1;
let filter = { type: '', map: '', query: '', page: 1, size: 20 };
let currentScreen;

const escapeHtml = (value = '') => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const lookup = (id) => library.find((item) => item.ma === id);
const option = (value, title, selected) =>
  `<option value="${escapeHtml(value)}"${value === selected ? ' selected' : ''}>${escapeHtml(title)}</option>`;
const pill = (label, color = '') => `<span class="pill ${color}">${escapeHtml(label)}</span>`;
const selectOptions = (values, selected) => values.map((value) => option(value, value, selected)).join('');
const mapLabel = (map) => mapLabels[map] || map;
const mapOptions = (values, selected, prefix = '') => values
  .map((map) => option(prefix + map, mapLabel(map), selected)).join('');
const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

function notify(text = 'Bản vẽ — không lưu') {
  clearTimeout(toastTimer);
  toast.textContent = text;
  if (!toast.matches(':popover-open')) toast.showPopover();
  toastTimer = setTimeout(() => toast.hidePopover(), 4200);
}

function renderNav(active) {
  sidebar.innerHTML = `<div class="brand"><span class="brand-mark">A</span><div><strong>Admin</strong>
    <small>ENGLISH ADVENTURE</small></div></div>
    <nav aria-label="Menu admin">${sections.map(([heading, entries]) => `<div class="nav-group">
      ${heading ? `<p class="nav-heading">${heading}</p>` : ''}
      ${entries.map(([icon, name, route]) => {
        const label = `<span class="nav-icon" aria-hidden="true">${icon}</span><span>${name}</span>`;
        if (!route) return `<span class="nav-entry static">${label}</span>`;
        return `<a class="nav-entry${active === route ? ' active' : ''}" href="#${route}"
          ${active === route ? 'aria-current="page"' : ''}>${label}</a>`;
      }).join('')}
    </div>`).join('')}</nav>`;
}

function itemMap(item) {
  return item.map || item.dung_o?.replace(/^Chỉ /, '') || 'Mọi map';
}

function imageState(item) {
  if (item.loai === 'skin') {
    const count = Object.keys(poses).filter((key) => item.tu_the?.[key]).length;
    if (count === 6) return ['Đủ 6 tư thế', 'green'];
    if (count || item.anh_goc) return ['Chưa đủ ảnh', 'amber'];
    return ['Chưa có ảnh', 'red'];
  }
  const assets = item.loai === 'tui_mu' ? Object.values(item.anh || {}) : [item.anh];
  const count = assets.filter(Boolean).length;
  const required = item.loai === 'tui_mu' ? 3 : 1;
  if (count === required) return [required === 3 ? 'Đủ 3 ảnh' : 'Có icon', 'green'];
  return [count ? 'Chưa đủ ảnh' : 'Chưa có ảnh', count ? 'amber' : 'red'];
}

function usageState(item, complete) {
  if (!complete) return pill('Chưa đủ ảnh', 'amber');
  if (item.trang_thai === 'Ẩn' || item.trang_thai === 'an') return pill('Ẩn');
  return pill('Đang dùng', 'green');
}

function renderLibrary() {
  screen.innerHTML = `<section class="crud">
    <div class="page-head"><div><h1>Thư viện item</h1>
      <p class="subtitle">Quản lý nguyên liệu, skin và túi mù dùng cho phần thưởng.</p></div></div>
    <div class="filters">
      <label>Lọc theo loại<select id="filter-type" aria-label="Lọc theo loại">${option('', 'Tất cả loại', filter.type)}
        ${Object.entries(itemTypes).map(([key, name]) => option(key, name, filter.type)).join('')}</select></label>
      <label>Lọc theo map<select id="filter-map" aria-label="Lọc theo map">${option('', 'Tất cả map', filter.map)}${mapOptions(maps, filter.map)}</select></label>
      <label class="search">Tìm kiếm<input id="filter-query" type="search" placeholder="Tìm theo tên hoặc mã…" value="${escapeHtml(filter.query)}"></label>
    </div>
    <div class="table-wrap">
      <table aria-label="Danh sách item"><thead><tr>
        <th>Ảnh</th><th>Mã</th><th>Tên</th><th>Loại</th><th>Hạng / Loại skin</th><th>Map</th>
        <th>Tình trạng ảnh</th><th>Trạng thái</th><th>Thao tác</th>
      </tr></thead><tbody id="item-rows"></tbody></table>
    </div>
    <div class="pagination spread">
      <div><span id="item-count" aria-live="polite"></span>
        <select id="page-size" aria-label="Số dòng mỗi trang">
          ${[10, 20, 50, 100].map((size) => option(size, `${size} / trang`, filter.size)).join('')}
        </select>
      </div>
      <div><button class="button" id="page-prev" type="button">Trước</button><span id="page-label"></span>
        <button class="button" id="page-next" type="button">Sau</button></div>
    </div>
  </section>`;
  const filters = { type: '#filter-type', map: '#filter-map', query: '#filter-query', size: '#page-size' };
  for (const [key, selector] of Object.entries(filters)) {
    screen.querySelector(selector).addEventListener(key === 'query' ? 'input' : 'change', (event) => {
      filter[key] = key === 'size' ? Number(event.target.value) : event.target.value;
      filter.page = 1;
      renderItemRows();
    });
  }
  screen.querySelector('#page-prev').onclick = () => { filter.page -= 1; renderItemRows(); };
  screen.querySelector('#page-next').onclick = () => { filter.page += 1; renderItemRows(); };
  renderItemRows();
}

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').trim();
}

function renderItemRows() {
  const query = normalize(filter.query);
  const visible = library.filter((item) =>
    (!filter.type || item.loai === filter.type)
    && (!filter.map || itemMap(item) === filter.map)
    && (!query || normalize(`${item.ma} ${item.ten || ''}`).includes(query)));
  const pages = Math.max(1, Math.ceil(visible.length / filter.size));
  filter.page = Math.min(filter.page, pages);
  const from = (filter.page - 1) * filter.size;
  const rows = visible.slice(from, from + filter.size);
  screen.querySelector('#item-rows').innerHTML = rows.map((item) => {
    const thumb = item.tu_the?.thumb || item.anh_goc || item.anh?.dong
      || (typeof item.anh === 'string' ? item.anh : '');
    const [status, color] = imageState(item);
    const kind = item.hang ? '⭐'.repeat(item.hang) : (item.loai_skin || '—').split(' (')[0];
    return `<tr><td>${thumb ? `<img class="item-thumb" src="${escapeHtml(thumb)}" alt="">` :
      '<span class="item-thumb item-placeholder" aria-label="Chưa có ảnh">—</span>'}</td>
      <td class="code">${escapeHtml(item.ma)}</td><td>${escapeHtml(item.ten || 'Chưa đặt tên')}</td>
      <td>${itemTypes[item.loai]}</td><td>${escapeHtml(kind)}</td><td>${escapeHtml(mapLabel(itemMap(item)))}</td>
      <td>${pill(status, color)}</td><td>${usageState(item, color === 'green')}</td>
      <td class="actions"><a href="#thu-vien-item/${encodeURIComponent(item.ma)}" aria-label="Sửa ${escapeHtml(item.ma)}">Sửa</a></td></tr>`;
  }).join('') || '<tr><td colspan="9" class="muted">Không tìm thấy item.</td></tr>';
  screen.querySelector('#item-count').textContent = visible.length
    ? `Hiển thị ${from + 1}–${from + rows.length} trên ${visible.length}` : 'Hiển thị 0 trên 0';
  screen.querySelector('#page-label').textContent = `Trang ${filter.page} / ${pages}`;
  screen.querySelector('#page-prev').disabled = filter.page === 1;
  screen.querySelector('#page-next').disabled = filter.page === pages;
}

function field(label, name, value, attributes = '', type = 'text') {
  return `<label class="field">${label}<input name="${name}" type="${type}" value="${escapeHtml(value)}" ${attributes}></label>`;
}
function selectField(label, name, options, attributes = '') {
  return `<label class="field">${label}<select name="${name}" aria-label="${label}" ${attributes}>${options}</select></label>`;
}
function area(label, name, value) {
  return `<label class="field">${label}<textarea name="${name}" rows="2">${escapeHtml(value)}</textarea></label>`;
}
function upload(label, name, source) {
  return `<div class="upload" data-upload="${name}"><span>${label}</span>
    <div class="upload-art${source ? '' : ' missing'}">
      ${source ? `<img src="${escapeHtml(source)}" alt="">` : '<span>Chưa có ảnh</span>'}</div>
    <label class="button upload-picker"><input type="file" accept="image/png,image/webp,image/jpeg" aria-label="Tải ảnh ${label}">Tải ảnh lên</label>
  </div>`;
}
function materialFields(item) {
  const groups = [...new Set(library.filter((entry) => entry.nhom).map((entry) => entry.nhom))];
  return `${field('Mã', 'ma', item.ma, 'readonly')}${field('Tên', 'ten', item.ten)}
    <div class="form-grid cols-2">
      ${selectField('Hạng', 'hang', [1, 2, 3].map((rank) => option(rank, '⭐'.repeat(rank), item.hang)).join(''))}
      ${selectField('Nhóm', 'nhom', selectOptions(groups, item.nhom))}
    </div>
    ${selectField('Dùng ở', 'dung_o', option('Mọi map', 'Mọi map', item.dung_o) + mapOptions(maps.slice(0,-1), item.dung_o, 'Chỉ '))}
    ${area('Mô tả icon', 'mo_ta_icon', item.mo_ta_icon)}
    ${upload('Ảnh icon', 'icon', item.anh)}
    ${item.ghi_chu_anh ? `<p class="hint">${escapeHtml(item.ghi_chu_anh)}</p>` : ''}`;
}

function recipeRow(code = '', count = 1) {
  const ingredients = library.filter((item) => item.loai === 'nguyen_lieu');
  return `<div class="recipe-row">
    <select aria-label="Nguyên liệu">${option('', 'Chọn nguyên liệu', code)}
      ${ingredients.map((item) => option(item.ma, `${item.ma} · ${item.ten}`, code)).join('')}</select>
    <input type="number" min="1" step="1" value="${count}" aria-label="Số lượng nguyên liệu">
    <button type="button" class="text-button danger" data-remove-recipe>Xóa</button>
  </div>`;
}

function skinFields(item) {
  const [status, color] = imageState(item);
  return `<div class="form-grid cols-3">
    ${field('Mã', 'ma', item.ma, 'readonly')}
    ${selectField('Map', 'map', mapOptions(maps, item.map))}
    ${selectField('Loại skin', 'loai_skin', selectOptions(skinTypes, item.loai_skin))}
  </div>
  ${field('Tên', 'ten', item.ten, 'placeholder="Chưa đặt tên"')}
  <div class="form-grid cols-2">${area('Trang phục', 'trang_phuc', item.trang_phuc)}
    ${area('Biểu cảm', 'bieu_cam', item.bieu_cam)}</div>
  <div class="form-section">
    <div class="spread"><h3>Hình ảnh</h3><div id="skin-image-state">${pill(status,color)} ${usageState(item,color === 'green')}</div></div>
    <div class="skin-media">
      <div class="form-section"><h3>Ảnh nguồn</h3>${upload('Ảnh gốc', 'goc', item.anh_goc)}</div>
      <div class="form-section"><h3>6 tư thế</h3>
        <div class="pose-grid">${Object.entries(poses).map(([key, name]) => upload(name, key, item.tu_the?.[key])).join('')}</div>
      </div>
    </div>
    <p id="pose-warning" class="rate-error" ${color === 'green' ? 'hidden' : ''}>Skin thiếu tư thế sẽ ở trạng thái Chưa đủ ảnh.</p>
  </div>
  <div class="form-section">
    <div class="spread"><h3>Công thức đan</h3>
      <button type="button" id="add-recipe" class="button small">+ Thêm dòng</button>
    </div>
    <div class="recipe-list" id="recipe-list">
      ${Object.entries(item.cong_thuc_dan || {}).map(([code, count]) => recipeRow(code, count)).join('')}</div>
    <div class="form-grid cols-2">
      ${field('Đổi Ngọc Sao', 'doi_ngoc_sao', item.doi_ngoc_sao, 'min="1" step="1"', 'number')}
      <label class="inline-control"><input type="checkbox" name="khong_doi" ${item.doi_ngoc_sao == null ? 'checked' : ''}>Không đổi</label>
    </div>
    <p class="locked" id="skin-lock" hidden></p>
  </div>`;
}

function showItem(item) {
  const previous = document.activeElement;
  for (const source of itemDialog.querySelectorAll('.upload-art img[src^="blob:"]')) URL.revokeObjectURL(source.src);
  itemDialog.classList.toggle('wide', item.loai === 'skin');
  const type = itemTypes[item.loai];
  const body = {
    nguyen_lieu: materialFields, skin: skinFields, tui_mu: (bag) =>
      `${field('Mã', 'ma', bag.ma, 'readonly')}${field('Tên', 'ten', bag.ten)}<div class="form-grid cols-3">
      ${Object.entries(bagStages).map(([key, name]) => upload(name, key, bag.anh[key])).join('')}</div>`,
  };
  itemDialog.innerHTML = `<h2 id="item-title">Sửa ${type === 'Skin' ? 'skin' : type.toLowerCase()}</h2>
    <form class="stack"><div class="stack">${body[item.loai](item)}</div>
    <div class="form-footer"><button type="button" id="cancel-item" class="button">Hủy</button>
      <button type="submit" class="button primary">Lưu</button></div></form>`;
  const form = itemDialog.querySelector('form');
  form.onsubmit = (event) => { event.preventDefault(); notify(); };
  itemDialog.querySelector('#cancel-item').onclick = () => { location.hash = 'thu-vien-item'; };
  itemDialog.oncancel = (event) => { event.preventDefault(); location.hash = 'thu-vien-item'; };
  itemDialog.onclose = () => { if (previous instanceof HTMLElement) previous.focus(); };

  const draft = { ...item, tu_the: { ...item.tu_the } };
  form.addEventListener('change', (event) => {
    const input = event.target;
    if (input.type !== 'file' || !input.files.length) return;
    const slot = input.closest('[data-upload]');
    const art = slot.querySelector('.upload-art');
    const oldImage = art.querySelector('img[src^="blob:"]');
    if (oldImage) URL.revokeObjectURL(oldImage.src);
    const source = URL.createObjectURL(input.files[0]);
    art.classList.remove('missing');
    art.innerHTML = `<img src="${source}" alt="">`;
    if (item.loai !== 'skin') return;
    const name = slot.dataset.upload;
    if (name === 'goc') draft.anh_goc = source;
    else draft.tu_the[name] = source;
    const [status, color] = imageState(draft);
    form.querySelector('#skin-image-state').innerHTML = `${pill(status, color)} ${usageState(draft, color === 'green')}`;
    form.querySelector('#pose-warning').hidden = color === 'green';
  });

  if (item.loai === 'skin') {
    const recipe = form.querySelector('#recipe-list');
    const add = form.querySelector('#add-recipe');
    const lock = form.querySelector('#skin-lock');
    const syncLocks = () => {
      const type = form.elements.loai_skin.value;
      const locked = type === 'Dị bản' || type.startsWith('Khởi đầu');
      const noExchange = locked || type === 'Chủ đề';
      add.disabled = locked;
      recipe.querySelectorAll('input,select,button').forEach((control) => { control.disabled = locked; });
      form.elements.doi_ngoc_sao.disabled = noExchange || form.elements.khong_doi.checked;
      form.elements.khong_doi.disabled = noExchange;
      if (noExchange) form.elements.khong_doi.checked = true;
      lock.hidden = !locked;
      lock.textContent = type === 'Dị bản' ? 'Chỉ ra từ túi mù' : 'Quà Bài 1';
    };
    add.onclick = () => recipe.insertAdjacentHTML('beforeend', recipeRow());
    recipe.onclick = (event) => event.target.closest('[data-remove-recipe]')?.closest('.recipe-row').remove();
    form.elements.loai_skin.onchange = syncLocks;
    form.elements.khong_doi.onchange = syncLocks;
    syncLocks();
  }
  if (!itemDialog.open) itemDialog.showModal();
}


function renderOverview() {
  screen.innerHTML = `<div class="page-head"><div><h1>Tổng quan</h1>
    <p class="subtitle">Các màn phần thưởng trong bản vẽ admin.</p></div></div>
    <div class="form-grid cols-2">
      <section class="region"><h2>Thư viện item</h2><p class="subtitle">18 nguyên liệu · 29 skin · 2 túi mù</p>
        <p><a href="#thu-vien-item">Mở Thư viện item</a></p></section>
      <section class="region"><h2>Bài học</h2><p class="subtitle">Học viện Ánh Sao · Hello, friends!</p>
        <p><a href="#bai-hoc">Mở danh sách Bài học</a></p></section>
    </div>`;
}

function renderLessons() {
  screen.innerHTML = `<section class="crud"><div class="page-head"><div><h1>Quản lý Bài học (Lesson)</h1>
    <p class="subtitle">Con của Unit, chứa các bài tập.</p></div>
    <button type="button" class="button primary" disabled>+ Thêm Bài học</button></div>
    <section class="callout spread" aria-label="Thành phần Lesson"><div><strong>Thành phần Lesson</strong>
    <p>Mở “Biên tập các bước” trên từng bài học để sắp xếp video, từ vựng, văn bản và bài luyện tập.</p></div>
    <span class="hint">Có thể xem với mọi vai trò nội dung</span></section>
    <div class="filters lesson-filters">
      <label>Lọc theo World<select id="lesson-world" aria-label="Lọc theo World"><option value="">Tất cả World</option>
      <option selected>Học viện Ánh Sao</option></select></label>
      <label>Lọc theo Chặng<select id="lesson-adventure" aria-label="Lọc theo Chặng"><option value="">Tất cả Chặng</option>
      <option selected>Học viện Ánh Sao</option></select></label>
      <label>Lọc theo Unit<select id="lesson-unit" aria-label="Lọc theo Unit"><option value="">Tất cả Unit</option>
      <option selected>Hello, friends!</option></select></label>
    </div>
    <div class="filters lesson-search"><label class="search">
      <input id="lesson-query" aria-label="Tìm Bài học" type="search" placeholder="Tìm kiếm…">
    </label></div>
    <div class="table-wrap"><table aria-label="Danh sách Bài học"><thead><tr>
      <th>ID</th><th>Tiêu đề</th><th>World · Chặng · Unit</th><th>Loại</th><th>XP</th>
      <th>Thứ tự</th><th>Xuất bản</th><th>Thao tác</th></tr></thead><tbody id="lesson-rows"></tbody></table></div>
    <div id="lesson-count" class="pagination"></div></section>`;
  const search = screen.querySelector('#lesson-query');
  function renderRows() {
    const visible = lessons.filter(([id, title]) => normalize(`${id} ${title}`).includes(normalize(search.value)));
    screen.querySelector('#lesson-rows').innerHTML = visible.map(([id,title,kind,xp]) => `<tr>
      <td>${id}</td><td>${title}</td><td><strong>Học viện Ánh Sao</strong><br>
      <span class="hint">Học viện Ánh Sao · Hello, friends!</span></td><td>${kind}</td><td>${xp}</td><td>${id}</td>
      <td>${pill('Đã xuất bản','green')}</td><td class="actions">
      ${id === '1' ? '<a class="button small tint" href="#bien-tap">Biên tập các bước</a>'
        : '<button class="button small tint" disabled>Biên tập các bước</button>'}
      <button class="text-button" disabled>Sửa</button><button class="text-button danger" disabled>Xóa</button></td></tr>`).join('')
      || '<tr><td colspan="8" class="muted">Không tìm thấy bài học.</td></tr>';
    screen.querySelector('#lesson-count').textContent = visible.length
      ? `Hiển thị 1–${visible.length} trên ${visible.length}` : 'Hiển thị 0 trên 0';
  }
  search.oninput = renderRows;
  renderRows();
}

function renderEditor(mode = '') {
  screen.innerHTML = `<a class="back" href="#bai-hoc">← Quay lại danh sách bài học</a>
    <div class="page-head editor-head"><div><h1>Biên tập các bước</h1><p class="subtitle">Khám phá · Lesson #1</p></div>
      ${pill('Có quyền biên tập','green')}</div>
    <section class="region"><div class="spread"><div>
      <h2>Thành phần bài học</h2><p class="subtitle">Khám phá</p></div><a class="muted" href="#bai-hoc">Đóng</a></div>
      <div class="editor"><section aria-label="Danh sách bước">
        <ul class="step-list" id="step-list"></ul>
        <div class="editor-controls">
          <div class="spread"><label><input type="checkbox" id="select-steps">Chọn tất cả</label>
            <button type="button" class="button small tint" disabled>⧉ Sao chép đã chọn</button></div>
          <div class="form-grid cols-2 add-step-actions">
            <button type="button" class="button primary" disabled>+ Thêm thành phần</button>
            <button type="button" class="button primary" id="add-reward">+ Thêm màn tặng thưởng</button>
          </div>
          <button type="button" class="button" disabled>⎘ Dán thành phần (khay trống)</button>
        </div>
      </section><section id="editor-pane" class="editor-pane" aria-label="Chi tiết bước"></section></div>
    </section>`;
  const list = screen.querySelector('#step-list');
  screen.querySelector('#add-reward').onclick = () => openReward();
  list.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const row = button.closest('[data-step]');
    if (!row) return;
    const index = steps.findIndex((step) => step.id === row.dataset.step);
    if (button.hasAttribute('data-edit')) {
      const step = steps[index];
      if (step.reward) openReward(step);
      else {
        selectedStep = step.id;
        renderOrdinaryStep(step);
        renderStepList();
      }
    } else if (button.hasAttribute('data-move')) {
      moveStep(index, index + Number(button.dataset.move));
    } else if (button.hasAttribute('data-delete')) {
      if (!steps[index].reward) return;
      steps.splice(index, 1);
      if (selectedStep === row.dataset.step) renderEmptyEditor();
      renderStepList();
    }
  };
  list.ondragstart = (event) => {
    const handle = event.target.closest('[data-drag]');
    if (!handle) return;
    const row = handle.closest('[data-step]');
    draggedStep = row.dataset.step;
    event.dataTransfer.setData('text/plain', draggedStep);
    event.dataTransfer.effectAllowed = 'move';
    row.classList.add('dragging');
  };
  list.ondragover = (event) => {
    const row = event.target.closest('[data-step]');
    if (!draggedStep || !row || row.dataset.step === draggedStep) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    list.querySelector('.drop-target')?.classList.remove('drop-target');
    row.classList.add('drop-target');
  };
  list.ondrop = (event) => {
    const row = event.target.closest('[data-step]');
    if (!draggedStep || !row) return;
    event.preventDefault();
    moveStep(steps.findIndex(({id}) => id === draggedStep), steps.findIndex(({id}) => id === row.dataset.step));
    draggedStep = '';
  };
  list.ondragend = () => {
    draggedStep = '';
    list.querySelectorAll('.dragging,.drop-target').forEach((row) => row.classList.remove('dragging', 'drop-target'));
  };
  screen.querySelector('#select-steps').onchange = (event) =>
    list.querySelectorAll('input[type=checkbox]').forEach((checkbox) => { checkbox.checked = event.target.checked; });

  renderEmptyEditor();
  const bagStep = steps.find(({ reward, config }) => reward && (!config || config.kind === 'bag'));
  if (mode === 'tui-mu' && bagStep) openReward(bagStep);
  else if (mode === 'ngoi-sao') openReward();
}
function renderStepList() {
  const list = screen.querySelector('#step-list');
  const checked = new Set([...list.querySelectorAll('input:checked')].map((box) => box.value));
  list.innerHTML = steps.map((step, index) => `<li>
    <div class="step${step.id === selectedStep ? ' active' : ''}" data-step="${step.id}"${step.config?.kind === 'stars' ? ' data-star-step' : ''}>
      <div class="step-main"><input type="checkbox" value="${step.id}" aria-label="Chọn thành phần ${index + 1}"
        ${checked.has(step.id) ? 'checked' : ''}>
        <button class="step-button" type="button" data-edit aria-label="Sửa ${step.type} · ${step.title}">
          <span class="hint">${index + 1}</span>${step.reward ? '<span class="gift-icon" aria-hidden="true"></span>' : ''}
          <strong>${step.type}</strong><span class="hint step-description">${step.title}</span>
        </button>
      </div>
      <div class="step-actions">
        ${step.reward ? '<span draggable="true" class="drag-handle" title="Kéo đổi vị trí" data-drag>⠿</span>' :
          '<button type="button" title="Sao chép thành phần" disabled>⧉</button>'}
        <button type="button" aria-label="Đưa ${index + 1} lên" data-move="-1" ${index === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" aria-label="Đưa ${index + 1} xuống" data-move="1" ${index === steps.length - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" class="danger" data-delete aria-label="Xóa ${step.type} · ${step.title}" ${step.reward ? '' : 'disabled'}>Xóa</button>
      </div>
    </div>
  </li>`).join('');
}
function moveStep(from, to) {
  if (from === to || from < 0 || to < 0 || to >= steps.length) return;
  steps.splice(to, 0, ...steps.splice(from, 1));
  renderStepList();
}
function renderEmptyEditor() {
  selectedStep = '';
  const pane = screen.querySelector('#editor-pane');
  pane.classList.add('empty');
  pane.innerHTML = '<p class="muted">Chọn một thành phần để sửa hoặc thêm thành phần mới.</p>';
  renderStepList();
}
function renderOrdinaryStep(step) {
  const pane = screen.querySelector('#editor-pane');
  pane.classList.remove('empty');
  pane.innerHTML = `<div class="stack"><div class="spread"><h3>Sửa thành phần</h3>${pill('Có quyền biên tập','green')}</div>
    ${selectField('Loại component', 'component', option(step.type,step.type,step.type), 'disabled')}
    ${step.id === 'video' ? `<div class="form-grid cols-2">
      ${field('Video URL', 'video', 'https://youtu.be/i1SoJSZQ2ak', 'readonly')}
      ${field('Provider', 'provider', 'youtube', 'readonly')}</div>` : ''}
    ${field('Mô tả', 'description', step.title, 'readonly')}
    <div class="form-footer"><button type="button" id="close-step" class="button">Đóng</button></div>
  </div>`;
  pane.querySelector('#close-step').onclick = renderEmptyEditor;
}

function openReward(step) {
  selectedStep = step?.id || '';
  const bag = 'tui-thuong';
  rewardDraft = step?.config ? structuredClone(step.config) : {
    kind: step ? 'bag' : 'stars',
    bag,
    map: lessonMap,
    stars: Object.fromEntries(Object.entries(starModes).map(([key, mode]) => [key, mode.defaultValue])),
    rates: { ...defaults[bag] },
    items: defaultBagItems(lessonMap),
  };
  const pane = screen.querySelector('#editor-pane');
  pane.classList.remove('empty');
  pane.innerHTML = `<form id="reward-form" class="stack">
    <div class="spread"><div><h3>${step ? 'Sửa' : 'Thêm'} màn tặng thưởng</h3>
      <p class="hint">Lesson 1 · Khám phá · ${lessonMap}</p></div>
      ${pill('Có quyền biên tập','green')}</div>
    ${selectField('Loại thưởng','loai_thuong',option('stars','Ngôi sao',rewardDraft.kind)+option('bag','Túi mù',rewardDraft.kind))}
    <div id="reward-fields" class="stack"></div>
    <div class="form-footer"><button type="button" id="cancel-reward" class="button">Hủy</button>
      <button type="button" id="show-preview" class="button tint">Xem trước</button>
      <button class="button primary" type="submit" id="save-reward">Lưu</button></div>
  </form>`;
  const form = pane.querySelector('form');
  form.elements.loai_thuong.onchange = (event) => {
    rewardDraft.kind = event.target.value;
    renderRewardFields(form);
  };
  form.querySelector('#cancel-reward').onclick = () => {
    if (location.hash.includes('/')) location.hash = 'bien-tap';
    else renderEmptyEditor();
  };
  form.querySelector('#show-preview').onclick = () => showPreview(rewardDraft);
  form.onsubmit = (event) => {
    event.preventDefault();
    if (form.querySelector('#save-reward').disabled) return;
    const config = structuredClone(rewardDraft);
    const { first, review, mistakes } = config.stars;
    const title = config.kind === 'stars' ? `${first} sao · ôn lại ${review} · ôn câu sai ${mistakes}` : lookup(config.bag).ten;
    if (step) Object.assign(step, { title, config });
    else steps.push({ id: `reward-${nextRewardId++}`, type: 'Màn tặng thưởng', title, config, reward: true });
    if (location.hash.includes('/')) location.hash = 'bien-tap';
    else renderEmptyEditor();
    notify();
  };
  renderRewardFields(form);
  renderStepList();
}

function renderRewardFields(form) {
  const fields = form.querySelector('#reward-fields');
  const save = form.querySelector('#save-reward');
  const preview = form.querySelector('#show-preview');
  if (rewardDraft.kind === 'stars') {
    fields.innerHTML = `<fieldset class="star-fields" aria-describedby="star-note">
      <legend>Số ngôi sao</legend>
      <div class="form-grid cols-3">
        ${Object.entries(starModes).map(([key, mode]) => field(mode.label, key, rewardDraft.stars[key],
          `min="${mode.minimum}" step="1" required aria-describedby="star-error${key === 'mistakes' ? ' mistakes-note' : ''}"`, 'number')).join('')}
      </div>
      <p class="hint" id="star-note">Sao không phụ thuộc đúng/sai.</p>
      <p class="hint" id="mistakes-note">Ôn câu sai · ${mistakesHint}</p>
      <p class="rate-error" id="star-error" role="status" hidden></p>
    </fieldset>`;
    const inputs = Object.keys(starModes).map((key) => form.elements[key]);
    const validateStars = () => {
      const first = form.elements.first.valueAsNumber;
      const excessive = inputs.slice(1).filter((input) => input.valueAsNumber >= first);
      const validNumbers = inputs.every((input) => input.validity.valid);
      const error = form.querySelector('#star-error');
      for (const input of inputs) {
        rewardDraft.stars[input.name] = input.validity.valid ? input.valueAsNumber : input.value;
        input.setAttribute('aria-invalid', String(!input.validity.valid || excessive.includes(input)));
      }
      error.textContent = excessive.length ? 'Số sao khi ôn lại phải ít hơn lần đầu'
        : 'Nhập số nguyên. Lần đầu ít nhất 1 sao, khi ôn có thể nhập 0.';
      error.hidden = validNumbers && excessive.length === 0;
      save.disabled = preview.disabled = !error.hidden;
    };
    inputs.forEach((input) => { input.oninput = validateStars; });
    validateStars();
    return;
  }

  const bags = library.filter((item) => item.loai === 'tui_mu');
  fields.innerHTML = `${selectField('Loại túi', 'loai_tui', bags.map((item) =>
    option(item.ma, item.ten.replace(/^Túi mù (.)/, (_, letter) => letter.toUpperCase()), rewardDraft.bag)).join(''))}
    <p class="hint">Ôn lại không nhận túi</p>
    <section class="form-section"><h3>Tỉ lệ theo hạng</h3>
      <div class="table-wrap"><table class="rate-table" aria-label="Tỉ lệ theo hạng"><thead><tr><th>Hạng</th><th>Tỉ lệ</th></tr></thead>
      <tbody>${Object.entries(rates).map(([key, label]) => `<tr>
        <td><span id="label-${key}">${label}</span><p class="hint">${rateHint(key, rewardDraft.map)}</p></td><td><div class="rate-input">
        <input type="number" name="${key}" value="${escapeHtml(rewardDraft.rates[key])}" min="0" max="100" step="0.01"
          required aria-labelledby="label-${key}" aria-describedby="rate-error"><span>%</span></div></td></tr>`).join('')}</tbody>
      <tfoot><tr><td><strong>Tổng</strong></td><td><strong id="rate-total" aria-live="polite"></strong></td></tr></tfoot>
      </table></div><p class="rate-error" id="rate-error" role="status" hidden></p>
      <p class="hint">Skin thường và di sản không ra từ túi mù: bé đan từ nguyên liệu hoặc đổi Ngọc Sao (theo sheet).</p>
    </section>
    <section class="form-section">
      <h3>Món có thể ra</h3>
      ${selectField('Map', 'reward_map', mapOptions(maps.slice(0, -1), rewardDraft.map))}
      <div class="bag-items">${renderBagItems(rewardDraft)}</div>
      <p class="rate-error" id="items-error" role="status" hidden></p>
    </section>`;
  form.elements.reward_map.onchange = (event) => {
    rewardDraft.map = event.target.value;
    rewardDraft.items = defaultBagItems(rewardDraft.map);
    renderRewardFields(form);
    form.elements.reward_map.focus();
  };
  form.elements.loai_tui.onchange = (event) => {
    rewardDraft.bag = event.target.value;
    rewardDraft.rates = { ...defaults[rewardDraft.bag] };
    renderRewardFields(form);
    form.elements.loai_tui.focus();
  };
  const inputs = Object.keys(rates).map((key) => form.elements[key]);
  const validateRates = () => {
    let cents = 0;
    for (const input of inputs) {
      rewardDraft.rates[input.name] = input.value;
      cents += Math.round((input.valueAsNumber || 0) * 100);
    }
    const validFields = inputs.every((input) => input.validity.valid);
    const valid = cents === 10000 && validFields;
    const total = form.querySelector('#rate-total');
    const error = form.querySelector('#rate-error');
    total.textContent = `${decimal.format(cents / 100)}%`;
    total.classList.toggle('danger', !valid);
    error.hidden = valid;
    error.textContent = validFields ? 'Tổng tỉ lệ phải bằng 100%.' : 'Nhập từng tỉ lệ từ 0 đến 100%, tối đa 2 chữ số thập phân.';
    const emptyGroups = inputs.filter((input) => input.valueAsNumber > 0 && !rewardDraft.items[input.name].length);
    const itemsError = form.querySelector('#items-error');
    itemsError.hidden = !emptyGroups.length;
    itemsError.textContent = emptyGroups.map((input) => `${rates[input.name]}: chọn ít nhất một món.`).join(' ');
    save.disabled = !valid || emptyGroups.length > 0;
    preview.disabled = false;
  };
  for (const box of form.querySelectorAll('[data-bag-group]')) {
    box.onchange = () => {
      const group = box.dataset.bagGroup;
      const selected = rewardDraft.items[group];
      rewardDraft.items[group] = box.checked ? [...selected, box.value] : selected.filter((id) => id !== box.value);
      validateRates();
    };
  }
  inputs.forEach((input) => { input.oninput = validateRates; });
  validateRates();
}

function bagItems(group, map) {
  const rank = ['nguyen_lieu_1_sao', 'nguyen_lieu_2_sao', 'nguyen_lieu_3_sao'].indexOf(group) + 1;
  if (rank) {
    const materials = library.filter((item) => item.hang === rank);
    if (rank < 3) return materials.filter((item) => itemMap(item) === 'Mọi map');
    return materials.sort((a, b) => Number(itemMap(b) === map) - Number(itemMap(a) === map));
  }
  return library.filter((item) => group === 'skin_chu_de'
    ? item.loai_skin === 'Chủ đề' && itemMap(item) === map
    : item.loai_skin === 'Dị bản' && maps.indexOf(itemMap(item)) <= maps.indexOf(map));
}

function defaultBagItems(map) {
  return Object.fromEntries(Object.keys(rates).map((group) => [
    group,
    bagItems(group, map).filter((item) => imageState(item)[1] === 'green'
      && (item.hang !== 3 || itemMap(item) === map)).map((item) => item.ma),
  ]));
}

function rateHint(group, map) {
  if (group === 'skin_chu_de') return 'trúng thẳng';
  if (group === 'skin_di_ban') return 'chỉ ra từ túi';
  const names = bagItems(group, map).filter((item) => item.hang !== 3 || itemMap(item) === map)
    .map((item) => item.ten).join(', ');
  return escapeHtml(names) + (group === 'nguyen_lieu_2_sao' ? ' (Ngọc Sao 1/5 số lần)' : '');
}

function renderBagItems(draft) {
  return Object.entries(rates).map(([group, label]) => `<fieldset class="bag-group">
    <legend>${label}</legend>
    <div class="bag-options">
      ${bagItems(group, draft.map).map((item) => {
        const incomplete = imageState(item)[1] !== 'green';
        const otherMap = item.hang === 3 && itemMap(item) !== draft.map;
        const source = item.tu_the?.thumb || item.anh_goc || item.anh;
        return `<label class="bag-choice${incomplete || otherMap ? ' muted' : ''}">
          <input type="checkbox" data-bag-group="${group}" value="${item.ma}"
            ${draft.items[group].includes(item.ma) ? 'checked' : ''} ${incomplete ? 'disabled' : ''}>
          ${source ? `<img class="item-thumb" src="${escapeHtml(source)}" alt="">` :
            '<span class="item-thumb item-placeholder">—</span>'}
          <span>${escapeHtml(item.ten || item.ma)}
            ${incomplete ? '<small>Chưa đủ ảnh</small>' : otherMap ? `<small>${escapeHtml(mapLabel(itemMap(item)))}</small>` : ''}</span></label>`;
      }).join('')}
    </div></fieldset>`).join('');
}

function studentHeader(stars) {
  return `<div class="student-header"><div class="spread"><span>Học viện Ánh Sao · Unit 1 · Bài 1</span>
    <span class="student-stars">★ ${stars}</span></div><strong>Khám phá</strong><div class="progress"></div></div>`;
}

function showPreview(draft) {
  clearTimeout(previewTimer);
  const wolf = lookup('soi-mac-dinh');
  previewDialog.innerHTML = `<div class="preview-head"><h2 id="preview-title">Xem trước màn học sinh</h2>
    <button type="button" class="button preview-close" aria-label="Đóng xem trước">×</button></div>
    <div class="phone"></div><p class="hint preview-caption">Bản vẽ màn học sinh</p>`;
  previewDialog.querySelector('button').onclick = () => previewDialog.close();
  previewDialog.onclose = () => clearTimeout(previewTimer);
  const phone = previewDialog.querySelector('.phone');
  if (draft.kind === 'stars') {
    phone.insertAdjacentHTML('beforebegin', `<label class="field preview-mode">Lượt học
      <select aria-label="Lượt học">${Object.entries(starModes).map(([key, mode]) => option(key, mode.preview, 'first')).join('')}</select>
    </label>`);
    const mode = previewDialog.querySelector('select');
    const renderStars = () => {
      const stars = Number(draft.stars[mode.value]);
      phone.innerHTML = `${studentHeader(stars)}<div class="student-card">
        <img src="${wolf.tu_the.dung}" alt=""><h3>Em nhận được</h3>
        <div class="star-award" aria-live="polite">+${stars} sao</div>
        <button type="button" class="student-button purple">Tiếp tục</button></div>`;
      phone.querySelector('button').onclick = () => previewDialog.close();
      previewDialog.querySelector('.preview-caption').textContent = mode.value === 'mistakes'
        ? mistakesHint : 'Bản vẽ màn học sinh';
    };
    mode.onchange = renderStars;
    renderStars();
  } else {
    const bag = lookup(draft.bag);
    const eligible = Object.entries(draft.items).flatMap(([group, items]) => Number(draft.rates[group]) > 0 ? items : []);
    const preferred = draft.bag === 'tui-vang' ? 'C06' : 'C01';
    const prize = lookup(eligible.includes(preferred) ? preferred : eligible[0]) || lookup(preferred);
    const prizeImage = prize.tu_the?.thumb || prize.anh;
    phone.innerHTML = `${studentHeader(30)}
      <div class="student-card"><img src="${wolf.tu_the.cho}" alt=""><h3>Phần thưởng</h3></div>
      <div class="phone-shade"><section class="student-bag" aria-label="${escapeHtml(bag.ten)}"></section></div>`;
    const card = phone.querySelector('.student-bag');
    function bagFrame(stage) {
      card.innerHTML = `<h3>${escapeHtml(bag.ten)}</h3>
        <div class="bag-art ${stage === 'mo' ? 'open' : ''}">
          <img src="${bag.anh[stage]}" alt="" class="${stage === 'lac' ? 'shake' : ''}">
          ${stage === 'mo' ? `<img class="prize-icon" src="${prizeImage}" alt="">` : ''}</div>
        ${stage === 'mo' ? `<div class="prize-label"><strong>${escapeHtml(prize.ten)}</strong>
          <div>${prize.hang ? '⭐'.repeat(prize.hang) : escapeHtml(prize.loai_skin)}</div></div>` : ''}
        <button type="button" class="student-button" ${stage === 'lac' ? 'disabled' : ''}>
          ${({dong:'Mở túi',lac:'Đang mở…',mo:'Cất vào tủ đồ'})[stage]}</button>`;
      card.querySelector('button').onclick = () => {
        if (stage === 'mo') previewDialog.close();
        if (stage === 'dong') {
          bagFrame('lac');
          previewTimer = setTimeout(() => {
            bagFrame('mo');
            card.querySelector('button').focus();
          }, 900);
        }
      };
    }
    bagFrame('dong');
  }
  previewDialog.showModal();
}

function route() {
  const [section, detail] = location.hash.slice(1).split('/');
  const page = ['tong-quan','bai-hoc','bien-tap','thu-vien-item'].includes(section) ? section : 'thu-vien-item';
  if (page !== currentScreen || page === 'bien-tap') {
    renderNav(page === 'bien-tap' ? 'bai-hoc' : page);
    ({'tong-quan':renderOverview,'bai-hoc':renderLessons,'bien-tap':renderEditor,'thu-vien-item':renderLibrary})[page](detail);
    currentScreen = page;
    window.scrollTo(0,0);
  }
  const item = page === 'thu-vien-item' && detail && lookup(detail);
  if (item) showItem(item);
  else if (itemDialog.open) itemDialog.close();
}

async function load() {
  const [itemSource, rewardSource] = await Promise.all(
    ['thu-vien-item.json', 'cau-hinh-man-tang-thuong.json'].map(async (file) => {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`Không đọc được ${file}`);
      return response.json();
    }),
  );
  library = itemSource.items;
  defaults = rewardSource.ti_le_theo_hang;
  addEventListener('hashchange', route);
  route();
}
load().catch((error) => { screen.textContent = error.message; });
