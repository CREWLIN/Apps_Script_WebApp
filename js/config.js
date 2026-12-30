'use strict';

/* ============================================================
   YEDİ BAŞAK TEKSTİL · Fabrika Yönetim Sistemi
   Uygulama sabitleri, modül tanımları ve biçimlendirme yardımcıları
   ============================================================ */

const APP_INFO = {
  name: 'YEDİ BAŞAK TEKSTİL',
  shortName: 'Yedi Başak',
  subtitle: 'Fabrika Yönetim Sistemi',
  version: '1.2.0',
  release: 'Aralık 2026'
};

const STORAGE_KEYS = {
  db: 'yb_textil_db_v1',
  session: 'yb_textil_session_v1',
  sync: 'yb_textil_sync_v1',
  autobackup: 'yb_textil_autobackup_v1'
};

const DEPARTMANLAR = [
  'Kesimhane',
  'Dikimhane',
  'Ütü & Paketleme',
  'Kalite Kontrol',
  'Depo',
  'Teknik Bakım',
  'İdari'
];

const HATLAR = ['Hat 1', 'Hat 2', 'Hat 3', 'Hat 4', 'Hat 5', 'Hat 6'];
const MODELLER = ['Slim Ringer Tee', 'Basic Sweat', 'Oversize Hoodie', 'Polo Yaka', 'Kadın Sweat', 'Çocuk T-Shirt'];
const RENKLER = ['Beyaz', 'Siyah', 'Lacivert', 'Haki', 'Antrasit', 'Bordo', 'Ekru'];
const KUMASLAR = ['Penye 180', 'İnterlok 240', 'Üç İplik', 'Fransız Terry', 'Süprem 160'];

const BEDENLER = [
  { key: 'xxs', label: 'XXS' },
  { key: 'xs', label: 'XS' },
  { key: 's', label: 'S' },
  { key: 'm', label: 'M' },
  { key: 'l', label: 'L' },
  { key: 'xl', label: 'XL' },
  { key: 'xxl', label: '2XL' },
  { key: 'xxxl', label: '3XL' },
  { key: 'xxxxl', label: '4XL' }
];

const ICONS = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h9M17 18h3"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',
  shirt: '<path d="M8 3 3 6l2 4 2-1v11h10V9l2 1 2-4-5-3-2 2h-4L8 3Z"/>',
  iron: '<path d="M4 16h16"/><path d="M5 16v3h14v-3"/><path d="M7 16l1.6-6.5A3 3 0 0 1 11.5 7H20l-2 9"/><path d="M12 7V4h6"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>',
  shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 19h16"/>',
  upload: '<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M4 5h16"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.4-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  cloud: '<path d="M17.5 19a4.5 4.5 0 0 0 .5-9 6 6 0 0 0-11.6-1.5A4 4 0 0 0 6.5 19h11Z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  alert: '<path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 17h.01"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  printer: '<path d="M6 9V3h12v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M8 17h8v4H8z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.2A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.1 6.1A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01M10 21v-3h4v3"/>',
  box: '<path d="m21 8-9-5-9 5v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  sparkle: '<path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  wheat: '<path d="M12 22V6"/><path d="M12 8c-3 0-5-2-5-5 3 0 5 2 5 5Z"/><path d="M12 8c3 0 5-2 5-5-3 0-5 2-5 5Z"/><path d="M12 14c-3 0-5-2-5-5 3 0 5 2 5 5Z"/><path d="M12 14c3 0 5-2 5-5-3 0-5 2-5 5Z"/><path d="M12 20c-3 0-5-2-5-5 3 0 5 2 5 5Z"/><path d="M12 20c3 0 5-2 5-5-3 0-5 2-5 5Z"/>'
};

