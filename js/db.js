'use strict';

/* ============================================================
   Veri katmanı: kalıcı depolama, demo verisi, kullanıcılar,
   yedekleme, CSV ve Google Sheets senkronizasyonu
   ============================================================ */

const ROLLER = { yonetici: 'Yönetici', sef: 'Şef', goruntuleyici: 'Görüntüleyici' };
const SESSION_SURE = 7 * 24 * 60 * 60 * 1000; // 7 gün

let DB = null;

/* ---------- localStorage yardımcıları ---------- */

function storageGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Depolama okunamadı:', key, err);
    return fallback;
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('Depolama yazılamadı:', key, err);
    return false;
  }
}

function storageRemove(key) {
  try { localStorage.removeItem(key); } catch (err) { console.warn(err); }
}

/* ---------- Güvenlik yardımcıları (yerel cihaz) ---------- */

function hashPass(plain) {
  let h = 2166136261;
  const str = 'yb2026|' + String(plain) + '|tekstil';
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function uid(prefix = 'r') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function roleLabel(role) { return ROLLER[role] || 'Kullanıcı'; }

/* ---------- Beden kırılımı yardımcıları ---------- */

const SIZE_GROUPS = {
  kesim: [{ prefix: 'kesim', total: 'kesimAdet' }],
  dikim: [{ prefix: 'dikim', total: 'adet' }],
  utu: [{ prefix: 'utu', total: 'utuAdet' }, { prefix: 'paket', total: 'paketAdet' }]
};

function bedenleriSifirla(rec, prefix) {
  BEDENLER.forEach(b => { rec[bedenKey(prefix, b.key)] = 0; });
}

function bedenleriYaz(rec, prefix, adetler) {
  BEDENLER.forEach((b, i) => { rec[bedenKey(prefix, b.key)] = adetler[i] || 0; });
}

function bedenDagit(total, seed) {
  const base = [3, 6, 12, 20, 24, 18, 10, 5, 2];
  const weights = base.map((w, i) => Math.max(1, w + (((seed + i * 7) % 5) - 2)));
  const sum = weights.reduce((s, w) => s + w, 0);
  const out = weights.map(w => Math.floor((Number(total) || 0) * w / sum));
  out[3] += (Number(total) || 0) - out.reduce((s, n) => s + n, 0);
  return out;
}

// Hedef toplamı, üst sınır vektörünü (beden bazında) aşmadan dağıtır.
// Üretim akışı seed'inde Dikim ≤ Kesim ve Ütü ≤ Dikim kuralını garanti eder.
function bedenDagitSinirli(hedef, ust, seed) {
  const caps = BEDENLER.map((b, i) => Math.max(0, Math.floor(Number(Array.isArray(ust) ? ust[i] : 0) || 0)));
  const capTotal = caps.reduce((s, n) => s + n, 0);
  const target = Math.min(Math.max(0, Math.floor(Number(hedef) || 0)), capTotal);
  const weights = [3, 6, 12, 20, 24, 18, 10, 5, 2].map((w, i) => Math.max(1, w + (((seed + i * 7) % 5) - 2)));
  const out = caps.map(() => 0);
  const active = new Set(caps.map((c, i) => i).filter(i => caps[i] > 0));
  let remaining = target;

  while (remaining > 0 && active.size) {
    const wsum = [...active].reduce((s, i) => s + weights[i], 0);
    const fractions = [];
    let distributed = 0;
    for (const i of [...active]) {
      const exact = remaining * weights[i] / wsum;
      const base = Math.min(caps[i] - out[i], Math.floor(exact));
      out[i] += base;
      distributed += base;
      fractions.push({ i, frac: exact - Math.floor(exact) });
    }
    remaining -= distributed;
    for (const i of [...active]) {
      if (out[i] >= caps[i]) active.delete(i);
    }
    if (remaining > 0) {
      fractions.sort((a, b) => b.frac - a.frac || a.i - b.i);
      for (const f of fractions) {
        if (remaining <= 0) break;
        if (active.has(f.i) && out[f.i] < caps[f.i]) {
          out[f.i] += 1;
          remaining -= 1;
        }
      }
    }
  }

  if (remaining > 0) {
    const order = BEDENLER.map((b, i) => i).sort((a, b) => weights[b] - weights[a]);
    for (const i of order) {
      if (remaining <= 0) break;
      if (caps[i] > out[i]) {
        const add = Math.min(remaining, caps[i] - out[i]);
        out[i] += add;
        remaining -= add;
      }
    }
  }
  return out;
}

function bedenleriSenkronla(rec, prefix, totalKey) {
  let dolu = false;
  BEDENLER.forEach(b => {
    const key = bedenKey(prefix, b.key);
    if (rec[key] !== undefined && rec[key] !== null && rec[key] !== '') dolu = true;
  });
  const eskiToplam = Number(rec[totalKey]) || 0;
  let toplam = 0;
  BEDENLER.forEach(b => {
    const key = bedenKey(prefix, b.key);
    const n = Number(rec[key]);
    const adet = Number.isFinite(n) && n > 0 ? n : 0;
    rec[key] = adet;
    toplam += adet;
  });
  if (!dolu || (toplam === 0 && eskiToplam > 0)) {
    rec[bedenKey(prefix, 'm')] = eskiToplam;
    toplam = eskiToplam;
  }
  rec[totalKey] = toplam;
  return rec;
}

function bedenleriTasi(db) {
  Object.keys(SIZE_GROUPS).forEach(moduleKey => {
    (db[moduleKey] || []).forEach(rec => {
      SIZE_GROUPS[moduleKey].forEach(g => bedenleriSenkronla(rec, g.prefix, g.total));
    });
  });
  return db;
}

/* ---------- Model bazlı üretim akışı: Kesim → Dikim → Ütü ---------- */

// Aynı modelin bir bedendeki toplam adedi. excludeId verilirse o kayıt hariç tutulur.
function modelBedenToplam(moduleKey, model, prefix, excludeId = null, db = null) {
  const data = db || getDB();
  const key = modelKey(model);
  const totals = {};
  BEDENLER.forEach(b => { totals[b.key] = 0; });
  if (!key) return totals;
  (data[moduleKey] || []).forEach(rec => {
    if (excludeId && rec.id === excludeId) return;
    if (modelKey(rec.model) !== key) return;
    BEDENLER.forEach(b => { totals[b.key] += Number(rec[bedenKey(prefix, b.key)]) || 0; });
  });
  return totals;
}

// Listede kırmızı gösterilecek bedenler: bu modülün toplamı üst süreci aşmışsa.
function uretimAsimSet(moduleKey, model, db = null) {
  const data = db || getDB();
  const out = [];
  if (!modelKey(model)) return out;
  if (moduleKey === 'kesim' || moduleKey === 'dikim') {
    const kesim = modelBedenToplam('kesim', model, 'kesim', null, data);
    const dikim = modelBedenToplam('dikim', model, 'dikim', null, data);
    BEDENLER.forEach(b => { if (dikim[b.key] > kesim[b.key]) out.push(b.key); });
  } else if (moduleKey === 'utu') {
    const dikim = modelBedenToplam('dikim', model, 'dikim', null, data);
    const utu = modelBedenToplam('utu', model, 'utu', null, data);
    BEDENLER.forEach(b => { if (utu[b.key] > dikim[b.key]) out.push(b.key); });
  }
  return out;
}

// Formda anlık kontrol: girilen kayıtla birlikte toplam üst süreci aşıyor mu?
function uretimAsimKontrol(moduleKey, model, values, excludeId = null) {
  const out = [];
  if (!modelKey(model) || !values) return out;
  if (moduleKey === 'dikim') {
    const kesim = modelBedenToplam('kesim', model, 'kesim');
    const mevcut = modelBedenToplam('dikim', model, 'dikim', excludeId);
    BEDENLER.forEach(b => {
      const v = Number(values[bedenKey('dikim', b.key)]) || 0;
      const projected = mevcut[b.key] + v;
      if (v > 0 && projected > kesim[b.key]) {
        out.push({ key: b.key, label: b.label, projected, limit: kesim[b.key] });
      }
    });
  } else if (moduleKey === 'utu') {
    const dikim = modelBedenToplam('dikim', model, 'dikim');
    const mevcut = modelBedenToplam('utu', model, 'utu', excludeId);
    BEDENLER.forEach(b => {
      const v = Number(values[bedenKey('utu', b.key)]) || 0;
      const projected = mevcut[b.key] + v;
      if (v > 0 && projected > dikim[b.key]) {
        out.push({ key: b.key, label: b.label, projected, limit: dikim[b.key] });
      }
    });
  }
  return out;
}

/* ---------- Veritabanı yaşam döngüsü ---------- */

function emptyCollections() {
  return {
    personel: [], devam: [], izin: [], kesim: [], dikim: [],
    utu: [], fazlaMesai: [], isg: [], log: []
  };
}

function defaultUsers() {
  return [{
    id: 'u_admin',
    ad: 'Yönetici',
    kullanici: 'admin',
    sifre: hashPass('1234'),
    rol: 'yonetici',
    aktif: true,
    sonGiris: null,
    createdAt: Date.now()
  }];
}

function normalizeDB(raw) {
  const base = {
    version: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...emptyCollections(),
    users: defaultUsers()
  };
  const db = { ...base, ...(raw || {}) };
  Object.keys(emptyCollections()).forEach(k => {
    if (!Array.isArray(db[k])) db[k] = [];
  });
  if (!Array.isArray(db.users) || db.users.length === 0) db.users = defaultUsers();
  db.users = db.users.map(u => ({ ...u, sifre: u.sifre || hashPass('1234'), rol: u.rol || 'goruntuleyici', aktif: u.aktif !== false }));
  bedenleriTasi(db);
  return db;
}

function initDB() {
  const raw = storageGet(STORAGE_KEYS.db, null);
  if (!raw || !Array.isArray(raw.personel)) {
    DB = buildSeed();
    storageSet(STORAGE_KEYS.db, DB);
  } else {
    DB = normalizeDB(raw);
  }
  return DB;
}

function getDB() {
  if (!DB) initDB();
  return DB;
}

function saveDB() {
  if (!DB) return false;
  DB.updatedAt = Date.now();
  const ok = storageSet(STORAGE_KEYS.db, DB);
  if (ok) maybeAutoBackup();
  return ok;
}

function maybeAutoBackup(force = false) {
  const meta = storageGet(STORAGE_KEYS.autobackup, null);
  const now = Date.now();
  if (force || !meta || !meta.ts || now - meta.ts > 6 * 60 * 60 * 1000) {
    const ok = storageSet(STORAGE_KEYS.autobackup, {
      ts: now,
      version: APP_INFO.version,
      data: DB
    });
    if (force && !ok) return false;
  }
  return true;
}

function lastAutoBackupInfo() {
  const meta = storageGet(STORAGE_KEYS.autobackup, null);
  if (!meta || !meta.ts) return null;
  return { ts: meta.ts, version: meta.version || '' };
}

function storageUsageKB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.db) || '';
    return (new Blob([raw]).size / 1024).toFixed(1);
  } catch (err) { return '0'; }
}

