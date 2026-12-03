(function () {
  'use strict';

  const scriptUrl = document.currentScript.src;
  const acceptanceKey = 'eland:preview-privacy-accepted';
  const version = '2026-12-03-preview-1';
  let dialog;

  function accepted() {
    try {
      if (localStorage.getItem(acceptanceKey) === version) return true;
    } catch {
      // This browser may restrict persistent storage.
    }

    try {
      return sessionStorage.getItem(acceptanceKey) === version;
    } catch {
      return false;
    }
  }

  function rememberAcceptance() {
    try {
      localStorage.setItem(acceptanceKey, version);
    } catch {
      try {
        sessionStorage.setItem(acceptanceKey, version);
      } catch {
        // The preview remains usable when both stores are restricted.
      }
    }
  }

  function finishPrompt(url) {
    url.searchParams.delete('privacy');
    history.replaceState(history.state, '', url.href);
    if (dialog?.open) {
      dialog.close();
      document.querySelector('.topbar .journey-button')?.focus({ preventScroll: true });
    }
    window.dispatchEvent(new Event('eland:map-privacy-resolved'));
  }

  function createDialog() {
    const modal = document.createElement('dialog');
    modal.className = 'eland-privacy-dialog';
    modal.setAttribute('closedby', 'none');
    modal.setAttribute('aria-labelledby', 'eland-privacy-title');
    modal.setAttribute('aria-describedby', 'eland-privacy-intro');
    modal.innerHTML = `
      <div class="eland-privacy-content">
        <img class="eland-privacy-logo" alt="ELand" width="132" height="44">
        <h2 id="eland-privacy-title" tabindex="-1" autofocus>Điều khoản và quyền riêng tư</h2>
        <p id="eland-privacy-intro">Phụ huynh vui lòng xem các tài liệu dưới đây trước khi bé tiếp tục học trên ELand.</p>
        <ul class="eland-privacy-links">
          <li><a href="#eland-privacy-document-note">Điều khoản sử dụng</a></li>
          <li><a href="#eland-privacy-document-note">Chính sách bảo vệ dữ liệu cá nhân</a></li>
        </ul>
        <p id="eland-privacy-document-note" class="eland-privacy-note" role="status"></p>
        <div class="eland-privacy-actions">
          <button type="button">Tôi chấp nhận</button>
        </div>
      </div>
    `;

    modal.querySelector('img').src = new URL('./4ce346ba2079b6504a12aef6.webp', scriptUrl).href;
    const note = modal.querySelector('#eland-privacy-document-note');
    modal.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', event => {
        event.preventDefault();
        note.textContent = link.textContent + ' sẽ được cập nhật trong bản xem thử.';
      });
    });

    modal.addEventListener('cancel', event => event.preventDefault());
    modal.addEventListener('keydown', event => {
      if (event.key === 'Escape') event.preventDefault();
      event.stopPropagation();
    });
    modal.querySelector('button').addEventListener('click', () => {
      rememberAcceptance();
      finishPrompt(new URL(window.location.href));
    });

    document.body.append(modal);
    return modal;
  }

  function showForSurveyGuest() {
    const url = new URL(window.location.href);
    if (url.searchParams.get('flow') !== 'survey' || url.searchParams.get('privacy') !== 'guest') return;

    if (accepted()) {
      finishPrompt(url);
      return;
    }

    dialog ??= createDialog();
    if (!dialog.open) dialog.showModal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showForSurveyGuest, { once: true });
  } else {
    showForSurveyGuest();
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) showForSurveyGuest();
  });

  window.addEventListener('storage', event => {
    if (event.key === acceptanceKey && event.newValue === version && dialog?.open) {
      finishPrompt(new URL(window.location.href));
    }
  });
})();
