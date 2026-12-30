'use strict';

function switchTab(tabId) {
  activeTab = tabId;
  document.querySelectorAll('.tab-panel').forEach((el) => {
    el.classList.toggle('hidden', el.id !== `tab-${tabId}`);
  });

  document.querySelectorAll('.desktop-nav-btn').forEach((btn) => {
    const isActive = btn.dataset.tab === tabId;
    btn.classList.toggle('border-amber-400', isActive);
    btn.classList.toggle('text-amber-300', isActive);
    btn.classList.toggle('bg-white/15', isActive);
    btn.classList.toggle('border-transparent', !isActive);
    btn.classList.toggle('text-sky-100/90', !isActive);
  });

  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
    const isActive = btn.dataset.tab === tabId;
    btn.classList.toggle('text-sky-950', isActive);
    btn.classList.toggle('bg-white/75', isActive);
    btn.classList.toggle('text-slate-700', !isActive);
  });

  if (tabId === 'dashboard') renderDashboard();
  if (tabId === 'attendance') { renderClassPills(); renderAttendanceList(); }
  if (tabId === 'master') renderMasterReport();
  if (tabId === 'history') renderHistoryList();
  if (tabId === 'sync') renderSyncTab();

  if (tabId !== 'dashboard' && typeof pushBackGuardIfNeeded === 'function') pushBackGuardIfNeeded();
  if (typeof applyLanguage === 'function') applyLanguage(document.body);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('keydown', (e) => {
  if (!isAppLocked) return;
  if (/^[0-9]$/.test(e.key)) { e.preventDefault(); pinKeyPress(e.key); }
  else if (e.key === 'Backspace') { e.preventDefault(); pinBackspace(); }
  else if (e.key === 'Escape') { e.preventDefault(); pinClearInput(); }
});

window.addEventListener('DOMContentLoaded', () => {
  const acceptBtn = document.getElementById('confirmDialogAcceptBtn');
  if (acceptBtn) {
    acceptBtn.addEventListener('click', () => {
      const fn = pendingConfirmAction;
      closeConfirmDialog();
      if (typeof fn === 'function') fn();
    });
  }

  loadState();
  if (typeof loadPendingQueue === 'function') loadPendingQueue();

  const attDate = document.getElementById('attDateInput');
  if (attDate) attDate.value = getTodayISO();

  const hijriEl = document.getElementById('headerHijriDate');
  if (hijriEl) {
    const h = getHijriDateDisplay();
    hijriEl.textContent = h ? `🌙 ${h}` : getTodayDDMMYYYY();
  }

  applyFontScale();
  setAttFilter('all');
  setHistViewMode('summary');
  updateHeaderAndSyncUI();
  switchTab('dashboard');
  if (typeof applyLanguage === 'function') applyLanguage(document.body);

  if (typeof initApkBridge === 'function') initApkBridge();
  registerPwaServiceWorker();
  updatePwaInstallUI();
  if (isPinEnabled()) lockAppNow();

  // Pull IMMEDIATELY on open (no artificial delay!)
  if (typeof silentPullFromGoogleSheet === 'function') {
    silentPullFromGoogleSheet(false);
  }

  // Auto-refresh every 20 seconds so all 5-6 ustad / ustaza see the SAME attendance
  setInterval(() => {
    if (document.visibilityState === 'visible') {
      if (!getActiveSyncUrl() && typeof checkAndRunLocalDailyRollover === 'function' && checkAndRunLocalDailyRollover()) {
        const el = document.getElementById('attDateInput');
        if (el) el.value = getTodayISO();
        if (activeTab === 'dashboard') renderDashboard();
        if (activeTab === 'attendance') { renderClassPills(); renderAttendanceList(); }
        if (activeTab === 'master') renderMasterReport();
        if (activeTab === 'history') renderHistoryList();
      }
      if (typeof silentPullFromGoogleSheet === 'function') silentPullFromGoogleSheet(false);
    }
  }, 20000);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (!getActiveSyncUrl() && typeof checkAndRunLocalDailyRollover === 'function' && checkAndRunLocalDailyRollover()) {
      const el = document.getElementById('attDateInput');
      if (el) el.value = getTodayISO();
      if (activeTab === 'dashboard') renderDashboard();
      if (activeTab === 'attendance') { renderClassPills(); renderAttendanceList(); }
    }
    if (typeof silentPullFromGoogleSheet === 'function') silentPullFromGoogleSheet(false);
  }
});

window.addEventListener('online', () => {
  showToast(tr('इंटरनेट चालू — अब सिंक हो रहा है...', 'Internet chalu — ab sync ho raha hai...'), 'info');
  if (typeof manualRefreshNow === 'function') manualRefreshNow();
});

let deferredInstallPrompt = null;
function isRunningStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function updatePwaInstallUI() {
  const headerBtn = document.getElementById('pwaInstallBtn');
  const settingsBtn = document.getElementById('pwaSettingsInstallBtn');
  const statusText = document.getElementById('pwaInstallStatusText');
  if (typeof isInWebView === 'function' && isInWebView()) {
    if (headerBtn) { headerBtn.classList.add('hidden'); headerBtn.classList.remove('inline-flex'); }
    if (settingsBtn) settingsBtn.classList.add('hidden');
    if (statusText) statusText.textContent = tr('✅ आप Android ऐप (APK मोड) में चला रहे हैं।', '✅ Aap Android App (APK Mode) mein chala rahe hain.');
    return;
  }
  if (isRunningStandalone()) {
    if (headerBtn) { headerBtn.classList.add('hidden'); headerBtn.classList.remove('inline-flex'); }
    if (settingsBtn) settingsBtn.classList.add('hidden');
    if (statusText) statusText.textContent = tr('✅ यह ऐप आपके फ़ोन में इंस्टॉल हो चुका है।', '✅ Yeh app aapke phone mein install ho chuka hai.');
    return;
  }
  if (deferredInstallPrompt) {
    if (headerBtn) { headerBtn.classList.remove('hidden'); headerBtn.classList.add('inline-flex'); }
    if (settingsBtn) settingsBtn.classList.remove('hidden');
    if (statusText) statusText.textContent = tr('ऐप इंस्टॉल के लिए तैयार है! नीचे बटन दबाकर इंस्टॉल करें।', 'App install ke liye taiyaar hai! Niche button dabakar install karein.');
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updatePwaInstallUI();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updatePwaInstallUI();
  showToast(tr('अंजुमन हाज़िरी ऐप इंस्टॉल हो गया! 🎉', 'Anjuman Haziri app install ho gaya! 🎉'), 'success');
});

async function triggerPwaInstall() {
  if (isRunningStandalone()) { showToast(tr('यह ऐप पहले से इंस्टॉल है!', 'Yeh app pehle se install hai!'), 'info'); return; }
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    updatePwaInstallUI();
  } else {
    showToast(tr('Chrome मेनू (⋮) → "Install app" या "Add to Home screen" चुनें।', 'Chrome menu (⋮) → "Install app" ya "Add to Home screen" chunein.'), 'info');
  }
}

function registerPwaServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const proto = window.location.protocol;
  if (proto === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW skipped:', err));
  }
}