/* ---------- Demo verisi ---------- */

function buildSeed(existingUsers) {
  const now = Date.now();
  const db = {
    version: 1,
    createdAt: now,
    updatedAt: now,
    ...emptyCollections(),
    users: existingUsers && existingUsers.length ? existingUsers : defaultUsers(),
    log: []
  };

  const kisiDef = [
    ['Ayşe Yılmaz', 'Dikimhane', 'Makine Operatörü', '2021-03-15', 26500],
    ['Mehmet Demir', 'Kesimhane', 'Kesim Operatörü', '2019-09-02', 28000],
    ['Fatma Kaya', 'Dikimhane', 'Makine Operatörü', '2022-06-20', 24500],
    ['Ahmet Şahin', 'Dikimhane', 'Formen', '2018-01-08', 34000],
    ['Emine Çelik', 'Ütü & Paketleme', 'Ütücü', '2020-11-12', 23000],
    ['Mustafa Aydın', 'Depo', 'Depo Sorumlusu', '2017-04-03', 31000],
    ['Zeynep Arslan', 'Kalite Kontrol', 'Kalite Kontrol Uzmanı', '2023-02-14', 27500],
    ['Hasan Koç', 'Kesimhane', 'Kesim Şefi', '2016-08-22', 36000],
    ['Elif Yıldız', 'Ütü & Paketleme', 'Paketleme', '2022-10-05', 22500],
    ['İbrahim Özdemir', 'Dikimhane', 'Makine Operatörü', '2020-05-18', 25000],
    ['Merve Doğan', 'İdari', 'İnsan Kaynakları', '2019-12-01', 33500],
    ['Hüseyin Kılıç', 'Teknik Bakım', 'Bakım Teknisyeni', '2018-07-09', 30000],
    ['Seda Aslan', 'Dikimhane', 'Makine Operatörü', '2023-09-11', 24000],
    ['Ramazan Yalçın', 'Ütü & Paketleme', 'Ütücü', '2021-01-25', 23500]
  ];

  db.personel = kisiDef.map((k, i) => ({
    id: 'p' + pad2(i + 1),
    adSoyad: k[0],
    tcNo: '',
    departman: k[1],
    gorev: k[2],
    telefon: `0532 000 00 ${pad2(i + 1)}`,
    iseGiris: k[3],
    maas: k[4],
    aktif: 'Aktif',
    not: '',
    createdAt: now - (i + 1) * 86400000,
    updatedAt: now
  }));

  const dikimciler = ['Ayşe Yılmaz', 'Fatma Kaya', 'İbrahim Özdemir', 'Seda Aslan', 'Ahmet Şahin'];
  const utuculer = ['Emine Çelik', 'Elif Yıldız', 'Ramazan Yalçın'];

  // Son 13 günün devam kayıtları
  for (let d = 0; d < 13; d++) {
    const iso = isoAddDays(-d);
    const dow = new Date(iso + 'T12:00:00').getDay();
    if (dow === 0) continue;
    db.personel.forEach((p, i) => {
      const seed = (i * 17 + d * 7 + 3) % 100;
      let durum = 'Geldi';
      let giris = '08:00';
      let cikis = '17:30';
      let not = '';
      if (seed < 4) { durum = 'İzinli'; giris = ''; cikis = ''; not = 'Yıllık izin kullanımı'; }
      else if (seed < 7) { durum = 'Raporlu'; giris = ''; cikis = ''; not = 'Sağlık raporu'; }
      else if (seed < 9) { durum = 'Gelmedi'; giris = ''; cikis = ''; not = 'Devamsızlık'; }
      else if (seed < 13) { giris = '08:15'; cikis = '17:45'; }
      db.devam.push({
        id: `d_${pad2(d)}_${p.id}`,
        personelId: p.id,
        tarih: iso,
        durum,
        girisSaati: giris,
        cikisSaati: cikis,
        not,
        createdAt: now - d * 86400000,
        updatedAt: now - d * 86400000
      });
    });
  }

  const izinDef = [
    ['p01', 'Yıllık İzin', -26, -22, 'Onaylandı', 'Yaz dönemi izni'],
    ['p02', 'Mazeret İzni', -61, -59, 'Onaylandı', 'Ailevi neden'],
    ['p03', 'Yıllık İzin', 7, 9, 'Bekliyor', 'Kurban Bayramı sonrası'],
    ['p05', 'Mazeret İzni', -11, -10, 'Onaylandı', 'Sağlık kontrolü'],
    ['p07', 'Yıllık İzin', 15, 19, 'Bekliyor', 'Yıllık izin planı'],
    ['p08', 'Yıllık İzin', -92, -90, 'Onaylandı', 'Kış izni'],
    ['p13', 'Ücretsiz İzin', -6, -6, 'Onaylandı', 'Kişisel neden'],
    ['p11', 'Yıllık İzin', 21, 25, 'Onaylandı', 'Yıllık izin planı'],
    ['p09', 'Mazeret İzni', -46, -45, 'Reddedildi', 'Yoğun sezon']
  ];
  izinDef.forEach((x, i) => {
    const bas = isoAddDays(x[2]);
    const bit = isoAddDays(x[3]);
    db.izin.push({
      id: `iz_${pad2(i + 1)}`,
      personelId: x[0],
      tur: x[1],
      baslangic: bas,
      bitis: bit,
      gun: daysInclusive(bas, bit),
      durum: x[4],
      not: x[5],
      createdAt: now - (i + 1) * 3600000,
      updatedAt: now
    });
  });

  // Son 14 günün üretim kayıtları.
  // Akış kuralı: aynı modelde Dikim ≤ Kesim, Ütü ≤ Dikim, Paket ≤ Ütü (beden bazında).
  // Seed, her gün kalan kapasiteden dağıtarak bu kuralı garanti eder.
  for (let d = 0; d < 14; d++) {
    const iso = isoAddDays(-d);
    const dow = new Date(iso + 'T12:00:00').getDay();
    if (dow === 0) continue;
    const model = MODELLER[(d + 2) % MODELLER.length];
    const renk = RENKLER[(d + 1) % RENKLER.length];
    const kumas = KUMASLAR[d % KUMASLAR.length];
    const kesimAdet = 1200 + ((d * 137) % 900);
    const fireAdet = (d * 7) % 38;
    const kesimSizes = bedenDagit(kesimAdet, d + 3);
    const kesimRec = {
      id: `ks_${pad2(d)}`,
      tarih: iso,
      model,
      renk,
      kumas,
      kesimAdet: 0,
      fireAdet,
      operator: d % 2 ? 'Mehmet Demir' : 'Hasan Koç',
      not: '',
      createdAt: now - d * 86400000,
      updatedAt: now - d * 86400000
    };
    bedenleriYaz(kesimRec, 'kesim', kesimSizes);
    kesimRec.kesimAdet = bedenToplam(kesimRec, 'kesim');
    db.kesim.push(kesimRec);

    // Dikim: günlük kesimin %90'ı, 3 hatta; kalan kesim bedenlerinden dağıtılır.
    const kesimKalan = kesimSizes.slice();
    const dikimGun = Math.floor(kesimRec.kesimAdet * 0.9);
    const dikimPaylar = [Math.floor(dikimGun * 0.33), Math.floor(dikimGun * 0.34)];
    dikimPaylar.push(dikimGun - dikimPaylar[0] - dikimPaylar[1]);
    const dikimGunSizes = BEDENLER.map(() => 0);
    for (let h = 1; h <= 3; h++) {
      const sizes = bedenDagitSinirli(dikimPaylar[h - 1], kesimKalan, d * 3 + h);
      for (let i = 0; i < sizes.length; i++) {
        kesimKalan[i] -= sizes[i];
        dikimGunSizes[i] += sizes[i];
      }
      const dikimRec = {
        id: `dk_${pad2(d)}_${h}`,
        tarih: iso,
        model,
        hat: `Hat ${h}`,
        adet: 0,
        hedefAdet: 620 + h * 20,
        hataliAdet: (d + h * 3) % 16,
        operator: dikimciler[(d + h) % dikimciler.length],
        not: '',
        createdAt: now - d * 86400000 + h * 60000,
        updatedAt: now - d * 86400000
      };
      bedenleriYaz(dikimRec, 'dikim', sizes);
      dikimRec.adet = bedenToplam(dikimRec, 'dikim');
      db.dikim.push(dikimRec);
    }

    // Ütü: günlük dikimin %82'si, 2 partide; paket ütülenen bedenlerden dağıtılır.
    const dikimKalan = dikimGunSizes.slice();
    const utuGun = Math.floor(dikimPaylar.reduce((s, n) => s + n, 0) * 0.82);
    const utuPaylar = [Math.floor(utuGun * 0.5)];
    utuPaylar.push(utuGun - utuPaylar[0]);
    for (let u = 0; u < 2; u++) {
      const sizes = bedenDagitSinirli(utuPaylar[u], dikimKalan, d + u);
      for (let i = 0; i < sizes.length; i++) dikimKalan[i] -= sizes[i];
      const utuToplam = sizes.reduce((s, n) => s + n, 0);
      const paketHedef = Math.max(0, utuToplam - ((d + u) % 25));
      const paketSizes = bedenDagitSinirli(paketHedef, sizes, d * 2 + u + 5);
      const utuRec = {
        id: `ut_${pad2(d)}_${u}`,
        tarih: iso,
        model,
        utuAdet: 0,
        paketAdet: 0,
        operator: utuculer[(d + u) % utuculer.length],
        not: '',
        createdAt: now - d * 86400000 + u * 120000,
        updatedAt: now - d * 86400000
      };
      bedenleriYaz(utuRec, 'utu', sizes);
      bedenleriYaz(utuRec, 'paket', paketSizes);
      utuRec.utuAdet = bedenToplam(utuRec, 'utu');
      utuRec.paketAdet = bedenToplam(utuRec, 'paket');
      db.utu.push(utuRec);
    }
  }

  const mesaiDef = [
    [1, 2, 'Hafta İçi', 'Onaylandı'], [3, 3, 'Hafta İçi', 'Onaylandı'],
    [5, 4, 'Hafta Sonu', 'Onaylandı'], [8, 2, 'Hafta İçi', 'Bekliyor'],
    [10, 3, 'Hafta Sonu', 'Onaylandı'], [12, 2.5, 'Hafta İçi', 'Onaylandı'],
    [15, 4, 'Resmi Tatil', 'Onaylandı'], [18, 2, 'Hafta İçi', 'Bekliyor']
  ];
  mesaiDef.forEach((m, i) => {
    db.fazlaMesai.push({
      id: `fm_${pad2(i + 1)}`,
      personelId: 'p' + pad2((i % 14) + 1),
      tarih: isoAddDays(-m[0]),
      saat: m[1],
      tur: m[2],
      durum: m[3],
      not: '',
      createdAt: now - m[0] * 86400000,
      updatedAt: now
    });
  });

  const isgDef = [
    [2, 'Denetim', 'Aylık iş güvenliği denetimi', 'Hüseyin Kılıç', 'Kapandı', 'Eksikler giderildi'],
    [9, 'Eğitim', 'Yangın söndürme eğitimi', 'Merve Doğan', 'Kapandı', 'Tüm personel katıldı'],
    [20, 'KKD Teslimi', 'Kesimhane koruyucu eldiven dağıtımı', 'Hasan Koç', 'Kapandı', ''],
    [33, 'Ramak Kala', 'Dikimhane kablo kanalı gevşemesi', 'Hüseyin Kılıç', 'Devam Ediyor', 'Bakım planlandı'],
    [47, 'İş Kazası', 'Hafif el yaralanması', 'Merve Doğan', 'Kapandı', 'İlk yardım yapıldı'],
    [60, 'Acil Durum', 'Tahliye tatbikatı planlaması', 'Mustafa Aydın', 'Açık', 'Tatbikat tarihi belirlenecek']
  ];
  isgDef.forEach((x, i) => {
    db.isg.push({
      id: `isg_${pad2(i + 1)}`,
      tarih: isoAddDays(-x[0]),
      tur: x[1],
      konu: x[2],
      sorumlu: x[3],
      durum: x[4],
      not: x[5],
      createdAt: now - x[0] * 86400000,
      updatedAt: now
    });
  });

  db.log = [
    { id: 'log_1', ts: now - 35 * 60000, action: 'Ekle', module: 'Dikimhane Üretim Takibi', detail: 'Hat 1 üretim kaydı eklendi', user: 'Sistem Yöneticisi' },
    { id: 'log_2', ts: now - 2 * 3600000, action: 'Güncelle', module: 'Personel Devam Kontrolü', detail: 'Bugünkü devam kayıtları güncellendi', user: 'Sistem Yöneticisi' },
    { id: 'log_3', ts: now - 4 * 3600000, action: 'Ekle', module: 'Kesimhane Üretim Takibi', detail: 'Slim Ringer Tee kesim kaydı', user: 'Sistem Yöneticisi' },
    { id: 'log_4', ts: now - 26 * 3600000, action: 'Onay', module: 'Yıllık İzin Takibi', detail: 'Yıllık izin talebi onaylandı', user: 'Sistem Yöneticisi' }
  ];

  return db;
}

