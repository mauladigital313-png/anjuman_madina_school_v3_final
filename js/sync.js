'use strict';

let isPullingFromCloud = false;
let isFlushingQueue = false;
let hasLoadedFromCloudOnce = false;
let detectedApiVersion = 0;
let lastSyncError = '';
let pendingQueue = [];

function loadPendingQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    pendingQueue = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(pendingQueue)) pendingQueue = [];
  } catch (e) {
    pendingQueue = [];
  }
}

function savePendingQueue() {
  try { localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(pendingQueue)); } catch (e) {}
  updateQueueUI();
}

function updateQueueUI() {
  const badge = document.getElementById('pendingQueueBadge');
  if (!badge) return;
  if (pendingQueue.length > 0) {
    badge.textContent = `${tr('📤 बाक़ी सिंक:')} ${pendingQueue.length}`;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function getActiveSyncUrl() {
  if (appState.settings && appState.settings.useCustomSyncUrl) {
    const custom = (appState.settings.appsScriptUrl || '').trim();
    if (custom) return custom;
  }
  if (typeof DEFAULT_SHARED_SHEET_URL === 'string' && DEFAULT_SHARED_SHEET_URL.trim()) {
    if (appState.settings) appState.settings.appsScriptUrl = DEFAULT_SHARED_SHEET_URL.trim();
    return DEFAULT_SHARED_SHEET_URL.trim();
  }
  return '';
}

function getTotalLocalStudents() {
  return CLASSES.reduce((sum, c) => sum + ((appState.classes[c.key] || []).length), 0);
}

function setLiveSyncBadge(statusText, dotColorClass) {
  const txt = document.getElementById('syncStatusText');
  const dot = document.getElementById('syncDot');
  if (txt) txt.textContent = typeof translateTextStr === 'function' ? translateTextStr(statusText) : statusText;
  if (dot) dot.className = `w-2 h-2 rounded-full shrink-0 ${dotColorClass}`;
}

function showSyncBanner(msg, tone = 'loading', showSetupBtn = false) {
  const box = document.getElementById('globalSyncBanner');
  const inner = document.getElementById('globalSyncBannerInner');
  const txt = document.getElementById('globalSyncBannerText');
  const btn = document.getElementById('globalSyncBannerBtn');
  if (!box || !inner || !txt) return;
  if (!msg) { box.classList.add('hidden'); return; }

  const tones = {
    loading: 'bg-sky-50/95 border-sky-400 text-sky-950',
    warning: 'bg-amber-50/95 border-amber-400 text-amber-950',
    error: 'bg-rose-50/95 border-rose-400 text-rose-900'
  };
  inner.className = `no-text-shadow rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 shadow-sm border ${tones[tone] || tones.warning}`;
  txt.textContent = typeof translateTextStr === 'function' ? translateTextStr(msg) : msg;
  if (btn) {
    if (showSetupBtn) {
      btn.textContent = tr('सेटिंग्स खोलें', 'Settings kholein');
      btn.setAttribute('onclick', "switchTab('sync')");
    } else {
      btn.textContent = tr('🔄 ताज़ा करें');
      btn.setAttribute('onclick', 'manualRefreshNow()');
    }
  }
  box.classList.remove('hidden');
}

function updateApiVersionBadge() {
  const el = document.getElementById('apiVersionBadge');
  if (!el) return;
  if (!getActiveSyncUrl()) {
    el.textContent = tr('API: URL बाकी');
    el.className = 'text-xs font-bold text-amber-950 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-full';
  } else if (detectedApiVersion >= 3) {
    el.textContent = currentLang === 'rom' ? `API: v${detectedApiVersion} (Multi-Ustad OK)` : `API: v${detectedApiVersion} (मल्टी-उस्ताद चालू)`;
    el.className = 'text-xs font-bold text-emerald-900 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-full';
  } else if (detectedApiVersion > 0) {
    el.textContent = currentLang === 'rom' ? `API: v${detectedApiVersion} (Code.gs v3 update karein)` : `API: v${detectedApiVersion} (Code.gs अपडेट करें)`;
    el.className = 'text-xs font-bold text-amber-950 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-full';
  } else {
    el.textContent = tr('API: जाँच बाकी');
    el.className = 'text-xs font-semibold text-sky-950 bg-sky-100/90 border border-sky-300 px-2.5 py-1 rounded-full';
  }
}

function updateHeaderAndSyncUI() {
  const h = document.getElementById('headerSchoolName');
  if (h) h.textContent = tr(appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल');
  const hasUrl = Boolean(getActiveSyncUrl());
  const totalStudents = getTotalLocalStudents();

  if (!hasUrl) {
    setLiveSyncBadge('URL सेट करें', 'bg-amber-400');
  } else if (pendingQueue.length > 0) {
    setLiveSyncBadge(currentLang === 'rom' ? `Baqi (${pendingQueue.length})` : `बाक़ी (${pendingQueue.length})`, 'bg-amber-400 animate-pulse');
  } else if (lastSyncError) {
    setLiveSyncBadge('सिंक दिक्कत', 'bg-rose-400');
  } else if (hasLoadedFromCloudOnce && totalStudents === 0) {
    setLiveSyncBadge(currentLang === 'rom' ? '0 Students' : '0 बच्चे', 'bg-amber-400');
  } else if (hasLoadedFromCloudOnce) {
    setLiveSyncBadge('लाइव सिंक चालू', 'bg-emerald-300');
  } else {
    setLiveSyncBadge('लोड हो रहा है...', 'bg-amber-300 animate-pulse');
  }

  const lastTxt = document.getElementById('lastSyncTimeText');
  if (lastTxt) {
    lastTxt.textContent = appState.settings.lastSynced
      ? `${tr('अंतिम सिंक:')} ${appState.settings.lastSynced}`
      : tr('अंतिम सिंक: अभी नहीं');
  }
  updateApiVersionBadge();
  renderPinSettingsUI();
}

function renderSyncTab() {
  document.getElementById('settingTeacherName').value = appState.settings.teacherName || '';
  document.getElementById('settingSchoolName').value = appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल';
  document.getElementById('settingSchoolAddress').value = appState.settings.schoolAddress || '';
  const urlInp = document.getElementById('appsScriptUrlInput');
  if (urlInp) urlInp.value = getActiveSyncUrl();

  const errBox = document.getElementById('lastSyncErrorText');
  if (errBox) {
    if (lastSyncError) { errBox.textContent = lastSyncError; errBox.classList.remove('hidden'); }
    else errBox.classList.add('hidden');
  }
  updateQueueUI();
  renderPinSettingsUI();
  renderTrashList();
  updateHeaderAndSyncUI();
  if (typeof applyLanguage === 'function') applyLanguage(document.getElementById('tab-sync'));
}

function renderTrashList() {
  cleanExpiredTrash();
  const container = document.getElementById('trashListContainer');
  const badge = document.getElementById('trashCountBadge');
  const items = appState.trash || [];
  if (badge) badge.textContent = items.length;
  if (!container) return;
  if (items.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-700 text-center py-4 border border-dashed border-slate-400/60 rounded-xl">${tr('अभी कोई हटाया गया बच्चा नहीं है।')}</p>`;
    return;
  }
  const locale = currentLang === 'rom' ? 'en-IN' : 'hi-IN';
  container.innerHTML = items.map((t) => `
    <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl no-text-shadow bg-amber-50/90 border border-amber-300">
      <div class="min-w-0">
        <p class="text-xs font-bold text-slate-900 truncate">${escapeHtml(tr(t.label))}</p>
        <p class="text-[11px] text-slate-600">${tr('हटाया गया:')} ${new Date(t.deletedAt).toLocaleDateString(locale)}${t.deletedBy ? ` • ${escapeHtml(t.deletedBy)}` : ''}</p>
      </div>
      <button onclick="restoreFromTrash('${escapeHtml(t.trashId)}')" class="px-3 py-1.5 rounded-lg bg-sky-900 hover:bg-sky-950 text-white text-xs font-bold shrink-0 cursor-pointer">${tr('♻️ वापस लाएं')}</button>
    </div>
  `).join('');
}

function saveAdminSyncUrl() {
  if (!checkEditAllowed('URL बदलना')) return;
  const val = (document.getElementById('appsScriptUrlInput')?.value || '').trim();
  if (val && !val.startsWith('https://script.google.com/')) {
    showToast(tr('सही Google Apps Script URL डालें (https://script.google.com/...)', 'Sahi Google Apps Script URL daalein (https://script.google.com/...)'), 'error');
    return;
  }
  if (val && val !== DEFAULT_SHARED_SHEET_URL) {
    appState.settings.useCustomSyncUrl = true;
    appState.settings.appsScriptUrl = val;
  } else {
    appState.settings.useCustomSyncUrl = false;
    appState.settings.appsScriptUrl = DEFAULT_SHARED_SHEET_URL;
  }
  hasLoadedFromCloudOnce = false;
  lastSyncError = '';
  saveState();
  manualRefreshNow();
  showToast(tr('सिंक URL सेव हो गया — अब डेटा लोड हो रहा है।', 'Sync URL save ho gaya — ab data load ho raha hai.'), 'success');
}

function saveSchoolSettings() {
  if (!checkEditAllowed('सेटिंग्स सेव')) return;
  const newTeacher = document.getElementById('settingTeacherName').value.trim();
  const schoolName = document.getElementById('settingSchoolName').value.trim() || 'अंजुमन मदीना अरबी स्कूल';
  const schoolAddress = document.getElementById('settingSchoolAddress').value.trim();

  // Device-local teacher name
  appState.settings.teacherName = newTeacher;
  // Shared school settings
  appState.settings.schoolName = schoolName;
  appState.settings.schoolAddress = schoolAddress;
  saveState();

  enqueueCloudOp({ action: 'saveSettings', settings: { schoolName, schoolAddress } });
  updateHeaderAndSyncUI();
  showToast(tr('सेटिंग्स सेव हो गईं!', 'Settings save ho gayi!'), 'success');
}

// ==================== ATOMIC MULTI-USTAD OFFLINE QUEUE ====================
function enqueueCloudOp(op) {
  if (!op || !op.action) return;
  if (!getActiveSyncUrl()) return; // offline-only mode until URL is set
  op._qid = makeUniqueId('q');
  op._ts = Date.now();

  if (op.action === 'upsertStudent' && op.classKey && op.student && op.student.id) {
    pendingQueue = pendingQueue.filter((p) => !(p.action === 'upsertStudent' && p.classKey === op.classKey && p.student && p.student.id === op.student.id));
  } else if (op.action === 'saveSettings') {
    pendingQueue = pendingQueue.filter((p) => p.action !== 'saveSettings');
  }
  pendingQueue.push(op);
  savePendingQueue();
  updateHeaderAndSyncUI();
  flushPendingQueue(false);
}

async function postJsonToAppsScript(url, bodyObj) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify(bodyObj)
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    if (text.includes('accounts.google.com') || text.includes('Sign in')) {
      throw new Error(currentLang === 'rom' ? 'Apps Script "Who has access: Anyone" par deploy nahi hai.' : 'Apps Script "Who has access: Anyone" पर Deploy नहीं है।');
    }
    throw new Error(currentLang === 'rom' ? 'Google Sheet se sahi jawab nahi mila.' : 'Google Sheet से सही जवाब नहीं मिला।');
  }
}

async function flushPendingQueue(showMsg = false) {
  const url = getActiveSyncUrl();
  if (!url) {
    if (showMsg) showToast(tr('पहले Admin Tools में Google Sheet URL डालें।', 'Pehle Admin Tools mein Google Sheet URL daalein.'), 'info');
    return false;
  }
  if (isFlushingQueue || pendingQueue.length === 0) {
    if (showMsg && pendingQueue.length === 0) showToast(tr('सभी हाज़िरी पहले से सिंक हैं!', 'Sabhi haziri pehle se sync hain!'), 'success');
    return true;
  }

  isFlushingQueue = true;
  setLiveSyncBadge('सिंक हो रहा है...', 'bg-amber-300 animate-pulse');
  const snapshot = pendingQueue.slice();
  const qIds = snapshot.map((o) => o._qid);

  try {
    const json = await postJsonToAppsScript(url, { action: 'batchSync', ops: snapshot });
    if (json && json.status === 'error' && String(json.message || '').includes('Unknown action')) {
      lastSyncError = currentLang === 'rom'
        ? 'Purana Code.gs laga hai! Naya google-script/Code.gs (v3-Atomic) paste kar "New version" deploy karein.'
        : 'पुराना Code.gs लगा है! नया google-script/Code.gs (v3-Atomic) पेस्ट कर "New version" Deploy करें।';
      showSyncBanner(lastSyncError, 'error');
      if (showMsg) showToast(lastSyncError, 'error');
      return false;
    }

    if (json && (json.status === 'ok' || json.status === 'partial')) {
      if (json.apiVersion) detectedApiVersion = Number(json.apiVersion) || 0;
      const failedSet = new Set();
      if (Array.isArray(json.errors)) {
        json.errors.forEach((er) => { if (snapshot[er.idx]) failedSet.add(snapshot[er.idx]._qid); });
      }
      pendingQueue = pendingQueue.filter((p) => !qIds.includes(p._qid) || failedSet.has(p._qid));
      savePendingQueue();
      lastSyncError = failedSet.size > 0 ? (currentLang === 'rom' ? 'Kuch entries sync nahi hui — retry hoga.' : 'कुछ एंट्री सिंक नहीं हुईं — दोबारा कोशिश होगी।') : '';
      appState.settings.lastSynced = new Date().toLocaleTimeString(currentLang === 'rom' ? 'en-IN' : 'hi-IN', { hour: '2-digit', minute: '2-digit' });
      saveState();
      if (showMsg) showToast(tr('सभी बदलाव Google Sheet में सेव हो गए!', 'Sabhi badlaav Google Sheet mein save ho gaye!'), 'success');
      return failedSet.size === 0;
    }
    throw new Error((json && json.message) || 'Sync failed');
  } catch (err) {
    lastSyncError = err.message || (currentLang === 'rom' ? 'Internet dikkat — haziri phone mein surakshit hai.' : 'इंटरनेट दिक्कत — हाज़िरी फ़ोन में सुरक्षित है।');
    if (showMsg) showToast(lastSyncError, 'error');
    return false;
  } finally {
    isFlushingQueue = false;
    updateHeaderAndSyncUI();
  }
}

async function manualRefreshNow() {
  if (!getActiveSyncUrl()) {
    showSyncBanner('⚠️ Live sync ke liye Settings → Advance Admin Sync Tools mein Google Sheet URL dalein (ya js/config.js mein paste karein).', 'warning', true);
    showToast(tr('पहले Google Sheet URL सेट करें।', 'Pehle Google Sheet URL set karein.'), 'info');
    return;
  }
  await flushPendingQueue(false);
  await silentPullFromGoogleSheet(true);
}

async function silentPullFromGoogleSheet(showMsg = false) {
  const url = getActiveSyncUrl();
  if (!url) {
    if (!hasLoadedFromCloudOnce) {
      showSyncBanner('⚠️ Live sync chalu karne ke liye Google Sheet Web App URL set karein (Settings → Admin Tools ya js/config.js).', 'warning', true);
    }
    if (showMsg) showToast(tr('Settings → Admin Tools में Google Sheet URL डालें।', 'Settings → Admin Tools mein Google Sheet URL daalein.'), 'info');
    updateHeaderAndSyncUI();
    return;
  }
  if (isPullingFromCloud || isFlushingQueue) return;

  const editOpen = !document.getElementById('editStudentModal')?.classList.contains('hidden');
  const addOpen = !document.getElementById('addStudentModal')?.classList.contains('hidden');
  const phoneOpen = !document.getElementById('phoneInputModal')?.classList.contains('hidden');
  if (!showMsg && (editOpen || addOpen || phoneOpen)) return;

  // Flush unsent local taps FIRST so pull never hides a teacher's own edits!
  if (pendingQueue.length > 0) {
    await flushPendingQueue(false);
    if (pendingQueue.length > 0 && !showMsg) return;
  }

  isPullingFromCloud = true;
  if (showMsg || !hasLoadedFromCloudOnce) {
    setLiveSyncBadge('ताज़ा हो रहा है...', 'bg-amber-300 animate-pulse');
    if (!hasLoadedFromCloudOnce && getTotalLocalStudents() === 0) {
      showSyncBanner('⏳ Google Sheet से ताज़ा रिकॉर्ड आ रहा है...', 'loading');
    }
  }

  try {
    const sep = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url}${sep}action=getAll&t=${Date.now()}`, { method: 'GET', cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); }
    catch (parseErr) {
      if (text.includes('accounts.google.com') || text.includes('Sign in')) {
        throw new Error(currentLang === 'rom' ? 'Apps Script "Who has access: Anyone" par deploy nahi hai.' : 'Apps Script "Who has access: Anyone" पर Deploy नहीं है।');
      }
      throw new Error(currentLang === 'rom' ? 'Sheet URL se galat jawab aaya.' : 'Sheet URL से ग़लत जवाब आया।');
    }
    if (json.status !== 'ok' || !json.data) throw new Error(json.message || 'API error');

    hasLoadedFromCloudOnce = true;
    lastSyncError = '';
    if (json.apiVersion) detectedApiVersion = Number(json.apiVersion) || 0;

    if (json.today) {
      if (appState.lastActiveDate && appState.lastActiveDate !== json.today) {
        appState.sentToday = {};
      }
      appState.lastActiveDate = json.today;
    }

    if (json.data.classes) {
      CLASSES.forEach((c) => {
        if (Array.isArray(json.data.classes[c.key])) {
          appState.classes[c.key] = json.data.classes[c.key];
        }
      });
    }
    if (Array.isArray(json.data.history)) {
      appState.history = json.data.history;
    }
    if (Array.isArray(json.data.trash) && detectedApiVersion >= 3) {
      appState.trash = json.data.trash;
      cleanExpiredTrash();
    }
    if (json.data.settings && typeof json.data.settings === 'object') {
      if (json.data.settings.schoolName) appState.settings.schoolName = json.data.settings.schoolName;
      if (json.data.settings.schoolAddress) appState.settings.schoolAddress = json.data.settings.schoolAddress;
    }

    appState.settings.lastSynced = new Date().toLocaleTimeString(currentLang === 'rom' ? 'en-IN' : 'hi-IN', { hour: '2-digit', minute: '2-digit' });
    saveState();

    if (getTotalLocalStudents() === 0) {
      showSyncBanner('⚠️ Google Sheet se 0 bachche mile — Sheet tabs ("माँ आयशा", "माँ खदीजा", "हज़रत अबूबकर", "हज़रत उमर") check karein.', 'warning');
    } else if (detectedApiVersion > 0 && detectedApiVersion < 3) {
      showSyncBanner('⚠️ Code.gs purana hai — multi-ustad safe sync ke liye naya v3-Atomic paste kar "New version" deploy karein.', 'warning');
    } else {
      showSyncBanner('');
    }

    if (activeTab === 'dashboard') renderDashboard();
    if (activeTab === 'attendance') { renderClassPills(); renderAttendanceList(); }
    if (activeTab === 'master') renderMasterReport();
    if (activeTab === 'history') renderHistoryList();
    if (activeTab === 'sync') renderSyncTab();
    updateHeaderAndSyncUI();
    if (typeof applyLanguage === 'function') applyLanguage(document.body);
    if (showMsg) showToast(tr('सभी 4 क्लास का रिकॉर्ड ताज़ा हो गया!', 'Sabhi 4 class ka record taza ho gaya!'), 'success');
  } catch (err) {
    lastSyncError = err.message || (currentLang === 'rom' ? 'Internet check karein, sync nahi ho saka.' : 'इंटरनेट चेक करें, सिंक नहीं हो सका।');
    if (getTotalLocalStudents() === 0) showSyncBanner(`⚠️ ${lastSyncError}`, 'error');
    else showSyncBanner(currentLang === 'rom' ? '⚠️ Internet dikkat — purana saved record dikh raha hai.' : '⚠️ इंटरनेट दिक्कत — पुराना सेव रिकॉर्ड दिख रहा है।', 'warning');
    if (showMsg) showToast(lastSyncError, 'error');
    updateHeaderAndSyncUI();
  } finally {
    isPullingFromCloud = false;
  }
}

function confirmForcePushAll() {
  if (!checkEditAllowed('पूरा डेटा भेजना')) return;
  const total = getTotalLocalStudents();
  if (total === 0) { showToast(tr('ख़ाली डेटा Sheet में नहीं भेज सकते!', 'Khali data Sheet mein nahi bhej sakte!'), 'error'); return; }
  openConfirmDialog(
    tr('पूरा डेटा Google Sheet में भेजें?', 'Poora data Google Sheet mein bhejein?'),
    tr(`अभी फ़ोन में कुल ${total} बच्चे हैं। क्या सभी 4 क्लास को Google Sheet में अपडेट करें?`, `Abhi phone mein kul ${total} bacche hain. Kya sabhi 4 class ko Google Sheet mein update karein?`),
    async () => {
      const url = getActiveSyncUrl();
      if (!url) { showToast(tr('पहले Google Sheet URL सेट करें।', 'Pehle Google Sheet URL set karein.'), 'info'); return; }
      try {
        setLiveSyncBadge('सिंक हो रहा है...', 'bg-amber-300 animate-pulse');
        const json = await postJsonToAppsScript(url, {
          action: 'syncAll',
          dateDisplay: getSelectedDateDDMMYYYY(),
          classes: appState.classes,
          settings: { schoolName: appState.settings.schoolName, schoolAddress: appState.settings.schoolAddress }
        });
        if (json && json.status === 'ok') {
          pendingQueue = [];
          savePendingQueue();
          appState.settings.lastSynced = new Date().toLocaleTimeString(currentLang === 'rom' ? 'en-IN' : 'hi-IN', { hour: '2-digit', minute: '2-digit' });
          saveState();
          updateHeaderAndSyncUI();
          showToast(tr('सभी 4 क्लास Google Sheet में सेव हो गईं!', 'Sabhi 4 class Google Sheet mein save ho gayi!'), 'success');
        } else {
          showToast((json && json.message) || 'Push failed', 'error');
        }
      } catch (e) {
        showToast(e.message || 'Push error', 'error');
      }
    },
    'हाँ, पक्का करें'
  );
}

// ==================== CSV & JSON BACKUP ====================
function csvEscape(val) {
  const s = String(val === undefined || val === null ? '' : val);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function downloadFile(content, filename, mimeType) {
  if (typeof smartDownloadText === 'function') {
    smartDownloadText(content, filename, mimeType);
    return;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportTodayMasterCSV() {
  const headers = ['तारीख़', 'क्लास', 'बच्चे का नाम', 'हाज़िरी', 'सबक', 'यूनिफॉर्म', 'मोबाइल नंबर', 'उस्ताद'];
  const rows = [];
  const dt = getSelectedDateDDMMYYYY();
  CLASSES.forEach((c) => {
    (appState.classes[c.key] || []).forEach((st) => {
      rows.push([dt, c.label, st.name, st.haziri || 'हाज़िर', st.sabaq || 'ठीक', st.uniform || 'ठीक', st.mobile || '', st.markedBy || '']);
    });
  });
  downloadFile('\uFEFF' + [headers, ...rows].map((r) => r.map(csvEscape).join(',')).join('\r\n'), `Anjuman_Haziri_${dt}.csv`, 'text/csv;charset=utf-8;');
  showToast(tr('आज की हाज़िरी CSV डाउनलोड हो गई!', 'Aaj ki haziri CSV download ho gayi!'), 'success');
}

function exportMonthlyHistoryCSV() {
  if (typeof getFilteredHistory !== 'function') return;
  const filtered = getFilteredHistory();
  if (filtered.length === 0) { showToast(tr('इस फ़िल्टर में कोई रिकॉर्ड नहीं मिला।', 'Is filter mein koi record nahi mila.'), 'info'); return; }
  const headers = ['तारीख़', 'क्लास', 'बच्चे का नाम', 'हाज़िरी', 'सबक', 'यूनिफॉर्म', 'मोबाइल नंबर', 'उस्ताद'];
  const rows = filtered.map((h) => [h.date || '', h.className || '', h.name || '', h.haziri || '', h.sabaq || '', h.uniform || '', h.mobile || '', h.markedBy || '']);
  downloadFile('\uFEFF' + [headers, ...rows].map((r) => r.map(csvEscape).join(',')).join('\r\n'), `Anjuman_History_${getTodayISO()}.csv`, 'text/csv;charset=utf-8;');
  showToast(tr('माहवार रिकॉर्ड CSV डाउनलोड हो गई!', 'Maahwaar record CSV download ho gayi!'), 'success');
}

function downloadFullBackupJSON() {
  downloadFile(JSON.stringify(appState, null, 2), `Anjuman_School_Backup_${getTodayISO()}.json`, 'application/json;charset=utf-8;');
  showToast(tr('पूरा JSON बैकअप डाउनलोड हो गया!', 'Poora JSON backup download ho gaya!'), 'success');
}

function applyParsedBackupJSON(rawText) {
  try {
    const parsed = JSON.parse(String(rawText || '').replace(/^\uFEFF/, ''));
    if (!parsed || !parsed.classes) { showToast(tr('अमान्य बैकअप फ़ाइल।', 'Galat backup file.'), 'error'); return; }
    openConfirmDialog(
      tr('बैकअप रीस्टोर करें?', 'Backup restore karein?'),
      tr('क्या आप यह बैकअप रीस्टोर करना चाहते हैं?', 'Kya aap yeh backup restore karna chahte hain?'),
      () => {
        const defaults = getDefaultSettings();
        const devicePrefs = loadDevicePrefs();
        appState = {
          ...buildDefaultState(),
          ...parsed,
          settings: {
            ...defaults,
            ...(parsed.settings || {}),
            teacherName: devicePrefs.teacherName || appState.settings.teacherName || '',
            viewOnlyMode: Boolean(devicePrefs.viewOnlyMode),
            pin: { ...defaults.pin, ...(devicePrefs.pin || appState.settings.pin) },
            useCustomSyncUrl: Boolean(devicePrefs.useCustomSyncUrl),
            appsScriptUrl: getActiveSyncUrl()
          }
        };
        saveState();
        renderDashboard();
        renderSyncTab();
        showToast(tr('बैकअप रीस्टोर हो गया! Sheet में भेजने हेतु Admin Tools दबाएं।', 'Backup restore ho gaya! Sheet mein bhejne hetu Admin Tools dabayein.'), 'success');
      },
      'हाँ, रीस्टोर करें'
    );
  } catch (err) {
    showToast(tr('बैकअप फ़ाइल पढ़ने में त्रुटि हुई।', 'Backup file padhne mein galti hui.'), 'error');
  }
}

function restoreFullBackupJSON(event) {
  if (!checkEditAllowed('रीस्टोर')) { event.target.value = ''; return; }
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => applyParsedBackupJSON(e.target.result);
  reader.readAsText(file, 'UTF-8');
}
