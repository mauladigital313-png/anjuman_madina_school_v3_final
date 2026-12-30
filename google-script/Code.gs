// =========================================================================
// अंजुमन मदीना अरबी स्कूल — मल्टी-उस्ताद लाइव ऑटो-सिंक (Code.gs v3-Atomic)
// =========================================================================
// ख़ासियतें:
// 1. LockService + batchSync: 5-6 उस्ताद / उस्ताज़ा एक साथ हाज़िरी लगाएं तो
//    एक-दूसरे का डेटा अब कभी नहीं मिटेगा!
// 2. Persistent Student ID (Col I): Row ऊपर-नीचे होने पर भी ग़लत बच्चा
//    ओवरराइट नहीं होगा। Col B (Date formula) और Col F/G (WhatsApp formula) सुरक्षित!
// 3. Explicit Asia/Kolkata (IST) टाइमज़ोन: हर रात 12:00 AM IST पर कल का
//    रिकॉर्ड ख़ुद-ब-ख़ुद 'पुराना रिकॉर्ड' में सेव होकर आज सब हाज़िर हो जाएंगे।
// 4. Shared 7-Day Trash ('Trash' टैब) + Shared School Settings ('AppConfig' टैब)।
// 5. किस उस्ताद ने हाज़िरी लगाई (By) भी Col J में सुरक्षित रहता है।
//
// अपडेट करने का तरीक़ा (URL वही रखने के लिए):
// 1. Google Sheet > Extensions > Apps Script
// 2. पुराना कोड हटाकर यह पूरा कोड पेस्ट करें और Save (Ctrl+S) करें
// 3. Deploy > Manage deployments > Pencil (Edit) > Version: "New version" > Deploy
//    (पहली बार Deploy कर रहे हैं तो: New deployment > Web app >
//     Execute as: Me | Who has access: Anyone)
// =========================================================================

var TZ = 'Asia/Kolkata';

var CLASS_TABS = [
  { key: 'ma_ayesha',   sheetName: 'माँ आयशा',     archiveName: 'पुराना रिकॉर्ड - माँ आयशा',     gender: 'girl' },
  { key: 'ma_khadija',  sheetName: 'माँ खदीजा',    archiveName: 'पुराना रिकॉर्ड - माँ खदीजा',    gender: 'girl' },
  { key: 'hz_abubakar', sheetName: 'हज़रत अबूबकर', archiveName: 'पुराना रिकॉर्ड - हज़रत अबूबकर', gender: 'boy'  },
  { key: 'hz_umar',     sheetName: 'हज़रत उमर',    archiveName: 'पुराना रिकॉर्ड - हज़रत उमर',    gender: 'boy'  }
];

var CLASS_HEADERS = ['नाम', 'तारीख़', 'हाज़िरी', 'सबक', 'यूनिफॉर्म', 'पैगाम', 'लिंक', 'मोबाइल', 'ID', 'By'];
var ARCHIVE_HEADERS = ['तारीख़', 'नाम', 'हाज़िरी', 'सबक', 'यूनिफॉर्म', 'पैगाम', 'माध्यम', 'मोबाइल', 'By'];
var TRASH_HEADERS = ['TrashID', 'ClassKey', 'Label', 'DeletedBy', 'DeletedAt', 'StudentJSON'];
var CONFIG_HEADERS = ['Key', 'Value'];

function getTodayStr_() {
  return Utilities.formatDate(new Date(), TZ, 'dd-MM-yyyy');
}

function formatDateDDMMYYYY_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val)) {
    return Utilities.formatDate(val, TZ, 'dd-MM-yyyy');
  }
  var s = String(val).trim();
  var m1 = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
  if (m1) return ('0' + m1[3]).slice(-2) + '-' + ('0' + m1[2]).slice(-2) + '-' + m1[1];
  var m2 = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
  if (m2) return ('0' + m2[1]).slice(-2) + '-' + ('0' + m2[2]).slice(-2) + '-' + m2[3];
  return s;
}

function findClassMeta_(classKey) {
  for (var i = 0; i < CLASS_TABS.length; i++) {
    if (CLASS_TABS[i].key === classKey) return CLASS_TABS[i];
  }
  return null;
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }
  }
  return sh;
}

function ensureExtraHeaders_(sh, headers) {
  var curCols = sh.getLastColumn();
  if (curCols < headers.length) {
    for (var c = curCols; c < headers.length; c++) {
      sh.getRange(1, c + 1).setValue(headers[c]);
    }
  }
}