function icon(name, size = 22, cls = '') {
  const body = ICONS[name] || ICONS.info;
  return `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/* ---------- Türkçe biçimlendirme ---------- */

const TR_NUM = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
const TR_INT = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });

function trNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? TR_NUM.format(n) : '0';
}
function trInt(value) {
  const n = Number(value);
  return Number.isFinite(n) ? TR_INT.format(n) : '0';
}
function pad2(n) { return String(n).padStart(2, '0'); }

/* ---------- Beden (size) yardımcıları ---------- */

function bedenKey(prefix, key) { return `${prefix}_${key}`; }

function bedenToplam(rec, prefix) {
  return BEDENLER.reduce((sum, b) => sum + (Number(rec[bedenKey(prefix, b.key)]) || 0), 0);
}

function bedenOzet(rec, prefix) {
  return BEDENLER
    .filter(b => Number(rec[bedenKey(prefix, b.key)]) > 0)
    .map(b => `${b.label} ${trInt(rec[bedenKey(prefix, b.key)])}`)
    .join(' · ');
}

// Kartlarda beden özeti; aşım olan bedenler kırmızı kalın gösterilir.
function bedenOzetHTML(rec, prefix, overKeys = []) {
  const over = new Set(overKeys);
  return BEDENLER
    .filter(b => Number(rec[bedenKey(prefix, b.key)]) > 0)
    .map(b => {
      const cls = over.has(b.key) ? ' class="size-over"' : '';
      return `<b${cls}>${b.label}: ${trInt(rec[bedenKey(prefix, b.key)])}</b>`;
    })
    .join(' · ');
}

// Model karşılaştırması: büyük/küçük harf ve fazla boşluk farkını yok sayar.
function modelKey(value) {
  return String(value || '').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
}

// Form önerileri: mevcut kayıtlardaki model ve renkler (manuel giriş korunur).
function dbModelSuggestions(db) {
  const map = new Map();
  ['kesim', 'dikim', 'utu'].forEach(k => {
    (db[k] || []).forEach(r => {
      const v = String(r.model || '').trim();
      if (v) map.set(modelKey(v), v);
    });
  });
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'tr'));
}

function dbRenkSuggestions(db) {
  const map = new Map();
  (db.kesim || []).forEach(r => {
    const v = String(r.renk || '').trim();
    if (v) map.set(modelKey(v), v);
  });
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'tr'));
}

function bedenHeaders(prefix, title) {
  const out = {};
  BEDENLER.forEach(b => { out[bedenKey(prefix, b.key)] = title ? `${title} ${b.label}` : b.label; });
  return out;
}

function isoDate(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function todayISO() { return isoDate(new Date()); }

function isoAddDays(offset, base = new Date()) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 12);
  d.setDate(d.getDate() + offset);
  return isoDate(d);
}
function addDaysToISO(iso, offset) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d, 12);
  date.setDate(date.getDate() + offset);
  return isoDate(date);
}
function daysInclusive(start, end) {
  if (!start || !end) return 0;
  const a = Date.UTC(...start.split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v)));
  const b = Date.UTC(...end.split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v)));
  return Math.max(0, Math.round((b - a) / 86400000) + 1);
}
function fmtDate(iso) {
  if (!iso) return '—';
  const parts = String(iso).slice(0, 10).split('-');
  if (parts.length !== 3) return String(iso);
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}
function fmtDateLong(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
  });
}
function fmtMonth(ym) {
  if (!ym) return '—';
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
}
function fmtMonthShort(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}
function fmtDateTime(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}
function timeAgo(ts) {
  if (!ts) return '';
  const diff = Date.now() - Number(ts);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'az önce';
  if (min < 60) return `${min} dk önce`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} sa önce`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} gün önce`;
  return fmtDate(new Date(ts).toISOString().slice(0, 10));
}
function monthKey(iso) { return String(iso || '').slice(0, 7); }
function currentMonthKey() { return todayISO().slice(0, 7); }
function currentYear() { return String(new Date().getFullYear()); }
function greeting() {
  const h = new Date().getHours();
  if (h < 6) return 'İyi geceler';
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}
function firstName(full) {
  return String(full || '').trim().split(/\s+/)[0] || '';
}
function initials(full) {
  return String(full || '').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toLocaleUpperCase('tr-TR');
}
function personName(db, id) {
  const p = (db.personel || []).find(x => x.id === id);
  return p ? p.adSoyad : '—';
}
function personRecord(db, id) {
  return (db.personel || []).find(x => x.id === id);
}
function personelOptions(db, includePassive = true) {
  return (db.personel || [])
    .filter(p => includePassive || p.aktif !== 'Pasif')
    .slice()
    .sort((a, b) => String(a.adSoyad).localeCompare(String(b.adSoyad), 'tr'))
    .map(p => ({ value: p.id, label: `${p.adSoyad} · ${p.departman || ''}`.trim() }));
}
function fieldOptions(field, db) {
  let list = typeof field.options === 'function' ? field.options(db) : (field.options || []);
  return list.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
}

/* ---------- Google Sheets eşleştirmesi ---------- */

const SHEETS = {
  personel: {
    sheet: 'Personel',
    headers: {
      id: 'ID', adSoyad: 'Ad Soyad', tcNo: 'T.C. Kimlik No', departman: 'Departman', gorev: 'Görev',
      telefon: 'Telefon', iseGiris: 'İşe Giriş Tarihi', maas: 'Aylık Ücret', aktif: 'Durum', not: 'Not'
    }
  },
  devam: {
    sheet: 'Devam',
    headers: {
      id: 'ID', personelId: 'Personel ID', tarih: 'Tarih', durum: 'Durum',
      girisSaati: 'Giriş Saati', cikisSaati: 'Çıkış Saati', not: 'Not'
    }
  },
  izin: {
    sheet: 'İzin',
    headers: {
      id: 'ID', personelId: 'Personel ID', tur: 'İzin Türü', baslangic: 'Başlangıç',
      bitis: 'Bitiş', gun: 'Gün', durum: 'Durum', not: 'Not'
    }
  },
  kesim: {
    sheet: 'Kesim',
    headers: {
      id: 'ID', tarih: 'Tarih', model: 'Model', renk: 'Renk', kumas: 'Kumaş',
      ...bedenHeaders('kesim'),
      kesimAdet: 'Kesim Adedi', fireAdet: 'Fire Adedi', operator: 'Operatör', not: 'Not'
    }
  },
  dikim: {
    sheet: 'Dikim',
    headers: {
      id: 'ID', tarih: 'Tarih', model: 'Model', hat: 'Hat',
      ...bedenHeaders('dikim'),
      adet: 'Üretim Adedi', hedefAdet: 'Hedef Adet', hataliAdet: 'Hatalı Adet', operator: 'Operatör', not: 'Not'
    }
  },
  utu: {
    sheet: 'Ütü',
    headers: {
      id: 'ID', tarih: 'Tarih', model: 'Model',
      ...bedenHeaders('utu', 'Ütü'),
      utuAdet: 'Ütü Adedi',
      ...bedenHeaders('paket', 'Paket'),
      paketAdet: 'Paket Adedi', operator: 'Operatör', not: 'Not'
    }
  },
  fazlaMesai: {
    sheet: 'Fazla Mesai',
    headers: {
      id: 'ID', personelId: 'Personel ID', tarih: 'Tarih', saat: 'Saat',
      tur: 'Mesai Türü', durum: 'Durum', not: 'Not'
    }
  },
  isg: {
    sheet: 'İSG',
    headers: {
      id: 'ID', tarih: 'Tarih', tur: 'Kayıt Türü', konu: 'Konu',
      sorumlu: 'Sorumlu', durum: 'Durum', not: 'Not'
    }
  }
};

/* ---------- Modül tanımları ---------- */

const MODULES = [
  {
    key: 'personel',
    name: 'Personel Yönetimi',
    short: 'Personel',
    desc: 'Personel kartları, departman ve iletişim bilgileri',
    icon: 'users',
    accent: '#0f5132',
    addLabel: 'Yeni Personel',
    empty: 'Henüz personel kaydı yok. İlk personeli ekleyerek başlayın.',
    fields: [
      { key: 'adSoyad', label: 'Ad Soyad', type: 'text', required: true, placeholder: 'Örn. Ayşe Yılmaz' },
      { key: 'tcNo', label: 'T.C. Kimlik No', type: 'text', inputmode: 'numeric', maxlength: 11, placeholder: '11 haneli' },
      { key: 'departman', label: 'Departman', type: 'select', options: DEPARTMANLAR, required: true },
      { key: 'gorev', label: 'Görev', type: 'text', placeholder: 'Örn. Makine Operatörü' },
      { key: 'telefon', label: 'Telefon', type: 'tel', placeholder: '05__ ___ __ __' },
      { key: 'iseGiris', label: 'İşe Giriş Tarihi', type: 'date', half: true },
      { key: 'maas', label: 'Aylık Ücret (₺)', type: 'number', min: 0, step: 100, half: true },
      { key: 'aktif', label: 'Durum', type: 'select', options: ['Aktif', 'Pasif'], default: 'Aktif', half: true },
      { key: 'not', label: 'Not', type: 'textarea', placeholder: 'Varsa ek bilgi' }
    ],
    searchFields: ['adSoyad', 'tcNo', 'gorev', 'telefon'],
    filters: [
      { key: 'departman', field: 'departman', label: 'Departman', options: DEPARTMANLAR },
      { key: 'aktif', field: 'aktif', label: 'Durum', options: ['Aktif', 'Pasif'] }
    ],
    title: r => r.adSoyad || 'İsimsiz personel',
    subtitle: r => [r.departman, r.gorev].filter(Boolean).join(' · ') || 'Departman belirtilmedi',
    meta: r => [r.telefon, r.iseGiris ? `İşe giriş ${fmtDate(r.iseGiris)}` : ''].filter(Boolean),
    badge: r => ({ text: r.aktif || 'Aktif', tone: r.aktif === 'Pasif' ? 'muted' : 'ok' }),
    summary: db => ([
      { label: 'Toplam', value: trInt(db.personel.length) },
      { label: 'Aktif', value: trInt(db.personel.filter(p => p.aktif !== 'Pasif').length), tone: 'ok' },
      { label: 'Departman', value: trInt(new Set(db.personel.map(p => p.departman).filter(Boolean)).size) }
    ]),
    sort: (a, b) => String(a.adSoyad).localeCompare(String(b.adSoyad), 'tr')
  },
  {
    key: 'devam',
    name: 'Personel Devam Kontrolü',
    short: 'Devam',
    desc: 'Günlük giriş-çıkış ve devam durumu takibi',
    icon: 'clock',
    accent: '#1a6b3c',
    addLabel: 'Devam Kaydı',
    empty: 'Bu ay için devam kaydı bulunamadı.',
    fields: [
      { key: 'personelId', label: 'Personel', type: 'select', options: db => personelOptions(db), required: true },
      { key: 'tarih', label: 'Tarih', type: 'date', required: true, default: () => todayISO(), half: true },
      { key: 'durum', label: 'Durum', type: 'select', options: ['Geldi', 'Gelmedi', 'İzinli', 'Raporlu', 'Tatil'], default: 'Geldi', required: true, half: true },
      { key: 'girisSaati', label: 'Giriş Saati', type: 'time', half: true },
      { key: 'cikisSaati', label: 'Çıkış Saati', type: 'time', half: true },
      { key: 'not', label: 'Not', type: 'textarea', placeholder: 'Varsa açıklama' }
    ],
    searchFields: ['durum', 'not', 'girisSaati', 'cikisSaati'],
    searchExtra: (r, db) => personName(db, r.personelId),
    filters: [
      { key: 'ay', field: 'tarih', label: 'Ay', type: 'month' },
      { key: 'durum', field: 'durum', label: 'Durum', options: ['Geldi', 'Gelmedi', 'İzinli', 'Raporlu', 'Tatil'] }
    ],
    title: (r, db) => personName(db, r.personelId),
    subtitle: r => `${fmtDate(r.tarih)} · ${r.durum || ''}`,
    meta: r => [r.girisSaati ? `Giriş ${r.girisSaati}` : '', r.cikisSaati ? `Çıkış ${r.cikisSaati}` : '', r.not || ''].filter(Boolean),
    badge: r => ({
      text: r.durum || '—',
      tone: r.durum === 'Geldi' ? 'ok' : r.durum === 'Gelmedi' ? 'danger' : r.durum === 'İzinli' ? 'info' : r.durum === 'Raporlu' ? 'warn' : 'muted'
    }),
    summary: db => {
      const rows = db.devam.filter(r => r.tarih === todayISO());
      return [
        { label: 'Bugün kayıt', value: trInt(rows.length) },
        { label: 'Geldi', value: trInt(rows.filter(r => r.durum === 'Geldi').length), tone: 'ok' },
        { label: 'Gelmedi', value: trInt(rows.filter(r => r.durum === 'Gelmedi').length), tone: 'danger' }
      ];
    },
    sort: (a, b) => String(b.tarih).localeCompare(String(a.tarih)) || String(b.id).localeCompare(String(a.id))
  },
  {
    key: 'izin',
    name: 'Yıllık İzin Takibi',
    short: 'İzin',
    desc: 'İzin talepleri, onay durumu ve kullanılan günler',
    icon: 'calendar',
    accent: '#b7791f',
    addLabel: 'İzin Kaydı',
    empty: 'Henüz izin kaydı yok.',
    fields: [
      { key: 'personelId', label: 'Personel', type: 'select', options: db => personelOptions(db), required: true },
      { key: 'tur', label: 'İzin Türü', type: 'select', options: ['Yıllık İzin', 'Mazeret İzni', 'Ücretsiz İzin', 'Doğum İzni', 'Ölüm İzni'], default: 'Yıllık İzin', required: true },
      { key: 'baslangic', label: 'Başlangıç', type: 'date', required: true, half: true },
      { key: 'bitis', label: 'Bitiş', type: 'date', required: true, half: true },
      { key: 'gun', label: 'Gün Sayısı', type: 'number', min: 1, step: 1, half: true, hint: 'Tarihler seçilince otomatik hesaplanır' },
      { key: 'durum', label: 'Durum', type: 'select', options: ['Bekliyor', 'Onaylandı', 'Reddedildi'], default: 'Bekliyor', half: true },
      { key: 'not', label: 'Not', type: 'textarea', placeholder: 'İzin gerekçesi veya açıklama' }
    ],
    searchFields: ['tur', 'durum', 'not'],
    searchExtra: (r, db) => personName(db, r.personelId),
    filters: [
      { key: 'durum', field: 'durum', label: 'Durum', options: ['Bekliyor', 'Onaylandı', 'Reddedildi'] },
      { key: 'tur', field: 'tur', label: 'Tür', options: ['Yıllık İzin', 'Mazeret İzni', 'Ücretsiz İzin', 'Doğum İzni', 'Ölüm İzni'] },
      { key: 'ay', field: 'baslangic', label: 'Ay', type: 'month' }
    ],
    beforeSave: rec => {
      if (rec.baslangic && rec.bitis) {
        const gun = daysInclusive(rec.baslangic, rec.bitis);
        if (gun > 0) rec.gun = gun;
      }
      return rec;
    },
    title: (r, db) => personName(db, r.personelId),
    subtitle: r => `${r.tur || 'İzin'} · ${trInt(r.gun)} gün`,
    meta: r => [`${fmtDate(r.baslangic)} – ${fmtDate(r.bitis)}`, r.not || ''].filter(Boolean),
    badge: r => ({
      text: r.durum || 'Bekliyor',
      tone: r.durum === 'Onaylandı' ? 'ok' : r.durum === 'Reddedildi' ? 'danger' : 'warn'
    }),
    summary: db => {
      const year = currentYear();
      const approved = db.izin.filter(r => r.durum === 'Onaylandı' && String(r.baslangic || '').startsWith(year));
      return [
        { label: 'Bu yıl izin', value: `${trInt(approved.reduce((s, r) => s + (Number(r.gun) || 0), 0))} gün`, tone: 'ok' },
        { label: 'Bekleyen', value: trInt(db.izin.filter(r => r.durum === 'Bekliyor').length), tone: 'warn' },
        { label: 'Onaylı kayıt', value: trInt(approved.length) }
      ];
    },
    sort: (a, b) => String(b.baslangic).localeCompare(String(a.baslangic))
  },
  {
    key: 'kesim',
    name: 'Kesimhane Üretim Takibi',
    short: 'Kesim',
    desc: 'Günlük kesim adetleri, kumaş ve fire takibi',
    icon: 'scissors',
    accent: '#1d6fa5',
    addLabel: 'Kesim Kaydı',
    empty: 'Bu ay için kesim kaydı bulunamadı.',
    fields: [
      { key: 'tarih', label: 'Tarih', type: 'date', required: true, default: () => todayISO(), half: true },
      { key: 'model', label: 'Model', type: 'text', datalist: 'model', required: true, maxlength: 60, placeholder: 'Örn. Oversize Hoodie' },
      { key: 'renk', label: 'Renk', type: 'text', datalist: 'renk', half: true, maxlength: 30, placeholder: 'Örn. Siyah' },
      { key: 'kumas', label: 'Kumaş', type: 'select', options: KUMASLAR, half: true },
      { key: 'kesimBeden', label: 'Kesim Adedi (Bedenlere Göre)', type: 'sizeGrid', prefix: 'kesim', totalKey: 'kesimAdet', required: true, hint: 'Her bedene adet girin; toplam otomatik hesaplanır.' },
      { key: 'fireAdet', label: 'Fire Adedi', type: 'number', min: 0, step: 1, half: true },
      { key: 'operator', label: 'Operatör', type: 'text', placeholder: 'Kesimi yapan personel' },
      { key: 'not', label: 'Not', type: 'textarea', placeholder: 'Varsa açıklama' }
    ],
    searchFields: ['model', 'renk', 'kumas', 'operator', 'not'],
    filters: [
      { key: 'ay', field: 'tarih', label: 'Ay', type: 'month' },
      { key: 'model', field: 'model', label: 'Model', options: db => dbModelSuggestions(db) }
    ],
    beforeSave: rec => {
      rec.kesimAdet = bedenToplam(rec, 'kesim');
      return rec;
    },
    title: r => r.model || 'Kesim kaydı',
    subtitle: r => `${fmtDate(r.tarih)} · ${[r.renk, r.kumas].filter(Boolean).join(' / ') || '—'}`,
    meta: (r, db) => {
      const sizes = bedenOzetHTML(r, 'kesim', uretimAsimSet('kesim', r.model, db));
      return [
        `${trInt(r.kesimAdet)} adet kesim`,
        sizes ? { html: `Beden: ${sizes}` } : '',
        r.fireAdet ? `Fire ${trInt(r.fireAdet)}` : '',
        r.operator || ''
      ].filter(Boolean);
    },
    badge: r => {
      const adet = Number(r.kesimAdet) || 0;
      const fire = Number(r.fireAdet) || 0;
      const rate = adet > 0 ? (fire / adet) * 100 : 0;
      return { text: fire > 0 ? `%${trNum(rate)} fire` : 'Fire yok', tone: rate > 3 ? 'danger' : rate > 1.5 ? 'warn' : 'ok' };
    },
    summary: db => {
      const month = currentMonthKey();
      const rows = db.kesim.filter(r => monthKey(r.tarih) === month);
      return [
        { label: 'Bu ay kesim', value: trInt(rows.reduce((s, r) => s + (Number(r.kesimAdet) || 0), 0)) },
        { label: 'Fire', value: trInt(rows.reduce((s, r) => s + (Number(r.fireAdet) || 0), 0)), tone: 'danger' },
        { label: 'Kayıt', value: trInt(rows.length) }
      ];
    },
    sort: (a, b) => String(b.tarih).localeCompare(String(a.tarih))
  },
  {
    key: 'dikim',
    name: 'Dikimhane Üretim Takibi',
    short: 'Dikim',
    desc: 'Hat bazlı üretim, hedef ve hatalı ürün takibi',
    icon: 'shirt',
    accent: '#6d28d9',
    addLabel: 'Dikim Kaydı',
    empty: 'Bu ay için dikim kaydı bulunamadı.',
    fields: [
      { key: 'tarih', label: 'Tarih', type: 'date', required: true, default: () => todayISO(), half: true },
      { key: 'hat', label: 'Hat', type: 'select', options: HATLAR, required: true, half: true },
      { key: 'model', label: 'Model', type: 'text', datalist: 'model', required: true, maxlength: 60, placeholder: 'Örn. Basic Sweat' },
      { key: 'dikimBeden', label: 'Üretim Adedi (Bedenlere Göre)', type: 'sizeGrid', prefix: 'dikim', totalKey: 'adet', required: true, hint: 'Her bedene adet girin; toplam otomatik hesaplanır. Aynı modelde kesim adedini aşan bedenler kırmızı gösterilir.' },
      { key: 'hedefAdet', label: 'Hedef Adet', type: 'number', min: 0, step: 1, half: true },
      { key: 'hataliAdet', label: 'Hatalı Adet', type: 'number', min: 0, step: 1, half: true },
      { key: 'operator', label: 'Operatör / Formen', type: 'text', placeholder: 'Sorumlu personel' },
      { key: 'not', label: 'Not', type: 'textarea', placeholder: 'Varsa açıklama' }
    ],
    searchFields: ['model', 'hat', 'operator', 'not'],
    filters: [
      { key: 'ay', field: 'tarih', label: 'Ay', type: 'month' },
      { key: 'hat', field: 'hat', label: 'Hat', options: HATLAR },
      { key: 'model', field: 'model', label: 'Model', options: db => dbModelSuggestions(db) }
    ],
    beforeSave: rec => {
      rec.adet = bedenToplam(rec, 'dikim');
      return rec;
    },
    title: r => r.model || 'Dikim kaydı',
    subtitle: r => `${fmtDate(r.tarih)} · ${r.hat || '—'}`,
    meta: (r, db) => {
      const sizes = bedenOzetHTML(r, 'dikim', uretimAsimSet('dikim', r.model, db));
      return [
        `${trInt(r.adet)} adet`,
        sizes ? { html: `Beden: ${sizes}` } : '',
        r.hedefAdet ? `Hedef ${trInt(r.hedefAdet)}` : '',
        r.hataliAdet ? `Hatalı ${trInt(r.hataliAdet)}` : '',
        r.operator || ''
      ].filter(Boolean);
    },
    badge: r => {
      const adet = Number(r.adet) || 0;
      const hedef = Number(r.hedefAdet) || 0;
      if (!hedef) return { text: 'Üretim', tone: 'info' };
      const verim = (adet / hedef) * 100;
      return { text: `%${trInt(verim)} verim`, tone: verim >= 100 ? 'ok' : verim >= 85 ? 'info' : verim >= 70 ? 'warn' : 'danger' };
    },
    summary: db => {
      const month = currentMonthKey();
      const rows = db.dikim.filter(r => monthKey(r.tarih) === month);
      const withTarget = rows.filter(r => Number(r.hedefAdet) > 0);
      const eff = withTarget.length
        ? withTarget.reduce((s, r) => s + (Number(r.adet) || 0) / Number(r.hedefAdet), 0) / withTarget.length * 100
        : 0;
      return [
        { label: 'Bu ay üretim', value: trInt(rows.reduce((s, r) => s + (Number(r.adet) || 0), 0)) },
        { label: 'Ort. verim', value: `%${trInt(eff)}`, tone: eff >= 100 ? 'ok' : eff >= 85 ? 'info' : 'warn' },
        { label: 'Hatalı', value: trInt(rows.reduce((s, r) => s + (Number(r.hataliAdet) || 0), 0)), tone: 'danger' }
      ];
    },
    sort: (a, b) => String(b.tarih).localeCompare(String(a.tarih))
  },
  {
    key: 'utu',
    name: 'Ütü ve Paketleme Takibi',
    short: 'Ütü',
    desc: 'Ütülenen ve paketlenen ürün adetleri',
    icon: 'iron',
    accent: '#c2410c',
    addLabel: 'Ütü / Paket Kaydı',
    empty: 'Bu ay için ütü veya paketleme kaydı bulunamadı.',
    fields: [
      { key: 'tarih', label: 'Tarih', type: 'date', required: true, default: () => todayISO(), half: true },
      { key: 'model', label: 'Model', type: 'text', datalist: 'model', required: true, half: true, maxlength: 60, placeholder: 'Örn. Basic Sweat' },
      { key: 'utuBeden', label: 'Ütü Adedi (Bedenlere Göre)', type: 'sizeGrid', prefix: 'utu', totalKey: 'utuAdet', required: true, hint: 'Ütülenen adetleri bedenlere göre girin. Aynı modelde dikim adedini aşan bedenler kırmızı gösterilir.' },
      { key: 'paketBeden', label: 'Paket Adedi (Bedenlere Göre)', type: 'sizeGrid', prefix: 'paket', totalKey: 'paketAdet', hint: 'Paketlenen adetleri bedenlere göre girin.' },
      { key: 'operator', label: 'Operatör', type: 'text', placeholder: 'Sorumlu personel' },
      { key: 'not', label: 'Not', type: 'textarea', placeholder: 'Varsa açıklama' }
    ],
    searchFields: ['model', 'operator', 'not'],
    filters: [
      { key: 'ay', field: 'tarih', label: 'Ay', type: 'month' },
      { key: 'model', field: 'model', label: 'Model', options: db => dbModelSuggestions(db) }
    ],
    beforeSave: rec => {
      rec.utuAdet = bedenToplam(rec, 'utu');
      rec.paketAdet = bedenToplam(rec, 'paket');
      return rec;
    },
    title: r => r.model || 'Ütü kaydı',
    subtitle: r => `${fmtDate(r.tarih)} · ${r.operator || 'Operatör belirtilmedi'}`,
    meta: (r, db) => {
      const sizes = bedenOzetHTML(r, 'utu', uretimAsimSet('utu', r.model, db));
      return [
        `${trInt(r.utuAdet)} ütü`,
        sizes ? { html: `Beden: ${sizes}` } : '',
        r.paketAdet ? `${trInt(r.paketAdet)} paket` : '',
        r.not || ''
      ].filter(Boolean);
    },
    badge: r => ({ text: r.paketAdet ? `${trInt(r.paketAdet)} paket` : 'Ütü', tone: 'info' }),
    summary: db => {
      const month = currentMonthKey();
      const rows = db.utu.filter(r => monthKey(r.tarih) === month);
      return [
        { label: 'Bu ay ütü', value: trInt(rows.reduce((s, r) => s + (Number(r.utuAdet) || 0), 0)) },
        { label: 'Paket', value: trInt(rows.reduce((s, r) => s + (Number(r.paketAdet) || 0), 0)), tone: 'ok' },
        { label: 'Kayıt', value: trInt(rows.length) }
      ];
    },
    sort: (a, b) => String(b.tarih).localeCompare(String(a.tarih))
  },
  {
    key: 'fazlaMesai',
    name: 'Fazla Mesai Takibi',
    short: 'Mesai',
    desc: 'Personel bazlı fazla mesai saatleri ve onayları',
    icon: 'timer',
    accent: '#0e7490',
    addLabel: 'Fazla Mesai Kaydı',
    empty: 'Bu ay için fazla mesai kaydı bulunamadı.',
    fields: [
      { key: 'personelId', label: 'Personel', type: 'select', options: db => personelOptions(db), required: true },
      { key: 'tarih', label: 'Tarih', type: 'date', required: true, default: () => todayISO(), half: true },
      { key: 'saat', label: 'Saat', type: 'number', min: 0.5, step: 0.5, required: true, half: true },
      { key: 'tur', label: 'Mesai Türü', type: 'select', options: ['Hafta İçi', 'Hafta Sonu', 'Resmi Tatil'], default: 'Hafta İçi', required: true, half: true },
      { key: 'durum', label: 'Durum', type: 'select', options: ['Bekliyor', 'Onaylandı', 'Reddedildi'], default: 'Onaylandı', half: true },
      { key: 'not', label: 'Not', type: 'textarea', placeholder: 'Varsa açıklama' }
    ],
    searchFields: ['tur', 'durum', 'not'],
    searchExtra: (r, db) => personName(db, r.personelId),
    filters: [
      { key: 'ay', field: 'tarih', label: 'Ay', type: 'month' },
      { key: 'durum', field: 'durum', label: 'Durum', options: ['Bekliyor', 'Onaylandı', 'Reddedildi'] },
      { key: 'tur', field: 'tur', label: 'Tür', options: ['Hafta İçi', 'Hafta Sonu', 'Resmi Tatil'] }
    ],
    title: (r, db) => personName(db, r.personelId),
    subtitle: r => `${fmtDate(r.tarih)} · ${r.tur || ''}`,
    meta: r => [`${trNum(r.saat)} saat`, r.not || ''].filter(Boolean),
    badge: r => ({
      text: r.durum || 'Bekliyor',
      tone: r.durum === 'Onaylandı' ? 'ok' : r.durum === 'Reddedildi' ? 'danger' : 'warn'
    }),
    summary: db => {
      const month = currentMonthKey();
      const rows = db.fazlaMesai.filter(r => monthKey(r.tarih) === month);
      return [
        { label: 'Bu ay saat', value: `${trNum(rows.reduce((s, r) => s + (Number(r.saat) || 0), 0))} sa` },
        { label: 'Onaylı', value: `${trNum(rows.filter(r => r.durum === 'Onaylandı').reduce((s, r) => s + (Number(r.saat) || 0), 0))} sa`, tone: 'ok' },
        { label: 'Bekleyen', value: trInt(rows.filter(r => r.durum === 'Bekliyor').length), tone: 'warn' }
      ];
    },
    sort: (a, b) => String(b.tarih).localeCompare(String(a.tarih))
  },
  {
    key: 'isg',
    name: 'İSG Takibi',
    short: 'İSG',
    desc: 'İş güvenliği eğitim, denetim ve olay kayıtları',
    icon: 'shield',
    accent: '#b91c1c',
    addLabel: 'İSG Kaydı',
    empty: 'Henüz İSG kaydı yok.',
    fields: [
      { key: 'tarih', label: 'Tarih', type: 'date', required: true, default: () => todayISO(), half: true },
      { key: 'tur', label: 'Kayıt Türü', type: 'select', options: ['Eğitim', 'Denetim', 'KKD Teslimi', 'Ramak Kala', 'İş Kazası', 'Acil Durum'], required: true, half: true },
      { key: 'konu', label: 'Konu / Başlık', type: 'text', required: true, placeholder: 'Örn. Yangın tatbikatı' },
      { key: 'sorumlu', label: 'Sorumlu', type: 'text', placeholder: 'İSG sorumlusu' },
      { key: 'durum', label: 'Durum', type: 'select', options: ['Açık', 'Devam Ediyor', 'Kapandı'], default: 'Açık', half: true },
      { key: 'not', label: 'Açıklama / Aksiyon', type: 'textarea', placeholder: 'Alınan aksiyon veya detay' }
    ],
    searchFields: ['konu', 'sorumlu', 'not', 'tur'],
    filters: [
      { key: 'durum', field: 'durum', label: 'Durum', options: ['Açık', 'Devam Ediyor', 'Kapandı'] },
      { key: 'tur', field: 'tur', label: 'Tür', options: ['Eğitim', 'Denetim', 'KKD Teslimi', 'Ramak Kala', 'İş Kazası', 'Acil Durum'] },
      { key: 'ay', field: 'tarih', label: 'Ay', type: 'month' }
    ],
    title: r => r.konu || 'İSG kaydı',
    subtitle: r => `${r.tur || ''} · ${fmtDate(r.tarih)}`,
    meta: r => [r.sorumlu ? `Sorumlu: ${r.sorumlu}` : '', r.not || ''].filter(Boolean),
    badge: r => ({
      text: r.durum || 'Açık',
      tone: r.durum === 'Kapandı' ? 'ok' : r.durum === 'Açık' ? 'danger' : 'warn'
    }),
    summary: db => [
      { label: 'Açık kayıt', value: trInt(db.isg.filter(r => r.durum === 'Açık').length), tone: 'danger' },
      { label: 'Bu ay', value: trInt(db.isg.filter(r => monthKey(r.tarih) === currentMonthKey()).length) },
      { label: 'Toplam', value: trInt(db.isg.length) }
    ],
    sort: (a, b) => String(b.tarih).localeCompare(String(a.tarih))
  }
];

const MODULE_MAP = Object.fromEntries(MODULES.map(m => [m.key, m]));
