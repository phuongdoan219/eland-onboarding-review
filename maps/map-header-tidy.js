// Gom thanh trên cùng của bản đồ cho gọn (PO duyệt 17/12):
// trái: logo, Xem toàn bộ hành trình, Lưu lộ trình; phải: Gói học, Zalo (chỉ icon), Bạn nhỏ.
// Báo sự cố nằm trong menu Bạn nhỏ. Rương Điểm danh nổi ở góc phải dưới màn hình.
// Máy tính: rê chuột vào nút thì hiện chú thích ngắn bên dưới (data-tip). Điện thoại không hiện.
(() => {
  const tips = {
    '#journey-open': 'Xem cả 4 vùng đất và chặng con đang học',
    '.entry-save-trigger': 'Lưu link để lần sau mở lại đúng chỗ con đang học',
    '#map-pricing-open': 'Xem các gói học của ELand',
    '.entry-zalo-trigger': 'Nhóm Zalo phụ huynh: tài liệu và nhắc con học mỗi tối',
    '#account-open': 'Hồ sơ, tài khoản và báo sự cố',
    '.map-attendance-trigger': 'Điểm danh mỗi ngày để nhận quà',
  };

  function tidy() {
    const actions = document.querySelector('.map-header-actions');
    const account = actions && actions.querySelector('#account');
    if (!account) return;

    const tools = document.querySelector('.entry-map-tools');
    const save = tools && tools.querySelector('.entry-save-trigger');
    const zalo = tools && tools.querySelector('.entry-zalo-trigger');
    const journey = document.getElementById('journey-open');
    if (save && journey) journey.after(save);
    if (zalo) account.before(zalo);
    if (tools && !tools.children.length) tools.remove();

    const report = document.getElementById('map-report-open');
    const menu = document.getElementById('account-menu');
    if (report && menu) {
      report.classList.add('account-menu-report');
      menu.insertBefore(report, document.getElementById('account-logout'));
      report.addEventListener('click', () => {
        menu.hidden = true;
        document.getElementById('account-open')?.setAttribute('aria-expanded', 'false');
      });
    }

    const chest = actions.querySelector('.map-attendance-trigger');
    if (chest) {
      const dock = document.createElement('div');
      dock.className = 'map-header-actions map-attendance-dock';
      dock.append(chest);
      document.body.append(dock);
    }

    for (const [selector, text] of Object.entries(tips)) {
      const el = document.querySelector(selector);
      if (el) el.dataset.tip = text;
    }
    document.body.classList.add('map-header-tidy');
  }
  if (document.readyState === 'complete') tidy();
  else window.addEventListener('load', tidy, { once: true });
})();