function touchUpdated_() {
  PropertiesService.getScriptProperties().setProperty('LAST_UPDATED', String(Date.now()));
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Atomic server-side daily rollover (IST midnight)
function autoRolloverIfNewDay_(skipLock) {
  var props = PropertiesService.getScriptProperties();
  var today = getTodayStr_();
  var lastDate = props.getProperty('LAST_ACTIVE_DATE') || '';
  if (lastDate === today) return false;

  var lock = null;
  if (!skipLock) {
    lock = LockService.getScriptLock();
    try {
      lock.waitLock(15000);
    } catch (e) {
      return false;
    }
  }

  try {
    lastDate = props.getProperty('LAST_ACTIVE_DATE') || '';
    if (lastDate === today) return false;

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (lastDate && lastDate !== today) {
      CLASS_TABS.forEach(function(cls) {
        var sheet = ss.getSheetByName(cls.sheetName);
        if (!sheet || sheet.getLastRow() < 2) return;
        var lastRow = sheet.getLastRow();
        var readCols = Math.max(8, Math.min(10, sheet.getLastColumn()));
        var values = sheet.getRange(2, 1, lastRow - 1, readCols).getValues();
        var toArchive = [];
        for (var i = 0; i < values.length; i++) {
          var r = values[i];
          var name = String(r[0] || '').trim();
          if (!name) continue;
          var haziri = String(r[2] || '').trim();
          var sabaq = String(r[3] || '').trim();
          var uniform = String(r[4] || '').trim();
          if (haziri || sabaq || uniform) {
            toArchive.push({
              date: lastDate,
              name: name,
              haziri: haziri,
              sabaq: sabaq,
              uniform: uniform,
              paigham: String(r[5] || '').trim(),
              mobile: String(r[7] || '').replace(/\D/g, ''),
              markedBy: readCols >= 10 ? String(r[9] || '').trim() : ''
            });
          }
        }
        if (toArchive.length > 0) {
          archiveRecordsToSheet_(ss, cls.key, toArchive);
        }
        // Clear only C (Haziri), D (Sabaq), E (Uniform) and J (MarkedBy) for new day!
        sheet.getRange(2, 3, lastRow - 1, 3).clearContent();
        if (sheet.getLastColumn() >= 10) {
          sheet.getRange(2, 10, lastRow - 1, 1).clearContent();
        }
      });
    }

    props.setProperty('LAST_ACTIVE_DATE', today);
    touchUpdated_();
    return true;
  } finally {
    if (lock) {
      try { lock.releaseLock(); } catch (ignore) {}
    }
  }
}

function doGet(e) {
  try {
    autoRolloverIfNewDay_(false);
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'getAll';
    if (action === 'getAll') {
      return jsonResponse_({
        status: 'ok',
        apiVersion: 3,
        today: getTodayStr_(),
        serverTime: Date.now(),
        data: readAllSchoolData_()
      });
    }
    if (action === 'ping') {
      return jsonResponse_({
        status: 'ok',
        apiVersion: 3,
        today: getTodayStr_(),
        lastUpdated: Number(PropertiesService.getScriptProperties().getProperty('LAST_UPDATED') || 0),
        message: 'Anjuman Madina School Atomic Sync API v3 Active'
      });
    }
    return jsonResponse_({
      status: 'ok',
      apiVersion: 3,
      today: getTodayStr_(),
      message: 'Anjuman Madina School Atomic Sync API v3 Ready'
    });
  } catch (err) {
    return jsonResponse_({ status: 'error', apiVersion: 3, message: err.toString() });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    autoRolloverIfNewDay_(true);
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);
    var action = String(payload.action || '');
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'batchSync' && Array.isArray(payload.ops)) {
      var applied = 0;
      var errors = [];
      for (var i = 0; i < payload.ops.length; i++) {
        try {
          applySingleOp_(ss, payload.ops[i]);
          applied++;
        } catch (opErr) {
          errors.push({ idx: i, op: payload.ops[i] && payload.ops[i].action, error: opErr.toString() });
        }
      }
      touchUpdated_();
      return jsonResponse_({
        status: errors.length === 0 ? 'ok' : 'partial',
        apiVersion: 3,
        today: getTodayStr_(),
        applied: applied,
        errors: errors,
        serverTime: Date.now()
      });
    }

    if (
      action === 'upsertStudent' || action === 'deleteStudent' ||
      action === 'archiveClass' || action === 'resetClassDay' ||
      action === 'restoreTrash' || action === 'saveSettings' ||
      action === 'addStudent' || action === 'syncClass'
    ) {
      applySingleOp_(ss, payload);
      touchUpdated_();
      return jsonResponse_({ status: 'ok', apiVersion: 3, today: getTodayStr_(), action: action, serverTime: Date.now() });
    }

    if (action === 'syncAll' && payload.classes) {
      CLASS_TABS.forEach(function(cls) {
        if (Array.isArray(payload.classes[cls.key])) {
          syncClassToSheet_(ss, cls.key, payload.classes[cls.key], payload.dateDisplay || getTodayStr_());
        }
      });
      if (payload.settings) writeConfig_(ss, payload.settings);
      touchUpdated_();
      return jsonResponse_({ status: 'ok', apiVersion: 3, today: getTodayStr_(), message: 'सभी क्लास सिंक हो गईं!' });
    }

    return jsonResponse_({ status: 'error', apiVersion: 3, message: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ status: 'error', apiVersion: 3, message: err.toString() });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function applySingleOp_(ss, op) {
  if (!op || !op.action) return;
  var act = String(op.action);

  if ((act === 'upsertStudent' || act === 'addStudent') && op.classKey && op.student) {
    upsertStudentRow_(ss, op.classKey, op.student, op.dateDisplay || getTodayStr_());
  } else if (act === 'deleteStudent' && op.classKey) {
    deleteStudentRow_(ss, op.classKey, op.id, op.name, op.trashEntry);
  } else if (act === 'archiveClass' && op.classKey && Array.isArray(op.records)) {
    archiveRecordsToSheet_(ss, op.classKey, op.records);
  } else if (act === 'resetClassDay' && op.classKey) {
    if (Array.isArray(op.archiveFirst) && op.archiveFirst.length > 0) {
      archiveRecordsToSheet_(ss, op.classKey, op.archiveFirst);
    }
    resetClassAttendanceCols_(ss, op.classKey);
  } else if (act === 'restoreTrash' && op.trashId) {
    restoreTrashEntry_(ss, op.trashId, op.fallbackEntry);
  } else if (act === 'saveSettings' && op.settings) {
    writeConfig_(ss, op.settings);
  } else if (act === 'syncClass' && op.classKey && Array.isArray(op.students)) {
    syncClassToSheet_(ss, op.classKey, op.students, op.dateDisplay || getTodayStr_());
  }
}

function readConfig_(ss) {
  var cfg = { schoolName: '', schoolAddress: '' };
  var sh = ss.getSheetByName('AppConfig');
  if (sh && sh.getLastRow() >= 2) {
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      var k = String(rows[i][0] || '').trim();
      var v = String(rows[i][1] === undefined || rows[i][1] === null ? '' : rows[i][1]).trim();
      if (k === 'schoolName' || k === 'schoolAddress') cfg[k] = v;
    }
  }
  return cfg;
}