/* ---------- Kullanıcı oturumu ---------- */

function getSessionUser() {
  const session = storageGet(STORAGE_KEYS.session, null);
  if (!session || !session.userId) return null;
  if (session.expires && Date.now() > session.expires) {
    storageRemove(STORAGE_KEYS.session);
    return null;
  }
  const user = getDB().users.find(u => u.id === session.userId && u.aktif !== false);
  return user || null;
}

function loginUser(kullanici, sifre) {
  const db = getDB();
  const uname = String(kullanici || '').trim().toLocaleLowerCase('tr-TR');
  const user = db.users.find(u => String(u.kullanici).toLocaleLowerCase('tr-TR') === uname);
  if (!user) return { ok: false, error: 'Kullanıcı adı bulunamadı.' };
  if (user.aktif === false) return { ok: false, error: 'Bu kullanıcı hesabı pasif durumda.' };
  if (user.sifre !== hashPass(sifre)) return { ok: false, error: 'Şifre hatalı. Lütfen tekrar deneyin.' };
  user.sonGiris = Date.now();
  saveDB();
  storageSet(STORAGE_KEYS.session, { userId: user.id, expires: Date.now() + SESSION_SURE });
  return { ok: true, user };
}

function logoutUser() {
  storageRemove(STORAGE_KEYS.session);
}

