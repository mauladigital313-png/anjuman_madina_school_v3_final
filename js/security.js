'use strict';

let enteredPin = '';

function isPinEnabled() {
  return Boolean(appState.settings.pin && appState.settings.pin.enabled && appState.settings.pin.code);
}

function renderPinSettingsUI() {
  const enabled = isPinEnabled();
  const badge = document.getElementById('pinSettingsBadge');
  const helper = document.getElementById('pinStatusHelperText');
  const toggleBtn = document.getElementById('pinToggleBtn');
  const knob = document.getElementById('pinToggleKnob');
  const headerLock = document.getElementById('headerQuickLockBtn');
  const settingsLockBtn = document.getElementById('btnLockAppNowSettings');
  const setOrChangeBtn = document.getElementById('btnSetOrChangePin');

  if (badge) {
    badge.textContent = tr(enabled ? 'चालू (ON)' : 'बंद (OFF)');
    badge.className = enabled
      ? 'no-text-shadow px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900'
      : 'no-text-shadow px-2.5 py-1 rounded-full text-xs font-bold bg-white/85 text-slate-700';
  }
  if (helper) helper.textContent = tr(enabled ? 'ऐप 4-अंकीय PIN से सुरक्षित है' : 'अभी PIN सेट नहीं है');
  if (toggleBtn && knob) {
    toggleBtn.setAttribute('aria-checked', String(enabled));
    toggleBtn.classList.toggle('bg-emerald-600', enabled);
    toggleBtn.classList.toggle('bg-slate-400', !enabled);
    knob.classList.toggle('translate-x-6', enabled);
    knob.classList.toggle('translate-x-0', !enabled);
  }
  if (headerLock) {
    headerLock.classList.toggle('hidden', !enabled);
    headerLock.classList.toggle('inline-flex', enabled);
  }
  if (settingsLockBtn) settingsLockBtn.classList.toggle('hidden', !enabled);
  if (setOrChangeBtn) setOrChangeBtn.textContent = tr(enabled ? '🔑 PIN बदलें' : '🔑 PIN सेट करें');

  const vo = Boolean(appState.settings && appState.settings.viewOnlyMode);
  const voBtn = document.getElementById('viewOnlyToggleBtn');
  const voKnob = document.getElementById('viewOnlyToggleKnob');
  const voStatus = document.getElementById('viewOnlyStatusText');
  if (voBtn && voKnob) {
    voBtn.setAttribute('aria-checked', String(vo));
    voBtn.classList.toggle('bg-amber-500', vo);
    voBtn.classList.toggle('bg-slate-400', !vo);
    voKnob.classList.toggle('translate-x-6', vo);
    voKnob.classList.toggle('translate-x-0', !vo);
  }
  if (voStatus) {
    voStatus.textContent = tr(
      vo
        ? '🔒 चालू: अभी कोई हाज़िरी बदली या डिलीट नहीं हो सकती'
        : 'बंद: उस्ताद / उस्ताज़ा हाज़िरी लगा सकते हैं'
    );
  }
}

function toggleViewOnlyMode() {
  appState.settings.viewOnlyMode = !appState.settings.viewOnlyMode;
  saveState(); // Device-local ONLY! Never locks other teachers!
  renderPinSettingsUI();
  showToast(
    tr(
      appState.settings.viewOnlyMode ? '🔒 व्यू-ओनली मोड चालू हो गया।' : '🔓 व्यू-ओनली मोड बंद हो गया।',
      appState.settings.viewOnlyMode ? '🔒 View-Only mode chalu ho gaya.' : '🔓 View-Only mode band ho gaya.'
    ),
    'info'
  );
}

function handlePinToggleClick() {
  if (isPinEnabled()) openPinSetupModal('disable');
  else openPinSetupModal('set');
}

function openPinSetupModal(mode = 'auto') {
  const actualMode = mode === 'auto' ? (isPinEnabled() ? 'change' : 'set') : mode;
  document.getElementById('pinSetupActionMode').value = actualMode;
  document.getElementById('inputCurrentPin').value = '';
  document.getElementById('inputNewPin').value = '';
  document.getElementById('inputConfirmPin').value = '';
  document.getElementById('pinSetupError').textContent = '';

  const curWrap = document.getElementById('currentPinFieldWrap');
  const newWrap = document.getElementById('newPinFieldsWrap');
  const titleEl = document.getElementById('pinSetupModalTitle');
  const btnEl = document.getElementById('pinSetupSubmitBtn');

  if (actualMode === 'disable') {
    curWrap.classList.remove('hidden');
    newWrap.classList.add('hidden');
    titleEl.textContent = tr('🔓 PIN बंद करने के लिए पुष्टि करें');
    btnEl.textContent = tr('PIN बंद करें', 'PIN Band Karein');
  } else if (actualMode === 'change' && isPinEnabled()) {
    curWrap.classList.remove('hidden');
    newWrap.classList.remove('hidden');
    titleEl.textContent = tr('🔒 PIN बदलें');
    btnEl.textContent = tr('✅ सेव करें');
  } else {
    curWrap.classList.add('hidden');
    newWrap.classList.remove('hidden');
    titleEl.textContent = tr('🔒 4-अंकीय PIN सेट करें');
    btnEl.textContent = tr('✅ सेव करें');
  }

  document.getElementById('pinSetupModal').classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(document.getElementById('pinSetupModal'));
}