function writeConfig_(ss, settings) {
  var sh = ensureSheet_(ss, 'AppConfig', CONFIG_HEADERS);
  var out = [];
  if (settings.schoolName !== undefined) out.push(['schoolName', String(settings.schoolName).trim()]);
  if (settings.schoolAddress !== undefined) out.push(['schoolAddress', String(settings.schoolAddress).trim()]);
  if (sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 2).clearContent();
  if (out.length > 0) sh.getRange(2, 1, out.length, 2).setValues(out);
}

function readAllSchoolData_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var classes = {};
  var history = [];
  var today = getTodayStr_();
  var cfg = readConfig_(ss);

  CLASS_TABS.forEach(function(cls) {
    var sheet = ensureSheet_(ss, cls.sheetName, CLASS_HEADERS);
    var students = [];
    if (sheet && sheet.getLastRow() >= 2) {
      var lastRow = sheet.getLastRow();
      var readCols = Math.max(8, Math.min(10, sheet.getLastColumn()));
      var values = sheet.getRange(2, 1, lastRow - 1, readCols).getValues();
      for (var i = 0; i < values.length; i++) {
        var r = values[i];
        var name = String(r[0] || '').trim();
        if (!name) continue;
        var stId = (readCols >= 9 && String(r[8] || '').trim())
          ? String(r[8]).trim()
          : (cls.key + '_nm_' + name.toLowerCase().replace(/\s+/g, '_').slice(0, 24) + '_' + (i + 2));
        var markedBy = (readCols >= 10 && String(r[9] || '').trim()) ? String(r[9]).trim() : '';
        students.push({
          id: stId,
          sr: students.length + 1,
          name: name,
          date: today,
          haziri: String(r[2] || '').trim(),
          sabaq: String(r[3] || '').trim(),
          uniform: String(r[4] || '').trim(),
          mobile: String(r[7] || '').replace(/\D/g, ''),
          markedBy: markedBy
        });
      }
    }
    classes[cls.key] = students;

    var arcSheet = ensureSheet_(ss, cls.archiveName, ARCHIVE_HEADERS);
    if (arcSheet && arcSheet.getLastRow() >= 2) {
      var aLast = arcSheet.getLastRow();
      var aCols = Math.max(8, Math.min(9, arcSheet.getLastColumn()));
      var aVals = arcSheet.getRange(2, 1, aLast - 1, aCols).getValues();
      for (var j = aVals.length - 1; j >= 0; j--) {
        var ar = aVals[j];
        var sName = String(ar[1] || '').trim();
        if (!sName) continue;
        history.push({
          id: cls.key + '_arc_' + (j + 2) + '_' + formatDateDDMMYYYY_(ar[0]),
          classKey: cls.key,
          className: cls.sheetName,
          date: formatDateDDMMYYYY_(ar[0]),
          name: sName,
          haziri: String(ar[2] || '').trim(),
          sabaq: String(ar[3] || '').trim(),
          uniform: String(ar[4] || '').trim(),
          mobile: String(ar[7] || '').replace(/\D/g, ''),
          markedBy: (aCols >= 9 && String(ar[8] || '').trim()) ? String(ar[8]).trim() : ''
        });
      }
    }
  });

  var trash = readTrash_(ss);

  return {
    classes: classes,
    history: history,
    trash: trash,
    settings: cfg,
    lastUpdated: Number(PropertiesService.getScriptProperties().getProperty('LAST_UPDATED') || 0)
  };
}

