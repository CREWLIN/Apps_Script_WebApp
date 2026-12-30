'use strict';

/* ============================================================
   Raporlar ve istatistikler: dönem seçimi, grafikler, PDF/CSV
   ============================================================ */

function getReportRange() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  let start, end, label;
  if (state.reportRange === 'prev') {
    start = new Date(y, m - 1, 1, 12);
    end = new Date(y, m, 0, 12);
    label = start.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  } else if (state.reportRange === 'quarter') {
    start = new Date(y, m - 2, 1, 12);
    end = new Date(y, m + 1, 0, 12);
    label = 'Son 3 ay';
  } else if (state.reportRange === 'year') {
    start = new Date(y, 0, 1, 12);
    end = new Date(y, 11, 31, 12);
    label = `${y} yılı`;
  } else {
    start = new Date(y, m, 1, 12);
    end = new Date(y, m + 1, 0, 12);
    label = start.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  }
  return {
    start: isoDate(start),
    end: isoDate(end),
    label,
    caption: `${fmtDate(isoDate(start))} – ${fmtDate(isoDate(end))}`
  };
}

function inReportRange(iso, range) {
  if (!iso) return false;
  const d = String(iso).slice(0, 10);
  return d >= range.start && d <= range.end;
}

function reportBarChart(days, series) {
  const max = Math.max(1, ...days.flatMap(d => series.map(s => Number(d[s.key]) || 0)));
  return `
    <div class="legend">
      ${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join('')}
    </div>
    <div class="bar-chart">
      <div class="bar-y">
        <span>${trInt(max)}</span>
        <span>${trInt(Math.round(max / 2))}</span>
        <span>0</span>
      </div>
      <div class="bar-cols">
        ${days.map(d => `
          <div class="bar-col">
            <div class="bar-stack">
              ${series.map(s => {
                const val = Number(d[s.key]) || 0;
                const h = val > 0 ? Math.max(4, (val / max) * 100) : 0;
                return `<span class="bar" style="height:${h}%;background:${s.color}" title="${esc(s.label)}: ${trInt(val)}"></span>`;
              }).join('')}
            </div>
            <span class="bar-label">${esc(d.label)}</span>
          </div>`).join('')}
      </div>
    </div>`;
}

function attendanceBreakdown(rows) {
  const order = ['Geldi', 'Gelmedi', 'İzinli', 'Raporlu', 'Tatil'];
  const colors = { Geldi: '#228b4b', Gelmedi: '#c0392b', İzinli: '#1d6fa5', Raporlu: '#b7791f', Tatil: '#94a39a' };
  const items = order.map(k => ({ key: k, count: rows.filter(r => r.durum === k).length, color: colors[k] }))
    .filter(i => i.count > 0);
  const total = rows.length;
  let acc = 0;
  const stops = items.map(i => {
    const from = acc;
    acc += total ? (i.count / total) * 100 : 0;
    return `${i.color} ${from.toFixed(2)}% ${acc.toFixed(2)}%`;
  }).join(', ');
  return `
    <div class="donut-wrap">
      <div class="donut" style="background:${items.length ? `conic-gradient(${stops})` : '#e3e9e4'}">
        <div class="donut-hole"><b>${trInt(total)}</b><span>kayıt</span></div>
      </div>
      <div class="donut-legend">
        ${items.length ? items.map(i => `
          <div><span><i style="background:${i.color}"></i>${esc(i.key)}</span><b>${trInt(i.count)}</b></div>`).join('')
          : '<div class="empty-mini">Bu dönemde devam kaydı yok.</div>'}
      </div>
    </div>`;
}

function horizontalBars(items, opts = {}) {
  if (!items.length) return `<div class="empty-mini">${esc(opts.empty || 'Bu dönem için veri yok.')}</div>`;
  const max = Math.max(1, ...items.map(i => Number(i.value) || 0));
  return `<div class="hbar-list">
    ${items.map(i => `
      <div class="hbar-row">
        <div class="hbar-top"><span>${esc(i.label)}</span><b>${esc(i.text || trInt(i.value))}</b></div>
        <div class="hbar-track"><span style="width:${Math.max(3, ((Number(i.value) || 0) / max) * 100)}%;background:${i.color || '#228b4b'}"></span></div>
      </div>`).join('')}
  </div>`;
}

