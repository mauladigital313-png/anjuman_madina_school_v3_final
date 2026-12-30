'use strict';

let currentLang = localStorage.getItem('anjuman_school_lang') || 'dev';
let _isApplyingLang = false;

const LANG_PAIRS = [
  // Branding & Title
  ['अंजुमन मदीना अरबी स्कूल — हाज़िरी व माहवार रिकॉर्ड', 'Anjuman Madina Arabic School — Haziri wa Maahwaar Record'],
  ['अंजुमन मदीना अरबी स्कूल', 'Anjuman Madina Arabic School'],
  ['अंजुमन स्कूल', 'Anjuman School'],
  ['हाज़िरी व माहवार रिकॉर्ड', 'Haziri wa Maahwaar Record'],
  ['मदीना मोहल्ला', 'Madina Mohalla'],
  ['खोलने के लिए अपना 4-अंकीय PIN दर्ज करें', 'Kholne ke liye apna 4-digit PIN darj karein'],
  ['PIN भूल गए? (रीसेट करें)', 'PIN bhool gaye? (Reset karein)'],
  ['ग़लत PIN, दोबारा कोशिश करें।', 'Galat PIN, dobara koshish karein.'],
  ['बड़ा फ़ॉन्ट (A+ / A-)', 'Bada Font (A+ / A-)'],
  ['भाषा बदलें', 'Bhasha badlein'],
  ['इंस्टॉल', 'Install'],
  ['ऐप लॉक करें', 'App lock karein'],
  ['रिकॉर्ड ताज़ा करें', 'Record taza karein'],
  ['लोड हो रहा है...', 'Load ho raha hai...'],
  ['लाइव सिंक चालू', 'Live Sync Chalu'],
  ['सिंक हो रहा है...', 'Sync ho raha hai...'],
  ['ताज़ा हो रहा है...', 'Taza ho raha hai...'],
  ['सिंक दिक्कत', 'Sync dikkat'],
  ['URL सेट करें', 'URL Set Karein'],
  ['ऑफ़लाइन सेव', 'Offline Save'],
  ['Google Sheet से ताज़ा रिकॉर्ड आ रहा है...', 'Google Sheet se taza record aa raha hai...'],
  ['ताज़ा करें', 'Taza karein'],

  // Classes & Badges
  ['हज़रत अबूबकर', 'Hazrat Abubakar'],
  ['हज़रत उमर', 'Hazrat Umar'],
  ['माँ आयशा', 'Maa Ayesha'],
  ['माँ खदीजा', 'Maa Khadija'],
  ['बच्चियाँ', 'Bacchiyan'],
  ['बच्चे', 'Bacche'],

  // Tabs & Navigation
  ['मास्टर रिपोर्ट', 'Master Report'],
  ['माहवार रिकॉर्ड', 'Maahwaar Record'],
  ['ख़ुलासा', 'Khulasa'],
  ['हाज़िरी', 'Haziri'],
  ['मास्टर', 'Master'],
  ['माहवार', 'Maahwaar'],
  ['सेटिंग्स', 'Settings'],

  // Dashboard
  ['आज की मजमूई हाज़िरी (सभी 4 क्लास)', 'Aaj ki Majmooi Haziri (Sabhi 4 Class)'],
  ['0 हाज़िर / 0 कुल तलबा', '0 Hazir / 0 Kul Talaba'],
  ['कुल तलबा', 'Kul Talaba'],
  ['हाज़िरी लगाएं', 'Haziri Lagayein'],
  ['WhatsApp रिपोर्ट', 'WhatsApp Report'],
  ['रिपोर्ट कॉपी करें', 'Report copy karein'],
  ['गैर हाज़िर', 'Gair Hazir'],
  ['सबक बाकी / कच्चा', 'Sabaq Baqi / Kaccha'],
  ['यूनिफॉर्म कमी', 'Uniform Kami'],
  ['क्लास के हिसाब से मुकम्मल तालिका', 'Class ke Hisab se Mukammal Table'],
  ['क्लिक कर क्लास खोलें', 'Click kar class kholein'],
  ['हर क्लास का अलग ब्यौरा', 'Har Class ka Alag Byaura'],
  ['कुल मीज़ान (Total)', 'Kul Meezan (Total)'],
  ['हाज़िरी लें →', 'Haziri lein →'],
  ['हाज़िरी %', 'Haziri %'],

  // Attendance Tab
  ['सभी बच्चे ख़ुद-ब-ख़ुद हाज़िर हैं — आपको सिर्फ़ गैर हाज़िर / सबक / यूनिफॉर्म पर टैप करना है', 'Sabhi bacche khud-ba-khud hazir hain — aapko sirf gair hazir / sabaq / uniform par tap karna hai'],
  ['आप पुरानी तारीख़ देख रहे हैं — नीचे आज की लाइव लिस्ट है।', 'Aap purani tareekh dekh rahe hain — neeche aaj ki live list hai.'],
  ['आज पर आएं', 'Aaj par aayein'],
  ['रिकॉर्ड देखें', 'Record dekhein'],
  ['क्लास चुनें:', 'Class chunein:'],
  ['सबक/लिबास', 'Sabaq/Libas'],
  ['क्लास हाज़िरी प्रगति', 'Class Haziri Pragati'],
  ['नाम या मोबाइल खोजें...', 'Naam ya mobile khojein...'],
  ['+ नया बच्चा', '+ Naya Baccha'],
  ['आर्काइव सेव', 'Archive Save'],
  ['नया दिन', 'Naya Din'],
  ['सबक / यूनिफॉर्म', 'Sabaq / Uniform'],
  ['मखना नहीं पहना', 'Makhna nahi pehna'],
  ['टोपी नहीं पहनी', 'Topi nahi pehni'],
  ['नहीं पहना', 'Nahi pehna'],
  ['नहीं सुनाया', 'Nahi sunaya'],
  ['कच्चा है', 'Kaccha hai'],
  ['+ 📞 नंबर जोड़ें', '+ 📞 Number jodein'],
  ['WhatsApp पैगाम भेजें', 'WhatsApp paigam bhejein'],
  ['✓ भेजा', '✓ Bheja'],
  ['✓ भेज दिया', '✓ Bhej diya'],
  ['इस क्लास में अभी कोई बच्चा लोड नहीं हुआ है। Google Sheet लिंक करें या "+ नया बच्चा" दबाएं।', 'Is class mein abhi koi baccha load nahi hua hai. Google Sheet link karein ya "+ Naya Baccha" dabayein.'],
  ['इस फ़िल्टर में कोई बच्चा नहीं मिला।', 'Is filter mein koi baccha nahi mila.'],
  ['हाज़िरी:', 'Haziri:'],
  ['सबक:', 'Sabaq:'],
  ['यूनिफॉर्म:', 'Uniform:'],
  ['नया दिन शुरू करें?', 'Naya din shuru karein?'],
  ['हाँ, साफ़ करें', 'Haan, saaf karein'],

  // Master Report Tab
  ['आज की मास्टर रिपोर्ट (WhatsApp पैगाम)', 'Aaj ki Master Report (WhatsApp Paigam)'],
  ['सभी 4 क्लास के गैर हाज़िर, सबक और यूनिफॉर्म वाले बच्चों की लिस्ट', 'Sabhi 4 class ke gair hazir, sabaq aur uniform wale bacchon ki list'],
  ['कुल पैगाम:', 'Kul Paigam:'],
  ['ग्रुप में भेजें', 'Group mein bhejein'],
  ['क्लास खोलें →', 'Class kholein →'],
  ['🎉 माशाअल्लाह! आज किसी भी क्लास में कोई गैर हाज़िर या सबक/यूनिफॉर्म कमी दर्ज नहीं है।', '🎉 MashaAllah! Aaj kisi bhi class mein koi gair hazir ya sabaq/uniform kami darj nahi hai.'],

  // History Tab
  ['माहवार व सालाना रिकॉर्ड', 'Maahwaar wa Salana Record'],
  ['हर महीने की अलग रिपोर्ट और बच्चे के कुल गैर-हाज़िर दिन देखें', 'Har mahine ki alag report aur bacche ke kul gair-hazir din dekhein'],
  ['पूरा साल (सभी माह)', 'Poora Saal (Sabhi Maah)'],
  ['सभी साल', 'Sabhi Saal'],
  ['सभी क्लास', 'Sabhi Class'],
  ['नाम / तारीख़...', 'Naam / tareekh...'],
  ['कुल एंट्री', 'Kul Entry'],
  ['सबक कमी', 'Sabaq Kami'],
  ['बच्चे के हिसाब से रिपोर्ट', 'Bacche ke Hisab se Report'],
  ['तारीख़वार लिस्ट', 'Tareekhwar List'],
  ['इस महीने / फ़िल्टर में कोई रिकॉर्ड नहीं मिला।', 'Is mahine / filter mein koi record nahi mila.'],
  ['बच्चे का नाम', 'Bacche ka Naam'],
  ['माहवार बच्चे की हाज़िरी रिपोर्ट —', 'Maahwaar Bacche ki Haziri Report —'],
  ['रोज़ाना हाज़िरी रिपोर्ट —', 'Rozana Haziri Report —'],
  ['जनवरी (Jan)', 'January (Jan)'], ['फ़रवरी (Feb)', 'February (Feb)'], ['मार्च (Mar)', 'March (Mar)'],
  ['अप्रैल (Apr)', 'April (Apr)'], ['मई (May)', 'May (May)'], ['जून (Jun)', 'June (Jun)'],
  ['जुलाई (Jul)', 'July (Jul)'], ['अगस्त (Aug)', 'August (Aug)'], ['सितंबर (Sep)', 'September (Sep)'],
  ['अक्टूबर (Oct)', 'October (Oct)'], ['नवंबर (Nov)', 'November (Nov)'], ['दिसंबर (Dec)', 'December (Dec)'],

  // Settings Tab
  ['भाषा चुनें (App Language)', 'Bhasha Chunein (App Language)'],
  ['यह सेटिंग सिर्फ़ आपके मोबाइल पर सेव रहती है', 'Yeh setting sirf aapke mobile par save rehti hai'],
  ['देवनागरी (हिंदी)', 'Devanagari (Hindi)'],
  ['मोबाइल ऐप इंस्टॉल करें', 'Mobile App Install Karein'],
  ['Chrome मेनू (⋮) → "Install app" से होम स्क्रीन पर इंस्टॉल करें।', 'Chrome menu (⋮) → "Install app" se home screen par install karein.'],
  ['ऐप इंस्टॉल करें', 'App Install Karein'],
  ['लाइव ऑटो-सिंक (Google Sheets)', 'Live Auto-Sync (Google Sheets)'],
  ['हर हाज़िरी 20 सेकंड में सभी 5-6 उस्ताद / उस्ताज़ा के मोबाइल पर अपडेट होती है', 'Har haziri 20 second mein sabhi 5-6 ustad / ustaza ke mobile par update hoti hai'],
  ['अंतिम सिंक: अभी नहीं', 'Aakhri sync: Abhi nahi'],
  ['अंतिम सिंक:', 'Aakhri sync:'],
  ['बाक़ी सिंक:', 'Baqi sync:'],
  ['API: जाँच बाकी', 'API: Jaanch baqi'],
  ['API: URL बाकी', 'API: URL Baqi'],
  ['अभी रिकॉर्ड ताज़ा करें', 'Abhi Record Taza Karein'],
  ['स्कूल व उस्ताद विवरण', 'School wa Ustad Details'],
  ['आपका नाम (सिर्फ़ आपके फ़ोन पर — हर हाज़िरी पर दर्ज होगा)', 'Aapka Naam (Sirf aapke phone par — har haziri par darj hoga)'],
  ['अपना नाम लिखें', 'Apna naam likhein'],
  ['अंजुमन / स्कूल का नाम', 'Anjuman / School ka Naam'],
  ['पता / इलाक़ा', 'Pata / Ilaqa'],
  ['सेटिंग्स सेव करें', 'Settings Save Karein'],
  ['सुरक्षा: PIN लॉक व व्यू-ओनली मोड', 'Suraksha: PIN Lock wa View-Only Mode'],
  ['यह सुरक्षा सिर्फ़ आपके मोबाइल पर लागू होती है', 'Yeh suraksha sirf aapke mobile par lagu hoti hai'],
  ['बंद (OFF)', 'Band (OFF)'],
  ['चालू (ON)', 'Chalu (ON)'],
  ['4-अंकीय PIN लॉक', '4-digit PIN Lock'],
  ['अभी PIN सेट नहीं है', 'Abhi PIN set nahi hai'],
  ['ऐप 4-अंकीय PIN से सुरक्षित है', 'App 4-digit PIN se surakshit hai'],
  ['व्यू-ओनली मोड', 'View-Only Mode'],
  ['बंद: उस्ताद / उस्ताज़ा हाज़िरी लगा सकते हैं', 'Band: Ustad / Ustaza haziri laga sakte hain'],
  ['चालू: अभी कोई हाज़िरी बदली या डिलीट नहीं हो सकती', 'Chalu: Abhi koi haziri badli ya delete nahi ho sakti'],
  ['PIN सेट करें', 'PIN Set Karein'],
  ['PIN बदलें', 'PIN Badlein'],
  ['अभी लॉक करें', 'Abhi Lock Karein'],
  ['हटाए गए बच्चे (7 दिन बैकअप)', 'Hataye gaye Bacche (7 Din Backup)'],
  ['अभी कोई हटाया गया बच्चा नहीं है।', 'Abhi koi hataya gaya baccha nahi hai.'],
  ['हटाया गया:', 'Hataya gaya:'],
  ['वापस लाएं', 'Wapas Layein'],
  ['CSV व JSON बैकअप', 'CSV wa JSON Backup'],
  ['आज की हाज़िरी CSV', 'Aaj ki Haziri CSV'],
  ['माहवार रिकॉर्ड CSV', 'Maahwaar Record CSV'],
  ['JSON बैकअप', 'JSON Backup'],
  ['रीस्टोर (.json)', 'Restore (.json)'],
  ['एडवांस एडमिन सिंक टूल्स (सिर्फ़ मुख्य ज़िम्मेदार हेतु)', 'Advance Admin Sync Tools (Sirf Mukhya Zimmedar Hetu)'],
  ['खोलें / बंद करें ▾', 'Kholein / Band karein ▾'],
  ['URL सेव करें', 'URL Save Karein'],
  ['बाक़ी Queue भेजें', 'Baqi Queue Bhejein'],
  ['पूरा डेटा Sheet में भेजें', 'Poora Data Sheet mein Bhejein'],
  ['JSON टेक्स्ट रीस्टोर', 'JSON Text Restore'],
  ['नोट: 5-6 उस्ताद / उस्ताज़ा के मोबाइल पर एक जैसा डेटा दिखाने के लिए अपना Google Apps Script URL', 'Note: 5-6 ustad / ustaza ke mobile par ek jaisa data dikhane ke liye apna Google Apps Script URL'],
  ['की', 'ki'],
  ['लाइन में पेस्ट करके GitHub पर अपलोड करें।', 'line mein paste karke GitHub par upload karein.'],

  // Modals & Reports
  ['रिपोर्ट प्रीव्यू', 'Report Preview'],
  ['APK में अगर PDF प्रिंट न खुले, तो "PNG इमेज" या "शेयर" बटन इस्तेमाल करें।', 'APK mein agar PDF print na khule, to "PNG Image" ya "Share" button istemal karein.'],
  ['प्रिंट / PDF', 'Print / PDF'],
  ['PNG इमेज', 'PNG Image'],
  ['रिपोर्ट इमेज तैयार है', 'Report Image Taiyaar Hai'],
  ['इमेज को दबाकर रखें (Save) या नीचे से शेयर करें:', 'Image ko dabakar rakhein (Save) ya neeche se share karein:'],
  ['डेटा एक्सपोर्ट (कॉपी / शेयर)', 'Data Export (Copy / Share)'],
  ['अगर APK में फ़ाइल डाउनलोड न हो तो नीचे से कॉपी या शेयर करें:', 'Agar APK mein file download na ho to neeche se copy ya share karein:'],
  ['JSON बैकअप पेस्ट करें', 'JSON Backup Paste Karein'],
  ['अगर APK में फ़ाइल चुनने का ऑप्शन न खुले तो JSON टेक्स्ट यहाँ पेस्ट करें:', 'Agar APK mein file chunne ka option na khule to JSON text yahan paste karein:'],
  ['पूरा कॉपी करें', 'Poora Copy Karein'],
  ['शेयर करें', 'Share Karein'],
  ['रीस्टोर करें', 'Restore Karein'],
  ['बंद करें', 'Band Karein'],
  ['डाउनलोड', 'Download'],
  ['मोबाइल नंबर जोड़ें', 'Mobile Number Jodein'],
  ['10 अंकों का मोबाइल नंबर', '10 ankon ka mobile number'],
  ['नया बच्चा जोड़ें', 'Naya Baccha Jodein'],
  ['बच्चे / बच्ची का पूरा नाम *', 'Bacche / Bacchi ka Poora Naam *'],
  ['पूरा नाम लिखें', 'Poora naam likhein'],
  ['वालिद का मोबाइल नंबर', 'Walid ka Mobile Number'],
  ['10 अंक', '10 ank'],
  ['बच्चे की जानकारी बदलें', 'Bacche ki Jankari Badlein'],
  ['पूरा नाम *', 'Poora Naam *'],
  ['मोबाइल नंबर', 'Mobile Number'],
  ['4-अंकीय PIN सेट करें', '4-digit PIN Set Karein'],
  ['PIN बंद करने के लिए पुष्टि करें', 'PIN band karne ke liye pushti karein'],
  ['मौजूदा 4-अंकीय PIN *', 'Maujooda 4-digit PIN *'],
  ['नया 4-अंकीय PIN *', 'Naya 4-digit PIN *'],
  ['नया PIN दोबारा दर्ज करें *', 'Naya PIN dobara darj karein *'],
  ['दस्तख़त ज़िम्मेदार:', 'Dastkhat Zimmedar:'],
  ['पुष्टि करें', 'Pushti karein'],
  ['हाँ, पक्का करें', 'Haan, pakka karein'],
  ['हाँ, हटाएं', 'Haan, hatayein'],
  ['हाँ, रीस्टोर करें', 'Haan, restore karein'],
  ['हाँ, रीसेट करें', 'Haan, reset karein'],
  ['सेव करें', 'Save karein'],
  ['रद्द करें', 'Radd karein'],
  ['हटाएं', 'Hatayein'],
  ['जोड़ें', 'Jodein'],
  ['कॉपी', 'Copy'],
  ['शेयर', 'Share'],
  ['एडिट', 'Edit'],
  ['क्लास', 'Class'],
  ['हाज़िर', 'Hazir'],
  ['यूनिफॉर्म', 'Uniform'],
  ['सबक', 'Sabaq'],
  ['कॉल', 'Call'],
  ['कुल', 'Kul'],
  ['दिन', 'din'],
  ['आज', 'Aaj'],
  ['सभी', 'Sabhi'],
  ['साफ़', 'Saaf'],
  ['नहीं', 'Nahi'],
  ['हाँ', 'Haan']
];

