/**
 * 1English quiz → Google Sheets.
 * @OnlyCurrentDoc
 *
 * Sheet → Extensions → Apps Script → paste instead of everything → run setup once →
 * Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone) → the /exec URL goes into the quiz.
 */
var SHEET_NAME = 'Заявки';
// [key sent by the quiz, header, column width]. Columns are found by header, so they may be moved; headers must not be renamed.
var COLUMNS = [
  ['ts', 'Дата', 130], ['name', 'Имя', 170], ['phone', 'Телефон', 130], ['wa', 'WhatsApp', 190],
  ['status', 'Статус', 130], ['manager', 'Менеджер', 120], ['note', 'Комментарий', 220],
  ['age', 'Возраст', 100], ['goal', 'Цель', 140], ['level', 'Уровень', 220], ['since', 'Сколько учит', 220], ['ready', 'Готовность', 200],
  ['source', 'Откуда', 100],
  ['utm_source', 'utm_source', 110], ['utm_medium', 'utm_medium', 110], ['utm_campaign', 'utm_campaign', 140],
  ['utm_content', 'utm_content', 140], ['utm_term', 'utm_term', 110], ['ttclid', 'ttclid', 100], ['fbclid', 'fbclid', 100], ['page', 'Страница', 180]
];
var STATUSES = [['Новая', '#cfe2ff'], ['Недозвон', '#fff3cd'], ['В работе', '#ffe5d0'], ['Пробный урок', '#e2d9f3'], ['Оплатил', '#d1e7dd'], ['Отказ', '#f8d7da']];
// Only these ages are leads; under 18 / over 50 never reach the sheet even if someone posts directly.
var LEAD_AGES = ['18–25 жас', '26–35 жас', '36–50 жас'];

function doPost(e) {
  var p = (e && e.parameter) || {};
  var phone = String(p.phone || '').replace(/\D/g, '');
  var name = String(p.name || '').trim();
  if (name.length < 2 || !/^7\d{10}$/.test(phone)) return json({ ok: false, error: 'bad_input' });
  if (LEAD_AGES.indexOf(p.age) === -1) return json({ ok: false, error: 'not_lead' });

  var lock = LockService.getScriptLock();                          // two taps at once must not both pass the check
  lock.waitLock(20000);
  try {
    var sh = sheet(), head = header(sh);
    if (hasPhone(sh, head, phone)) return json({ ok: false, error: 'duplicate' });   // one number = one lead
    append(sh, head, p, phone);
  } finally { lock.releaseLock(); }
  return json({ ok: true });
}

function doGet() { return json({ ok: true, hint: 'POST only' }); }

function sheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) sh.appendRow(COLUMNS.map(function (c) { return c[1]; }));
  return sh;
}

function header(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
}

function hasPhone(sh, head, phone) {
  var n = sh.getLastRow() - 1, col = head.indexOf('Телефон') + 1;
  if (n < 1 || col < 1) return false;
  return sh.getRange(2, col, n, 1).getValues().some(function (r) { return String(r[0]).replace(/\D/g, '') === phone; });
}

function append(sh, head, p, phone) {
  var row = {};
  COLUMNS.forEach(function (c) { row[c[1]] = safe(p[c[0]]); });
  row['Дата'] = new Date();
  row['Телефон'] = "'+" + phone;                                   // keep as text, not a number
  row['WhatsApp'] = 'https://wa.me/' + phone;
  row['Статус'] = STATUSES[0][0];
  row['Менеджер'] = ''; row['Комментарий'] = '';
  row['Откуда'] = p.ttclid ? 'TikTok' : p.fbclid ? 'Meta' : safe(p.utm_source);
  sh.appendRow(head.map(function (h) { return row.hasOwnProperty(h) ? row[h] : ''; }));
}

// Plain text only: cut length and stop a value from running as a formula.
function safe(v) {
  var s = String(v == null ? '' : v).slice(0, 300);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor: builds «Заявки» and «Сводка». Running it again only refreshes the look, leads stay. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone('Asia/Almaty');
  var sh = sheet(), head = header(sh), rows = sh.getMaxRows() - 1;
  sh.setFrozenRows(1); sh.setFrozenColumns(3);
  sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setFontColor('#ffffff').setBackground('#0a3161');
  COLUMNS.forEach(function (c) { var i = head.indexOf(c[1]) + 1; if (i) sh.setColumnWidth(i, c[2]); });
  sh.getRange(2, head.indexOf('Дата') + 1, rows, 1).setNumberFormat('dd.MM.yyyy HH:mm');
  var st = sh.getRange(2, head.indexOf('Статус') + 1, rows, 1);
  st.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUSES.map(function (s) { return s[0]; }), true).setAllowInvalid(false).build());
  sh.setConditionalFormatRules(STATUSES.map(function (s) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s[0]).setBackground(s[1]).setRanges([st]).build();
  }));
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), head.length).createFilter();

  var sum = ss.getSheetByName('Сводка') || ss.insertSheet('Сводка');
  sum.clear();
  var L = function (h) { var a = sh.getRange(1, head.indexOf(h) + 1).getA1Notation().replace(/\d/g, ''); return "'" + SHEET_NAME + "'!" + a + '2:' + a; };
  var day = L('Дата'), src = L('Откуда'), stat = L('Статус');
  // «;» separates arguments in every sheet locale, «,» only in some
  var f = function (name, args) { return '=' + name + '(' + args.join(';') + ')'; };
  var out = [['Сводка по заявкам', ''],
    ['Всего', f('COUNTA', [L('Телефон')])],
    ['Сегодня', f('COUNTIF', [day, '">="&TODAY()'])],
    ['За 7 дней', f('COUNTIF', [day, '">="&TODAY()-6'])],
    ['', ''], ['По источнику', ''],
    ['TikTok', f('COUNTIF', [src, '"TikTok"'])], ['Meta', f('COUNTIF', [src, '"Meta"'])],
    ['', ''], ['По статусу', '']]
    .concat(STATUSES.map(function (s) { return [s[0], f('COUNTIF', [stat, '"' + s[0] + '"'])]; }));
  sum.getRange(1, 1, out.length, 2).setValues(out);
  [1, 6, 10].forEach(function (r) { sum.getRange(r, 1, 1, 2).setFontWeight('bold').setFontColor('#ffffff').setBackground('#0a3161'); });
  sum.setColumnWidth(1, 200);

  ss.getSheets().forEach(function (s) {                            // the empty default tab
    if ([SHEET_NAME, 'Сводка'].indexOf(s.getName()) < 0 && s.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(s);
  });
  ss.setActiveSheet(sh);
}

/** Optional: run from the editor to write one test row without the site. */
function testPost() {
  Logger.log(doPost({ parameter: { name: 'Тест', phone: '77011234567', age: '26–35 жас', goal: 'Шетелде жұмыс', ttclid: 'test',
    level: 'Beginner (A0) – Тілді мүлде білмеймін, енді бастадым.', since: 'Әлі бастамадым.', ready: 'Иә, дәл қазір бастаймын' } }).getContent());
}
