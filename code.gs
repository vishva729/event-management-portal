/** EventHub Google Apps Script API.
 * Bind this script to the Google Sheet, set Script Properties, and deploy as a web app.
 * Required Script Properties: ADMIN_USERNAME, ADMIN_PASSWORD.
 */
const SHEET_NAME = 'Registrations';
const HEADERS = ['Registration ID', 'Name', 'Email', 'Phone', 'Event', 'Message', 'Registered At'];
const TOKEN_TTL_SECONDS = 21600;

function doGet() {
  return json_({ success: true, service: 'EventHub registration API', message: 'API is running.' });
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    switch (data.action) {
      case 'register': return register_(data);
      case 'login': return login_(data);
      case 'list': return list_(data);
      case 'logout': return logout_(data);
      default: return json_({ success: false, error: 'Unknown action.' });
    }
  } catch (error) {
    return json_({ success: false, error: String(error.message || error) });
  }
}

function register_(data) {
  const name = String(data.name || '').trim();
  const email = String(data.email || '').trim().toLowerCase();
  const phone = String(data.phone || '').trim();
  const eventName = String(data.eventName || '').trim();
  if (name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{10}$/.test(phone) || !eventName) {
    return json_({ success: false, error: 'Please provide valid registration details.' });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    const registrationId = 'EVT-' + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
    const registeredAt = new Date();
    sheet.appendRow([registrationId, safeCell_(name), email, safeCell_(phone), safeCell_(eventName), safeCell_(String(data.message || '').trim()), registeredAt]);
    return json_({ success: true, registrationId, registeredAt: registeredAt.toISOString() });
  } finally { lock.releaseLock(); }
}

function login_(data) {
  const properties = PropertiesService.getScriptProperties();
  const username = properties.getProperty('ADMIN_USERNAME');
  const password = properties.getProperty('ADMIN_PASSWORD');
  if (!username || !password) return json_({ success: false, error: 'Admin credentials have not been configured in Apps Script Script Properties.' });
  if (String(data.username || '') !== username || String(data.password || '') !== password) {
    Utilities.sleep(300);
    return json_({ success: false, error: 'Incorrect username or password.' });
  }
  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('admin:' + token, '1', TOKEN_TTL_SECONDS);
  return json_({ success: true, token, expiresIn: TOKEN_TTL_SECONDS });
}

function list_(data) {
  if (!isAdmin_(data.token)) return json_({ success: false, error: 'Session expired or unauthorized. Please sign in again.' });
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return json_({ success: true, registrations: [] });
  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const registrations = values.map(row => ({
    registrationId: String(row[0]), name: String(row[1]), email: String(row[2]), phone: String(row[3]),
    eventName: String(row[4]), message: String(row[5]),
    registeredAt: row[6] instanceof Date ? row[6].toISOString() : String(row[6])
  })).reverse();
  return json_({ success: true, registrations });
}

function logout_(data) {
  if (data.token) CacheService.getScriptCache().remove('admin:' + data.token);
  return json_({ success: true });
}
function isAdmin_(token) { return Boolean(token && CacheService.getScriptCache().get('admin:' + token)); }
function getSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('Bind this Apps Script project to a Google spreadsheet first.');
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) { sheet.appendRow(HEADERS); sheet.setFrozenRows(1); }
  return sheet;
}
function safeCell_(value) { return /^[=+@\-]/.test(value) ? "'" + value : value; }
function json_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }

/** Run once from the Apps Script editor to confirm spreadsheet access and create the tab. */
function setup() { getSheet_(); }
