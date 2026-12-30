'use strict';

/* ============================================================
   Ayarlar: hesap, kullanıcılar, Google entegrasyonu, yedekleme
   ve uygulama içi kurulum rehberi
   ============================================================ */

function renderSettingsScreen() {
  const db = getDB();
  const user = state.user;
  const cfg = getSyncConfig();
  const admin = isAdmin(user);
  const auto = lastAutoBackupInfo();
  const activeUsers = db.users.filter(u => u.aktif !== false).length;

  return `
    ${subbar('Ayarlar', 'Hesap, veri ve entegrasyon yönetimi', { back: false })}
    <div class="page settings-page">

      <section class="panel profile-card">
        <span class="profile-avatar">${esc(initials(user.ad))}</span>
        <div class="profile-body">
          <h2>${esc(user.ad)}</h2>
          <p>@${esc(user.kullanici)} · ${esc(roleLabel(user.rol))}</p>
          <span class="badge badge-${user.rol === 'yonetici' ? 'ok' : 'info'}">${esc(roleLabel(user.rol))}</span>
        </div>
        <button class="icon-btn" data-act="nav" data-to="home" aria-label="Ana sayfa">${icon('home', 19)}</button>
      </section>

      <section class="panel set-panel">
        <div class="set-head">
          <span class="set-ico">${icon('lock', 19)}</span>
          <div><h2>Hesap ve Güvenlik</h2><p>Giriş bilgileri ve oturum</p></div>
        </div>
        <div class="set-actions">
          <button class="btn soft sm" data-act="password-open">${icon('lock', 15)} Şifre Değiştir</button>
          <button class="btn danger-ghost sm" data-act="logout-confirm">${icon('logout', 15)} Çıkış Yap</button>
        </div>
        <p class="set-note">${icon('info', 14)} Son giriş: ${esc(user.sonGiris ? fmtDateTime(user.sonGiris) : 'İlk giriş')}</p>
      </section>

      ${admin ? `
      <section class="panel set-panel">
        <div class="set-head">
          <span class="set-ico">${icon('users', 19)}</span>
          <div><h2>Kullanıcılar</h2><p>${trInt(activeUsers)} aktif kullanıcı · rol bazlı yetki</p></div>
          <button class="icon-btn filled" data-act="user-open" aria-label="Kullanıcı ekle">${icon('plus', 18)}</button>
        </div>
        <div class="user-list">
          ${db.users.map(u => `
            <div class="user-row">
              <span class="user-avatar ${u.aktif === false ? 'pasif' : ''}">${esc(initials(u.ad))}</span>
              <div class="user-row-body">
                <b>${esc(u.ad)} ${u.id === user.id ? '<i class="you">siz</i>' : ''}</b>
                <span>@${esc(u.kullanici)} · ${esc(roleLabel(u.rol))}</span>
              </div>
              <span class="badge badge-${u.aktif === false ? 'muted' : u.rol === 'yonetici' ? 'ok' : 'info'}">${u.aktif === false ? 'Pasif' : 'Aktif'}</span>
              <div class="user-actions">
                <button class="icon-btn sm" data-act="user-open" data-id="${u.id}" aria-label="Düzenle" title="Düzenle">${icon('edit', 15)}</button>
                ${u.id !== user.id ? `<button class="icon-btn sm danger" data-act="user-remove" data-id="${u.id}" aria-label="Sil" title="Sil">${icon('trash', 15)}</button>` : ''}
              </div>
            </div>`).join('')}
        </div>
        <p class="set-note">${icon('shield', 14)} Yönetici tüm işlemleri yapabilir. Şef kayıt ekleyip düzenleyebilir. Görüntüleyici yalnızca okur.</p>
      </section>` : ''}

      ${admin ? `
      <section class="panel set-panel">
        <div class="set-head">
          <span class="set-ico">${icon('cloud', 19)}</span>
          <div><h2>Google Entegrasyonu</h2><p>Sheets, Drive ve Looker Studio bağlantısı</p></div>
          <span class="badge badge-${cfg.url ? 'ok' : 'muted'}">${cfg.url ? 'Bağlı' : 'Kurulmadı'}</span>
        </div>
        <form id="syncForm" class="set-form">
          <label class="field full">
            <span>Apps Script Web App Adresi</span>
            <input class="input" name="url" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(cfg.url)}">
            <small class="field-hint">Google Sheets ile köprü kuran Apps Script adresi. Kurulum için rehbere bakın.</small>
          </label>
          <label class="field full">
            <span>Gizli Anahtar (Token)</span>
            <input class="input" name="token" type="text" placeholder="Apps Script içinde belirlediğiniz anahtar" value="${esc(cfg.token)}">
          </label>
          <label class="field full">
            <span>Looker Studio Pano Adresi</span>
            <input class="input" name="looker" type="url" placeholder="https://lookerstudio.google.com/..." value="${esc(cfg.looker)}">
          </label>
          <div class="sync-actions">
            <button type="submit" class="btn primary sm">${icon('check', 15)} Kaydet</button>
            <button type="button" class="btn soft sm" data-act="sync-test" ${cfg.url ? '' : 'disabled'}>${icon('link', 15)} Test Et</button>
            <button type="button" class="btn soft sm" data-act="sync-push" ${cfg.url ? '' : 'disabled'}>${icon('upload', 15)} Sheets'e Gönder</button>
            <button type="button" class="btn soft sm" data-act="sync-pull" ${cfg.url ? '' : 'disabled'}>${icon('download', 15)} Sheets'ten Çek</button>
          </div>
        </form>
        <div class="sync-status">
          <span>Son gönderim: <b>${cfg.lastPush ? fmtDateTime(cfg.lastPush) : '—'}</b></span>
          <span>Son çekme: <b>${cfg.lastPull ? fmtDateTime(cfg.lastPull) : '—'}</b></span>
        </div>
        ${cfg.lastError ? `<p class="set-error">${icon('alert', 14)} ${esc(cfg.lastError)}</p>` : ''}
        <button class="link-btn" data-act="nav" data-to="guide">Kurulum rehberini aç ${icon('chevronRight', 15)}</button>
      </section>

      <section class="panel set-panel">
        <div class="set-head">
          <span class="set-ico">${icon('database', 19)}</span>
          <div><h2>Yedekleme</h2><p>Verileri dosyaya alın veya geri yükleyin</p></div>
        </div>
        <div class="set-actions">
          <button class="btn soft sm" data-act="backup-download">${icon('download', 15)} JSON Yedek Al</button>
          <button class="btn soft sm" data-act="backup-import">${icon('upload', 15)} Yedek Yükle</button>
          <button class="btn soft sm" data-act="csv-report">${icon('download', 15)} CSV / Sheets</button>
        </div>
        <input type="file" id="backupFile" accept=".json,application/json" hidden>
        <div class="sync-status">
          <span>Otomatik yedek: <b>${auto ? fmtDateTime(auto.ts) : 'Henüz yok'}</b></span>
          <span>Veri boyutu: <b>${storageUsageKB()} KB</b></span>
        </div>
        ${auto ? `<button class="link-btn" data-act="backup-restore">${icon('refresh', 14)} Son otomatik yedeği geri yükle</button>` : ''}
      </section>` : ''}

      ${admin ? `
      <section class="panel set-panel">
        <div class="set-head">
          <span class="set-ico danger">${icon('alert', 19)}</span>
          <div><h2>Veri Yönetimi</h2><p>Demo verisi ve sıfırlama işlemleri</p></div>
        </div>
        <div class="set-actions">
          <button class="btn soft sm" data-act="data-demo">${icon('sparkle', 15)} Demo Verileri Yükle</button>
          <button class="btn danger-ghost sm" data-act="data-reset">${icon('trash', 15)} Tüm Kayıtları Sil</button>
        </div>
        <p class="set-note">${icon('info', 14)} Kullanıcı hesapları ve giriş bilgileri bu işlemlerden etkilenmez. Önce yedek almanız önerilir.</p>
      </section>` : ''}

      <section class="panel set-panel">
        <div class="set-head">
          <span class="set-ico">${icon('info', 19)}</span>
          <div><h2>Uygulama Bilgisi</h2><p>${esc(APP_INFO.name)}</p></div>
        </div>
        <div class="info-list">
          <div><span>Sürüm</span><b>v${esc(APP_INFO.version)}</b></div>
          <div><span>Yayın</span><b>${esc(APP_INFO.release)}</b></div>
          <div><span>Depolama</span><b>Bu cihaz (localStorage)</b></div>
          <div><span>Platform</span><b>Android · iOS · Masaüstü</b></div>
        </div>
        <details class="install-help">
          <summary>${icon('phone', 15)} Telefona nasıl yüklerim?</summary>
          <div>
            <p><b>Android (Chrome):</b> Uygulamayı bir web adresinde açın, menüden <b>“Uygulamayı yükle”</b> veya <b>“Ana ekrana ekle”</b> seçin.</p>
            <p><b>iOS (Safari):</b> Sayfayı açın, <b>Paylaş</b> düğmesine dokunun ve <b>“Ana Ekrana Ekle”</b> seçin.</p>
            <p>Dosyayı doğrudan telefondan açmak için HTML dosyasını cihaza kopyalayıp tarayıcıda çalıştırabilirsiniz. Tam uygulama deneyimi için Netlify, GitHub Pages veya Google Sites üzerinde yayınlayın.</p>
          </div>
        </details>
        <button class="link-btn" data-act="nav" data-to="guide">Google kurulum rehberi ${icon('chevronRight', 15)}</button>
      </section>

      <p class="home-foot">${icon('shield', 14)} Verileriniz bu cihazda saklanır. Bulut aktarımı yalnızca sizin başlattığınız işlemlerle yapılır.</p>
    </div>`;
}

