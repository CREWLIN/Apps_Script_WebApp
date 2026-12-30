'use strict';

/* Uygulama başlangıcı */

(function boot() {
  try {
    initDB();
  } catch (err) {
    console.error('Veritabanı başlatılamadı:', err);
    document.getElementById('view').innerHTML = `
      <div class="page" style="padding-top:60px;text-align:center">
        <h1 style="font-size:20px">Uygulama başlatılamadı</h1>
        <p style="font-size:13px;color:#6b7a70">Tarayıcı depolaması kullanılamıyor. Gizli sekme yerine normal pencerede açmayı deneyin.</p>
      </div>`;
    return;
  }

  window.addEventListener('hashchange', () => renderApp(true));

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (document.getElementById('modalRoot').innerHTML.trim()) {
        state.confirmCallback = null;
        closeModal();
      }
    }
  });

  const user = getSessionUser();
  if (user) {
    renderApp(true);
  } else {
    renderLogin();
  }

  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || localHost)) {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker kaydı:', err));
  }
})();