const _COMPILED_LANG = LANG_PAIRS
  .slice()
  .sort((a, b) => b[0].length - a[0].length)
  .map(([dev, rom]) => {
    const isShortDev = dev.length <= 4 && /[\u0900-\u097F]/.test(dev) && !dev.includes(' ');
    if (isShortDev) {
      const esc = dev.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return { isRegex: true, re: new RegExp(`(?<![\\u0900-\\u097F])${esc}(?![\\u0900-\\u097F])`, 'g'), rom };
    }
    return { isRegex: false, dev, rom };
  });

function translateTextStr(raw) {
  if (!raw || typeof raw !== 'string') return raw;
  if (currentLang !== 'rom') return raw;
  if (!/[\u0900-\u097F]/.test(raw)) return raw;
  let txt = raw;
  for (let i = 0; i < _COMPILED_LANG.length; i++) {
    const rule = _COMPILED_LANG[i];
    if (rule.isRegex) txt = txt.replace(rule.re, rule.rom);
    else if (txt.indexOf(rule.dev) !== -1) txt = txt.split(rule.dev).join(rule.rom);
  }
  return txt;
}

function tr(devText, romOverride) {
  if (currentLang === 'rom') return romOverride !== undefined ? romOverride : translateTextStr(devText);
  return devText;
}