function canWrite(user) { return !!user && user.rol !== 'goruntuleyici'; }
function canDelete(user) { return !!user && user.rol === 'yonetici'; }
function isAdmin(user) { return !!user && user.rol === 'yonetici'; }

/* ---------- Kayıt işlemleri ---------- */

function logAction(action, moduleName, detail, user) {
  if (!DB) return;
  DB.log.unshift({
    id: uid('log'),
    ts: Date.now(),
    action,
    module: moduleName,
    detail,
    user: user ? user.ad : 'Sistem'
  });
  if (DB.log.length > 250) DB.log.length = 250;
}

function getCollection(moduleKey) {
  const db = getDB();
  return Array.isArray(db[moduleKey]) ? db[moduleKey] : [];
}

function addRecord(moduleKey, data, user) {
  if (!canWrite(user)) throw new Error('Bu işlem için yetkiniz yok.');
  const mod = MODULE_MAP[moduleKey];
  if (!mod) throw new Error('Modül bulunamadı.');
  const rec = { ...data };
  if (mod.beforeSave) mod.beforeSave(rec, null, DB);
  rec.id = uid(moduleKey.slice(0, 2));
  rec.createdAt = Date.now();
  rec.updatedAt = Date.now();
  rec.createdBy = user ? user.kullanici : 'sistem';
  getDB()[moduleKey].unshift(rec);
  logAction('Ekle', mod.name, `${mod.title(rec, DB)} kaydı eklendi`, user);
  if (!saveDB()) throw new Error('Veri kaydedilemedi. Cihaz depolama alanı dolu olabilir.');
  return rec;
}

