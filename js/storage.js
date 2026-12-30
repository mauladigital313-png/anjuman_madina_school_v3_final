'use strict';

let currentFontStep = Number(localStorage.getItem('anjuman_school_font_step') || '0');

function applyFontScale() {
  const html = document.documentElement;
  html.classList.remove('font-lg', 'font-xl');
  if (currentFontStep === 1) html.classList.add('font-lg');
  if (currentFontStep === 2) html.classList.add('font-xl');
  const btn = document.getElementById('fontToggleBtn');
  if (btn) btn.textContent = currentFontStep === 0 ? 'A+' : (currentFontStep === 1 ? 'A++' : 'A-');
}

function cycleFontScale() {
  currentFontStep = (currentFontStep + 1) % 3;
  localStorage.setItem('anjuman_school_font_step', String(currentFontStep));
  applyFontScale();
  const labels = currentLang === 'rom'
    ? ['Aam Font (Normal)', 'Bada Font (Large)', 'Bahut Bada Font (Extra Large)']
    : ['सामान्य फ़ॉन्ट (Normal)', 'बड़ा फ़ॉन्ट (Large)', 'बहुत बड़ा फ़ॉन्ट (Extra Large)'];
  showToast(labels[currentFontStep], 'info');
}

// Verified Hijri formatter (prevents Android Chrome "July 21, 1448 BC" bug!)
const HIJRI_MONTHS_ROM = [
  'Muharram', 'Safar', 'Rabi-ul-Awwal', 'Rabi-ul-Akhir',
  'Jumada-ul-Ula', 'Jumada-ul-Akhir', 'Rajab', 'Shaban',
  'Ramzan', 'Shawwal', 'Zil-Qadah', 'Zil-Hijjah'
];
const HIJRI_MONTHS_DEV = [
  'मुहर्रम', 'सफ़र', 'रबीउल अव्वल', 'रबीउल आख़िर',
  'जुमादुल ऊला', 'जुमादुल आख़िर', 'रजब', 'शाबान',
  'रमज़ान', 'शव्वाल', 'ज़िलक़ादा', 'ज़िलहिज्जा'
];

function getHijriDateDisplay(dateObj = new Date()) {
  const isRom = typeof currentLang !== 'undefined' && currentLang === 'rom';
  const calendars = ['islamic-umalqura', 'islamic-civil', 'islamic'];
  for (const cal of calendars) {
    try {
      const fmt = new Intl.DateTimeFormat(`en-u-ca-${cal}`, {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric'
      });
      const parts = fmt.formatToParts(dateObj);
      const day = parseInt((parts.find((p) => p.type === 'day') || {}).value, 10);
      const month = parseInt((parts.find((p) => p.type === 'month') || {}).value, 10);
      const year = parseInt((parts.find((p) => p.type === 'year') || {}).value, 10);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 30 && year >= 1400 && year <= 1600) {
        const mName = isRom ? HIJRI_MONTHS_ROM[month - 1] : HIJRI_MONTHS_DEV[month - 1];
        return isRom ? `${day} ${mName} ${year} AH` : `${day} ${mName} ${year} हिजरी`;
      }
    } catch (e) {}
  }
  return '';
}

function getTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTodayDDMMYYYY() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

function isoToDDMMYYYY(iso) {
  const p = String(iso || '').split('-');
  return p.length === 3 ? `${p[2]}-${p[1]}-${p[0]}` : getTodayDDMMYYYY();
}

function getSelectedDateDDMMYYYY() {
  const el = document.getElementById('attDateInput');
  return el && el.value ? isoToDDMMYYYY(el.value) : getTodayDDMMYYYY();
}

function getClassMeta(key) {
  return CLASSES.find((c) => c.key === key) || CLASSES[0];
}

function getTeacherName() {
  return (appState.settings && appState.settings.teacherName || '').trim() || 'उस्ताद';
}

function isStudentFlagged(st) {
  return Boolean((st && st.haziri && st.haziri.trim()) || (st && st.sabaq && st.sabaq.trim()) || (st && st.uniform && st.uniform.trim()));
}

