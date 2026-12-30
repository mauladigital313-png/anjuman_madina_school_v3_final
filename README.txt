=================================================================
ANJUMAN MADINA ARABIC SCHOOL — FINAL v3 (Multi-Ustad Live Sync + APK Ready)
=================================================================

1. GOOGLE APPS SCRIPT (`google-script/Code.gs` — API v3-Atomic) UPDATE KAREIN:
   - Apni 'anjuman madina arabic school' Google Sheet kholein
   - Extensions -> Apps Script kholein
   - Purana code hata kar `google-script/Code.gs` ka naya code paste kar Save karein
   - Deploy:
     * Pehli baar: Deploy -> New deployment -> Web app
       (Execute as: Me | Who has access: Anyone) -> Deploy -> URL copy karein
     * Purana deployment update (URL wahi rakhne ke liye):
       Deploy -> Manage deployments -> Pencil (Edit) -> Version: "New version" -> Deploy

2. WEB APP URL LAGANE KE 2 AASAAN TAREEQE:
   - Option A (Sabse best — 5-6 ustad/ustaza ke liye):
     `js/config.js` kholein aur Line 6 par apna Web App URL paste karke save karein:
     const DEFAULT_SHARED_SHEET_URL = 'https://script.google.com/macros/s/.../exec';
     Isse kisi ustad/ustaza ko apne phone par URL dalna nahi padega!
   - Option B (App ke andar se testing/override):
     Settings -> "Advance Admin Sync Tools" -> Google Apps Script Web App URL mein paste kar Save karein.

3. GITHUB PAGES / CLOUDFLARE PAGES PAR UPLOAD:
   - Is ZIP ko Extract karein aur saari files/folders (`index.html`, `js/`, `css/`,
     `icons/`, `images/`, `manifest.json`, `sw.js`) seedhe repo ke root level par upload karein
     (extra subfolder ke andar band na karein!).
   - GitHub Pages: Settings -> Pages -> Branch: main -> Folder: / (root) -> Save.
   - Upload ke 1-2 minute baad `Ctrl+Shift+R` (ya Incognito tab) mein check karein.

4. IS FINAL v3 MEIN KYA-KYA THEEK AUR NAYA KIYA GAYA:
   - Multi-Ustad Atomic Sync (`LockService` + `batchSync` + offline queue + API v3):
     5-6 log ek saath haziri lagayein to ab ek-dusre ka data NAHI mitega!
   - Persistent Student ID (Col I) + Marked-By Ustad Naam (Col J):
     Row upar-niche hone par bhi galat bachcha overwrite nahi hota; Col B/F/G formulas safe rehte hain!
   - Explicit IST (`Asia/Kolkata`) timezone: raat 12:00 AM IST par auto-rollover!
   - Shared 7-Day Trash (`Trash` tab) + Delete ab Google Sheet se bhi sync hota hai!
   - Crystal-Clear Masjid-e-Nabawi photos preserved + dark Total row white-shadow blur bug fixed!
   - Hijri date Android Chrome bug ("July 21, 1448 BC") permanently fixed (`formatToParts`).
   - Mukammal Roman Urdu ↔ Devanagari toggle (100% UI strings, classes, status, modals,
     WhatsApp messages, Hijri date, and reports!).
   - Hardened PIN lock (disable/change karne se pehle purana PIN zaroori) + device-local security
     (ek ustad ka PIN / View-Only / Naam dusre ustad ka phone nahi badalta).
   - Past-date safety banner on Attendance tab + "Archive first?" option on Naya Din reset!
   - Master Report combined Copy & WhatsApp Group share button!
   - Print / PDF / Real Offline Canvas PNG Preview modal for Daily & Monthly reports!
   - Monthly History CSV export + WhatsApp monthly summary share!
   - Full Android WebView / Website 2 APK Builder support (`js/apk-bridge.js`, Back button guard,
     safe WA/Tel links, PNG/CSV/JSON share/copy fallback, Paste-JSON restore).
   - Safe Service Worker caching (`v8` — `Promise.allSettled`).
   - Original `icons/` aur `images/` (Masjid-e-Nabawi portrait + wide) pehle se shamil hain!