function renderReportsScreen() {
  const db = getDB();
  const range = getReportRange();

  const dikimRows = db.dikim.filter(r => inReportRange(r.tarih, range));
  const kesimRows = db.kesim.filter(r => inReportRange(r.tarih, range));
  const utuRows = db.utu.filter(r => inReportRange(r.tarih, range));
  const devamRows = db.devam.filter(r => inReportRange(r.tarih, range));
  const mesaiRows = db.fazlaMesai.filter(r => inReportRange(r.tarih, range));
  const izinRows = db.izin.filter(r => r.durum === 'Onaylandı' && inReportRange(r.baslangic, range));

  const dikimTotal = sumBy(dikimRows, 'adet');
  const kesimTotal = sumBy(kesimRows, 'kesimAdet');
  const fireTotal = sumBy(kesimRows, 'fireAdet');
  const paketTotal = sumBy(utuRows, 'paketAdet');
  const fireRate = kesimTotal ? (fireTotal / kesimTotal) * 100 : 0;
  const geldi = devamRows.filter(r => r.durum === 'Geldi').length;
  const devamRate = devamRows.length ? Math.round((geldi / devamRows.length) * 100) : 0;
  const mesaiTotal = sumBy(mesaiRows, 'saat');
  const izinGun = sumBy(izinRows, 'gun');
  const acikIsg = db.isg.filter(r => r.durum === 'Açık').length;

  // Son 10 günlük üretim grafiği
  const endISO = range.end > todayISO() ? todayISO() : range.end;
  const startGraph = addDaysToISO(endISO, -9);
  const days = [];
  for (let d = 9; d >= 0; d--) {
    const iso = addDaysToISO(endISO, -d);
    days.push({ iso, label: fmtMonthShort(iso), kesim: 0, dikim: 0, paket: 0 });
  }
  const dayMap = Object.fromEntries(days.map(d => [d.iso, d]));
  db.kesim.forEach(r => { if (dayMap[r.tarih]) dayMap[r.tarih].kesim += Number(r.kesimAdet) || 0; });
  db.dikim.forEach(r => { if (dayMap[r.tarih]) dayMap[r.tarih].dikim += Number(r.adet) || 0; });
  db.utu.forEach(r => { if (dayMap[r.tarih]) dayMap[r.tarih].paket += Number(r.paketAdet) || 0; });

  const series = [
    { key: 'kesim', label: 'Kesim', color: '#1d6fa5' },
    { key: 'dikim', label: 'Dikim', color: '#228b4b' },
    { key: 'paket', label: 'Paket', color: '#c9a227' }
  ];

  // Departman dağılımı
  const aktifPersonel = db.personel.filter(p => p.aktif !== 'Pasif');
  const deptItems = [...new Set(aktifPersonel.map(p => p.departman).filter(Boolean))]
    .map(d => ({ label: d, value: aktifPersonel.filter(p => p.departman === d).length }))
    .sort((a, b) => b.value - a.value);

  // Hat verimliliği
  const hatItems = [...new Set(dikimRows.map(r => r.hat).filter(Boolean))]
    .sort((a, b) => String(a).localeCompare(String(b), 'tr'))
    .map(hat => {
      const rows = dikimRows.filter(r => r.hat === hat);
      const withTarget = rows.filter(r => Number(r.hedefAdet) > 0);
      const eff = withTarget.length
        ? withTarget.reduce((s, r) => s + (Number(r.adet) || 0) / Number(r.hedefAdet), 0) / withTarget.length * 100
        : 0;
      return { label: hat, value: eff, text: `%${trInt(eff)} · ${trInt(sumBy(rows, 'adet'))} adet`, color: eff >= 100 ? '#228b4b' : eff >= 85 ? '#1d6fa5' : '#b7791f' };
    });

  // İzin özeti (bu yıl)
  const year = currentYear();
  const izinMap = {};
  db.izin.filter(r => r.durum === 'Onaylandı' && String(r.baslangic || '').startsWith(year)).forEach(r => {
    izinMap[r.personelId] = (izinMap[r.personelId] || 0) + (Number(r.gun) || 0);
  });
  const izinItems = Object.entries(izinMap)
    .map(([pid, gun]) => ({ label: personName(db, pid), value: gun, text: `${trInt(gun)} gün`, color: '#b7791f' }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const rangeTabs = [
    { key: 'month', label: 'Bu Ay' },
    { key: 'prev', label: 'Geçen Ay' },
    { key: 'quarter', label: '3 Ay' },
    { key: 'year', label: 'Yıl' }
  ];

  const kpis = [
    { label: 'Dikim üretimi', value: trInt(dikimTotal), sub: `${trInt(dikimRows.length)} kayıt`, icon: 'shirt', tone: 'green' },
    { label: 'Kesim adedi', value: trInt(kesimTotal), sub: `%${trNum(fireRate)} fire`, icon: 'scissors', tone: 'blue' },
    { label: 'Devam oranı', value: `%${devamRate}`, sub: `${trInt(geldi)} / ${trInt(devamRows.length)} gün`, icon: 'clock', tone: 'gold' },
    { label: 'Fazla mesai', value: `${trNum(mesaiTotal)} sa`, sub: `${trInt(mesaiRows.length)} kayıt`, icon: 'timer', tone: 'teal' },
    { label: 'Onaylı izin', value: `${trInt(izinGun)} gün`, sub: `${trInt(izinRows.length)} izin`, icon: 'calendar', tone: 'violet' },
    { label: 'Açık İSG', value: trInt(acikIsg), sub: 'güncel durum', icon: 'shield', tone: 'red' }
  ];

  const looker = getSyncConfig().looker;

  // Beden dağılımı (Kesim / Dikim / Ütü / Paket)
  const sizeModules = [
    { key: 'kesim', label: 'Kesim', prefix: 'kesim', totalKey: 'kesimAdet', rows: kesimRows, color: '#1d6fa5' },
    { key: 'dikim', label: 'Dikim', prefix: 'dikim', totalKey: 'adet', rows: dikimRows, color: '#228b4b' },
    { key: 'utu', label: 'Ütü', prefix: 'utu', totalKey: 'utuAdet', rows: utuRows, color: '#c2410c' },
    { key: 'paket', label: 'Paket', prefix: 'paket', totalKey: 'paketAdet', rows: utuRows, color: '#c9a227' }
  ];
  const activeSize = sizeModules.find(m => m.key === state.reportSize) || sizeModules[1];
  const sizeTotal = sumBy(activeSize.rows, activeSize.totalKey);
  const sizeItems = BEDENLER.map(b => {
    const value = activeSize.rows.reduce((s, r) => s + (Number(r[bedenKey(activeSize.prefix, b.key)]) || 0), 0);
    const pct = sizeTotal ? (value / sizeTotal) * 100 : 0;
    return { label: b.label, value, text: `${trInt(value)} adet · %${trNum(pct)}`, color: activeSize.color };
  });

  return `
    ${subbar('Raporlar ve İstatistikler', range.label, {
      back: false,
      actions: `<button class="icon-btn" data-act="report-print" aria-label="Yazdır" title="Yazdır / PDF">${icon('printer', 19)}</button>${avatarButton()}`
    })}
    <div class="page reports-page">
      <div class="print-head">
        <img src="assets/logo.svg" alt="">
        <div><b>YEDİ BAŞAK TEKSTİL</b><span>Fabrika Yönetim Raporu · ${esc(range.caption)}</span></div>
      </div>

      <div class="range-tabs">
        ${rangeTabs.map(t => `<button class="${state.reportRange === t.key ? 'active' : ''}" data-act="report-range" data-range="${t.key}">${t.label}</button>`).join('')}
      </div>
      <p class="range-caption">${icon('calendar', 14)} ${esc(range.caption)} · ${esc(range.label)}</p>

      <section class="kpi-grid report-kpis">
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

      <section class="panel">
        <div class="panel-head">
          <div><h2>Üretim Trendi</h2><p>Son 10 gün · kesim, dikim ve paketleme</p></div>
          <span class="badge badge-info">${trInt(kesimTotal + dikimTotal + paketTotal)} toplam</span>
        </div>
        ${reportBarChart(days, series)}
        <div class="total-row">
          <div><span>Kesim</span><b>${trInt(kesimTotal)}</b></div>
          <div><span>Dikim</span><b>${trInt(dikimTotal)}</b></div>
          <div><span>Paket</span><b>${trInt(paketTotal)}</b></div>
          <div><span>Fire</span><b class="tone-danger">%${trNum(fireRate)}</b></div>
        </div>
      </section>

      <section class="panel size-report">
        <div class="panel-head">
          <div><h2>Beden Dağılımı</h2><p>${esc(range.label)} · ${esc(activeSize.label)} adetleri</p></div>
          <span class="badge badge-info">${trInt(sizeTotal)} adet</span>
        </div>
        <div class="range-tabs size-tabs">
          ${sizeModules.map(m => `<button class="${activeSize.key === m.key ? 'active' : ''}" data-act="report-size" data-size="${m.key}">${esc(m.label)}</button>`).join('')}
        </div>
        ${horizontalBars(sizeItems, { empty: 'Bu dönemde beden dağılımı verisi yok.' })}
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2>Devam Dağılımı</h2><p>${esc(range.label)} · ${trInt(devamRows.length)} kayıt</p></div>
          <span class="badge badge-${devamRate >= 90 ? 'ok' : devamRate >= 75 ? 'warn' : 'danger'}">%${devamRate}</span>
        </div>
        ${attendanceBreakdown(devamRows)}
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2>Departman Dağılımı</h2><p>Aktif personel sayısı</p></div>
          <span class="badge badge-muted">${trInt(aktifPersonel.length)} kişi</span>
        </div>
        ${horizontalBars(deptItems, { empty: 'Aktif personel bulunmuyor.' })}
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2>Hat Verimliliği</h2><p>${esc(range.label)} · hedefe göre ortalama</p></div>
          <span class="badge badge-ok">Dikimhane</span>
        </div>
        ${horizontalBars(hatItems, { empty: 'Bu dönemde dikim kaydı yok.' })}
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><h2>Yıllık İzin Özeti</h2><p>${year} yılı · onaylanan günler</p></div>
          <span class="badge badge-warn">${trInt(db.izin.filter(r => r.durum === 'Bekliyor').length)} bekliyor</span>
        </div>
        ${horizontalBars(izinItems, { empty: `${year} yılı için onaylı izin yok.` })}
      </section>

      <section class="panel looker-panel">
        <span class="panel-icon">${icon('chart', 22)}</span>
        <div class="looker-body">
          <h2>Looker Studio Panosu</h2>
          <p>Google Sheets verileriniz üzerinden canlı grafikler ve yönetim panosu.</p>
        </div>
        ${looker
          ? `<a class="btn primary sm" href="${esc(looker)}" target="_blank" rel="noopener">Panoyu Aç</a>`
          : `<button class="btn soft sm" data-act="nav" data-to="settings">Bağlantı Ekle</button>`}
      </section>

      <div class="report-actions">
        <button class="btn soft" data-act="report-csv">${icon('download', 17)} CSV İndir</button>
        <button class="btn primary" data-act="report-print">${icon('printer', 17)} Yazdır / PDF</button>
      </div>

      <p class="home-foot">${icon('info', 14)} Raporlar cihazdaki güncel kayıtlardan anlık hesaplanır.</p>
    </div>`;
}

function csvDownloadModal() {
  openModal(`
    <div class="modal-head">
      <div><h2>CSV Dışa Aktar</h2><p>Google Sheets'e aktarılacak tablo</p></div>
      <button class="icon-btn" data-act="close-modal" aria-label="Kapat">${icon('x', 20)}</button>
    </div>
    <div class="modal-body">
      <p class="muted-text">Her modül ayrı bir CSV dosyası olarak indirilir. Türkçe karakterler UTF-8 olarak korunur.</p>
      <div class="csv-grid">
        ${MODULES.map(m => `
          <button class="csv-item" data-act="csv-one" data-module="${m.key}">
            <span class="module-ico" style="--acc:${m.accent}">${icon(m.icon, 18)}</span>
            <span>${esc(m.short)}</span>
            ${icon('download', 15)}
          </button>`).join('')}
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn ghost" data-act="close-modal">Kapat</button>
      <button class="btn primary" data-act="csv-all">${icon('download', 16)} Tümünü İndir</button>
    </div>`);
}

registerAction('report-range', el => {
  state.reportRange = el.dataset.range || 'month';
  renderApp(false);
});

registerAction('report-size', el => {
  state.reportSize = el.dataset.size || 'dikim';
  renderApp(false);
});

registerAction('report-print', () => window.print());

registerAction('report-csv', () => csvDownloadModal());

registerAction('csv-one', el => {
  try {
    downloadCSV(el.dataset.module);
    toast('CSV dosyası indiriliyor.');
  } catch (err) {
    toast(err.message, 'danger');
  }
});

registerAction('csv-all', () => {
  downloadAllCSV();
  toast('CSV dosyaları hazırlanıyor. Tarayıcı indirmelerini kontrol edin.');
});

registerAction('open-looker', el => {
  const url = el.dataset.url;
  if (url) window.open(url, '_blank', 'noopener');
});
