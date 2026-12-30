'use strict';

function computeSchoolStats() {
  let total = 0, present = 0, absent = 0, sabaqIssues = 0, uniformIssues = 0;
  const byClass = {};

  CLASSES.forEach((c) => {
    const list = appState.classes[c.key] || [];
    let cPresent = 0, cAbsent = 0, cSabaq = 0, cUniform = 0;
    list.forEach((st) => {
      if (st.haziri === 'गैर हाज़िर') cAbsent++;
      else cPresent++;
      if (st.sabaq && st.sabaq.trim()) cSabaq++;
      if (st.uniform && st.uniform.trim()) cUniform++;
    });
    const cPct = list.length > 0 ? Math.round((cPresent / list.length) * 100) : 0;
    byClass[c.key] = { total: list.length, present: cPresent, absent: cAbsent, sabaq: cSabaq, uniform: cUniform, pct: cPct };
    total += list.length;
    present += cPresent;
    absent += cAbsent;
    sabaqIssues += cSabaq;
    uniformIssues += cUniform;
  });

  const pct = total > 0 ? Math.round((present / total) * 100) : 0;
  return { total, present, absent, sabaqIssues, uniformIssues, pct, byClass };
}

function buildDailyWhatsAppSummary() {
  const s = computeSchoolStats();
  const school = tr(appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल');
  const hijri = getHijriDateDisplay();
  const dt = getSelectedDateDDMMYYYY();

  if (currentLang === 'rom') {
    const classLines = CLASSES.map((c) => {
      const cs = s.byClass[c.key];
      return `• *${tr(c.label)}:* Kul ${cs.total} | Hazir ${cs.present} | Gair Hazir ${cs.absent}${cs.sabaq ? ` | Sabaq ${cs.sabaq}` : ''}${cs.uniform ? ` | Uniform ${cs.uniform}` : ''}`;
    }).join('\n');
    return (
      `🕌 *${school} — Rozana Haziri Report*\n` +
      `📅 Tareekh: ${dt}${hijri ? ` (${hijri})` : ''}\n\n` +
      `👥 Kul Talaba: *${s.total}*\n` +
      `✅ Kul Hazir: *${s.present}* (${s.pct}%)\n` +
      `❌ Kul Gair Hazir: *${s.absent}*\n` +
      `📖 Sabaq Kami: *${s.sabaqIssues}* | 👔 Uniform Kami: *${s.uniformIssues}*\n\n` +
      `📚 *Class ke hisab se tafseelaat:*\n${classLines}`
    );
  }

  const classLines = CLASSES.map((c) => {
    const cs = s.byClass[c.key];
    return `• *${c.label}:* कुल ${cs.total} | हाज़िर ${cs.present} | गैर हाज़िर ${cs.absent}${cs.sabaq ? ` | सबक ${cs.sabaq}` : ''}${cs.uniform ? ` | यूनिफॉर्म ${cs.uniform}` : ''}`;
  }).join('\n');

  return (
    `🕌 *${school} — रोज़ाना हाज़िरी रिपोर्ट*\n` +
    `📅 तारीख़: ${dt}${hijri ? ` (${hijri})` : ''}\n\n` +
    `👥 कुल तलबा: *${s.total}*\n` +
    `✅ कुल हाज़िर: *${s.present}* (${s.pct}%)\n` +
    `❌ कुल गैर हाज़िर: *${s.absent}*\n` +
    `📖 सबक कमी: *${s.sabaqIssues}* | 👔 यूनिफॉर्म कमी: *${s.uniformIssues}*\n\n` +
    `📚 *क्लास के हिसाब से तफ़्सीलात:*\n${classLines}`
  );
}

function shareDailySummaryWhatsApp() {
  if (typeof openWhatsAppUrl === 'function') openWhatsAppUrl('', buildDailyWhatsAppSummary());
  else window.open(`https://wa.me/?text=${encodeURIComponent(buildDailyWhatsAppSummary())}`, '_blank');
}

function copyDailySummaryText() {
  copyTextToClipboard(buildDailyWhatsAppSummary(), tr('रिपोर्ट कॉपी हो गई!', 'Report copy ho gayi!'));
}

function openDailyReportPreview() {
  const s = computeSchoolStats();
  const school = tr(appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल');
  const dt = getSelectedDateDDMMYYYY();
  const hijri = getHijriDateDisplay();
  const subtitle = `${tr('रोज़ाना हाज़िरी रिपोर्ट —')} ${dt}${hijri ? ` • 🌙 ${hijri}` : ''}`;

  const classTableRows = CLASSES.map((c) => {
    const cs = s.byClass[c.key];
    return `<tr>
      <td class="p-2 border font-bold">${escapeHtml(tr(c.label))}</td>
      <td class="p-2 border text-center">${cs.total}</td>
      <td class="p-2 border text-center font-bold text-emerald-700">${cs.present}</td>
      <td class="p-2 border text-center font-bold text-rose-700">${cs.absent}</td>
      <td class="p-2 border text-center">${cs.sabaq}</td>
      <td class="p-2 border text-center">${cs.uniform}</td>
      <td class="p-2 border text-center font-bold">${cs.pct}%</td>
    </tr>`;
  }).join('');

  const html = `
    <div class="report-frame p-5 rounded-xl text-slate-800 space-y-4">
      <div class="text-center border-b-2 border-sky-900 pb-2.5">
        <h2 class="text-xl font-extrabold text-sky-950">🕌 ${escapeHtml(school)}</h2>
        <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(subtitle)}</p>
      </div>
      <table class="w-full text-xs sm:text-sm border-collapse border border-slate-300">
        <thead>
          <tr class="bg-sky-900 text-white">
            <th class="p-2 border text-left">${tr('क्लास')}</th>
            <th class="p-2 border">${tr('कुल')}</th>
            <th class="p-2 border">${tr('हाज़िर')}</th>
            <th class="p-2 border">${tr('गैर हाज़िर')}</th>
            <th class="p-2 border">${tr('सबक')}</th>
            <th class="p-2 border">${tr('यूनिफॉर्म')}</th>
            <th class="p-2 border">%</th>
          </tr>
        </thead>
        <tbody>
          ${classTableRows}
          <tr class="bg-sky-950 text-white font-extrabold">
            <td class="p-2 border">${tr('कुल मीज़ान (Total)')}</td>
            <td class="p-2 border text-center">${s.total}</td>
            <td class="p-2 border text-center text-emerald-300">${s.present}</td>
            <td class="p-2 border text-center text-rose-300">${s.absent}</td>
            <td class="p-2 border text-center text-amber-300">${s.sabaqIssues}</td>
            <td class="p-2 border text-center text-sky-300">${s.uniformIssues}</td>
            <td class="p-2 border text-center text-amber-300">${s.pct}%</td>
          </tr>
        </tbody>
      </table>
      <div class="pt-3 flex justify-between text-xs text-slate-600">
        <span>${escapeHtml(tr(appState.settings.schoolAddress || ''))}</span>
        <span>${tr('दस्तख़त ज़िम्मेदार:')} _______________</span>
      </div>
    </div>
  `;

  currentPrintReport = {
    type: 'daily',
    waText: buildDailyWhatsAppSummary(),
    pngTitle: school,
    pngSubtitle: subtitle.replace('🌙 ', ''),
    pngHeaders: [tr('क्लास'), tr('कुल'), tr('हाज़िर'), tr('गैर हाज़िर'), tr('सबक'), tr('यूनिफॉर्म'), '%'],
    pngRows: [
      ...CLASSES.map((c) => {
        const cs = s.byClass[c.key];
        return [tr(c.label), cs.total, cs.present, cs.absent, cs.sabaq, cs.uniform, `${cs.pct}%`];
      }),
      { isTotal: true, cells: [tr('कुल मीज़ान (Total)'), s.total, s.present, s.absent, s.sabaqIssues, s.uniformIssues, `${s.pct}%`] }
    ],
    pngFooter: tr(appState.settings.schoolAddress || 'Anjuman Madina Arabic School')
  };

  document.getElementById('printModalTitle').textContent = `🖨️ ${tr('रोज़ाना हाज़िरी रिपोर्ट —')} ${dt}`;
  document.getElementById('printPreviewBody').innerHTML = html;
  document.getElementById('printOnlyMount').innerHTML = html;
  document.getElementById('printPreviewModal').classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(document.getElementById('printPreviewModal'));
}

function renderDashboard() {
  const s = computeSchoolStats();
  document.getElementById('heroPresentPct').textContent = `${s.pct}%`;
  document.getElementById('heroPresentCounts').textContent = `${s.present} ${tr('हाज़िर')} / ${s.total} ${tr('कुल तलबा')}`;
  document.getElementById('heroDatePill').textContent = `📅 ${getSelectedDateDDMMYYYY()}`;

  document.getElementById('kpiTotalStudents').textContent = s.total;
  document.getElementById('kpiAbsentCount').textContent = s.absent;
  document.getElementById('kpiSabaqCount').textContent = s.sabaqIssues;
  document.getElementById('kpiUniformCount').textContent = s.uniformIssues;

  // Complete Class-Wise Table (dark total row uses .total-row-dark so white text-shadow never blurs it!)
  const tbody = document.getElementById('dashboardClassTableBody');
  if (tbody) {
    tbody.innerHTML = CLASSES.map((c) => {
      const cs = s.byClass[c.key];
      return `
        <tr onclick="openClassAttendance('${c.key}')" class="hover:bg-white/45 transition cursor-pointer">
          <td class="px-3 py-2.5 font-extrabold text-slate-950 whitespace-nowrap">
            <span class="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style="background:${c.accent}"></span>${escapeHtml(tr(c.label))}
          </td>
          <td class="px-2 py-2.5 text-center font-bold text-slate-900">${cs.total}</td>
          <td class="px-2 py-2.5 text-center font-extrabold text-emerald-800">${cs.present}</td>
          <td class="px-2 py-2.5 text-center font-extrabold text-rose-700">${cs.absent}</td>
          <td class="px-2 py-2.5 text-center font-bold text-amber-800">${cs.sabaq}</td>
          <td class="px-2 py-2.5 text-center font-bold text-sky-900">${cs.uniform}</td>
          <td class="px-3 py-2.5 text-right font-extrabold text-sky-950">${cs.pct}%</td>
        </tr>
      `;
    }).join('') + `
      <tr class="total-row-dark font-extrabold">
        <td class="px-3 py-2.5">${tr('कुल मीज़ान (Total)')}</td>
        <td class="px-2 py-2.5 text-center">${s.total}</td>
        <td class="px-2 py-2.5 text-center text-emerald-300">${s.present}</td>
        <td class="px-2 py-2.5 text-center text-rose-300">${s.absent}</td>
        <td class="px-2 py-2.5 text-center text-amber-300">${s.sabaqIssues}</td>
        <td class="px-2 py-2.5 text-center text-sky-300">${s.uniformIssues}</td>
        <td class="px-3 py-2.5 text-right text-amber-300">${s.pct}%</td>
      </tr>
    `;
  }

  // 4 Individual Class Bento Cards
  const grid = document.getElementById('dashboardClassCards');
  if (grid) {
    grid.innerHTML = CLASSES.map((c) => {
      const cs = s.byClass[c.key];
      return `
        <div onclick="openClassAttendance('${c.key}')" class="bento-card rounded-2xl p-4 cursor-pointer space-y-3 border-t-4" style="border-top-color:${c.accent}">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h4 class="text-base font-extrabold text-slate-950">${escapeHtml(tr(c.label))}</h4>
              <span class="text-[11px] font-bold text-slate-800">${escapeHtml(tr(c.badge))} • ${tr('हाज़िरी')} ${cs.pct}%</span>
            </div>
            <span class="no-text-shadow px-3 py-1.5 rounded-xl bg-sky-900 text-white text-xs font-bold shrink-0">${tr('हाज़िरी लें →')}</span>
          </div>
          <table class="w-full text-xs border border-white/60 rounded-lg overflow-hidden">
            <tr class="glass-sub-strip text-slate-900">
              <th class="py-1 font-bold">${tr('कुल')}</th>
              <th class="py-1 font-bold">${tr('हाज़िर')}</th>
              <th class="py-1 font-bold">${tr('गैर हाज़िर')}</th>
              <th class="py-1 font-bold">${tr('सबक')}</th>
              <th class="py-1 font-bold">${tr('यूनिफॉर्म')}</th>
            </tr>
            <tr class="text-center font-extrabold text-sm">
              <td class="py-1.5 text-slate-900">${cs.total}</td>
              <td class="py-1.5 text-emerald-800">${cs.present}</td>
              <td class="py-1.5 text-rose-700">${cs.absent}</td>
              <td class="py-1.5 text-amber-800">${cs.sabaq}</td>
              <td class="py-1.5 text-sky-900">${cs.uniform}</td>
            </tr>
          </table>
          <div class="w-full h-2 bg-white/55 rounded-full overflow-hidden">
            <div class="h-full rounded-full" style="width:${cs.pct}%; background:${c.accent}"></div>
          </div>
        </div>
      `;
    }).join('');
  }
}

function openClassAttendance(classKey) {
  activeClassKey = classKey;
  switchTab('attendance');
}