// Polite gender-aware WhatsApp message (supports BOTH Devanagari & Roman Urdu!)
function buildStudentPaigham(st, classKey, useLang = null) {
  const lang = useLang || (typeof currentLang !== 'undefined' ? currentLang : 'dev');
  const meta = getClassMeta(classKey);
  const isGirl = meta.gender === 'girl';
  const name = (st.name || '').trim();
  const school = tr((appState.settings && appState.settings.schoolName) || 'अंजुमन मदीना अरबी स्कूल');

  if (lang === 'rom') {
    const childWord = isGirl ? 'aapki bacchi' : 'aapka baccha';
    const verbWas = isGirl ? 'thi' : 'tha';
    if (st.haziri === 'गैर हाज़िर') {
      return `Assalamu Alaikum! Aapko yeh bataya jata hai ki ${childWord} *${name}* aaj Anjuman mein gair hazir ${verbWas}. Meharbani karke rozana Anjuman bhejne ki fikr farmayein.\n— ${school}`;
    }
    const parts = [`Assalamu Alaikum! Aapko yeh bataya jata hai ki ${childWord} *${name}* aaj Anjuman mein hazir ${verbWas}.`];
    if (st.sabaq === 'कच्चा है') {
      parts.push(`Aaj ka sabaq kaccha hai, ghar par thoda dhyan dene ki guzarish hai.`);
    } else if (st.sabaq === 'नहीं सुनाया') {
      parts.push(`Aaj sabaq yaad nahi kiya / nahi sunaya hai, ghar par mehnat karwayein.`);
    }
    if (st.uniform === 'नहीं पहना') {
      parts.push(`Aaj uniform (safed libas) nahi pehna tha.`);
    } else if (st.uniform === 'मखना नहीं पहना') {
      parts.push(`Aaj makhna nahi pehna tha.`);
    } else if (st.uniform === 'टोपी नहीं पहनी') {
      parts.push(`Aaj topi nahi pehni thi.`);
    }
    if (parts.length === 1) parts.push(`MashaAllah aaj sabaq aur uniform dono theek rahe.`);
    parts.push(`— ${school}`);
    return parts.join(' ');
  }

  const childWord = isGirl ? 'आपकी बच्ची' : 'आपका बच्चा';
  const verbWas = isGirl ? 'थी' : 'था';
  if (st.haziri === 'गैर हाज़िर') {
    return `अस्सलामू अलैकुम! आपको यह बताया जाता है कि ${childWord} *${name}* आज अंजुमन में गैर हाज़िर ${verbWas}। मेहरबानी करके रोज़ाना अंजुमन भेजने की फ़िक्र फ़रमाएँ।\n— ${school}`;
  }
  const parts = [`अस्सलामू अलैकुम! आपको यह बताया जाता है कि ${childWord} *${name}* आज अंजुमन में हाज़िर ${verbWas}।`];
  if (st.sabaq === 'कच्चा है') {
    parts.push(`उसका आज का सबक कच्चा है, घर पर थोड़ा ध्यान देने की गुज़ारिश है।`);
  } else if (st.sabaq === 'नहीं सुनाया') {
    parts.push(`उसने आज सबक याद नहीं किया / नहीं सुनाया है, घर पर मेहनत करवाएँ।`);
  }
  if (st.uniform === 'नहीं पहना') {
    parts.push(`उसने आज यूनिफॉर्म (सफ़ेद लिबास) नहीं पहना था।`);
  } else if (st.uniform === 'मखना नहीं पहना') {
    parts.push(`उसने आज मखना नहीं पहना था।`);
  } else if (st.uniform === 'टोपी नहीं पहनी') {
    parts.push(`उसने आज टोपी नहीं पहनी थी।`);
  }
  if (parts.length === 1) parts.push(`माशाअल्लाह आज सबक और यूनिफॉर्म दोनों ठीक रहे।`);
  parts.push(`— ${school}`);
  return parts.join(' ');
}

function checkEditAllowed(actionLabel = 'बदलाव') {
  if (appState.settings && appState.settings.viewOnlyMode) {
    showToast(
      tr(`🔒 व्यू-ओनली मोड चालू है — ${actionLabel} करने के लिए सेटिंग्स में इसे बंद करें।`,
         `🔒 View-Only mode chalu hai — badlaav ke liye Settings mein ise band karein.`),
      'error'
    );
    return false;
  }
  return true;
}

