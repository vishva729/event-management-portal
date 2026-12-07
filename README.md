# EventHub — Event Management & Registration Portal

Responsive event discovery and registration site with an Apps Script + Google Sheets backend and a protected admin dashboard.

## Files

- `index.html`, `style.css`, `script.js` — public website and registration form.
- `admin.html`, `admin.css`, `admin.js` — admin sign-in and registrations dashboard.
- `code.gs` — Google Apps Script API.

## Connect Google Sheets and Apps Script

1. Create a Google spreadsheet for registrations.
2. In the sheet choose **Extensions → Apps Script**. Replace the editor contents with this repository's `code.gs` and save.
3. In Apps Script **Project Settings → Script properties**, add `ADMIN_USERNAME` and `ADMIN_PASSWORD`. Use a unique password; do not put credentials in the website files.
4. Select `setup` in the Apps Script editor and run it once. Review and approve the requested spreadsheet permissions. This creates the `Registrations` tab and its header row.
5. Choose **Deploy → New deployment → Web app**. Set **Execute as: Me** and **Who has access: Anyone** (registrations are public; admin actions require the server-side credentials/token). Deploy and copy the URL ending in `/exec`.
6. Paste that URL into `APPS_SCRIPT_URL` in `script.js` and `API_URL` in `admin.js`.
7. Commit the changes and open `index.html` (or publish the repository with GitHub Pages). Test a registration, then sign in at `admin.html`.

When `code.gs` changes, create a new deployment version: **Deploy → Manage deployments → Edit → New version → Deploy**.

## Important browser/CORS note

Apps Script web apps can redirect responses and some browser/static-host combinations block cross-origin `fetch`. If you see a CORS error, don't switch to `mode: "no-cors"` for the dashboard: that hides the response and makes login/data retrieval impossible. For a reliable production deployment, serve the HTML UI from Apps Script `HtmlService` (same origin) or put a small authenticated API proxy on a server you control. Never put the admin password or a long-lived secret in client-side JavaScript.
