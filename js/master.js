'use strict';

function buildMasterAllSummaryText() {
  const school = tr(appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल');
  const dt = getSelectedDateDDMMYYYY();
  const blocks = [];
  let total = 0;

  CLASSES.forEach((c) => {
    const flagged = (appState.classes[c.key] || []).filter(isStudentFlagged);
    if (flagged.length === 0) return;
    total += flagged.length;
    const lines = flagged.map((st) => {
      const issues = [];
      if (st.haziri) issues.push(tr(st.haziri));
      if (st.sabaq) issues.push(`${tr('सबक')}: ${tr(st.sabaq)}`);
      if (st.uniform) issues.push(`${tr('यूनिफॉर्म')}: ${tr(st.uniform)}`);
      return `  - ${st.name} (${issues.join(', ')})`;
    }).join('\n');
    blocks.push(`*${tr(c.label)} (${flagged.length}):*\n${lines}`);
  });

  if (total === 0) {
    return currentLang === 'rom'
      ? `🕌 *${school}* (${dt})\nMashaAllah aaj kisi bhi class mein koi gair hazir ya kami darj nahi hai.`
      : `🕌 *${school}* (${dt})\nमाशाअल्लाह आज किसी भी क्लास में कोई गैर हाज़िर या कमी दर्ज नहीं है।`;
  }

  const head = currentLang === 'rom'
    ? `🕌 *${school} — Aaj ki Master List (${dt})*\nKul Paigam: *${total}*\n\n`
    : `🕌 *${school} — आज की मास्टर लिस्ट (${dt})*\nकुल पैगाम: *${total}*\n\n`;
  return head + blocks.join('\n\n');
}

function copyMasterAllText() {
  copyTextToClipboard(buildMasterAllSummaryText(), tr('मास्टर लिस्ट कॉपी हो गई!', 'Master list copy ho gayi!'));
}

function shareMasterAllWhatsApp() {
  if (typeof openWhatsAppUrl === 'function') openWhatsAppUrl('', buildMasterAllSummaryText());
  else window.open(`https://wa.me/?text=${encodeURIComponent(buildMasterAllSummaryText())}`, '_blank');
}

function renderMasterReport() {
  const container = document.getElementById('masterReportContainer');
  const dt = getSelectedDateDDMMYYYY();
  let totalFlagged = 0;

  const html = CLASSES.map((c) => {
    const flagged = (appState.classes[c.key] || []).filter(isStudentFlagged);
    totalFlagged += flagged.length;
    if (flagged.length === 0) return '';

    const rows = flagged.map((st) => {
      const safeId = escapeHtml(st.id);
      const cleanPhone = String(st.mobile || '').replace(/\D/g, '');
      const hasPhone = cleanPhone.length >= 10;
      const isSent = Boolean(appState.sentToday && appState.sentToday[`${dt}|${st.id}`]);

      const badges = [];
      if (st.haziri) badges.push(`<span class="no-text-shadow px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[11px] font-bold">❌ ${escapeHtml(tr(st.haziri))}</span>`);
      if (st.sabaq) badges.push(`<span class="no-text-shadow px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold">📖 ${escapeHtml(tr(st.sabaq))}</span>`);
      if (st.uniform) badges.push(`<span class="no-text-shadow px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[11px] font-bold">👔 ${escapeHtml(tr(st.uniform))}</span>`);
      if (st.markedBy) badges.push(`<span class="no-text-shadow px-1.5 py-0.5 rounded bg-white/80 text-slate-700 text-[10px] font-semibold">👤 ${escapeHtml(st.markedBy)}</span>`);

      return `
        <div class="p-3 rounded-xl border ${isSent ? 'border-emerald-400/70 bg-emerald-100/50' : 'border-white/70 bg-white/40'} flex items-center justify-between gap-2">
          <div class="min-w-0 space-y-1">
            <p class="text-sm font-extrabold text-slate-950 truncate">${escapeHtml(st.name)}</p>
            <div class="flex items-center flex-wrap gap-1">${badges.join('')}</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${hasPhone ? `<a href="tel:${escapeHtml(cleanPhone)}" class="px-2.5 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 text-xs font-bold">📞</a>` : ''}
            <button onclick="sendStudentWhatsApp('${c.key}', '${safeId}')"
              class="px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${isSent ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : 'bg-green-600 hover:bg-green-700 text-white shadow-sm'}">
              ${isSent ? tr('✓ भेज दिया') : '📲 WhatsApp'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="glass-card rounded-2xl p-4 space-y-2.5">
        <div class="flex items-center justify-between border-b border-white/60 pb-2">
          <h3 class="text-base font-extrabold text-sky-950">${escapeHtml(tr(c.label))} <span class="text-xs font-bold text-rose-700">(${flagged.length})</span></h3>
          <button onclick="openClassAttendance('${c.key}')" class="px-2.5 py-1 rounded-lg bg-sky-900 text-white text-xs font-bold cursor-pointer">${tr('क्लास खोलें →')}</button>
        </div>
        <div class="space-y-2">${rows}</div>
      </div>
    `;
  }).join('');

  document.getElementById('masterTotalFlaggedBadge').textContent = `${tr('कुल पैगाम:')} ${totalFlagged}`;
  container.innerHTML = totalFlagged > 0
    ? html
    : `<div class="glass-card rounded-2xl p-10 text-center text-emerald-950 font-bold text-sm">${tr('🎉 माशाअल्लाह! आज किसी भी क्लास में कोई गैर हाज़िर या सबक/यूनिफॉर्म कमी दर्ज नहीं है।')}</div>`;
}