function loadDevicePrefs() {
  try {
    const raw = localStorage.getItem(DEVICE_PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function saveDevicePrefs() {
  try {
    localStorage.setItem(DEVICE_PREFS_KEY, JSON.stringify({
      teacherName: appState.settings.teacherName || '',
      viewOnlyMode: Boolean(appState.settings.viewOnlyMode),
      pin: appState.settings.pin || { enabled: false, code: '' },
      useCustomSyncUrl: Boolean(appState.settings.useCustomSyncUrl),
      appsScriptUrl: appState.settings.useCustomSyncUrl ? (appState.settings.appsScriptUrl || '') : ''
    }));
  } catch (e) {}
}

// Local daily rollover (runs ONLY when offline / no cloud sync URL yet; server handles IST rollover when online!)
function checkAndRunLocalDailyRollover() {
  if (typeof hasLoadedFromCloudOnce !== 'undefined' && hasLoadedFromCloudOnce) {
    // Cloud server is authoritative for IST rollover
    return false;
  }
  const today = getTodayDDMMYYYY();
  if (!appState.lastActiveDate) {
    appState.lastActiveDate = today;
    saveState();
    return false;
  }
  if (appState.lastActiveDate === today) return false;

  const oldDate = appState.lastActiveDate;
  const existingSet = new Set((appState.history || []).map((h) => `${h.date}|${h.classKey}|${String(h.name).toLowerCase()}`));

  CLASSES.forEach((c) => {
    (appState.classes[c.key] || []).forEach((st) => {
      if (isStudentFlagged(st)) {
        const k = `${oldDate}|${c.key}|${String(st.name).toLowerCase()}`;
        if (!existingSet.has(k)) {
          appState.history.unshift({
            id: makeUniqueId(`${c.key}_arc`),
            classKey: c.key,
            className: c.label,
            date: oldDate,
            name: st.name,
            haziri: st.haziri || '',
            sabaq: st.sabaq || '',
            uniform: st.uniform || '',
            mobile: st.mobile || '',
            markedBy: st.markedBy || ''
          });
          existingSet.add(k);
        }
      }
      st.haziri = '';
      st.sabaq = '';
      st.uniform = '';
      st.markedBy = '';
      st.date = today;
    });
  });

  appState.lastActiveDate = today;
  appState.sentToday = {};
  saveState();
  return true;
}

function loadState() {
  const defaults = getDefaultSettings();
  const devicePrefs = loadDevicePrefs();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const classes = {};
      CLASSES.forEach((c) => {
        classes[c.key] = Array.isArray(parsed.classes?.[c.key]) ? parsed.classes[c.key] : [];
      });
      appState = {
        lastActiveDate: parsed.lastActiveDate || '',
        classes,
        history: Array.isArray(parsed.history) ? parsed.history : [],
        sentToday: parsed.sentToday && typeof parsed.sentToday === 'object' ? parsed.sentToday : {},
        trash: Array.isArray(parsed.trash) ? parsed.trash : [],
        settings: {
          ...defaults,
          ...(parsed.settings || {}),
          teacherName: devicePrefs.teacherName !== undefined ? devicePrefs.teacherName : ((parsed.settings && parsed.settings.teacherName) || ''),
          viewOnlyMode: devicePrefs.viewOnlyMode !== undefined ? Boolean(devicePrefs.viewOnlyMode) : Boolean(parsed.settings && parsed.settings.viewOnlyMode),
          pin: { ...defaults.pin, ...(devicePrefs.pin || (parsed.settings && parsed.settings.pin) || {}) },
          useCustomSyncUrl: Boolean(devicePrefs.useCustomSyncUrl),
          appsScriptUrl: (devicePrefs.useCustomSyncUrl && devicePrefs.appsScriptUrl ? devicePrefs.appsScriptUrl : DEFAULT_SHARED_SHEET_URL).trim()
        }
      };
      cleanExpiredTrash();
      if (!DEFAULT_SHARED_SHEET_URL && !appState.settings.useCustomSyncUrl) {
        checkAndRunLocalDailyRollover();
      }
      return;
    }
  } catch (e) {
    console.warn('Load fallback:', e);
  }
  appState = buildDefaultState();
  if (devicePrefs.teacherName) appState.settings.teacherName = devicePrefs.teacherName;
  if (devicePrefs.viewOnlyMode !== undefined) appState.settings.viewOnlyMode = Boolean(devicePrefs.viewOnlyMode);
  if (devicePrefs.pin) appState.settings.pin = { ...defaults.pin, ...devicePrefs.pin };
  if (devicePrefs.useCustomSyncUrl && devicePrefs.appsScriptUrl) {
    appState.settings.useCustomSyncUrl = true;
    appState.settings.appsScriptUrl = devicePrefs.appsScriptUrl;
  }
  appState.lastActiveDate = getTodayDDMMYYYY();
}

function saveState() {
  try {
    saveDevicePrefs();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {
    console.warn('Save error:', e);
  }
}

function cleanExpiredTrash() {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  appState.trash = (appState.trash || []).filter((t) => now - (t.deletedAt || 0) < sevenDaysMs);
}

function moveToTrash(classKey, student) {
  if (!Array.isArray(appState.trash)) appState.trash = [];
  const meta = getClassMeta(classKey);
  const entry = {
    trashId: makeUniqueId('tr'),
    classKey,
    label: `${student.name} (${meta.label})`,
    student,
    deletedBy: getTeacherName(),
    deletedAt: Date.now()
  };
  appState.trash.unshift(entry);
  cleanExpiredTrash();
  return entry;
}

function restoreFromTrash(trashId) {
  if (!checkEditAllowed('रीस्टोर')) return;
  const idx = (appState.trash || []).findIndex((t) => t.trashId === trashId);
  if (idx === -1) return;
  const entry = appState.trash.splice(idx, 1)[0];
  if (!appState.classes[entry.classKey]) appState.classes[entry.classKey] = [];
  if (!appState.classes[entry.classKey].some((s) => s.id === entry.student.id)) {
    appState.classes[entry.classKey].push(entry.student);
  }
  saveState();
  if (typeof enqueueCloudOp === 'function') {
    enqueueCloudOp({
      action: 'restoreTrash',
      trashId: entry.trashId,
      fallbackEntry: { classKey: entry.classKey, student: entry.student }
    });
  }
  renderSyncTab();
  renderDashboard();
  showToast(tr(`♻️ "${entry.label}" वापस क्लास में जुड़ गया!`, `♻️ Baccha wapas class mein jud gaya!`), 'success');
}

function escapeHtml(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const colors = {
    success: 'bg-emerald-800 text-white border-emerald-500',
    error: 'bg-rose-700 text-white border-rose-400',
    info: 'bg-sky-950 text-white border-sky-600'
  };
  const el = document.createElement('div');
  el.className = `toast-anim pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-semibold ${colors[type] || colors.info}`;
  el.textContent = typeof translateTextStr === 'function' ? translateTextStr(msg) : msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 3000);
}

function copyTextToClipboard(text, successMsg = 'कॉपी हो गया!') {
  if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => showToast(successMsg, 'success')).catch(() => fallbackCopy(text, successMsg));
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  ta.style.top = '0';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, String(text || '').length);
  try { document.execCommand('copy'); showToast(successMsg, 'success'); } catch (e) {}
  document.body.removeChild(ta);
}

