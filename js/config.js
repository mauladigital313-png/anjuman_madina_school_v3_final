'use strict';

// =========================================================================
// YAHAN APNA 'anjuman madina arabic school' GOOGLE APPS SCRIPT WEB APP URL
// EK BAAR PASTE KAREIN (Isse 5-6 ustad / ustaza ko ek hi live data milega):
// =========================================================================
const DEFAULT_SHARED_SHEET_URL = 'https://script.google.com/macros/s/AKfycbxAAM2IzRdhqN4b-CLGvfH1uaoLNsvsoYRvWUUBsg3zwhJyIUc-DRLHG3XRAOYjiCM/exec';

const STORAGE_KEY = 'anjuman_madina_v3_state';
const QUEUE_STORAGE_KEY = 'anjuman_madina_v3_queue';
const DEVICE_PREFS_KEY = 'anjuman_madina_v3_device_prefs';

const CLASSES = [
  { key: 'ma_ayesha',   label: 'माँ आयशा',     gender: 'girl', badge: 'बच्चियाँ', accent: '#E11D48', uniformOpts: ['', 'नहीं पहना', 'मखना नहीं पहना'] },
  { key: 'ma_khadija',  label: 'माँ खदीजा',    gender: 'girl', badge: 'बच्चियाँ', accent: '#7C3AED', uniformOpts: ['', 'नहीं पहना', 'मखना नहीं पहना'] },
  { key: 'hz_abubakar', label: 'हज़रत अबूबकर', gender: 'boy',  badge: 'बच्चे',    accent: '#0284C7', uniformOpts: ['', 'नहीं पहना', 'टोपी नहीं पहनी'] },
  { key: 'hz_umar',     label: 'हज़रत उमर',    gender: 'boy',  badge: 'बच्चे',    accent: '#EA580C', uniformOpts: ['', 'नहीं पहना', 'टोपी नहीं पहनी'] }
];

const MONTHS_LIST = [
  { num: 'all', label: 'पूरा साल (सभी माह)' },
  { num: '01', label: 'जनवरी (Jan)' },
  { num: '02', label: 'फ़रवरी (Feb)' },
  { num: '03', label: 'मार्च (Mar)' },
  { num: '04', label: 'अप्रैल (Apr)' },
  { num: '05', label: 'मई (May)' },
  { num: '06', label: 'जून (Jun)' },
  { num: '07', label: 'जुलाई (Jul)' },
  { num: '08', label: 'अगस्त (Aug)' },
  { num: '09', label: 'सितंबर (Sep)' },
  { num: '10', label: 'अक्टूबर (Oct)' },
  { num: '11', label: 'नवंबर (Nov)' },
  { num: '12', label: 'दिसंबर (Dec)' }
];

function makeUniqueId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function getDefaultSettings() {
  return {
    schoolName: 'अंजुमन मदीना अरबी स्कूल',
    schoolAddress: 'मदीना मोहल्ला',
    teacherName: '',
    viewOnlyMode: false,
    appsScriptUrl: DEFAULT_SHARED_SHEET_URL,
    useCustomSyncUrl: false,
    lastSynced: '',
    pin: { enabled: false, code: '' }
  };
}

function buildDefaultState() {
  const classes = {};
  CLASSES.forEach((c) => { classes[c.key] = []; });
  return { lastActiveDate: '', classes, history: [], sentToday: {}, trash: [], settings: getDefaultSettings() };
}

let appState = buildDefaultState();
let activeTab = 'dashboard';
let activeClassKey = 'ma_ayesha';
let attFilter = 'all';
let histViewMode = 'summary';
let isAppLocked = false;
let pendingConfirmAction = null;
