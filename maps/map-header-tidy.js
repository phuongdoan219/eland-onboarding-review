// Gom thanh trên cùng của bản đồ cho gọn:
// trái: logo + Xem hành trình; phải: Điểm danh, Gói học, Lưu lộ trình, Nhóm Zalo, Bạn nhỏ.
// "Báo sự cố" chuyển vào menu của "Bạn nhỏ". Chạy sau khi các script khác đã gắn nút.
(() => {
  function tidy() {
    const actions = document.querySelector('.map-header-actions');
    const account = actions && actions.querySelector('#account');
    if (!account) return;
    const tools = document.querySelector('.topbar > .entry-map-tools');
    if (tools) account.before(tools);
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
    document.body.classList.add('map-header-tidy');
  }
  if (document.readyState === 'complete') tidy();
  else window.addEventListener('load', tidy, { once: true });
})();