/* ---------- Şifre ve kullanıcı formları ---------- */

function openPasswordModal() {
  openModal(`
    <div class="modal-head">
      <div><h2>Şifre Değiştir</h2><p>En az 4 karakter kullanın</p></div>
      <button class="icon-btn" data-act="close-modal" aria-label="Kapat">${icon('x', 20)}</button>
    </div>
    <form id="passwordForm" novalidate>
      <div class="modal-body">
        <div class="form-grid">
          <label class="field full"><span>Mevcut Şifre</span><input class="input" name="current" type="password" autocomplete="current-password" required></label>
          <label class="field full"><span>Yeni Şifre</span><input class="input" name="next" type="password" autocomplete="new-password" required></label>
          <label class="field full"><span>Yeni Şifre (Tekrar)</span><input class="input" name="confirm" type="password" autocomplete="new-password" required></label>
        </div>
        <div class="form-error" id="passwordError" role="alert"></div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn ghost" data-act="close-modal">Vazgeç</button>
        <button type="submit" class="btn primary">${icon('check', 16)} Kaydet</button>
      </div>
    </form>`);
}

registerForm('passwordForm', form => {
  const current = form.elements.current.value;
  const next = form.elements.next.value;
  const confirm = form.elements.confirm.value;
  const errorEl = document.getElementById('passwordError');
  if (next !== confirm) {
    errorEl.textContent = 'Yeni şifreler birbiriyle eşleşmiyor.';
    return;
  }
  try {
    changePassword(state.user.id, current, next);
    closeModal();
    toast('Şifreniz güncellendi.');
  } catch (err) {
    errorEl.textContent = err.message;
  }
});

