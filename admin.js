// Set this to the deployed Apps Script web app URL (ending in /exec).
const API_URL = 'PASTE_YOUR_DEPLOYED_APPS_SCRIPT_URL_HERE';
const TOKEN_KEY = 'eventhub-admin-token';
let registrations = [];

const $ = selector => document.querySelector(selector);
function setStatus(text, isError = false) { const status = $('#statusMessage'); status.textContent = text; status.style.color = isError ? '#c53b3b' : ''; }
function isConfigured() { return API_URL.startsWith('https://script.google.com/'); }
async function api(action, data = {}) {
  if (!isConfigured()) throw new Error('Add your deployed Apps Script URL to admin.js first.');
  const response = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...data }) });
  if (!response.ok) throw new Error(`Server returned ${response.status}.`);
  const result = await response.json();
  if (!result.success) throw new Error(result.error || 'Request failed.');
  return result;
}

function renderRows(query = '') {
  const needle = query.trim().toLowerCase();
  const filtered = registrations.filter(row => [row.registrationId, row.name, row.email, row.phone, row.eventName, row.message].some(value => String(value || '').toLowerCase().includes(needle)));
  $('#totalCount').textContent = registrations.length;
  $('#eventTotal').textContent = new Set(registrations.map(row => row.eventName).filter(Boolean)).size;
  const body = $('#registrationsBody');
  if (!filtered.length) { body.innerHTML = `<tr><td class="empty" colspan="6">${registrations.length ? 'No matching registrations.' : 'No registrations found yet.'}</td></tr>`; return; }
  body.innerHTML = filtered.map(row => `<tr><td><strong>${escapeHtml(row.registrationId)}</strong></td><td>${escapeHtml(row.name)}</td><td>${escapeHtml(row.email)}<br>${escapeHtml(row.phone)}</td><td>${escapeHtml(row.eventName)}</td><td>${escapeHtml(row.registeredAt)}</td><td>${escapeHtml(row.message || '—')}</td></tr>`).join('');
}
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]); }
async function loadRegistrations() {
  setStatus('Loading registrations…');
  try { const result = await api('list', { token: sessionStorage.getItem(TOKEN_KEY) }); registrations = result.registrations || []; renderRows($('#searchInput').value); setStatus(`Updated ${new Date().toLocaleTimeString()}`); }
  catch (error) { setStatus(error.message, true); }
}
function showDashboard() { $('#loginPanel').hidden = true; $('#dashboard').hidden = false; loadRegistrations(); }

$('#loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button'); const message = $('#loginMessage');
  button.disabled = true; button.textContent = 'Signing in…'; message.textContent = '';
  try {
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    const result = await api('login', form);
    sessionStorage.setItem(TOKEN_KEY, result.token);
    showDashboard();
  } catch (error) { message.textContent = error.message; }
  finally { button.disabled = false; button.textContent = 'Sign in'; }
});
$('#refreshButton').addEventListener('click', loadRegistrations);
$('#searchInput').addEventListener('input', event => renderRows(event.target.value));
$('#logoutButton').addEventListener('click', async () => {
  const token = sessionStorage.getItem(TOKEN_KEY);
  try { await api('logout', { token }); } catch (_) { /* local logout still clears the session */ }
  sessionStorage.removeItem(TOKEN_KEY); registrations = []; $('#dashboard').hidden = true; $('#loginPanel').hidden = false;
});
if (sessionStorage.getItem(TOKEN_KEY)) showDashboard();