function updateRecord(moduleKey, id, data, user) {
  if (!canWrite(user)) throw new Error('Bu işlem için yetkiniz yok.');
  const mod = MODULE_MAP[moduleKey];
  const list = getDB()[moduleKey];
  const idx = list.findIndex(r => r.id === id);
  if (idx === -1) throw new Error('Kayıt bulunamadı.');
  const rec = { ...list[idx], ...data };
  if (mod.beforeSave) mod.beforeSave(rec, list[idx], DB);
  rec.updatedAt = Date.now();
  rec.updatedBy = user ? user.kullanici : 'sistem';
  list[idx] = rec;
  logAction('Güncelle', mod.name, `${mod.title(rec, DB)} kaydı güncellendi`, user);
  if (!saveDB()) throw new Error('Veri kaydedilemedi. Cihaz depolama alanı dolu olabilir.');
  return rec;
}

function deleteRecord(moduleKey, id, user) {
  if (!canDelete(user)) throw new Error('Silme işlemi için yönetici yetkisi gerekir.');
  const mod = MODULE_MAP[moduleKey];
  const list = getDB()[moduleKey];
  const rec = list.find(r => r.id === id);
  if (!rec) throw new Error('Kayıt bulunamadı.');
  getDB()[moduleKey] = list.filter(r => r.id !== id);
  logAction('Sil', mod.name, `${mod.title(rec, DB)} kaydı silindi`, user);
  if (!saveDB()) throw new Error('Veri kaydedilemedi.');
  return true;
}