function openUserModal(id) {
  if (!isAdmin(state.user)) { toast('Bu işlem için yönetici yetkisi gerekir.', 'danger'); return; }
  const db = getDB();
  const user = id ? db.users.find(u => u.id === id) : null;
  const editing = !!user;
  openModal(`
    <div class="modal-head">
      <div><h2>${editing ? 'Kullanıcıyı Düzenle' : 'Yeni Kullanıcı'}</h2><p>Rol bazlı erişim yetkisi</p></div>
      <button class="icon-btn" data-act="close-modal" aria-label="Kapat">${icon('x', 20)}</button>
    </div>
    <form id="userForm" data-id="${user ? user.id : ''}" novalidate>
      <div class="modal-body">
        <div class="form-grid">
          <label class="field full"><span>Ad Soyad <i>*</i></span><input class="input" name="ad" type="text" value="${esc(user ? user.ad : '')}" required></label>
          <label class="field full"><span>Kullanıcı Adı <i>*</i></span><input class="input" name="kullanici" type="text" autocomplete="off" value="${esc(user ? user.kullanici : '')}" required></label>
          <label class="field full"><span>${editing ? 'Yeni Şifre' : 'Şifre'} ${editing ? '' : '<i>*</i>'}</span><input class="input" name="sifre" type="password" autocomplete="new-password" placeholder="${editing ? 'Değiştirmek için doldurun' : 'En az 4 karakter'}"></label>
          <label class="field half"><span>Rol</span>
            <select class="input select" name="rol">
              ${Object.entries(ROLLER).map(([k, v]) => `<option value="${k}" ${user && user.rol === k ? 'selected' : ''}>${v}</option>`).join('')}
            </select>
          </label>
          ${editing ? `<label class="field half"><span>Durum</span>
            <select class="input select" name="aktif">
              <option value="1" ${user.aktif !== false ? 'selected' : ''}>Aktif</option>
              <option value="0" ${user.aktif === false ? 'selected' : ''}>Pasif</option>
            </select>
          </label>` : ''}
        </div>
        <div class="form-error" id="userFormError" role="alert"></div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn ghost" data-act="close-modal">Vazgeç</button>
        <button type="submit" class="btn primary">${icon('check', 16)} ${editing ? 'Güncelle' : 'Ekle'}</button>
      </div>
    </form>`);
}