function updateLangButtonsUI() {
  const topBtn = document.getElementById('langToggleBtn');
  if (topBtn) topBtn.textContent = currentLang === 'dev' ? '🌐 Roman Urdu' : '🌐 देवनागरी';
  const bDev = document.getElementById('langBtnDev');
  const bRom = document.getElementById('langBtnRom');
  if (bDev) bDev.className = `px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${currentLang === 'dev' ? 'bg-sky-900 text-white shadow-sm' : 'text-sky-950'}`;
  if (bRom) bRom.className = `px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${currentLang === 'rom' ? 'bg-sky-900 text-white shadow-sm' : 'text-sky-950'}`;
}

function setAppLanguage(lang) {
  if (lang !== 'dev' && lang !== 'rom') return;
  currentLang = lang;
  localStorage.setItem('anjuman_school_lang', currentLang);
  document.documentElement.lang = lang === 'rom' ? 'en' : 'hi';
  updateLangButtonsUI();

  const hijriEl = document.getElementById('headerHijriDate');
  if (hijriEl && typeof getHijriDateDisplay === 'function') {
    const h = getHijriDateDisplay();
    hijriEl.textContent = h ? `🌙 ${h}` : getTodayDDMMYYYY();
  }
  if (activeTab === 'dashboard' && typeof renderDashboard === 'function') renderDashboard();
  if (activeTab === 'attendance' && typeof renderClassPills === 'function') { renderClassPills(); renderAttendanceList(); }
  if (activeTab === 'master' && typeof renderMasterReport === 'function') renderMasterReport();
  if (activeTab === 'history' && typeof renderHistoryList === 'function') renderHistoryList();
  if (activeTab === 'sync' && typeof renderSyncTab === 'function') renderSyncTab();
  applyLanguage(document.body);
  showToast(currentLang === 'rom' ? 'Roman Urdu chalu ho gayi!' : 'देवनागरी (हिंदी) चालू हो गई!', 'info');
}

