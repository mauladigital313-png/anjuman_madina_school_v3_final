'use strict';

function renderClassPills() {
  const box = document.getElementById('classPillsContainer');
  if (!box) return;
  box.innerHTML = CLASSES.map((c) => {
    const active = c.key === activeClassKey;
    const count = (appState.classes[c.key] || []).length;
    return `
      <button onclick="selectClass('${c.key}')"
        class="px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition cursor-pointer ${active ? 'bg-sky-900 text-amber-300 shadow-sm' : 'bg-white/85 text-sky-950 hover:bg-sky-100'}">
        ${escapeHtml(tr(c.label))} <span class="opacity-80">(${count})</span>
      </button>
    `;
  }).join('');
}

function selectClass(key) {
  activeClassKey = key;
  renderClassPills();
  renderAttendanceList();
}

function setAttFilter(f) {
  attFilter = f;
  document.querySelectorAll('.att-filter-btn').forEach((btn) => {
    const active = btn.dataset.filter === f;
    btn.className = `att-filter-btn px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${active ? 'bg-sky-900 text-white' : 'bg-white/80 text-slate-800 hover:bg-white'}`;
  });
  renderAttendanceList();
}

function jumpAttDateToToday() {
  const el = document.getElementById('attDateInput');
  if (el) el.value = getTodayISO();
  renderAttendanceList();
}

function openHistoryForSelectedDate() {
  const iso = document.getElementById('attDateInput')?.value || getTodayISO();
  const parts = iso.split('-');
  if (parts.length === 3) {
    const mSel = document.getElementById('histMonthFilter');
    const ySel = document.getElementById('histYearFilter');
    if (mSel) mSel.value = parts[1];
    if (ySel) {
      populateHistoryYearDropdown();
      if ([...ySel.options].some((o) => o.value === parts[0])) ySel.value = parts[0];
    }
    const cSel = document.getElementById('histClassFilter');
    if (cSel) cSel.value = activeClassKey;
    setHistViewMode('log');
  }
  switchTab('history');
}

function toggleStudentHaziri(studentId) {
  if (!checkEditAllowed('हाज़िरी बदलना')) return;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  st.haziri = st.haziri === 'गैर हाज़िर' ? '' : 'गैर हाज़िर';
  if (st.haziri === 'गैर हाज़िर') { st.sabaq = ''; st.uniform = ''; }
  st.markedBy = getTeacherName();
  saveState();
  enqueueCloudOp({ action: 'upsertStudent', classKey: activeClassKey, dateDisplay: getSelectedDateDDMMYYYY(), student: JSON.parse(JSON.stringify(st)) });
  renderAttendanceList();
}

function setStudentSabaq(studentId, val) {
  if (!checkEditAllowed('सबक बदलना')) return;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  st.sabaq = st.sabaq === val ? '' : val;
  if (st.sabaq) st.haziri = '';
  st.markedBy = getTeacherName();
  saveState();
  enqueueCloudOp({ action: 'upsertStudent', classKey: activeClassKey, dateDisplay: getSelectedDateDDMMYYYY(), student: JSON.parse(JSON.stringify(st)) });
  renderAttendanceList();
}

function setStudentUniform(studentId, val) {
  if (!checkEditAllowed('यूनिफॉर्म बदलना')) return;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  st.uniform = st.uniform === val ? '' : val;
  if (st.uniform) st.haziri = '';
  st.markedBy = getTeacherName();
  saveState();
  enqueueCloudOp({ action: 'upsertStudent', classKey: activeClassKey, dateDisplay: getSelectedDateDDMMYYYY(), student: JSON.parse(JSON.stringify(st)) });
  renderAttendanceList();
}

// Clean custom phone modal (replaces window.prompt!)
function openPhoneInputModal(studentId) {
  if (!checkEditAllowed('मोबाइल नंबर जोड़ना')) return;
  const st = (appState.classes[activeClassKey] || []).find((x) => x.id === studentId);
  if (!st) return;
  document.getElementById('phoneModalStudentId').value = st.id;
  document.getElementById('phoneModalStudentLabel').textContent = st.name;
  document.getElementById('phoneModalInput').value = st.mobile || '';
  document.getElementById('phoneInputModal').classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(document.getElementById('phoneInputModal'));
  setTimeout(() => document.getElementById('phoneModalInput')?.focus(), 120);
}

function closePhoneInputModal() {
  document.getElementById('phoneInputModal')?.classList.add('hidden');
}