registerForm('userForm', form => {
  const id = form.dataset.id;
  const errorEl = document.getElementById('userFormError');
  const data = {
    ad: form.elements.ad.value.trim(),
    kullanici: form.elements.kullanici.value.trim(),
    sifre: form.elements.sifre.value,
    rol: form.elements.rol.value
  };
  if (!data.ad || !data.kullanici) {
    errorEl.textContent = 'Ad soyad ve kullanıcı adı zorunludur.';
    return;
  }
  try {
    if (id) {
      const patch = { ad: data.ad, kullanici: data.kullanici, rol: data.rol };
      if (data.sifre) patch.sifre = data.sifre;
      if (form.elements.aktif) patch.aktif = form.elements.aktif.value === '1';
      updateUser(id, patch, state.user);
      toast('Kullanıcı güncellendi.');
    } else {
      if (!data.sifre) { errorEl.textContent = 'Yeni kullanıcı için şifre zorunludur.'; return; }
      addUser(data, state.user);
      toast('Kullanıcı eklendi.');
    }
    closeModal();
    state.user = getSessionUser();
    renderApp(false);
  } catch (err) {
    errorEl.textContent = err.message;
  }
});

/* ---------- Google senkronizasyon işlemleri ---------- */

async function runSyncAction(kind, button) {
  if (!isAdmin(state.user)) { toast('Bu işlem için yönetici yetkisi gerekir.', 'danger'); return; }
  const labels = {
    test: ['Bağlantı test ediliyor...', 'Google Sheets bağlantısı başarılı.'],
    push: ['Sheets\'e gönderiliyor...', 'Veriler Google Sheets\'e gönderildi.'],
    pull: ['Sheets\'ten alınıyor...', 'Google Sheets verileri cihaza alındı.']
  };
  if (!button) return;
  const old = button.innerHTML;
  button.disabled = true;
  button.innerHTML = `<span class="spin"></span> ${labels[kind][0]}`;
  try {
    if (kind === 'test') await syncPing();
    if (kind === 'push') await syncPush();
    if (kind === 'pull') {
      await syncPull();
      state.user = getSessionUser();
    }
    toast(labels[kind][1]);
  } catch (err) {
    saveSyncConfig({ lastError: err.message || 'Bilinmeyen hata' });
    toast(err.message || 'Senkronizasyon başarısız.', 'danger');
  } finally {
    button.disabled = false;
    button.innerHTML = old;
    renderApp(false);
  }
}