function toggleAppLanguage() {
  setAppLanguage(currentLang === 'dev' ? 'rom' : 'dev');
}

function applyLanguage(root) {
  if (_isApplyingLang) return;
  _isApplyingLang = true;
  try {
    const target = root || document.body;
    if (!target) return;
    updateLangButtonsUI();

    if (document.title) {
      if (!document._origTitle) document._origTitle = document.title;
      document.title = currentLang === 'rom' ? translateTextStr(document._origTitle) : document._origTitle;
    }

    target.querySelectorAll('[placeholder], [title]').forEach((el) => {
      if (el.hasAttribute('placeholder')) {
        if (!el.dataset.origPh) el.dataset.origPh = el.getAttribute('placeholder');
        const nextPh = currentLang === 'rom' ? translateTextStr(el.dataset.origPh) : el.dataset.origPh;
        if (el.getAttribute('placeholder') !== nextPh) el.setAttribute('placeholder', nextPh);
      }
      if (el.hasAttribute('title')) {
        if (!el.dataset.origTitle) el.dataset.origTitle = el.getAttribute('title');
        const nextT = currentLang === 'rom' ? translateTextStr(el.dataset.origTitle) : el.dataset.origTitle;
        if (el.getAttribute('title') !== nextT) el.setAttribute('title', nextT);
      }
    });

    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT, null, false);
    let node;
    const hasDevRegex = /[\u0900-\u097F]/;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'TEXTAREA') continue;
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      if (hasDevRegex.test(node.nodeValue)) node._origDev = node.nodeValue;
      if (!node._origDev) continue;
      const wanted = currentLang === 'rom' ? translateTextStr(node._origDev) : node._origDev;
      if (node.nodeValue !== wanted) node.nodeValue = wanted;
    }
  } finally {
    _isApplyingLang = false;
  }
}
