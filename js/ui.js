'use strict';

/* ============================================================
   Arayüz: yönlendirme, giriş, ana ekran, modül ekranları,
   formlar, filtreler, modal ve bildirimler
   ============================================================ */

const state = {
  user: null,
  currentModuleKey: null,
  search: '',
  filters: {},
  showFilters: false,
  reportRange: 'month',
  reportSize: 'dikim',
  confirmCallback: null
};

const ACTIONS = {};
const FORM_HANDLERS = {};

function registerAction(name, fn) { ACTIONS[name] = fn; }
function registerForm(id, fn) { FORM_HANDLERS[id] = fn; }

/* ---------- Genel yardımcılar ---------- */

function esc(value) {
  return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function sumBy(list, key) {
  return list.reduce((total, item) => total + (Number(item[key]) || 0), 0);
}

function toast(message, tone = 'ok') {
  const root = document.getElementById('toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast-${tone}`;
  el.innerHTML = `<span class="toast-dot"></span><span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => { el.classList.add('leaving'); }, 2600);
  setTimeout(() => { el.remove(); }, 3100);
}

function navigate(path) {
  const target = path.startsWith('#') ? path : '#/' + path.replace(/^\//, '');
  if (location.hash === target) {
    renderApp(true);
  } else {
    location.hash = target;
  }
}

function parseRoute() {
  const raw = String(location.hash || '').replace(/^#\/?/, '').trim();
  const parts = raw.split('/').filter(Boolean);
  if (!parts.length) return { view: 'home' };
  if (parts[0] === 'm' && parts[1] && MODULE_MAP[parts[1]]) return { view: 'module', key: parts[1] };
  if (['home', 'modules', 'reports', 'settings', 'guide'].includes(parts[0])) return { view: parts[0] };
  return { view: 'home' };
}

/* ---------- Modal ---------- */

function openModal(innerHTML, wide = false) {
  const root = document.getElementById('modalRoot');
  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-scrim" data-act="close-modal"></div>
      <div class="modal-sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
        <div class="sheet-handle"></div>
        ${innerHTML}
      </div>
    </div>`;
  document.body.classList.add('modal-open');
}

function closeModal() {
  const root = document.getElementById('modalRoot');
  if (root) root.innerHTML = '';
  document.body.classList.remove('modal-open');
}

function openConfirm(title, message, confirmText, onConfirm, danger = true) {
  state.confirmCallback = onConfirm;
  openModal(`
    <div class="modal-head">
      <div>
        <h2>${esc(title)}</h2>
        <p>Onay gerekiyor</p>
      </div>
      <button class="icon-btn" data-act="close-modal" aria-label="Kapat">${icon('x', 20)}</button>
    </div>
    <div class="modal-body">
      <p class="confirm-text">${esc(message)}</p>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn ghost" data-act="close-modal">Vazgeç</button>
      <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-act="confirm-action">${esc(confirmText)}</button>
    </div>`);
}

/* ---------- Giriş ekranı ---------- */

function renderLogin() {
  document.body.classList.add('login-mode');
  const nav = document.getElementById('bottomNav');
  nav.hidden = true;
  nav.innerHTML = '';
  const db = getDB();
  const defaultAdmin = db.users.some(u => u.kullanici === 'admin' && u.sifre === hashPass('1234'));
  document.getElementById('view').innerHTML = `
    <div class="login-screen">
      <div class="login-glow"></div>
      <div class="login-card">
        <img class="login-logo" src="assets/logo.svg" alt="YEDİ BAŞAK TEKSTİL logosu">
        <h1 class="login-title">YEDİ BAŞAK TEKSTİL</h1>
        <p class="login-sub">Fabrika Yönetim Sistemi</p>
        <form id="loginForm" autocomplete="on" novalidate>
          <label class="field full">
            <span>Kullanıcı Adı</span>
            <input class="input" id="loginUser" name="kullanici" type="text" autocomplete="username" placeholder="Kullanıcı adınız" required>
          </label>
          <label class="field full">
            <span>Şifre</span>
            <div class="pass-wrap">
              <input class="input" id="loginPass" name="sifre" type="password" autocomplete="current-password" placeholder="Şifreniz" required>
              <button type="button" class="pass-toggle" data-act="toggle-pass" aria-label="Şifreyi göster">${icon('eye', 19)}</button>
            </div>
          </label>
          <div id="loginError" class="form-error" role="alert"></div>
          <button type="submit" class="btn primary lg block">${icon('lock', 18)} Giriş Yap</button>
        </form>
        ${defaultAdmin ? `
        <div class="login-hint">
          <b>İlk giriş bilgileri</b>
          <div><span>Kullanıcı adı</span><code>admin</code></div>
          <div><span>Şifre</span><code>1234</code></div>
          <p>Güvenlik için giriş yaptıktan sonra Ayarlar bölümünden şifrenizi değiştirin.</p>
        </div>` : ''}
        <div class="login-meta">
          <span>${icon('shield', 14)} Veriler bu cihazda saklanır</span>
          <span>v${APP_INFO.version}</span>
        </div>
      </div>
    </div>`;
}

/* ---------- Üst çubuklar ---------- */

function avatarButton() {
  const u = state.user;
  return `<button class="avatar" data-act="nav" data-to="settings" aria-label="Hesap ve ayarlar">${esc(initials(u ? u.ad : 'YB'))}</button>`;
}

function homeTopbar() {
  return `
    <header class="topbar topbar-home">
      <div class="brand">
        <img class="brand-logo" src="assets/logo.svg" alt="">
        <div class="brand-text">
          <strong>YEDİ BAŞAK TEKSTİL</strong>
          <span>Fabrika Yönetim Sistemi</span>
        </div>
      </div>
      ${avatarButton()}
    </header>`;
}

function subbar(title, subtitle = '', opts = {}) {
  const back = opts.back === false ? '' : opts.backTo
    ? `<button class="icon-btn back" data-act="nav" data-to="${esc(opts.backTo)}" aria-label="Geri">${icon('chevronLeft', 22)}</button>`
    : `<button class="icon-btn back" data-act="back" aria-label="Geri">${icon('chevronLeft', 22)}</button>`;
  return `
    <header class="topbar subbar ${opts.back === false ? 'no-back' : ''}">
      ${back}
      <div class="subbar-title">
        <h1>${esc(title)}</h1>
        ${subtitle ? `<span>${esc(subtitle)}</span>` : ''}
      </div>
      <div class="subbar-actions">${opts.actions || avatarButton()}</div>
    </header>`;
}

/* ---------- Alt menü ---------- */

const NAV_ITEMS = [
  { key: 'home', label: 'Ana Sayfa', icon: 'home' },
  { key: 'modules', label: 'Modüller', icon: 'grid' },
  { key: 'reports', label: 'Raporlar', icon: 'chart' },
  { key: 'settings', label: 'Ayarlar', icon: 'settings' }
];

function renderBottomNav(route) {
  const active = route.view === 'module' ? 'modules' : (route.view === 'guide' ? 'settings' : route.view);
  const nav = document.getElementById('bottomNav');
  nav.hidden = false;
  nav.innerHTML = NAV_ITEMS.map(item => `
    <button class="nav-item ${active === item.key ? 'active' : ''}" data-act="nav" data-to="${item.key}"
      ${active === item.key ? 'aria-current="page"' : ''}>
      <span class="nav-ico">${icon(item.icon, 22)}</span>
      <span>${item.label}</span>
    </button>`).join('');
}

/* ---------- Ana ekran ---------- */

function homeScreen() {
  const db = getDB();
  const aktif = db.personel.filter(p => p.aktif !== 'Pasif');
  const bugun = db.devam.filter(r => r.tarih === todayISO());
  const geldi = bugun.filter(r => r.durum === 'Geldi').length;
  const oran = bugun.length ? Math.round((geldi / bugun.length) * 100) : 0;
  const ay = currentMonthKey();
  const dikimAy = sumBy(db.dikim.filter(r => monthKey(r.tarih) === ay), 'adet');
  const kesimBugun = sumBy(db.kesim.filter(r => r.tarih === todayISO()), 'kesimAdet');
  const dikimBugun = sumBy(db.dikim.filter(r => r.tarih === todayISO()), 'adet');
  const utuBugun = sumBy(db.utu.filter(r => r.tarih === todayISO()), 'paketAdet');
  const bekleyenIzin = db.izin.filter(r => r.durum === 'Bekliyor').length;
  const acikIsg = db.isg.filter(r => r.durum === 'Açık').length;
  const canW = canWrite(state.user);

  const kpis = [
    { label: 'Bugün devam', value: `${geldi}/${bugun.length}`, sub: `%${oran} görevde`, icon: 'clock', tone: 'green' },
    { label: 'Bu ay üretim', value: trInt(dikimAy), sub: 'dikim adedi', icon: 'shirt', tone: 'violet' },
    { label: 'Bekleyen izin', value: trInt(bekleyenIzin), sub: 'onay bekliyor', icon: 'calendar', tone: 'gold' },
    { label: 'Açık İSG', value: trInt(acikIsg), sub: 'takip gerekiyor', icon: 'shield', tone: 'red' }
  ];

  const quick = [
    { module: 'devam', label: 'Devam Ekle', icon: 'clock' },
    { module: 'dikim', label: 'Üretim Ekle', icon: 'shirt' },
    { module: 'izin', label: 'İzin Talebi', icon: 'calendar' },
    { module: 'isg', label: 'İSG Kaydı', icon: 'shield' }
  ];

  const moduleCards = MODULES.map(m => {
    const summary = m.summary(db);
    return `
      <button class="module-card" data-act="module" data-key="${m.key}" style="--acc:${m.accent}">
        <span class="module-ico">${icon(m.icon, 23)}</span>
        <span class="module-name">${esc(m.short)}</span>
        <span class="module-metric">${esc(summary[0] ? summary[0].value : '')}</span>
      </button>`;
  }).join('');

  const logs = (db.log || []).slice(0, 4);
  const activity = logs.length ? logs.map(l => `
    <div class="act-item">
      <span class="act-ico act-${esc(String(l.action || '').toLocaleLowerCase('tr-TR'))}">
        ${icon(l.action === 'Sil' ? 'trash' : l.action === 'Güncelle' ? 'edit' : l.action === 'Onay' ? 'check' : 'plus', 16)}
      </span>
      <div class="act-body">
        <b>${esc(l.detail || l.action)}</b>
        <span>${esc(l.module || '')} · ${esc(timeAgo(l.ts))}</span>
      </div>
    </div>`).join('') : `<div class="empty-mini">${icon('sparkle', 18)} Henüz hareket yok. İlk kaydınızı ekleyerek başlayın.</div>`;

  const dateText = fmtDateLong(todayISO());
  return `
    ${homeTopbar()}
    <div class="page home-page">
      <section class="hero">
        <div class="hero-pattern"></div>
        <div class="hero-top">
          <span class="hero-date">${esc(dateText)}</span>
          <span class="hero-live"><i></i> Canlı</span>
        </div>
        <h1>${esc(greeting())}, ${esc(firstName(state.user.ad))}</h1>
        <p>${bugun.length ? `<b>${geldi}</b> personel görevde · ${aktif.length} aktif çalışan` : `${aktif.length} aktif çalışan · Bugün henüz devam kaydı yok`}</p>
        <div class="hero-stats">
          <div><b>${trInt(kesimBugun)}</b><span>bugün kesim</span></div>
          <div><b>${trInt(dikimBugun)}</b><span>bugün dikim</span></div>
          <div><b>${trInt(utuBugun)}</b><span>bugün paket</span></div>
        </div>
      </section>

      <section class="kpi-grid">
        ${kpis.map(k => `
          <div class="kpi">
            <span class="kpi-ico tone-${k.tone}">${icon(k.icon, 19)}</span>
            <div class="kpi-body">
              <span>${esc(k.label)}</span>
              <b>${esc(k.value)}</b>
              <small>${esc(k.sub)}</small>
            </div>
          </div>`).join('')}
      </section>

      ${canW ? `
      <div class="section-head">
        <h2>Hızlı İşlem</h2>
      </div>
      <div class="quick-row">
        ${quick.map(q => `
          <button class="quick" data-act="add" data-module="${q.module}">
            <span class="quick-ico">${icon(q.icon, 19)}</span>
            <span>${esc(q.label)}</span>
          </button>`).join('')}
      </div>` : ''}

      <div class="section-head">
        <h2>Modüller</h2>
        <button class="link-btn" data-act="nav" data-to="modules">Tümünü gör ${icon('chevronRight', 15)}</button>
      </div>
      <section class="module-grid">
        ${moduleCards}
        <button class="module-card" data-act="nav" data-to="reports" style="--acc:#0f5132">
          <span class="module-ico">${icon('chart', 23)}</span>
          <span class="module-name">Raporlar</span>
          <span class="module-metric">Analiz</span>
        </button>
      </section>

      <div class="section-head">
        <h2>Son Hareketler</h2>
      </div>
      <section class="activity">
        ${activity}
      </section>

      <p class="home-foot">${icon('database', 14)} Veriler cihazda güvenle saklanır · Google Sheets aktarımı hazır</p>
    </div>`;
}

/* ---------- Modüller ekranı ---------- */

function modulesScreen() {
  const db = getDB();
  return `
    ${homeTopbar()}
    <div class="page">
      <div class="page-intro">
        <h1>Modüller</h1>
        <p>Fabrika süreçlerinizi tek ekrandan yönetin. Tüm kayıtlar otomatik olarak cihazınıza kaydedilir.</p>
      </div>
      <div class="module-list">
        ${MODULES.map(m => {
          const summary = m.summary(db);
          return `
            <button class="module-row" data-act="module" data-key="${m.key}">
              <span class="module-ico lg" style="--acc:${m.accent}">${icon(m.icon, 24)}</span>
              <span class="module-row-body">
                <b>${esc(m.name)}</b>
                <small>${esc(m.desc)}</small>
                <span class="module-row-meta">${summary.map(s => `<i>${esc(s.value)} ${esc(s.label.toLocaleLowerCase('tr-TR'))}</i>`).join('')}</span>
              </span>
              ${icon('chevronRight', 18, 'chev')}
            </button>`;
        }).join('')}
        <button class="module-row" data-act="nav" data-to="reports">
          <span class="module-ico lg" style="--acc:#0f5132">${icon('chart', 24)}</span>
          <span class="module-row-body">
            <b>Raporlar ve İstatistikler</b>
            <small>Üretim, devam, izin ve İSG analizleri</small>
            <span class="module-row-meta"><i>Grafikler</i><i>PDF / CSV</i></span>
          </span>
          ${icon('chevronRight', 18, 'chev')}
        </button>
        <button class="module-row" data-act="nav" data-to="guide">
          <span class="module-ico lg" style="--acc:#b7791f">${icon('cloud', 24)}</span>
          <span class="module-row-body">
            <b>Google Entegrasyon Rehberi</b>
            <small>Sheets, AppSheet, Looker Studio ve Drive kurulumu</small>
            <span class="module-row-meta"><i>Adım adım</i><i>Kopyalanabilir</i></span>
          </span>
          ${icon('chevronRight', 18, 'chev')}
        </button>
      </div>
      <p class="home-foot">${icon('info', 14)} Veriler önce cihaza yazılır; internet kesilse bile çalışmaya devam eder.</p>
    </div>`;
}

/* ---------- Modül ekranı ---------- */

function getFilterOptions(mod, filter, db) {
  if (filter.type === 'month') {
    const months = [...new Set(getCollection(mod.key)
      .map(r => monthKey(r[filter.field]))
      .filter(Boolean))].sort().reverse().slice(0, 18);
    return months.map(m => ({ value: m, label: fmtMonth(m) }));
  }
  const raw = typeof filter.options === 'function' ? filter.options(db) : (filter.options || []);
  return raw.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
}

function filteredRecords(moduleKey) {
  const mod = MODULE_MAP[moduleKey];
  const db = getDB();
  let rows = getCollection(moduleKey).slice();
  const q = state.search.trim().toLocaleLowerCase('tr-TR');
  if (q) {
    rows = rows.filter(rec => {
      const hay = [
        ...(mod.searchFields || []).map(f => rec[f]),
        mod.searchExtra ? mod.searchExtra(rec, db) : ''
      ].join(' ').toLocaleLowerCase('tr-TR');
      return hay.includes(q);
    });
  }
  Object.entries(state.filters).forEach(([key, value]) => {
    if (!value) return;
    const filter = (mod.filters || []).find(f => f.key === key);
    if (!filter) return;
    if (filter.type === 'month') {
      rows = rows.filter(rec => monthKey(rec[filter.field]) === value);
    } else {
      rows = rows.filter(rec => String(rec[filter.field] ?? '') === value);
    }
  });
  if (mod.sort) rows.sort(mod.sort);
  return rows;
}

function badgeHTML(badge) {
  if (!badge) return '';
  return `<span class="badge badge-${badge.tone || 'muted'}">${esc(badge.text)}</span>`;
}

function recordCardHTML(mod, rec) {
  const db = getDB();
  const badge = mod.badge ? mod.badge(rec, db) : null;
  const meta = (mod.meta ? mod.meta(rec, db) : []).filter(Boolean);
  const canEdit = canWrite(state.user);
  const canDel = canDelete(state.user);
  return `
    <article class="record-card">
      <div class="record-top">
        <div class="record-title-wrap">
          <h3>${esc(mod.title(rec, db))}</h3>
          ${badgeHTML(badge)}
        </div>
        ${(canEdit || canDel) ? `<div class="record-actions">
          ${canEdit ? `<button class="icon-btn sm" data-act="edit" data-module="${mod.key}" data-id="${rec.id}" aria-label="Düzenle" title="Düzenle">${icon('edit', 16)}</button>` : ''}
          ${canDel ? `<button class="icon-btn sm danger" data-act="delete" data-module="${mod.key}" data-id="${rec.id}" aria-label="Sil" title="Sil">${icon('trash', 16)}</button>` : ''}
        </div>` : ''}
      </div>
      <p class="record-sub">${esc(mod.subtitle(rec, db))}</p>
      ${meta.length ? `<div class="record-meta">${meta.map(m => `<span>${typeof m === 'string' ? esc(m) : m.html}</span>`).join('')}</div>` : ''}
    </article>`;
}

function moduleListHTML(mod, rows) {
  if (!rows.length) {
    const hasFilter = state.search.trim() || Object.values(state.filters).some(Boolean);
    return `
      <div class="empty-state">
        <span class="empty-ico">${icon(hasFilter ? 'search' : mod.icon, 30)}</span>
        <b>${hasFilter ? 'Sonuç bulunamadı' : 'Kayıt yok'}</b>
        <p>${hasFilter ? 'Arama veya filtre kriterlerini değiştirmeyi deneyin.' : esc(mod.empty)}</p>
        ${hasFilter
          ? `<button class="btn soft sm" data-act="clear-all">Arama ve filtreleri temizle</button>`
          : (canWrite(state.user) ? `<button class="btn primary sm" data-act="add" data-module="${mod.key}">${icon('plus', 16)} ${esc(mod.addLabel)}</button>` : '')}
      </div>`;
  }
  return rows.map(rec => recordCardHTML(mod, rec)).join('');
}

function filtersHTML(mod, db) {
  const active = Object.values(state.filters).filter(Boolean).length;
  return `
    <div class="filter-panel ${state.showFilters ? 'open' : ''}" id="filterPanel">
      <div class="filter-grid">
        ${mod.filters.map(filter => {
          const options = getFilterOptions(mod, filter, db);
          const value = state.filters[filter.key] || '';
          return `
            <label class="filter-field">
              <span>${esc(filter.label)}</span>
              <select class="select" data-filter="${filter.key}">
                <option value="">Tümü</option>
                ${options.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
              </select>
            </label>`;
        }).join('')}
      </div>
      ${active ? `<button class="btn ghost sm filter-clear" data-act="clear-filters">${icon('x', 15)} Filtreleri temizle (${active})</button>` : ''}
    </div>`;
}

function moduleScreen(moduleKey) {
  const mod = MODULE_MAP[moduleKey];
  const db = getDB();
  const summary = mod.summary(db);
  const rows = filteredRecords(moduleKey);
  const activeFilters = Object.values(state.filters).filter(Boolean).length;
  const canW = canWrite(state.user);

  return `
    ${subbar(mod.name, `${rows.length} kayıt görüntüleniyor`, {
      actions: avatarButton()
    })}
    <div class="page module-page">
      <div class="summary-strip">
        ${summary.map(s => `
          <div class="sum-item">
            <span>${esc(s.label)}</span>
            <b class="${s.tone ? 'tone-' + s.tone : ''}">${esc(s.value)}</b>
          </div>`).join('')}
      </div>

      <div class="search-row">
        <div class="search-box">
          ${icon('search', 18)}
          <input id="moduleSearch" type="search" placeholder="${esc(mod.short)} ara..." value="${esc(state.search)}" autocomplete="off">
          ${state.search ? `<button class="search-clear" data-act="clear-search" aria-label="Aramayı temizle">${icon('x', 16)}</button>` : ''}
        </div>
        <button class="filter-btn ${state.showFilters || activeFilters ? 'active' : ''}" data-act="toggle-filters" aria-label="Filtreler">
          ${icon('filter', 18)}
          <span>Filtre</span>
          ${activeFilters ? `<i>${activeFilters}</i>` : ''}
        </button>
      </div>

      ${filtersHTML(mod, db)}

      <div class="result-bar">
        <span id="resultCount">${rows.length} kayıt</span>
        ${mod.filters.length ? '<span class="result-hint">Filtre ve arama birlikte çalışır</span>' : ''}
      </div>

      <div class="record-list" id="moduleResults">
        ${moduleListHTML(mod, rows)}
      </div>
    </div>
    ${canW ? `<button class="fab" data-act="add" data-module="${mod.key}" aria-label="${esc(mod.addLabel)}">${icon('plus', 26)}</button>` : ''}`;
}

function refreshModuleResults() {
  const mod = MODULE_MAP[state.currentModuleKey];
  if (!mod) return;
  const rows = filteredRecords(mod.key);
  const list = document.getElementById('moduleResults');
  const count = document.getElementById('resultCount');
  if (list) list.innerHTML = moduleListHTML(mod, rows);
  if (count) count.textContent = `${rows.length} kayıt`;
  const clear = document.querySelector('.search-clear');
  const input = document.getElementById('moduleSearch');
  if (input) {
    const has = !!state.search;
    if (has && !clear) {
      const btn = document.createElement('button');
      btn.className = 'search-clear';
      btn.dataset.act = 'clear-search';
      btn.setAttribute('aria-label', 'Aramayı temizle');
      btn.innerHTML = icon('x', 16);
      input.parentElement.appendChild(btn);
    } else if (!has && clear) {
      clear.remove();
    }
  }
}

/* ---------- Kayıt formu ---------- */

function recordDefaults(mod) {
  const values = {};
  mod.fields.forEach(f => {
    values[f.key] = typeof f.default === 'function' ? f.default() : (f.default !== undefined ? f.default : '');
  });
  return values;
}

function fieldHTML(field, value, db) {
  const required = field.required ? 'required' : '';
  const id = 'rf_' + field.key;
  const common = `id="${id}" name="${esc(field.key)}" class="input" ${required}`;
  let control = '';
  if (field.type === 'select') {
    const options = fieldOptions(field, db);
    control = `<select ${common.replace('class="input"', 'class="input select"')}>
      <option value="">Seçiniz</option>
      ${options.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>`;
  } else if (field.type === 'textarea') {
    control = `<textarea ${common} rows="3" placeholder="${esc(field.placeholder || '')}">${esc(value)}</textarea>`;
  } else if (field.type === 'number') {
    control = `<input ${common} type="number" inputmode="decimal" step="${field.step || 'any'}" ${field.min !== undefined ? `min="${field.min}"` : ''} ${field.max !== undefined ? `max="${field.max}"` : ''} value="${value === '' || value === null || value === undefined ? '' : esc(value)}" placeholder="${esc(field.placeholder || '')}">`;
  } else {
    const type = field.type || 'text';
    const extra = [
      field.inputmode ? `inputmode="${field.inputmode}"` : '',
      field.maxlength ? `maxlength="${field.maxlength}"` : '',
      field.pattern ? `pattern="${field.pattern}"` : ''
    ].filter(Boolean).join(' ');
    let datalist = '';
    let listAttr = '';
    if (field.datalist) {
      const listId = `dl_${field.key}`;
      const items = field.datalist === 'model' ? dbModelSuggestions(db) : field.datalist === 'renk' ? dbRenkSuggestions(db) : [];
      listAttr = ` list="${listId}"`;
      datalist = `<datalist id="${listId}">${items.map(v => `<option value="${esc(v)}"></option>`).join('')}</datalist>`;
    }
    control = `<input ${common} type="${type}" ${extra}${listAttr} value="${value === '' || value === null || value === undefined ? '' : esc(value)}" placeholder="${esc(field.placeholder || '')}">${datalist}`;
  }
  return `
    <label class="field ${field.half ? 'half' : 'full'}" for="${id}">
      <span>${esc(field.label)} ${field.required ? '<i>*</i>' : ''}</span>
      ${control}
      ${field.hint ? `<small class="field-hint">${esc(field.hint)}</small>` : ''}
    </label>`;
}

function sizeGridHTML(field, values) {
  const valueOf = key => {
    const v = values[bedenKey(field.prefix, key)];
    return v === undefined || v === null || v === '' ? '' : esc(v);
  };
  const total = bedenToplam(values, field.prefix);
  return `
    <div class="field full size-field" data-prefix="${esc(field.prefix)}">
      <span class="size-title">${esc(field.label)} ${field.required ? '<i>*</i>' : ''}</span>
      <div class="size-grid" role="group" aria-label="${esc(field.label)}">
        ${BEDENLER.map(b => `
          <label class="size-cell">
            <span>${esc(b.label)}</span>
            <input class="input" type="number" inputmode="numeric" min="0" step="1"
              name="${bedenKey(field.prefix, b.key)}" value="${valueOf(b.key)}"
              aria-label="${esc(field.label)} ${esc(b.label)}">
          </label>`).join('')}
      </div>
      <small class="field-hint">${field.hint ? esc(field.hint) + ' ' : ''}Toplam: <b data-size-total="${esc(field.prefix)}">${trInt(total)}</b> adet</small>
      <small class="size-warning" role="alert" hidden></small>
    </div>`;
}

function sizeValuesFromForm(form, prefix) {
  const values = {};
  BEDENLER.forEach(b => {
    const el = form.elements[bedenKey(prefix, b.key)];
    values[bedenKey(prefix, b.key)] = el ? (Number(el.value) || 0) : 0;
  });
  return values;
}

// Dikim ve Ütü formunda, aynı modelde üst süreci aşan bedenleri kırmızı kalın gösterir.
function refreshSizeWarnings(form) {
  if (!form || form.id !== 'recordForm') return;
  const moduleKey = form.dataset.module;
  if (moduleKey !== 'dikim' && moduleKey !== 'utu') return;
  const modelEl = form.elements['model'];
  const model = modelEl ? modelEl.value : '';
  const excludeId = form.dataset.id || null;
  const prefixes = moduleKey === 'dikim' ? ['dikim'] : ['utu'];

  prefixes.forEach(prefix => {
    const fieldEl = form.querySelector(`.size-field[data-prefix="${prefix}"]`);
    if (!fieldEl) return;
    const over = uretimAsimKontrol(moduleKey, model, sizeValuesFromForm(form, prefix), excludeId);
    const overKeys = new Set(over.map(o => o.key));

    BEDENLER.forEach(b => {
      const input = fieldEl.querySelector(`[name="${bedenKey(prefix, b.key)}"]`);
      const cell = input ? input.closest('.size-cell') : null;
      if (cell) cell.classList.toggle('is-over', overKeys.has(b.key));
      if (input) input.setAttribute('aria-invalid', overKeys.has(b.key) ? 'true' : 'false');
    });

    const warn = fieldEl.querySelector('.size-warning');
    if (warn) {
      if (over.length) {
        const upstream = moduleKey === 'dikim' ? 'Kesim' : 'Dikim';
        warn.hidden = false;
        warn.textContent = `Dikkat: ${upstream} adedini aşan bedenler — ` +
          over.map(o => `${o.label} (${trInt(o.projected)} / ${trInt(o.limit)})`).join(', ') + '.';
      } else {
        warn.hidden = true;
        warn.textContent = '';
      }
    }
  });
}

function openRecordForm(moduleKey, recordId) {
  if (!canWrite(state.user)) {
    toast('Bu işlem için yetkiniz yok.', 'danger');
    return;
  }
  const mod = MODULE_MAP[moduleKey];
  const db = getDB();
  const rec = recordId ? getCollection(moduleKey).find(r => r.id === recordId) : null;
  const values = rec ? { ...rec } : recordDefaults(mod);
  const isEdit = !!rec;
  const canDel = isEdit && canDelete(state.user);

  openModal(`
    <div class="modal-head">
      <div>
        <h2>${isEdit ? 'Kaydı Düzenle' : esc(mod.addLabel)}</h2>
        <p>${esc(mod.name)}</p>
      </div>
      <button class="icon-btn" data-act="close-modal" aria-label="Kapat">${icon('x', 20)}</button>
    </div>
    <form id="recordForm" data-module="${moduleKey}" data-id="${rec ? esc(rec.id) : ''}" novalidate>
      <div class="modal-body">
        <div class="form-grid">
          ${mod.fields.map(f => f.type === 'sizeGrid' ? sizeGridHTML(f, values) : fieldHTML(f, values[f.key] ?? '', db)).join('')}
        </div>
        <div class="form-error" id="recordFormError" role="alert"></div>
      </div>
      <div class="modal-foot">
        ${canDel ? `<button type="button" class="btn danger-ghost left" data-act="delete" data-module="${moduleKey}" data-id="${esc(rec.id)}">${icon('trash', 16)} Sil</button>` : '<span></span>'}
        <button type="button" class="btn ghost" data-act="close-modal">Vazgeç</button>
        <button type="submit" class="btn primary">${icon('check', 17)} ${isEdit ? 'Güncelle' : 'Kaydet'}</button>
      </div>
    </form>`);
  refreshSizeWarnings(document.getElementById('recordForm'));
}

function submitRecordForm(form) {
  const moduleKey = form.dataset.module;
  const recordId = form.dataset.id;
  const mod = MODULE_MAP[moduleKey];
  const errorEl = document.getElementById('recordFormError');
  const data = {};

  for (const field of mod.fields) {
    if (field.type === 'sizeGrid') {
      const groupData = {};
      let groupTotal = 0;
      for (const b of BEDENLER) {
        const el = form.elements[bedenKey(field.prefix, b.key)];
        const raw = el ? String(el.value).trim() : '';
        const parsed = raw === '' ? 0 : Number(raw);
        if (!Number.isFinite(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
          return showFormError(errorEl, `${b.label} adedi 0 veya daha büyük tam sayı olmalıdır.`);
        }
        groupData[bedenKey(field.prefix, b.key)] = parsed;
        groupTotal += parsed;
      }
      if (field.required && groupTotal <= 0) {
        return showFormError(errorEl, `${field.label} için en az bir bedene adet girin.`);
      }
      Object.assign(data, groupData);
      data[field.totalKey] = groupTotal;
      continue;
    }
    const el = form.elements[field.key];
    if (!el) continue;
    let value = el.value;
    if (typeof value === 'string') value = value.trim();
    if (field.type === 'number') {
      if (value === '') value = '';
      else {
        const n = Number(value);
        if (!Number.isFinite(n)) return showFormError(errorEl, `${field.label} için geçerli bir sayı girin.`);
        if (field.min !== undefined && n < field.min) return showFormError(errorEl, `${field.label} en az ${field.min} olmalıdır.`);
        if (field.max !== undefined && n > field.max) return showFormError(errorEl, `${field.label} en fazla ${field.max} olmalıdır.`);
        value = n;
      }
    }
    if (field.required && (value === '' || value === null || value === undefined)) {
      return showFormError(errorEl, `${field.label} alanı zorunludur.`);
    }
    if (field.key === 'tcNo' && value && !/^\d{11}$/.test(String(value))) {
      return showFormError(errorEl, 'T.C. Kimlik No 11 haneli olmalıdır.');
    }
    data[field.key] = value;
  }

  const over = (moduleKey === 'dikim' || moduleKey === 'utu')
    ? uretimAsimKontrol(moduleKey, data.model, data, recordId || null)
    : [];

  try {
    if (recordId) {
      updateRecord(moduleKey, recordId, data, state.user);
      toast(over.length ? 'Kayıt güncellendi. Kırmızı bedenler üst süreç adedini aşıyor.' : 'Kayıt güncellendi.', over.length ? 'warn' : 'ok');
    } else {
      addRecord(moduleKey, data, state.user);
      toast(over.length ? 'Kayıt eklendi. Kırmızı bedenler üst süreç adedini aşıyor.' : 'Kayıt eklendi.', over.length ? 'warn' : 'ok');
    }
    closeModal();
    state.user = getSessionUser();
    renderApp(false);
  } catch (err) {
    showFormError(errorEl, err.message || 'Kayıt sırasında bir hata oluştu.');
  }
}

function showFormError(el, message) {
  if (el) {
    el.textContent = message;
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  toast(message, 'danger');
  return false;
}

function openDeleteConfirm(moduleKey, recordId) {
  const mod = MODULE_MAP[moduleKey];
  const rec = getCollection(moduleKey).find(r => r.id === recordId);
  if (!rec) return;
  openConfirm(
    'Kaydı sil',
    `"${mod.title(rec, getDB())}" kaydı kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
    'Kaydı Sil',
    () => {
      try {
        deleteRecord(moduleKey, recordId, state.user);
        toast('Kayıt silindi.', 'warn');
        state.user = getSessionUser();
        renderApp(false);
      } catch (err) {
        toast(err.message || 'Kayıt silinemedi.', 'danger');
      }
    },
    true
  );
}

/* ---------- Ana render ---------- */

function renderApp(scrollTop = false) {
  state.user = getSessionUser();
  if (!state.user) {
    renderLogin();
    return;
  }
  document.body.classList.remove('login-mode');
  const route = parseRoute();
  let html = '';

  if (route.view === 'home') {
    html = homeScreen();
  } else if (route.view === 'modules') {
    html = modulesScreen();
  } else if (route.view === 'module') {
    if (state.currentModuleKey !== route.key) {
      state.currentModuleKey = route.key;
      state.search = '';
      state.filters = {};
      state.showFilters = false;
    }
    html = moduleScreen(route.key);
  } else if (route.view === 'reports') {
    html = typeof renderReportsScreen === 'function' ? renderReportsScreen() : '';
  } else if (route.view === 'settings') {
    html = typeof renderSettingsScreen === 'function' ? renderSettingsScreen() : '';
  } else if (route.view === 'guide') {
    html = typeof renderGuideScreen === 'function' ? renderGuideScreen() : '';
  }

  document.getElementById('view').innerHTML = html;
  renderBottomNav(route);
  if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });
}

/* ---------- Olay yönetimi ---------- */

document.addEventListener('click', event => {
  const el = event.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;

  if (ACTIONS[act]) {
    event.preventDefault();
    ACTIONS[act](el, event);
    return;
  }

  switch (act) {
    case 'nav':
      navigate(el.dataset.to || 'home');
      break;
    case 'back':
      navigate(parseRoute().view === 'module' ? 'modules' : 'home');
      break;
    case 'module':
      navigate('m/' + el.dataset.key);
      break;
    case 'add':
      openRecordForm(el.dataset.module);
      break;
    case 'edit':
      openRecordForm(el.dataset.module, el.dataset.id);
      break;
    case 'delete':
      openDeleteConfirm(el.dataset.module, el.dataset.id);
      break;
    case 'close-modal':
      state.confirmCallback = null;
      closeModal();
      break;
    case 'confirm-action': {
      const cb = state.confirmCallback;
      state.confirmCallback = null;
      closeModal();
      if (cb) cb();
      break;
    }
    case 'toggle-filters': {
      state.showFilters = !state.showFilters;
      const panel = document.getElementById('filterPanel');
      if (panel) panel.classList.toggle('open', state.showFilters);
      el.classList.toggle('active', state.showFilters || Object.values(state.filters).some(Boolean));
      break;
    }
    case 'clear-filters':
      state.filters = {};
      renderApp(false);
      break;
    case 'clear-all':
      state.search = '';
      state.filters = {};
      renderApp(false);
      break;
    case 'clear-search':
      state.search = '';
      refreshModuleResults();
      {
        const input = document.getElementById('moduleSearch');
        if (input) { input.value = ''; input.focus(); }
      }
      break;
    case 'toggle-pass': {
      const input = document.getElementById('loginPass');
      if (!input) break;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      el.innerHTML = icon(show ? 'eyeOff' : 'eye', 19);
      el.setAttribute('aria-label', show ? 'Şifreyi gizle' : 'Şifreyi göster');
      break;
    }
    case 'logout':
      logoutUser();
      state.user = null;
      closeModal();
      navigate('home');
      renderLogin();
      break;
    default:
      break;
  }
});

let searchTimer = null;
document.addEventListener('input', event => {
  if (event.target && event.target.id === 'moduleSearch') {
    state.search = event.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(refreshModuleResults, 180);
    return;
  }
  const sizeField = event.target && event.target.closest ? event.target.closest('.size-field') : null;
  if (sizeField) {
    const total = Array.from(sizeField.querySelectorAll('input[type="number"]'))
      .reduce((sum, el) => sum + (Number(el.value) || 0), 0);
    const out = sizeField.querySelector('[data-size-total]');
    if (out) out.textContent = trInt(total);
    refreshSizeWarnings(sizeField.closest('form'));
  }
  const recForm = event.target && event.target.closest ? event.target.closest('#recordForm') : null;
  if (recForm && event.target.name === 'model') refreshSizeWarnings(recForm);
});

document.addEventListener('change', event => {
  const el = event.target;
  if (el && el.dataset && el.dataset.filter) {
    state.filters[el.dataset.filter] = el.value;
    if (el.value) state.showFilters = true;
    renderApp(false);
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  if (!form || !form.id) return;
  const handler = FORM_HANDLERS[form.id];
  if (handler) {
    event.preventDefault();
    handler(form);
  }
});

/* ---------- Giriş formu ---------- */

registerForm('loginForm', form => {
  const kullanici = form.elements.kullanici.value;
  const sifre = form.elements.sifre.value;
  const errorEl = document.getElementById('loginError');
  if (!kullanici.trim() || !sifre) {
    errorEl.textContent = 'Kullanıcı adı ve şifre zorunludur.';
    return;
  }
  const result = loginUser(kullanici, sifre);
  if (!result.ok) {
    errorEl.textContent = result.error;
    return;
  }
  errorEl.textContent = '';
  state.user = result.user;
  navigate('home');
  renderApp(true);
  toast(`Hoş geldiniz, ${result.user.ad}.`);
});

registerForm('recordForm', form => submitRecordForm(form));