registerForm('syncForm', form => {
  if (!isAdmin(state.user)) { toast('Bu işlem için yönetici yetkisi gerekir.', 'danger'); return; }
  const url = form.elements.url.value.trim();
  const looker = form.elements.looker.value.trim();
  if (url && !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+/.test(url)) {
    toast('Web App adresi https://script.google.com/macros/s/... biçiminde olmalıdır.', 'danger');
    return;
  }
  if (looker && !/^https:\/\//.test(looker)) {
    toast('Looker Studio adresi https:// ile başlamalıdır.', 'danger');
    return;
  }
  saveSyncConfig({
    url,
    token: form.elements.token.value.trim(),
    looker,
    lastError: ''
  });
  toast('Bağlantı ayarları kaydedildi.');
  renderApp(false);
});

/* ---------- Yedekleme ---------- */

document.addEventListener('change', async event => {
  if (!event.target || event.target.id !== 'backupFile') return;
  if (!isAdmin(state.user)) { toast('Bu işlem için yönetici yetkisi gerekir.', 'danger'); return; }
  const input = event.target;
  const file = input.files && input.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    openConfirm(
      'Yedeği geri yükle',
      `"${file.name}" dosyasındaki veriler mevcut kayıtların yerine yüklenecek. Devam etmek istiyor musunuz?`,
      'Geri Yükle',
      () => {
        try {
          importBackupJSON(text);
          toast('Yedek başarıyla geri yüklendi.');
          renderApp(false);
        } catch (err) {
          toast(err.message || 'Yedek yüklenemedi.', 'danger');
        }
      },
      false
    );
  } catch (err) {
    toast('Dosya okunamadı.', 'danger');
  } finally {
    input.value = '';
  }
});

/* ---------- Yardımcı kopyalama ---------- */

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Panoya kopyalandı.');
  } catch (err) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast('Panoya kopyalandı.');
    } catch (e) {
      toast('Kopyalama yapılamadı.', 'danger');
    }
    ta.remove();
  }
}

/* ---------- Kurulum rehberi ---------- */

