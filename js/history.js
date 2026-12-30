'use strict';

function parseDateParts(dtStr) {
  let clean = String(dtStr || '').trim();
  if (!clean) return { day: '', month: '', year: '' };
  if (clean.includes('T')) {
    const dt = new Date(clean);
    if (!isNaN(dt)) {
      return {
        day: String(dt.getDate()).padStart(2, '0'),
        month: String(dt.getMonth() + 1).padStart(2, '0'),
        year: String(dt.getFullYear())
      };
    }
  }
  clean = clean.replace(/\//g, '-');
  const p = clean.split('-');
  if (p.length === 3) {
    if (p[0].length === 4) return { day: p[2].padStart(2, '0'), month: p[1].padStart(2, '0'), year: p[0] };
    return { day: p[0].padStart(2, '0'), month: p[1].padStart(2, '0'), year: p[2] };
  }
  return { day: '', month: '', year: '' };
}

function populateHistoryYearDropdown() {
  const sel = document.getElementById('histYearFilter');
  if (!sel) return;
  const currentVal = sel.value || 'all';
  const years = new Set([String(new Date().getFullYear())]);
  (appState.history || []).forEach((h) => {
    const { year } = parseDateParts(h.date);
    if (year && year.length === 4) years.add(year);
  });
  const sorted = Array.from(years).sort().reverse();
  sel.innerHTML = `<option value="all">${tr('सभी साल')}</option>` + sorted.map((y) => `<option value="${y}">${y}</option>`).join('');
  if ([...sel.options].some((o) => o.value === currentVal)) sel.value = currentVal;
}

function setHistViewMode(mode) {
  histViewMode = mode;
  const sBtn = document.getElementById('btnHistSummary');
  const lBtn = document.getElementById('btnHistLog');
  if (sBtn) sBtn.className = `px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${mode === 'summary' ? 'bg-sky-900 text-white shadow-sm' : 'text-slate-700'}`;
  if (lBtn) lBtn.className = `px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${mode === 'log' ? 'bg-sky-900 text-white shadow-sm' : 'text-slate-700'}`;
  renderHistoryList();
}

function getFilteredHistory() {
  const clsFilter = document.getElementById('histClassFilter')?.value || 'all';
  const monthFilter = document.getElementById('histMonthFilter')?.value || 'all';
  const yearFilter = document.getElementById('histYearFilter')?.value || 'all';
  const q = (document.getElementById('histSearchInput')?.value || '').trim().toLowerCase();

  return (appState.history || []).filter((h) => {
    if (clsFilter !== 'all' && h.classKey !== clsFilter) return false;
    const { month, year } = parseDateParts(h.date);
    if (monthFilter !== 'all' && month !== monthFilter) return false;
    if (yearFilter !== 'all' && year !== yearFilter) return false;
    if (!q) return true;
    return (
      String(h.name || '').toLowerCase().includes(q) ||
      String(h.date || '').toLowerCase().includes(q) ||
      String(h.haziri || '').toLowerCase().includes(q) ||
      String(h.sabaq || '').toLowerCase().includes(q) ||
      String(h.uniform || '').toLowerCase().includes(q)
    );
  });
}

function buildStudentSummaryRows(filtered) {
  const map = {};
  filtered.forEach((h) => {
    const key = `${h.classKey}|${String(h.name || '').trim().toLowerCase()}`;
    if (!map[key]) {
      map[key] = {
        name: h.name || '',
        className: h.className || '',
        mobile: h.mobile || '',
        absentDays: 0,
        sabaqDays: 0,
        uniformDays: 0,
        totalEntries: 0
      };
    }
    if (h.haziri === 'गैर हाज़िर') map[key].absentDays++;
    if (h.sabaq && h.sabaq.trim()) map[key].sabaqDays++;
    if (h.uniform && h.uniform.trim()) map[key].uniformDays++;
    map[key].totalEntries++;
    if (!map[key].mobile && h.mobile) map[key].mobile = h.mobile;
  });
  return Object.values(map).sort((a, b) => b.absentDays - a.absentDays || b.totalEntries - a.totalEntries);
}

function getSelectedHistoryPeriodLabel() {
  const mSel = document.getElementById('histMonthFilter');
  const mLabel = mSel ? tr(mSel.options[mSel.selectedIndex].text) : tr('पूरा साल (सभी माह)');
  const yVal = document.getElementById('histYearFilter')?.value || 'all';
  return `${mLabel} (${yVal === 'all' ? tr('सभी साल') : yVal})`;
}

function buildMonthlyHistoryWhatsAppText() {
  const filtered = getFilteredHistory();
  const rows = buildStudentSummaryRows(filtered);
  const school = tr(appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल');
  const period = getSelectedHistoryPeriodLabel();
  if (rows.length === 0) {
    return `${school} — ${period}\n${tr('इस महीने / फ़िल्टर में कोई रिकॉर्ड नहीं मिला।')}`;
  }
  const lines = rows.slice(0, 40).map((r, i) =>
    `${i + 1}. *${r.name}* (${tr(r.className)}) — ${tr('गैर हाज़िर')}: ${r.absentDays} | ${tr('सबक')}: ${r.sabaqDays} | ${tr('यूनिफॉर्म')}: ${r.uniformDays}`
  ).join('\n');
  return `🕌 *${school} — ${tr('माहवार रिकॉर्ड')}*\n📅 ${period}\n\n${lines}`;
}

function shareMonthlyHistoryWhatsApp() {
  if (typeof openWhatsAppUrl === 'function') openWhatsAppUrl('', buildMonthlyHistoryWhatsAppText());
  else window.open(`https://wa.me/?text=${encodeURIComponent(buildMonthlyHistoryWhatsAppText())}`, '_blank');
}

function renderHistoryList() {
  populateHistoryYearDropdown();
  const filtered = getFilteredHistory();

  let totAbs = 0, totSab = 0, totUni = 0;
  filtered.forEach((h) => {
    if (h.haziri === 'गैर हाज़िर') totAbs++;
    if (h.sabaq && h.sabaq.trim()) totSab++;
    if (h.uniform && h.uniform.trim()) totUni++;
  });

  document.getElementById('histCountBadge').textContent = filtered.length;
  document.getElementById('histStatTotal').textContent = filtered.length;
  document.getElementById('histStatAbsent').textContent = totAbs;
  document.getElementById('histStatSabaq').textContent = totSab;
  document.getElementById('histStatUniform').textContent = totUni;

  const container = document.getElementById('historyListContainer');
  if (filtered.length === 0) {
    container.innerHTML = `<div class="glass-card rounded-2xl p-8 text-center text-slate-800 text-sm font-semibold">${tr('इस महीने / फ़िल्टर में कोई रिकॉर्ड नहीं मिला।')}</div>`;
    return;
  }

  if (histViewMode === 'summary') {
    const summaryRows = buildStudentSummaryRows(filtered);
    container.innerHTML = `
      <div class="glass-card rounded-2xl overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-xs sm:text-sm">
            <thead class="bg-sky-950/90 text-white">
              <tr>
                <th class="px-3 py-2.5 text-left">${tr('बच्चे का नाम')}</th>
                <th class="px-2 py-2.5 text-left">${tr('क्लास')}</th>
                <th class="px-2 py-2.5 text-center">${tr('गैर हाज़िर')}</th>
                <th class="px-2 py-2.5 text-center">${tr('सबक कमी')}</th>
                <th class="px-2 py-2.5 text-center">${tr('यूनिफॉर्म')}</th>
                <th class="px-2 py-2.5 text-right">${tr('कॉल')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/50">
              ${summaryRows.map((r) => `
                <tr class="hover:bg-white/40">
                  <td class="px-3 py-2.5 font-extrabold text-slate-950">${escapeHtml(r.name)}</td>
                  <td class="px-2 py-2.5 text-xs text-slate-800 font-semibold">${escapeHtml(tr(r.className))}</td>
                  <td class="px-2 py-2.5 text-center font-extrabold ${r.absentDays > 0 ? 'text-rose-700' : 'text-slate-600'}">${r.absentDays} ${tr('दिन')}</td>
                  <td class="px-2 py-2.5 text-center font-bold ${r.sabaqDays > 0 ? 'text-amber-800' : 'text-slate-600'}">${r.sabaqDays}</td>
                  <td class="px-2 py-2.5 text-center font-bold ${r.uniformDays > 0 ? 'text-sky-900' : 'text-slate-600'}">${r.uniformDays}</td>
                  <td class="px-2 py-2.5 text-right">${r.mobile ? `<a href="tel:${escapeHtml(r.mobile)}" class="inline-block px-2 py-1 rounded-lg bg-sky-100 text-sky-900 text-xs font-bold">📞</a>` : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.slice(0, 250).map((h) => {
    const badges = [];
    if (h.haziri) badges.push(`<span class="no-text-shadow px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[11px] font-bold">❌ ${escapeHtml(tr(h.haziri))}</span>`);
    if (h.sabaq) badges.push(`<span class="no-text-shadow px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold">📖 ${escapeHtml(tr(h.sabaq))}</span>`);
    if (h.uniform) badges.push(`<span class="no-text-shadow px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[11px] font-bold">👔 ${escapeHtml(tr(h.uniform))}</span>`);
    if (h.markedBy) badges.push(`<span class="no-text-shadow px-1.5 py-0.5 rounded bg-white/80 text-slate-700 text-[10px] font-semibold">👤 ${escapeHtml(h.markedBy)}</span>`);

    return `
      <div class="glass-card rounded-xl p-3 flex items-start justify-between gap-2">
        <div class="min-w-0 space-y-1">
          <div class="flex items-center gap-1.5 flex-wrap no-text-shadow">
            <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-950">${escapeHtml(tr(h.className || ''))}</span>
            <span class="text-[11px] font-mono font-bold text-slate-800 bg-white/75 px-1.5 py-0.5 rounded">📅 ${escapeHtml(h.date || '')}</span>
          </div>
          <p class="text-sm font-extrabold text-slate-950">${escapeHtml(h.name || '')}</p>
          <div class="flex items-center flex-wrap gap-1">${badges.join('')}</div>
        </div>
        ${h.mobile ? `<a href="tel:${escapeHtml(h.mobile)}" class="px-2.5 py-1.5 rounded-lg bg-sky-100 text-sky-900 text-xs font-bold shrink-0">📞</a>` : ''}
      </div>
    `;
  }).join('');
}

function openMonthlyHistoryPreview() {
  const filtered = getFilteredHistory();
  const summaryRows = buildStudentSummaryRows(filtered);
  const school = tr(appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल');
  const period = getSelectedHistoryPeriodLabel();

  const html = `
    <div class="report-frame p-5 rounded-xl text-slate-800 space-y-3">
      <div class="text-center border-b-2 border-sky-900 pb-2">
        <h2 class="text-xl font-extrabold text-sky-950">🕌 ${escapeHtml(school)}</h2>
        <p class="text-xs text-slate-600 mt-0.5">${tr('माहवार बच्चे की हाज़िरी रिपोर्ट —')} ${escapeHtml(period)}</p>
      </div>
      <table class="w-full text-xs border-collapse border border-slate-300">
        <thead>
          <tr class="bg-sky-900 text-white">
            <th class="p-1.5 border text-left">#</th>
            <th class="p-1.5 border text-left">${tr('बच्चे का नाम')}</th>
            <th class="p-1.5 border text-left">${tr('क्लास')}</th>
            <th class="p-1.5 border">${tr('गैर हाज़िर')}</th>
            <th class="p-1.5 border">${tr('सबक कमी')}</th>
            <th class="p-1.5 border">${tr('यूनिफॉर्म')}</th>
          </tr>
        </thead>
        <tbody>
          ${summaryRows.length > 0 ? summaryRows.map((r, i) => `
            <tr>
              <td class="p-1.5 border">${i + 1}</td>
              <td class="p-1.5 border font-bold">${escapeHtml(r.name)}</td>
              <td class="p-1.5 border">${escapeHtml(tr(r.className))}</td>
              <td class="p-1.5 border text-center font-bold text-rose-700">${r.absentDays}</td>
              <td class="p-1.5 border text-center">${r.sabaqDays}</td>
              <td class="p-1.5 border text-center">${r.uniformDays}</td>
            </tr>
          `).join('') : `<tr><td colspan="6" class="p-4 text-center text-slate-500">${tr('इस महीने / फ़िल्टर में कोई रिकॉर्ड नहीं मिला।')}</td></tr>`}
        </tbody>
      </table>
    </div>
  `;

  currentPrintReport = {
    type: 'monthly',
    waText: buildMonthlyHistoryWhatsAppText(),
    pngTitle: school,
    pngSubtitle: `${tr('माहवार बच्चे की हाज़िरी रिपोर्ट —')} ${period}`,
    pngHeaders: [tr('बच्चे का नाम'), tr('क्लास'), tr('गैर हाज़िर'), tr('सबक कमी'), tr('यूनिफॉर्म')],
    pngRows: summaryRows.slice(0, 45).map((r) => [r.name, tr(r.className), r.absentDays, r.sabaqDays, r.uniformDays]),
    pngFooter: `${tr('कुल एंट्री')}: ${filtered.length}`
  };

  document.getElementById('printModalTitle').textContent = `🖨️ ${tr('माहवार रिकॉर्ड')} — ${period}`;
  document.getElementById('printPreviewBody').innerHTML = html;
  document.getElementById('printOnlyMount').innerHTML = html;
  document.getElementById('printPreviewModal').classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(document.getElementById('printPreviewModal'));
}
