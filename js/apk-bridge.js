'use strict';

// =========================================================================
// ANJUMAN MADINA SCHOOL — ANDROID WEBVIEW / WEBSITE 2 APK BUILDER BRIDGE
// Also includes Real Offline Canvas PNG Report Generator!
// =========================================================================

const MANAGED_MODAL_IDS = [
  'confirmDialogModal',
  'pngSaveModal',
  'textExportModal',
  'pasteJsonModal',
  'printPreviewModal',
  'pinSetupModal',
  'phoneInputModal',
  'editStudentModal',
  'addStudentModal'
];

let _apkBridgeInitialized = false;
let _lastPngDataUrl = '';
let _lastPngFilename = 'Anjuman_Report.png';
let _lastPngCaption = '';
let _lastExportText = '';
let _lastExportFilename = 'Anjuman_Export.txt';
let _lastExportMime = 'text/plain;charset=utf-8';
let _modalGuardActive = false;

let currentPrintReport = {
  type: 'daily',
  waText: '',
  pngTitle: '',
  pngSubtitle: '',
  pngHeaders: [],
  pngRows: [],
  pngFooter: ''
};

function isInWebView() {
  try {
    if (window.Website2APK || window.AndroidInterface || window.Android) return true;
    const ua = navigator.userAgent || '';
    if (/;\s*wv\)/i.test(ua)) return true;
    if (/\bAndroid\b/i.test(ua) && /\bVersion\/\d/i.test(ua) && /AppleWebKit/i.test(ua)) return true;
    if (window.location.protocol === 'file:' || window.location.protocol === 'content:') return true;
  } catch (e) {}
  return false;
}

function canNativeShareText() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

function canNativeShareFiles(file) {
  try {
    return typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] });
  } catch (e) {
    return false;
  }
}

function triggerAnchorClick(href, downloadName, targetBlank = false) {
  const a = document.createElement('a');
  a.href = href;
  if (downloadName) a.download = downloadName;
  if (targetBlank) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  a.style.position = 'fixed';
  a.style.left = '-9999px';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { try { document.body.removeChild(a); } catch (e) {} }, 150);
}

function openExternalLink(url) {
  if (!url) return;
  try {
    if (window.Website2APK && typeof window.Website2APK.openExternal === 'function') {
      window.Website2APK.openExternal(url);
      return;
    }
    if (url.startsWith('tel:') || url.startsWith('mailto:')) {
      window.location.href = url;
      return;
    }
    if (isInWebView()) {
      triggerAnchorClick(url, '', true);
      return;
    }
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) triggerAnchorClick(url, '', true);
  } catch (e) {
    try { triggerAnchorClick(url, '', true); } catch (e2) {}
  }
}

function openWhatsAppUrl(phone, text) {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  const prefix = cleanPhone.length === 10 ? `91${cleanPhone}` : (cleanPhone.length > 10 ? cleanPhone : '');
  const waUrl = `https://wa.me/${prefix}?text=${encodeURIComponent(text || '')}`;
  openExternalLink(waUrl);
}