function renderGuideScreen() {
  const cfg = getSyncConfig();
  const sheets = Object.values(SHEETS).map(s => s.sheet);
  return `
    ${subbar('Google Kurulum Rehberi', 'Sheets · AppSheet · Looker Studio · Drive', { backTo: 'settings' })}
    <div class="page guide-page">
      <section class="guide-hero">
        <span class="guide-hero-ico">${icon('cloud', 28)}</span>
        <h1>Bulut kurulumu, 4 adımda</h1>
        <p>Bu uygulama cihazda çalışır. Google ekosistemiyle birleştirdiğinizde verileriniz Sheets'te yedeklenir, AppSheet ile saha ekibine açılır, Looker Studio ile yönetim panosuna dönüşür.</p>
        <div class="guide-flow">
          <span>Mobil Uygulama</span>${icon('chevronRight', 14)}<span>Google Sheets</span>${icon('chevronRight', 14)}<span>Looker Studio</span>
        </div>
      </section>

      <div class="guide-steps">
        <details class="guide-step" open>
          <summary><span class="step-no">1</span><span><b>Google Drive klasörünü oluşturun</b><small>Dosya düzeni ve yedekleme</small></span>${icon('chevronRight', 16, 'step-chev')}</summary>
          <div class="step-body">
            <p>Drive'da <b>Yedi Basak Tekstil</b> klasörü oluşturun ve aşağıdaki alt klasörleri açın:</p>
            <ul class="check-list">
              <li><b>00_Yonetim</b> — kurumsal evrak ve sözleşmeler</li>
              <li><b>01_Veri</b> — Google Sheets veritabanı</li>
              <li><b>02_Yedekler</b> — JSON, Sheets ve CSV yedekleri</li>
              <li><b>03_Belgeler</b> — personel, İSG ve üretim belgeleri</li>
              <li><b>04_Raporlar</b> — PDF ve Looker çıktıları</li>
              <li><b>05_Uygulama</b> — HTML/PWA, Apps Script, AppSheet</li>
              <li><b>06_Egitim</b> — kullanıcı rehberi ve videolar</li>
            </ul>
            <p class="step-note">${icon('info', 14)} Sheets dosyasını 01_Veri klasörüne koyun. Apps Script'i bu dosyanın içinden açın.</p>
          </div>
        </details>

        <details class="guide-step">
          <summary><span class="step-no">2</span><span><b>Google Sheets tablolarını kurun</b><small>8 sayfa, hazır sütunlar</small></span>${icon('chevronRight', 16, 'step-chev')}</summary>
          <div class="step-body">
            <p>Yeni bir Google Sheets dosyası açın ve şu sayfaları oluşturun:</p>
            <div class="sheet-chips">
              ${sheets.map(s => `<button class="sheet-chip" data-act="copy" data-text="${esc(s)}">${esc(s)} ${icon('copy', 12)}</button>`).join('')}
            </div>
            <p>Başlıkları ve örnek veriyi görmek için paketteki <b>google/csv-sablonlari</b> dosyalarını Sheets'e içe aktarabilirsiniz. Uygulamadaki <b>CSV / Sheets</b> düğmesi ise mevcut kayıtları modül modül indirir.</p>
            <div class="set-actions">
              <button class="btn soft sm" data-act="csv-report">${icon('download', 15)} CSV dışa aktar</button>
            </div>
            <p class="step-note">${icon('alert', 14)} Başlıkları değiştirmeyin; Apps Script ve uygulama bu başlıklarla eşleşir.</p>
          </div>
        </details>

        <details class="guide-step">
          <summary><span class="step-no">3</span><span><b>Apps Script köprüsünü yayınlayın</b><small>Sheets'e yazma ve okuma</small></span>${icon('chevronRight', 16, 'step-chev')}</summary>
          <div class="step-body">
            <ol class="step-list">
              <li>Sheets dosyasında <b>Uzantılar → Apps Script</b> açın.</li>
              <li><b>google/Apps_Script_WebApp.gs</b> dosyasındaki kodu yapıştırın.</li>
              <li>Koddaki <b>TOKEN</b> değerini tahmin edilmesi zor bir anahtarla değiştirin.</li>
              <li><b>Dağıt → Yeni dağıtım → Web uygulaması</b> seçin.</li>
              <li>Şu ayarlarla yayınlayın: <b>Şu kullanıcı olarak: Ben</b>, <b>Erişim: Herkes</b>.</li>
              <li>Oluşan <b>/exec</b> adresini kopyalayıp Ayarlar → Google Entegrasyonu bölümüne yapıştırın.</li>
            </ol>
            <p class="step-note">${icon('shield', 14)} Token, rastgele gelen istekleri engeller. Erişimi yalnızca uygulamanızla paylaşın.</p>
          </div>
        </details>

        <details class="guide-step">
          <summary><span class="step-no">4</span><span><b>AppSheet ile saha uygulaması</b><small>Android / iOS yerel deneyim</small></span>${icon('chevronRight', 16, 'step-chev')}</summary>
          <div class="step-body">
            <p>AppSheet, aynı Sheets tablosundan otomatik mobil uygulama üretir. Buradaki HTML uygulama yönetim ve raporlama için hızlı bir arayüzdür; AppSheet ise Play Store/App Store'a yakın kurumsal dağıtım sağlar.</p>
            <ol class="step-list">
              <li>AppSheet hesabınızda <b>Create → App → From Google Sheets</b> seçin.</li>
              <li>Sheets dosyasını seçin; 8 tabloyu otomatik algılar.</li>
              <li>Her tablo için <b>Views</b> oluşturun: Personel, Devam, İzin, Kesim, Dikim, Ütü, Fazla Mesai, İSG.</li>
              <li><b>Security → Require user sign-in</b> ve rol tablosu ile yetkilendirme açın.</li>
              <li>Marka rengini <b>#0B2E1F</b>, vurgu rengini <b>#C9A227</b> yapın; logo yükleyin.</li>
              <li>Test edip <b>Deploy</b> ile kullanıcılara açın.</li>
            </ol>
            <p class="step-note">${icon('info', 14)} AppSheet'te kullanıcı bazlı rol için ayrı bir <b>Kullanicilar</b> sayfası ve e-posta eşleştirmesi gerekir. Ayrıntılar: google/AppSheet_Kurulum.md</p>
          </div>
        </details>
      </div>

      <section class="panel guide-panel">
        <div class="set-head">
          <span class="set-ico">${icon('chart', 19)}</span>
          <div><h2>Looker Studio Panosu</h2><p>Canlı yönetim göstergeleri</p></div>
        </div>
        <ol class="step-list">
          <li>lookerstudio.google.com adresinde <b>Boş rapor</b> oluşturun.</li>
          <li>Veri kaynağı olarak <b>Google Sheets</b> ve veri dosyanızı seçin.</li>
          <li>Sayfalar: <b>Üretim</b>, <b>Personel</b>, <b>İSG</b>.</li>
          <li>Pano adresini kopyalayıp Ayarlar bölümüne yapıştırın.</li>
        </ol>
        <div class="set-actions">
          <a class="btn soft sm" href="https://lookerstudio.google.com/" target="_blank" rel="noopener">${icon('arrowRight', 15)} Looker Studio'yu Aç</a>
        </div>
      </section>

      <section class="panel guide-panel">
        <div class="set-head">
          <span class="set-ico">${icon('phone', 19)}</span>
          <div><h2>Telefona Kurulum</h2><p>PWA olarak ana ekrana ekleyin</p></div>
        </div>
        <p><b>Android / Chrome:</b> Uygulama adresini açın → sağ üst menü → <b>Uygulamayı yükle</b>.</p>
        <p><b>iOS / Safari:</b> Paylaş simgesi → <b>Ana Ekrana Ekle</b>.</p>
        <p>Yayınlamak için klasörü <b>Netlify Drop</b> (app.netlify.com/drop) alanına sürükleyin veya <b>GitHub Pages</b> kullanın. HTTPS adresi PWA kurulumunu etkinleştirir.</p>
      </section>

      <section class="panel guide-panel">
        <div class="set-head">
          <span class="set-ico">${icon('link', 19)}</span>
          <div><h2>Mevcut Bağlantı</h2><p>Bu cihazdaki yapılandırma</p></div>
          <span class="badge badge-${cfg.url ? 'ok' : 'muted'}">${cfg.url ? 'Bağlı' : 'Kurulmadı'}</span>
        </div>
        <div class="info-list">
          <div><span>Sheets köprüsü</span><b>${cfg.url ? 'Tanımlı' : 'Tanımsız'}</b></div>
          <div><span>Son gönderim</span><b>${cfg.lastPush ? fmtDateTime(cfg.lastPush) : '—'}</b></div>
          <div><span>Son çekme</span><b>${cfg.lastPull ? fmtDateTime(cfg.lastPull) : '—'}</b></div>
        </div>
        <button class="btn primary sm" data-act="nav" data-to="settings">${icon('settings', 15)} Entegrasyonu Ayarla</button>
      </section>

      <div class="guide-tip">
        <b>Önerilen sıra</b>
        <p>1) Sheets tabloları → 2) Apps Script yayını → 3) Uygulamadan test → 4) AppSheet görünümleri → 5) Looker Studio panosu. Her adımdan sonra JSON yedeği alın.</p>
      </div>
    </div>`;
}