function openConfirmDialog(title, message, onAccept, acceptLabel = 'हाँ, पक्का करें', cancelLabel = 'नहीं') {
  document.getElementById('confirmDialogTitle').textContent = typeof translateTextStr === 'function' ? translateTextStr(title) : title;
  document.getElementById('confirmDialogMessage').textContent = typeof translateTextStr === 'function' ? translateTextStr(message) : message;
  document.getElementById('confirmDialogAcceptBtn').textContent = typeof translateTextStr === 'function' ? translateTextStr(acceptLabel) : acceptLabel;
  const cancelBtn = document.getElementById('confirmDialogCancelBtn');
  if (cancelBtn) cancelBtn.textContent = typeof translateTextStr === 'function' ? translateTextStr(cancelLabel) : cancelLabel;
  pendingConfirmAction = onAccept;
  document.getElementById('confirmDialogModal').classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(document.getElementById('confirmDialogModal'));
}

function closeConfirmDialog() {
  document.getElementById('confirmDialogModal').classList.add('hidden');
  pendingConfirmAction = null;
}

function sendStudentWhatsApp(classKey, studentId) {
  const list = appState.classes[classKey] || [];
  const st = list.find((x) => x.id === studentId);
  if (!st) return;
  const msg = buildStudentPaigham(st, classKey);
  const key = `${getSelectedDateDDMMYYYY()}|${studentId}`;
  if (!appState.sentToday) appState.sentToday = {};
  appState.sentToday[key] = true;
  saveState();

  if (activeTab === 'attendance') renderAttendanceList();
  if (activeTab === 'master') renderMasterReport();

  if (typeof openWhatsAppUrl === 'function') {
    openWhatsAppUrl(st.mobile || '', msg);
  } else {
    const phone = String(st.mobile || '').replace(/\D/g, '');
    const prefix = phone.length === 10 ? `91${phone}` : phone;
    window.open(`https://wa.me/${prefix}?text=${encodeURIComponent(msg)}`, '_blank');
  }
}