function findStudentRow_(sheet, id, name) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var cols = Math.max(9, sheet.getLastColumn());
  var vals = sheet.getRange(2, 1, lastRow - 1, cols).getValues();
  var targetId = String(id || '').trim();
  var targetName = String(name || '').trim().toLowerCase();

  if (targetId) {
    for (var i = 0; i < vals.length; i++) {
      var rId = String(vals[i][8] || '').trim();
      if (rId && rId === targetId) return i + 2;
    }
  }
  if (targetName) {
    for (var j = 0; j < vals.length; j++) {
      var rName = String(vals[j][0] || '').trim().toLowerCase();
      if (rName === targetName) return j + 2;
    }
  }
  return -1;
}

function upsertStudentRow_(ss, classKey, st, dateDisplay) {
  var meta = findClassMeta_(classKey);
  if (!meta || !st) return;
  var sheet = ensureSheet_(ss, meta.sheetName, CLASS_HEADERS);
  ensureExtraHeaders_(sheet, CLASS_HEADERS);

  var stName = String(st.name || '').trim();
  if (!stName) return;
  var stId = String(st.id || (classKey + '_st_' + Date.now())).trim();
  var targetRow = findStudentRow_(sheet, stId, st.prevName || stName);
  if (targetRow === -1) {
    targetRow = Math.max(2, sheet.getLastRow() + 1);
  }

  sheet.getRange(targetRow, 1).setValue(stName);
  var dateFormula = sheet.getRange(targetRow, 2).getFormula();
  if (!dateFormula && dateDisplay) {
    sheet.getRange(targetRow, 2).setValue(dateDisplay);
  }
  sheet.getRange(targetRow, 3, 1, 3).setValues([[st.haziri || '', st.sabaq || '', st.uniform || '']]);
  // Col F (6) and Col G (7) are intentionally NOT overwritten so existing Sheet formulas keep working!
  sheet.getRange(targetRow, 8).setValue(String(st.mobile || '').replace(/\D/g, ''));
  sheet.getRange(targetRow, 9).setValue(stId);
  sheet.getRange(targetRow, 10).setValue(String(st.markedBy || '').trim());
}

function deleteStudentRow_(ss, classKey, id, name, trashEntry) {
  var meta = findClassMeta_(classKey);
  if (!meta) return;
  var sheet = ss.getSheetByName(meta.sheetName);
  if (!sheet || sheet.getLastRow() < 2) return;
  var row = findStudentRow_(sheet, id, name);
  if (row !== -1) {
    if (trashEntry) addTrashRow_(ss, trashEntry);
    sheet.deleteRow(row);
  }
}