/* ---------- Kullanıcı yönetimi ---------- */

function addUser(data, actor) {
  if (!isAdmin(actor)) throw new Error('Kullanıcı eklemek için yönetici yetkisi gerekir.');
  const db = getDB();
  const kullanici = String(data.kullanici || '').trim();
  if (!data.ad || !kullanici || !data.sifre) throw new Error('Ad, kullanıcı adı ve şifre zorunludur.');
  if (String(data.sifre).length < 4) throw new Error('Şifre en az 4 karakter olmalıdır.');
  if (db.users.some(u => String(u.kullanici).toLocaleLowerCase('tr-TR') === kullanici.toLocaleLowerCase('tr-TR'))) {
    throw new Error('Bu kullanıcı adı zaten kullanılıyor.');
  }
  const user = {
    id: uid('u'),
    ad: String(data.ad).trim(),
    kullanici,
    sifre: hashPass(data.sifre),
    rol: ROLLER[data.rol] ? data.rol : 'goruntuleyici',
    aktif: true,
    sonGiris: null,
    createdAt: Date.now()
  };
  db.users.push(user);
  logAction('Ekle', 'Kullanıcı Yönetimi', `${user.ad} kullanıcısı eklendi`, actor);
  saveDB();
  return user;
}

function updateUser(id, patch, actor) {
  if (!isAdmin(actor)) throw new Error('Kullanıcı düzenlemek için yönetici yetkisi gerekir.');
  const db = getDB();
  const user = db.users.find(u => u.id === id);
  if (!user) throw new Error('Kullanıcı bulunamadı.');
  const adminCount = db.users.filter(u => u.rol === 'yonetici' && u.aktif !== false).length;
  if (user.rol === 'yonetici' && adminCount <= 1) {
    if ((patch.rol && patch.rol !== 'yonetici') || patch.aktif === false) {
      throw new Error('Son yönetici hesabının rolü değiştirilemez veya pasif yapılamaz.');
    }
  }
  if (user.id === actor.id && patch.aktif === false) {
    throw new Error('Kendi hesabınızı pasif duruma getiremezsiniz.');
  }
  if (patch.ad) user.ad = String(patch.ad).trim();
  if (patch.rol && ROLLER[patch.rol]) user.rol = patch.rol;
  if (typeof patch.aktif === 'boolean') user.aktif = patch.aktif;
  if (patch.kullanici) {
    const uname = String(patch.kullanici).trim();
    if (db.users.some(u => u.id !== id && String(u.kullanici).toLocaleLowerCase('tr-TR') === uname.toLocaleLowerCase('tr-TR'))) {
      throw new Error('Bu kullanıcı adı zaten kullanılıyor.');
    }
    user.kullanici = uname;
  }
  if (patch.sifre) {
    if (String(patch.sifre).length < 4) throw new Error('Şifre en az 4 karakter olmalıdır.');
    user.sifre = hashPass(patch.sifre);
  }
  logAction('Güncelle', 'Kullanıcı Yönetimi', `${user.ad} kullanıcısı güncellendi`, actor);
  saveDB();
  return user;
}