function closePinSetupModal() { document.getElementById('pinSetupModal').classList.add('hidden'); }

function handlePinSetupSubmit(e) {
  e.preventDefault();
  const mode = document.getElementById('pinSetupActionMode').value;
  const cur = document.getElementById('inputCurrentPin').value.trim();
  const p1 = document.getElementById('inputNewPin').value.trim();
  const p2 = document.getElementById('inputConfirmPin').value.trim();
  const err = document.getElementById('pinSetupError');

  if (mode === 'disable') {
    if (cur !== appState.settings.pin.code) {
      err.textContent = tr('मौजूदा PIN ग़लत है।', 'Maujooda PIN galat hai.');
      return;
    }
    appState.settings.pin.enabled = false;
    saveState();
    closePinSetupModal();
    renderPinSettingsUI();
    showToast(tr('PIN लॉक बंद कर दिया गया।', 'PIN lock band kar diya gaya.'), 'info');
    return;
  }

  if (mode === 'change' && isPinEnabled()) {
    if (cur !== appState.settings.pin.code) {
      err.textContent = tr('मौजूदा PIN ग़लत है।', 'Maujooda PIN galat hai.');
      return;
    }
  }

  if (!/^\d{4}$/.test(p1)) { err.textContent = tr('सिर्फ़ 4 अंकों का PIN लिखें।', 'Sirf 4 ankon ka PIN likhein.'); return; }
  if (p1 !== p2) { err.textContent = tr('दोनों PIN एक जैसे नहीं हैं।', 'Dono PIN ek jaise nahi hain.'); return; }
  appState.settings.pin = { enabled: true, code: p1 };
  saveState();
  closePinSetupModal();
  renderPinSettingsUI();
  showToast(tr('PIN लॉक चालू हो गया!', 'PIN lock chalu ho gaya!'), 'success');
}

function lockAppNow() {
  if (!isPinEnabled()) return;
  isAppLocked = true;
  enteredPin = '';
  updatePinDots();
  document.getElementById('pinErrorMsg').textContent = '';
  document.getElementById('lockScreenTitle').textContent = tr(appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल');
  document.getElementById('pinLockScreen').classList.remove('hidden');
}

function updatePinDots() {
  document.querySelectorAll('#pinDotsRow .pin-dot').forEach((dot, idx) => {
    const filled = idx < enteredPin.length;
    dot.classList.toggle('bg-amber-300', filled);
    dot.classList.toggle('bg-transparent', !filled);
  });
}

function pinKeyPress(digit) {
  if (enteredPin.length >= 4) return;
  enteredPin += digit;
  updatePinDots();
  if (enteredPin.length === 4) {
    if (enteredPin === appState.settings.pin.code) {
      isAppLocked = false;
      document.getElementById('pinLockScreen').classList.add('hidden');
      enteredPin = '';
    } else {
      document.getElementById('pinErrorMsg').textContent = tr('ग़लत PIN, दोबारा कोशिश करें।');
      enteredPin = '';
      setTimeout(updatePinDots, 250);
    }
  }
}

function pinBackspace() { enteredPin = enteredPin.slice(0, -1); updatePinDots(); }
function pinClearInput() { enteredPin = ''; updatePinDots(); }

function confirmForgotPinReset() {
  openConfirmDialog(
    tr('PIN रीसेट करें?', 'PIN reset karein?'),
    tr('क्या आप इस मोबाइल का PIN लॉक हटाना चाहते हैं? (आपका सारा रिकॉर्ड सुरक्षित रहेगा।)', 'Kya aap is mobile ka PIN lock hatana chahte hain? (Aapka saara record mehfooz rahega.)'),
    () => {
      appState.settings.pin = { enabled: false, code: '' };
      isAppLocked = false;
      document.getElementById('pinLockScreen').classList.add('hidden');
      saveState();
      renderPinSettingsUI();
      showToast(tr('PIN लॉक हटा दिया गया।', 'PIN lock hata diya gaya.'), 'info');
    },
    'हाँ, रीसेट करें'
  );
}