/* ---------- Eylem kayıtları ---------- */

registerAction('password-open', () => openPasswordModal());
registerAction('user-open', el => openUserModal(el.dataset.id || null));
registerAction('user-remove', el => {
  const u = getDB().users.find(x => x.id === el.dataset.id);
  if (!u) return;
  openConfirm('Kullanıcıyı sil', `"${u.ad}" kullanıcısı silinecek. Bu kullanıcı artık giriş yapamayacak.`, 'Sil', () => {
    try {
      deleteUser(u.id, state.user);
      toast('Kullanıcı silindi.', 'warn');
      renderApp(false);
    } catch (err) {
      toast(err.message, 'danger');
    }
  });
});
registerAction('logout-confirm', () => {
  openConfirm('Çıkış yap', 'Oturumunuz kapatılacak. Veriler cihazda kalır.', 'Çıkış Yap', () => {
    logoutUser();
    state.user = null;
    navigate('home');
    renderLogin();
  });
});
registerAction('sync-test', el => runSyncAction('test', el));
registerAction('sync-push', el => runSyncAction('push', el));
registerAction('sync-pull', el => {
  openConfirm('Sheets\'ten çek', 'Google Sheets\'teki veriler cihazdaki kayıtların yerine yazılacak. Önce yedek almanız önerilir. Devam edilsin mi?', 'Verileri Çek', () => {
    runSyncAction('pull', el);
  }, false);
});
registerAction('backup-download', () => {
  if (!isAdmin(state.user)) { toast('Bu işlem için yönetici yetkisi gerekir.', 'danger'); return; }
  downloadFile(backupFileName(), exportBackupJSON(), 'application/json;charset=utf-8');
  toast('JSON yedeği indiriliyor.');
});
registerAction('backup-import', () => {
  if (!isAdmin(state.user)) { toast('Bu işlem için yönetici yetkisi gerekir.', 'danger'); return; }
  const input = document.getElementById('backupFile');
  if (input) input.click();
});
registerAction('backup-restore', () => {
  if (!isAdmin(state.user)) { toast('Bu işlem için yönetici yetkisi gerekir.', 'danger'); return; }
  openConfirm('Otomatik yedeği geri yükle', 'Son otomatik yedekteki veriler mevcut kayıtların yerine yazılacak.', 'Geri Yükle', () => {
    try {
      restoreAutoBackup();
      toast('Otomatik yedek geri yüklendi.');
      renderApp(false);
    } catch (err) {
      toast(err.message, 'danger');
    }
  }, false);
});
registerAction('data-demo', () => {
  openConfirm('Demo verilerini yükle', 'Mevcut tüm kayıtlar silinip örnek fabrika verileri yeniden oluşturulacak. Kullanıcı hesapları korunur.', 'Demo Yükle', () => {
    try {
      resetData('demo', state.user);
      toast('Demo verileri yüklendi.');
      renderApp(false);
    } catch (err) { toast(err.message, 'danger'); }
  }, false);
});
registerAction('data-reset', () => {
  openConfirm('Tüm kayıtları sil', 'Personel, devam, izin, üretim, mesai ve İSG kayıtlarının tamamı silinecek. Bu işlem geri alınamaz. Kullanıcı hesapları korunur.', 'Tümünü Sil', () => {
    try {
      resetData('empty', state.user);
      toast('Tüm kayıtlar silindi.', 'warn');
      renderApp(false);
    } catch (err) { toast(err.message, 'danger'); }
  });
});
registerAction('csv-report', () => csvDownloadModal());
registerAction('copy', el => copyToClipboard(el.dataset.text || ''));