function deleteUser(id, actor) {
  if (!isAdmin(actor)) throw new Error('Kullanıcı silmek için yönetici yetkisi gerekir.');
  const db = getDB();
  const user = db.users.find(u => u.id === id);
  if (!user) throw new Error('Kullanıcı bulunamadı.');
  if (user.id === actor.id) throw new Error('Kendi hesabınızı silemezsiniz.');
  const adminCount = db.users.filter(u => u.rol === 'yonetici' && u.aktif !== false).length;
  if (user.rol === 'yonetici' && adminCount <= 1) throw new Error('Son yönetici hesabı silinemez.');
  db.users = db.users.filter(u => u.id !== id);
  logAction('Sil', 'Kullanıcı Yönetimi', `${user.ad} kullanıcısı silindi`, actor);
  saveDB();
  return true;
}

function changePassword(userId, currentPass, newPass) {
  const db = getDB();
  const user = db.users.find(u => u.id === userId);
  if (!user) throw new Error('Kullanıcı bulunamadı.');
  if (user.sifre !== hashPass(currentPass)) throw new Error('Mevcut şifre hatalı.');
  if (String(newPass).length < 4) throw new Error('Yeni şifre en az 4 karakter olmalıdır.');
  user.sifre = hashPass(newPass);
  logAction('Güncelle', 'Hesap Güvenliği', 'Şifre değiştirildi', user);
  saveDB();
  return true;
}

/* ---------- Yedekleme ---------- */

function exportBackupJSON() {
  return JSON.stringify({
    app: 'YEDİ BAŞAK TEKSTİL',
    version: APP_INFO.version,
    exportedAt: new Date().toISOString(),
    db: getDB()
  }, null, 2);
}

function importBackupJSON(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch (err) { throw new Error('Dosya geçerli bir JSON değil.'); }
  const data = parsed && parsed.db ? parsed.db : parsed;
  if (!data || !Array.isArray(data.personel)) throw new Error('Yedek dosyası bu uygulamaya ait görünmüyor.');
  const currentUsers = getDB().users;
  const next = normalizeDB(data);
  if (!Array.isArray(data.users) || data.users.length === 0) next.users = currentUsers;
  DB = next;
  if (!saveDB()) throw new Error('Yedek yüklenemedi. Depolama alanı dolu olabilir.');
  return true;
}

function restoreAutoBackup() {
  const meta = storageGet(STORAGE_KEYS.autobackup, null);
  if (!meta || !meta.data) throw new Error('Otomatik yedek bulunamadı.');
  DB = normalizeDB(meta.data);
  saveDB();
  return true;
}

function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function backupFileName() {
  return `yedibasak-yedek-${todayISO()}.json`;
}

/* ---------- CSV dışa aktarma ---------- */