function resetClassAttendanceCols_(ss, classKey) {
  var meta = findClassMeta_(classKey);
  if (!meta) return;
  var sheet = ss.getSheetByName(meta.sheetName);
  if (!sheet || sheet.getLastRow() < 2) return;
  var lastRow = sheet.getLastRow();
  sheet.getRange(2, 3, lastRow - 1, 3).clearContent();
  if (sheet.getLastColumn() >= 10) {
    sheet.getRange(2, 10, lastRow - 1, 1).clearContent();
  }
}

function syncClassToSheet_(ss, classKey, students, dateDisplay) {
  students.forEach(function(st) {
    upsertStudentRow_(ss, classKey, st, dateDisplay);
  });
}

function archiveRecordsToSheet_(ss, classKey, records) {
  var meta = findClassMeta_(classKey);
  if (!meta) return 0;
  var arcSheet = ensureSheet_(ss, meta.archiveName, ARCHIVE_HEADERS);
  ensureExtraHeaders_(arcSheet, ARCHIVE_HEADERS);

  var existingKeys = {};
  var lastRow = arcSheet.getLastRow();
  if (lastRow >= 2) {
    var existing = arcSheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (var i = 0; i < existing.length; i++) {
      var ek = formatDateDDMMYYYY_(existing[i][0]) + '|' + String(existing[i][1] || '').trim().toLowerCase();
      existingKeys[ek] = true;
    }
  }

  var toAppend = [];
  records.forEach(function(rec) {
    var dt = formatDateDDMMYYYY_(rec.date || getTodayStr_());
    var nm = String(rec.name || '').trim();
    if (!nm) return;
    var k = dt + '|' + nm.toLowerCase();
    if (existingKeys[k]) return;
    toAppend.push([
      dt,
      nm,
      rec.haziri || '',
      rec.sabaq || '',
      rec.uniform || '',
      rec.paigham || '',
      'WhatsApp',
      String(rec.mobile || '').replace(/\D/g, ''),
      String(rec.markedBy || '').trim()
    ]);
    existingKeys[k] = true;
  });

  if (toAppend.length > 0) {
    arcSheet.getRange(arcSheet.getLastRow() + 1, 1, toAppend.length, 9).setValues(toAppend);
  }
  return toAppend.length;
}

function addTrashRow_(ss, tr) {
  var sh = ensureSheet_(ss, 'Trash', TRASH_HEADERS);
  cleanTrashSheet_(sh);
  sh.appendRow([
    String(tr.trashId || ('tr_' + Date.now())),
    String(tr.classKey || ''),
    String(tr.label || ''),
    String(tr.deletedBy || ''),
    Number(tr.deletedAt || Date.now()),
    JSON.stringify(tr.student || {})
  ]);
}

function cleanTrashSheet_(sh) {
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return;
  var sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  var now = Date.now();
  var vals = sh.getRange(2, 5, lastRow - 1, 1).getValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    var ts = Number(vals[i][0]) || 0;
    if (ts > 0 && now - ts >= sevenDaysMs) {
      sh.deleteRow(2 + i);
    }
  }
}

function readTrash_(ss) {
  var sh = ss.getSheetByName('Trash');
  if (!sh || sh.getLastRow() < 2) return [];
  var sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  var now = Date.now();
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues();
  var out = [];
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    var ts = Number(r[4]) || 0;
    if (ts > 0 && now - ts >= sevenDaysMs) continue;
    var parsedStudent = null;
    try { parsedStudent = JSON.parse(String(r[5] || '{}')); } catch (ignore) {}
    if (!parsedStudent || !parsedStudent.name) continue;
    out.push({
      trashId: String(r[0] || ''),
      classKey: String(r[1] || ''),
      label: String(r[2] || ''),
      deletedBy: String(r[3] || ''),
      deletedAt: ts || now,
      student: parsedStudent
    });
  }
  return out;
}

function restoreTrashEntry_(ss, trashId, fallbackEntry) {
  var sh = ss.getSheetByName('Trash');
  var entry = fallbackEntry || null;
  if (sh && sh.getLastRow() >= 2) {
    var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0] || '').trim() === String(trashId)) {
        var row = i + 2;
        var vals = sh.getRange(row, 1, 1, 6).getValues()[0];
        try {
          entry = {
            classKey: String(vals[1] || ''),
            student: JSON.parse(String(vals[5] || '{}'))
          };
        } catch (ignore) {}
        sh.deleteRow(row);
        break;
      }
    }
  }
  if (!entry || !entry.classKey || !entry.student) return;
  upsertStudentRow_(ss, entry.classKey, entry.student, getTodayStr_());
}