function saveQuickStudentPhone(e) {
  e.preventDefault();
  const id = document.getElementById('phoneModalStudentId').value;
  const st = (appState.classes[activeClassKey] || []).find((x) => x.id === id);
  if (!st) return;
  const cleaned = String(document.getElementById('phoneModalInput').value || '').replace(/\D/g, '').slice(0, 12);
  if (cleaned.length < 10) {
    showToast(tr('कृपया सही 10 अंकों का नंबर लिखें।', 'Kripya sahi 10 ankon ka number likhein.'), 'error');
    return;
  }
  st.mobile = cleaned;
  st.markedBy = getTeacherName();
  saveState();
  enqueueCloudOp({ action: 'upsertStudent', classKey: activeClassKey, dateDisplay: getSelectedDateDDMMYYYY(), student: JSON.parse(JSON.stringify(st)) });
  closePhoneInputModal();
  renderAttendanceList();
  showToast(tr(`📞 ${st.name} का नंबर सेव हो गया!`, `📞 ${st.name} ka number save ho gaya!`), 'success');
}

function renderAttendanceList() {
  const meta = getClassMeta(activeClassKey);
  const list = appState.classes[activeClassKey] || [];
  const dt = getSelectedDateDDMMYYYY();
  const todayISO = getTodayISO();
  const selectedISO = document.getElementById('attDateInput')?.value || todayISO;

  // Past-date notice banner
  const pastNotice = document.getElementById('attPastDateNotice');
  if (pastNotice) {
    if (selectedISO && selectedISO !== todayISO) {
      pastNotice.classList.remove('hidden');
      const nt = document.getElementById('attPastDateNoticeText');
      if (nt) nt.textContent = `${tr('⚠️ आप पुरानी तारीख़ देख रहे हैं — नीचे आज की लाइव लिस्ट है।')} (${dt})`;
    } else {
      pastNotice.classList.add('hidden');
    }
  }

  let present = 0, absent = 0, issues = 0;
  list.forEach((st) => {
    if (st.haziri === 'गैर हाज़िर') absent++;
    else present++;
    if ((st.sabaq && st.sabaq.trim()) || (st.uniform && st.uniform.trim())) issues++;
  });
  const pct = list.length > 0 ? Math.round((present / list.length) * 100) : 0;

  document.getElementById('attStatTotal').textContent = list.length;
  document.getElementById('attStatPresent').textContent = present;
  document.getElementById('attStatAbsent').textContent = absent;
  document.getElementById('attStatIssues').textContent = issues;
  const pTxt = document.getElementById('attProgressText');
  const pBar = document.getElementById('attProgressBar');
  if (pTxt) pTxt.textContent = `${present} / ${list.length} ${tr('हाज़िर')} (${pct}%)`;
  if (pBar) pBar.style.width = `${pct}%`;

  const q = (document.getElementById('attSearchInput')?.value || '').trim().toLowerCase();
  const filtered = list.filter((st) => {
    const isAbs = st.haziri === 'गैर हाज़िर';
    const hasIss = Boolean((st.sabaq && st.sabaq.trim()) || (st.uniform && st.uniform.trim()));
    if (attFilter === 'present' && isAbs) return false;
    if (attFilter === 'absent' && !isAbs) return false;
    if (attFilter === 'issue' && !hasIss) return false;
    if (!q) return true;
    return String(st.name).toLowerCase().includes(q) || String(st.mobile || '').includes(q);
  });

  const container = document.getElementById('attendanceListContainer');
  if (list.length === 0) {
    const errNote = (typeof lastSyncError !== 'undefined' && lastSyncError)
      ? `<p class="text-xs font-bold text-rose-700">${escapeHtml(lastSyncError)}</p>`
      : '';
    container.innerHTML = `
      <div class="col-span-full glass-card rounded-2xl p-6 text-center border border-dashed border-sky-300 text-slate-800 text-sm space-y-3">
        <p>${tr('इस क्लास में अभी कोई बच्चा लोड नहीं हुआ है। Google Sheet लिंक करें या "+ नया बच्चा" दबाएं।')}</p>
        ${errNote}
        <button type="button" onclick="manualRefreshNow()" class="px-4 py-2 rounded-xl bg-sky-900 text-white text-xs font-bold cursor-pointer">${tr('🔄 अभी रिकॉर्ड ताज़ा करें')}</button>
      </div>`;
    return;
  }
  if (filtered.length === 0) {
    container.innerHTML = `<div class="col-span-full glass-card rounded-2xl p-8 text-center text-slate-800 text-sm font-semibold">${tr('इस फ़िल्टर में कोई बच्चा नहीं मिला।')}</div>`;
    return;
  }

  const extraUniformOpt = meta.gender === 'girl' ? 'मखना नहीं पहना' : 'टोपी नहीं पहनी';

  container.innerHTML = filtered.map((st, idx) => {
    const safeId = escapeHtml(st.id);
    const isAbs = st.haziri === 'गैर हाज़िर';
    const flagged = isStudentFlagged(st);
    const cleanPhone = String(st.mobile || '').replace(/\D/g, '');
    const hasPhone = cleanPhone.length >= 10;
    const isSent = Boolean(appState.sentToday && appState.sentToday[`${dt}|${st.id}`]);

    const borderClass = isAbs
      ? 'glass-student-absent'
      : flagged
        ? 'glass-student-issue'
        : 'glass-student-ok';

    return `
      <div class="rounded-2xl p-3.5 border ${borderClass} shadow-sm space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="no-text-shadow text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-sky-100 text-sky-950 shrink-0">#${st.sr || (idx + 1)}</span>
              <h4 class="text-sm font-extrabold text-slate-950 truncate">${escapeHtml(st.name)}</h4>
            </div>
            <div class="flex items-center flex-wrap gap-1.5 mt-1 text-[11px] no-text-shadow">
              ${hasPhone
                ? `<a href="tel:${escapeHtml(cleanPhone)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold">📞 ${escapeHtml(cleanPhone)}</a>`
                : `<button onclick="openPhoneInputModal('${safeId}')" class="px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold cursor-pointer">${tr('+ 📞 नंबर जोड़ें')}</button>`}
              ${st.markedBy && flagged ? `<span class="px-1.5 py-0.5 rounded bg-white/80 text-slate-700 font-semibold">👤 ${escapeHtml(st.markedBy)}</span>` : ''}
            </div>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <button onclick="sendStudentWhatsApp('${activeClassKey}', '${safeId}')"
              class="px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${isSent ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : (flagged ? 'bg-green-600 hover:bg-green-700 text-white shadow-sm' : 'bg-white/90 hover:bg-green-50 text-green-800 border border-green-300')}"
              title="${tr('WhatsApp पैगाम भेजें')}">
              ${isSent ? tr('✓ भेजा') : '📲 WA'}
            </button>
            <button onclick="openEditStudentModal('${safeId}')" class="px-2 py-1.5 rounded-xl bg-white/90 hover:bg-white text-xs font-bold cursor-pointer border border-slate-300" title="${tr('एडिट')}">✏️</button>
          </div>
        </div>

        <div class="space-y-2 pt-1.5 border-t border-white/60">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold text-slate-900">${tr('हाज़िरी:')}</span>
            <button onclick="toggleStudentHaziri('${safeId}')"
              class="px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${isAbs ? 'bg-rose-600 text-white' : 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200 border border-emerald-300'}">
              ${isAbs ? `❌ ${tr('गैर हाज़िर')}` : `✅ ${tr('हाज़िर')}`}
            </button>
          </div>

          ${!isAbs ? `
          <div class="flex items-center justify-between gap-1.5 flex-wrap">
            <span class="text-[11px] font-bold text-slate-900">${tr('सबक:')}</span>
            <div class="flex items-center gap-1">
              <button onclick="setStudentSabaq('${safeId}', 'कच्चा है')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${st.sabaq === 'कच्चा है' ? 'bg-amber-600 text-white' : 'bg-white/85 text-slate-800 hover:bg-amber-100'}">${tr('कच्चा है')}</button>
              <button onclick="setStudentSabaq('${safeId}', 'नहीं सुनाया')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${st.sabaq === 'नहीं सुनाया' ? 'bg-rose-600 text-white' : 'bg-white/85 text-slate-800 hover:bg-rose-100'}">${tr('नहीं सुनाया')}</button>
            </div>
          </div>

          <div class="flex items-center justify-between gap-1.5 flex-wrap">
            <span class="text-[11px] font-bold text-slate-900">${tr('यूनिफॉर्म:')}</span>
            <div class="flex items-center gap-1">
              <button onclick="setStudentUniform('${safeId}', 'नहीं पहना')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${st.uniform === 'नहीं पहना' ? 'bg-amber-600 text-white' : 'bg-white/85 text-slate-800 hover:bg-amber-100'}">${tr('नहीं पहना')}</button>
              <button onclick="setStudentUniform('${safeId}', '${extraUniformOpt}')"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${st.uniform === extraUniformOpt ? 'bg-amber-600 text-white' : 'bg-white/85 text-slate-800 hover:bg-amber-100'}">${tr(extraUniformOpt)}</button>
            </div>
          </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function buildArchiveRecordsForClass(classKey) {
  const meta = getClassMeta(classKey);
  const dt = getSelectedDateDDMMYYYY();
  const flagged = (appState.classes[classKey] || []).filter(isStudentFlagged);
  return flagged.map((st) => ({
    id: makeUniqueId(`${classKey}_arc`),
    classKey,
    className: meta.label,
    date: dt,
    name: st.name,
    haziri: st.haziri || '',
    sabaq: st.sabaq || '',
    uniform: st.uniform || '',
    paigham: buildStudentPaigham(st, classKey, 'dev'),
    mobile: st.mobile || '',
    markedBy: st.markedBy || getTeacherName()
  }));
}

function archiveCurrentClassToday() {
  if (!checkEditAllowed('आर्काइव सेव')) return;
  const meta = getClassMeta(activeClassKey);
  const records = buildArchiveRecordsForClass(activeClassKey);

  if (records.length === 0) {
    showToast(tr('इस क्लास में आज कोई गैर हाज़िर या कमी दर्ज नहीं है।', 'Is class mein aaj koi gair hazir ya kami darj nahi hai.'), 'info');
    return;
  }

  const existingSet = new Set((appState.history || []).map((h) => `${h.date}|${h.classKey}|${String(h.name).toLowerCase()}`));
  records.forEach((r) => {
    const k = `${r.date}|${r.classKey}|${String(r.name).toLowerCase()}`;
    if (!existingSet.has(k)) appState.history.unshift(r);
  });
  saveState();
  enqueueCloudOp({ action: 'archiveClass', classKey: activeClassKey, records });
  showToast(tr(`💾 ${records.length} रिकॉर्ड "पुराना रिकॉर्ड - ${meta.label}" में सेव हो गए!`, `💾 ${records.length} record archive mein save ho gaye!`), 'success');
}

function confirmResetClassToday() {
  if (!checkEditAllowed('नया दिन रीसेट')) return;
  const meta = getClassMeta(activeClassKey);
  const toArchive = buildArchiveRecordsForClass(activeClassKey);
  const msg = toArchive.length > 0
    ? tr(`${toArchive.length} बच्चों का रिकॉर्ड पहले आर्काइव में सेव करके फिर इस क्लास की आज की हाज़िरी साफ़ की जाएगी। क्या शुरू करें?`,
         `${toArchive.length} bacchon ka record pehle archive mein save karke phir aaj ki haziri saaf ki jayegi. Kya shuru karein?`)
    : tr('इस क्लास की आज की हाज़िरी पहले से साफ़ है (सब हाज़िर हैं)। क्या रीसेट करें?',
         'Is class ki aaj ki haziri pehle se saaf hai (sab hazir hain). Kya reset karein?');

  openConfirmDialog(
    `${tr(meta.label)} — ${tr('नया दिन शुरू करें?')}`,
    msg,
    () => {
      if (toArchive.length > 0) {
        const existingSet = new Set((appState.history || []).map((h) => `${h.date}|${h.classKey}|${String(h.name).toLowerCase()}`));
        toArchive.forEach((r) => {
          const k = `${r.date}|${r.classKey}|${String(r.name).toLowerCase()}`;
          if (!existingSet.has(k)) appState.history.unshift(r);
        });
      }
      (appState.classes[activeClassKey] || []).forEach((st) => {
        st.haziri = '';
        st.sabaq = '';
        st.uniform = '';
        st.markedBy = '';
      });
      saveState();
      enqueueCloudOp({ action: 'resetClassDay', classKey: activeClassKey, archiveFirst: toArchive });
      renderAttendanceList();
      showToast(
        toArchive.length > 0
          ? tr(`${meta.label}: ${toArchive.length} रिकॉर्ड सेव कर नया दिन शुरू हुआ!`, `${tr(meta.label)}: ${toArchive.length} record save kar naya din shuru hua!`)
          : tr(`${meta.label} नए दिन के लिए साफ़ हो गई!`, `${tr(meta.label)} naye din ke liye saaf ho gayi!`),
        'success'
      );
    },
    'हाँ, साफ़ करें'
  );
}

// ==================== ADD / EDIT STUDENT MODALS ====================
function openAddStudentModal() {
  if (!checkEditAllowed('नया बच्चा जोड़ना')) return;
  const meta = getClassMeta(activeClassKey);
  document.getElementById('addStudentClassBadge').textContent = tr(meta.label);
  document.getElementById('newStudentName').value = '';
  document.getElementById('newStudentMobile').value = '';
  document.getElementById('addStudentModal').classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(document.getElementById('addStudentModal'));
}

function closeAddStudentModal() { document.getElementById('addStudentModal').classList.add('hidden'); }

function saveNewStudent(e) {
  e.preventDefault();
  const name = document.getElementById('newStudentName').value.trim();
  const mobile = document.getElementById('newStudentMobile').value.replace(/\D/g, '');
  if (!name) return;
  const list = appState.classes[activeClassKey] || [];
  const newSt = {
    id: makeUniqueId(`${activeClassKey}_st`),
    sr: list.length + 1,
    name,
    date: getSelectedDateDDMMYYYY(),
    haziri: '',
    sabaq: '',
    uniform: '',
    mobile,
    markedBy: getTeacherName()
  };
  list.push(newSt);
  appState.classes[activeClassKey] = list;
  saveState();
  enqueueCloudOp({ action: 'upsertStudent', classKey: activeClassKey, dateDisplay: getSelectedDateDDMMYYYY(), student: JSON.parse(JSON.stringify(newSt)) });
  closeAddStudentModal();
  renderClassPills();
  renderAttendanceList();
  showToast(tr(`${name} को क्लास में जोड़ दिया गया!`, `${name} ko class mein jod diya gaya!`), 'success');
}

function openEditStudentModal(studentId) {
  if (!checkEditAllowed('बच्चा एडिट')) return;
  const st = (appState.classes[activeClassKey] || []).find((x) => x.id === studentId);
  if (!st) return;
  document.getElementById('editStudentId').value = st.id;
  document.getElementById('editStudentName').value = st.name || '';
  document.getElementById('editStudentMobile').value = st.mobile || '';
  document.getElementById('editStudentModal').classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(document.getElementById('editStudentModal'));
}

function closeEditStudentModal() { document.getElementById('editStudentModal').classList.add('hidden'); }

function saveEditedStudent(e) {
  e.preventDefault();
  const id = document.getElementById('editStudentId').value;
  const st = (appState.classes[activeClassKey] || []).find((x) => x.id === id);
  if (!st) return;
  const prevName = st.name;
  st.name = document.getElementById('editStudentName').value.trim();
  st.mobile = document.getElementById('editStudentMobile').value.replace(/\D/g, '');
  st.markedBy = getTeacherName();
  saveState();
  enqueueCloudOp({
    action: 'upsertStudent',
    classKey: activeClassKey,
    dateDisplay: getSelectedDateDDMMYYYY(),
    student: { ...JSON.parse(JSON.stringify(st)), prevName }
  });
  closeEditStudentModal();
  renderAttendanceList();
  showToast(tr('बच्चे की जानकारी अपडेट हो गई!', 'Bacche ki jankari update ho gayi!'), 'success');
}

function confirmDeleteCurrentStudent() {
  if (!checkEditAllowed('बच्चा हटाना')) return;
  const id = document.getElementById('editStudentId').value;
  const list = appState.classes[activeClassKey] || [];
  const st = list.find((x) => x.id === id);
  if (!st) return;
  openConfirmDialog(
    tr('बच्चे का नाम हटाएं?', 'Bacche ka naam hatayein?'),
    tr('यह नाम 7 दिन तक सेटिंग्स के बैकअप में सुरक्षित रहेगा। क्या हटाएं?', 'Yeh naam 7 din tak Settings ke backup mein surakshit rahega. Kya hatayein?'),
    () => {
      const trashEntry = moveToTrash(activeClassKey, JSON.parse(JSON.stringify(st)));
      appState.classes[activeClassKey] = list.filter((x) => x.id !== id);
      saveState();
      enqueueCloudOp({ action: 'deleteStudent', classKey: activeClassKey, id: st.id, name: st.name, trashEntry });
      closeEditStudentModal();
      renderClassPills();
      renderAttendanceList();
      showToast(tr('नाम हटाया गया (7 दिन तक वापस ला सकते हैं)।', 'Naam hataya gaya (7 din tak wapas la sakte hain).'), 'info');
    },
    'हाँ, हटाएं'
  );
}