function csvCell(value) {
  if (value === null || value === undefined) return '';
  let s;
  if (typeof value === 'number' && Number.isFinite(value)) {
    s = Number.isInteger(value) ? String(value) : String(value).replace('.', ',');
  } else {
    s = String(value);
  }
  if (/[;"\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function recordsToCSV(moduleKey) {
  const def = SHEETS[moduleKey];
  if (!def) return '';
  const keys = Object.keys(def.headers);
  const header = Object.values(def.headers);
  const lines = [header.map(csvCell).join(';')];
  getCollection(moduleKey).forEach(rec => {
    lines.push(keys.map(k => csvCell(rec[k])).join(';'));
  });
  return '\uFEFF' + lines.join('\r\n');
}

function downloadCSV(moduleKey) {
  const def = SHEETS[moduleKey];
  if (!def) throw new Error('CSV tanımı bulunamadı.');
  downloadFile(`yedibasak-${def.sheet.toLowerCase().replace(/\s+/g, '-')}-${todayISO()}.csv`,
    recordsToCSV(moduleKey), 'text/csv;charset=utf-8');
}

function downloadAllCSV() {
  Object.keys(SHEETS).forEach((key, i) => {
    setTimeout(() => {
      try { downloadCSV(key); } catch (err) { console.warn(err); }
    }, i * 450);
  });
}

/* ---------- Google Sheets senkronizasyonu ---------- */

function getSyncConfig() {
  const cfg = storageGet(STORAGE_KEYS.sync, null) || {};
  return {
    url: cfg.url || '',
    token: cfg.token || '',
    looker: cfg.looker || '',
    lastPush: cfg.lastPush || null,
    lastPull: cfg.lastPull || null,
    lastError: cfg.lastError || ''
  };
}

function saveSyncConfig(patch) {
  const cfg = { ...getSyncConfig(), ...patch };
  storageSet(STORAGE_KEYS.sync, cfg);
  return cfg;
}

function recordToSheetRow(moduleKey, rec) {
  const headers = SHEETS[moduleKey].headers;
  const row = {};
  Object.keys(headers).forEach(key => { row[headers[key]] = rec[key] ?? ''; });
  return row;
}

function sheetRowToRecord(moduleKey, row) {
  const headers = SHEETS[moduleKey].headers;
  const numeric = new Set(['maas', 'kesimAdet', 'fireAdet', 'adet', 'hedefAdet', 'hataliAdet', 'utuAdet', 'paketAdet', 'saat', 'gun']);
  Object.keys(SIZE_GROUPS).forEach(key => {
    if (key !== moduleKey) return;
    SIZE_GROUPS[key].forEach(g => BEDENLER.forEach(b => numeric.add(bedenKey(g.prefix, b.key))));
  });
  const rec = {};
  Object.keys(headers).forEach(key => {
    let value = row[headers[key]];
    if (value === undefined || value === null) value = '';
    if (numeric.has(key) && value !== '') {
      const n = parseFloat(String(value).replace(',', '.'));
      value = Number.isFinite(n) ? n : 0;
    } else if (numeric.has(key)) {
      value = 0;
    } else {
      value = String(value).trim();
    }
    rec[key] = value;
  });

  const groups = SIZE_GROUPS[moduleKey];
  if (groups) {
    groups.forEach(g => {
      const hasSizes = BEDENLER.some(b => Object.prototype.hasOwnProperty.call(row, headers[bedenKey(g.prefix, b.key)]));
      if (hasSizes) rec[g.total] = bedenToplam(rec, g.prefix);
    });
  }
  return rec;
}

async function syncRequest(action, extra = {}) {
  const cfg = getSyncConfig();
  if (!cfg.url) throw new Error('Google Apps Script Web App adresi tanımlı değil. Ayarlar bölümünden ekleyin.');
  if (!/^https:\/\/script\.google\.com\/macros\/s\//.test(cfg.url)) {
    throw new Error('Web App adresi script.google.com/macros/s/... biçiminde olmalıdır.');
  }
  let response;
  try {
    response = await fetch(cfg.url, {
      method: 'POST',
      body: JSON.stringify({ token: cfg.token, action, ...extra }),
      redirect: 'follow'
    });
  } catch (err) {
    throw new Error('Google Sheets bağlantısı kurulamadı. İnternet bağlantınızı kontrol edin.');
  }
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch (err) {
    throw new Error('Web App geçerli JSON yanıtı vermedi. Dağıtım izinlerini ve adresi kontrol edin.');
  }
  if (!data.ok) throw new Error(data.error || 'Google Sheets işlemi başarısız oldu.');
  return data;
}

async function syncPing() {
  return syncRequest('ping');
}

async function syncPush() {
  const tables = {};
  Object.keys(SHEETS).forEach(key => {
    tables[SHEETS[key].sheet] = getCollection(key).map(rec => recordToSheetRow(key, rec));
  });
  const data = await syncRequest('push', { tables });
  saveSyncConfig({ lastPush: Date.now(), lastError: '' });
  return data;
}

async function syncPull() {
  const data = await syncRequest('pull');
  const tables = data.tables || {};
  const next = getDB();
  Object.keys(SHEETS).forEach(key => {
    const rows = tables[SHEETS[key].sheet];
    if (Array.isArray(rows)) {
      next[key] = rows.filter(r => r && Object.values(r).some(v => v !== '' && v !== null && v !== undefined))
        .map(r => sheetRowToRecord(key, r));
    }
  });
  DB = normalizeDB(next);
  saveSyncConfig({ lastPull: Date.now(), lastError: '' });
  saveDB();
  return data;
}

/* ---------- Veri sıfırlama ---------- */

function resetData(mode, actor) {
  if (!isAdmin(actor)) throw new Error('Verileri sıfırlamak için yönetici yetkisi gerekir.');
  const users = getDB().users;
  if (mode === 'demo') {
    DB = buildSeed(users);
    logAction('Sıfırlama', 'Veri Yönetimi', 'Demo verileri yeniden yüklendi', actor);
    saveDB();
  } else {
    DB = normalizeDB({ users, log: [] });
    logAction('Sıfırlama', 'Veri Yönetimi', 'Tüm kayıtlar silindi', actor);
    saveDB();
  }
  return true;
}