async function shareTextNative(title, text) {
  if (canNativeShareText()) {
    try {
      await navigator.share({ title: title || 'Anjuman Haziri', text: text || '' });
      return true;
    } catch (e) {
      if (e && e.name === 'AbortError') return true;
    }
  }
  copyTextToClipboard(text || '', tr('मैसेज कॉपी हो गया — WhatsApp पर पेस्ट करें!', 'Message copy ho gaya — WhatsApp par paste karein!'));
  return false;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  const mimeMatch = (parts[0] || '').match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bin = atob(parts[1] || '');
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

async function smartDownloadBlob(blob, filename, mimeType, rawTextFallback = '') {
  const wv = isInWebView();
  if (wv && typeof File === 'function') {
    try {
      const file = new File([blob], filename, { type: mimeType || blob.type || 'application/octet-stream' });
      if (canNativeShareFiles(file)) {
        await navigator.share({ files: [file], title: filename });
        return { method: 'share' };
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return { method: 'cancelled' };
    }
  }
  if (wv) {
    try {
      const dataUrl = await blobToDataUrl(blob);
      triggerAnchorClick(dataUrl, filename, false);
      if (rawTextFallback) openTextExportModal(filename, rawTextFallback, mimeType);
      return { method: 'dataurl' };
    } catch (e) {
      if (rawTextFallback) { openTextExportModal(filename, rawTextFallback, mimeType); return { method: 'modal' }; }
    }
  }
  try {
    const url = URL.createObjectURL(blob);
    triggerAnchorClick(url, filename, false);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return { method: 'blob' };
  } catch (e) {
    if (rawTextFallback) openTextExportModal(filename, rawTextFallback, mimeType);
    return { method: 'fallback' };
  }
}

function smartDownloadText(content, filename, mimeType) {
  smartDownloadBlob(new Blob([content], { type: mimeType }), filename, mimeType, content);
}

// ==================== PRINT / PDF / PNG PREVIEW MODAL ====================
function closePrintPreviewModal() {
  document.getElementById('printPreviewModal')?.classList.add('hidden');
}

function triggerDocumentPrint() {
  try {
    if (window.Website2APK && typeof window.Website2APK.printPage === 'function') {
      window.Website2APK.printPage();
      return;
    }
  } catch (e) {}
  if (isInWebView()) {
    try { window.print(); } catch (e) {}
    showToast(tr('APK में PDF न खुले तो "PNG इमेज" बटन से रिपोर्ट सेव या शेयर करें।', 'APK mein PDF na khule to "PNG Image" button se report save ya share karein.'), 'info');
    return;
  }
  window.print();
}

function shareCurrentPrintDocWhatsApp() {
  openWhatsAppUrl('', currentPrintReport.waText || '');
}

function copyCurrentPrintDocText() {
  copyTextToClipboard(currentPrintReport.waText || '', tr('रिपोर्ट कॉपी हो गई!', 'Report copy ho gayi!'));
}

function shareCurrentPrintDocNative() {
  shareTextNative(currentPrintReport.pngTitle || 'Anjuman Haziri', currentPrintReport.waText || '');
}

// Offline Canvas Table Report PNG Generator (Zero external CDN needed!)
function downloadReportPNG() {
  try {
    const headers = currentPrintReport.pngHeaders || [];
    const rows = currentPrintReport.pngRows || [];
    if (rows.length === 0 || headers.length === 0) { window.print(); return; }

    const colWeights = headers.map((h, i) => (i === 0 ? 2.4 : (i === 1 && currentPrintReport.type === 'monthly' ? 1.5 : 0.95)));
    const totalWeight = colWeights.reduce((a, b) => a + b, 0);
    const W = 1000;
    const padX = 44;
    const tableW = W - padX * 2;
    const colWidths = colWeights.map((w) => (w / totalWeight) * tableW);

    const headerH = 160;
    const tHeadH = 50;
    const rowH = 44;
    const footerH = 90;
    const H = headerH + tHeadH + rows.length * rowH + footerH + 30;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#0B3B5B';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 30, W - 60, H - 60);

    ctx.fillStyle = '#0B3B5B';
    ctx.fillRect(36, 36, W - 72, 114);

    const fontFam = '"Noto Sans Devanagari", "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCD34D';
    ctx.font = `800 34px ${fontFam}`;
    ctx.fillText(currentPrintReport.pngTitle || 'Anjuman Madina Arabic School', W / 2, 86);
    ctx.fillStyle = '#E0F2FE';
    ctx.font = `600 18px ${fontFam}`;
    ctx.fillText(currentPrintReport.pngSubtitle || '', W / 2, 124);

    // Table header
    let y = headerH + 10;
    ctx.fillStyle = '#0C4A6E';
    ctx.fillRect(padX, y, tableW, tHeadH);
    ctx.font = `700 18px ${fontFam}`;
    ctx.fillStyle = '#FFFFFF';
    let x = padX;
    headers.forEach((h, i) => {
      ctx.textAlign = i === 0 ? 'left' : 'center';
      ctx.fillText(String(h), i === 0 ? x + 12 : x + colWidths[i] / 2, y + 32);
      x += colWidths[i];
    });
    y += tHeadH;

    // Rows
    rows.forEach((rowObj, idx) => {
      const cells = Array.isArray(rowObj) ? rowObj : rowObj.cells;
      const isTotal = !Array.isArray(rowObj) && rowObj.isTotal;
      if (isTotal) {
        ctx.fillStyle = '#0B3B5B';
        ctx.fillRect(padX, y, tableW, rowH);
      } else if (idx % 2 === 1) {
        ctx.fillStyle = '#F0F9FF';
        ctx.fillRect(padX, y, tableW, rowH);
      }
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.strokeRect(padX, y, tableW, rowH);

      x = padX;
      cells.forEach((val, ci) => {
        ctx.font = (isTotal || ci === 0) ? `700 17px ${fontFam}` : `600 17px ${fontFam}`;
        ctx.fillStyle = isTotal ? (ci === 0 ? '#FFFFFF' : '#FCD34D') : '#0F172A';
        ctx.textAlign = ci === 0 ? 'left' : 'center';
        ctx.fillText(String(val).slice(0, 28), ci === 0 ? x + 12 : x + colWidths[ci] / 2, y + 28);
        x += colWidths[ci];
      });
      y += rowH;
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = `600 17px ${fontFam}`;
    ctx.fillText(currentPrintReport.pngFooter || '', W / 2, y + 48);

    const fname = `Anjuman_${currentPrintReport.type}_${getTodayISO()}.png`;
    const dataUrl = canvas.toDataURL('image/png');
    _lastPngDataUrl = dataUrl;
    _lastPngFilename = fname;
    _lastPngCaption = currentPrintReport.waText || '';

    if (isInWebView()) {
      openPngSaveModal(dataUrl, fname, _lastPngCaption);
      return;
    }

    canvas.toBlob(async (blob) => {
      if (!blob) { openPngSaveModal(dataUrl, fname, _lastPngCaption); return; }
      const res = await smartDownloadBlob(blob, fname, 'image/png');
      if (res && res.method !== 'cancelled') showToast(tr('रिपोर्ट PNG डाउनलोड हो गई!', 'Report PNG download ho gayi!'), 'success');
    }, 'image/png');
  } catch (err) {
    showToast(tr('PNG बनाने में दिक्कत — प्रिंट/PDF खुल रहा है।', 'PNG mein dikkat — Print/PDF khul raha hai.'), 'info');
    window.print();
  }
}

function openPngSaveModal(dataUrl, filename, caption = '') {
  const modal = document.getElementById('pngSaveModal');
  const img = document.getElementById('pngSavePreviewImg');
  const nameEl = document.getElementById('pngSaveFilename');
  if (!modal || !img) return;
  _lastPngDataUrl = dataUrl;
  _lastPngFilename = filename;
  _lastPngCaption = caption || '';
  img.src = dataUrl;
  if (nameEl) nameEl.textContent = filename;
  modal.classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(modal);
}

function closePngSaveModal() { document.getElementById('pngSaveModal')?.classList.add('hidden'); }

function downloadLastPngDirect() {
  if (!_lastPngDataUrl) return;
  triggerAnchorClick(_lastPngDataUrl, _lastPngFilename, false);
  showToast(tr('अगर डाउनलोड न हो तो इमेज को दबाकर Save करें या शेयर दबाएं।', 'Agar download na ho to image ko dabakar Save karein ya Share dabayein.'), 'info');
}

async function shareLastPngNative() {
  if (!_lastPngDataUrl) return;
  try {
    const blob = dataUrlToBlob(_lastPngDataUrl);
    if (typeof File === 'function') {
      const file = new File([blob], _lastPngFilename, { type: 'image/png' });
      if (canNativeShareFiles(file)) {
        await navigator.share({ files: [file], title: _lastPngFilename, text: _lastPngCaption });
        return;
      }
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  showToast(tr('इमेज को उंगली से दबाकर रखें (Save image) या स्क्रीनशॉट लें।', 'Image ko ungli se dabakar rakhein (Save image) ya screenshot lein.'), 'info');
}

function openTextExportModal(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const modal = document.getElementById('textExportModal');
  const ta = document.getElementById('textExportArea');
  const fnEl = document.getElementById('textExportFilename');
  if (!modal || !ta) return;
  _lastExportText = String(content || '');
  _lastExportFilename = filename || 'export.txt';
  _lastExportMime = mimeType;
  if (fnEl) fnEl.textContent = _lastExportFilename;
  ta.value = _lastExportText;
  modal.classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(modal);
}

function closeTextExportModal() { document.getElementById('textExportModal')?.classList.add('hidden'); }
function copyTextExportContent() { copyTextToClipboard(_lastExportText, tr('पूरा डेटा कॉपी हो गया!', 'Poora data copy ho gaya!')); }

async function shareTextExportContent() {
  try {
    const blob = new Blob([_lastExportText], { type: _lastExportMime });
    if (typeof File === 'function') {
      const file = new File([blob], _lastExportFilename, { type: _lastExportMime });
      if (canNativeShareFiles(file)) {
        await navigator.share({ files: [file], title: _lastExportFilename });
        return;
      }
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  await shareTextNative(_lastExportFilename, _lastExportText);
}

function openPasteJsonModal() {
  if (!checkEditAllowed('रीस्टोर')) return;
  const modal = document.getElementById('pasteJsonModal');
  const ta = document.getElementById('pasteJsonTextarea');
  if (!modal || !ta) return;
  ta.value = '';
  modal.classList.remove('hidden');
  if (typeof applyLanguage === 'function') applyLanguage(modal);
  setTimeout(() => ta.focus(), 120);
}

function closePasteJsonModal() { document.getElementById('pasteJsonModal')?.classList.add('hidden'); }

function applyPastedJsonBackup() {
  const ta = document.getElementById('pasteJsonTextarea');
  const raw = String(ta ? ta.value : '').trim();
  if (!raw) { showToast(tr('कृपया बैकअप JSON टेक्स्ट पेस्ट करें।', 'Kripya backup JSON text paste karein.'), 'error'); return; }
  closePasteJsonModal();
  if (typeof applyParsedBackupJSON === 'function') applyParsedBackupJSON(raw);
}

function getTopVisibleManagedModalId() {
  for (let i = 0; i < MANAGED_MODAL_IDS.length; i++) {
    const el = document.getElementById(MANAGED_MODAL_IDS[i]);
    if (el && !el.classList.contains('hidden')) return MANAGED_MODAL_IDS[i];
  }
  return null;
}

function closeModalById(id) {
  const map = {
    confirmDialogModal: () => typeof closeConfirmDialog === 'function' && closeConfirmDialog(),
    pngSaveModal: closePngSaveModal,
    textExportModal: closeTextExportModal,
    pasteJsonModal: closePasteJsonModal,
    printPreviewModal: closePrintPreviewModal,
    pinSetupModal: () => typeof closePinSetupModal === 'function' && closePinSetupModal(),
    phoneInputModal: () => typeof closePhoneInputModal === 'function' && closePhoneInputModal(),
    editStudentModal: () => typeof closeEditStudentModal === 'function' && closeEditStudentModal(),
    addStudentModal: () => typeof closeAddStudentModal === 'function' && closeAddStudentModal()
  };
  if (map[id]) map[id]();
  else document.getElementById(id)?.classList.add('hidden');
}

function pushBackGuardIfNeeded() {
  if (_modalGuardActive) return;
  try { window.history.pushState({ anjGuard: true }, ''); _modalGuardActive = true; } catch (e) {}
}

function initApkBridge() {
  if (_apkBridgeInitialized) return;
  _apkBridgeInitialized = true;

  if (isInWebView()) {
    document.documentElement.classList.add('is-webview-apk');
    document.getElementById('apkPrintHint')?.classList.remove('hidden');
  }
  if (canNativeShareText()) {
    const sb = document.getElementById('btnShareReportNative');
    if (sb) { sb.classList.remove('hidden'); sb.classList.add('inline-flex'); }
  }

  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href^="tel:"]') : null;
    if (a && isInWebView()) {
      e.preventDefault();
      openExternalLink(a.getAttribute('href'));
    }
  });

  if (typeof MutationObserver === 'function') {
    const mo = new MutationObserver(() => {
      if (getTopVisibleManagedModalId()) pushBackGuardIfNeeded();
    });
    MANAGED_MODAL_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) mo.observe(el, { attributes: true, attributeFilter: ['class'] });
    });
  }

  window.addEventListener('popstate', () => {
    _modalGuardActive = false;
    if (isAppLocked) { pushBackGuardIfNeeded(); return; }
    const topModal = getTopVisibleManagedModalId();
    if (topModal) {
      closeModalById(topModal);
      if (getTopVisibleManagedModalId() || activeTab !== 'dashboard') pushBackGuardIfNeeded();
      return;
    }
    if (activeTab !== 'dashboard' && typeof switchTab === 'function') {
      switchTab('dashboard');
      pushBackGuardIfNeeded();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || isAppLocked) return;
    const topModal = getTopVisibleManagedModalId();
    if (topModal) { e.preventDefault(); closeModalById(topModal); }
  });
}
