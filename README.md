# NIGHT 1.0

A local-first bedside display for an 11-inch iPad Pro. React, TypeScript and Vite; only React and React DOM are runtime dependencies. Black background, native system typography, no analytics, accounts, external database or paid APIs.

## Run and deploy

Use Node 22.6 or later (Node 24 recommended).

```sh
npm install
npm run dev
npm test
npm run build
```

Deploy on free Vercel personal hosting: import this folder as a Git repository, choose Vite, build command `npm run build`, output directory `dist`. No environment variables or server functions are needed. Alternatively upload `dist` to any HTTPS static host at its origin root. `vercel.json` disables service-worker HTTP caching and sets privacy headers. HTTPS or localhost is required for service workers and Wake Lock.

The service worker precaches the built HTML, JS, CSS, icons and manifest. Build-time asset hashes give each release a new cache. After installation finishes, the display works offline. An initial visit must be online. External API responses are not cached by the service worker; the last successful weather response is explicitly saved in IndexedDB. In Settings → Device, **Check for updates** checks for and downloads a new release. When a release is ready, **Update now** saves settings, activates the downloaded service worker and reloads the app. Existing layouts, imports and weather stay in IndexedDB; no site data is cleared. Updates wait for user confirmation. Offline checks explain that a connection is required, while an already downloaded update can still be installed offline. Home Screen icon changes remain managed by iPadOS. Device settings show the current icon. Versioned, opaque Apple touch PNGs are supplied in 152, 167 and 180 pixels, plus a conventional `/apple-touch-icon.png` fallback. To try installing the latest icon, open NIGHT in Safari, install the app update there (Settings → Device), then Share → Add to Home Screen. Keep the old app until checking data in the new one; installed-app storage may be separate. The update button cannot force iPadOS to replace a cached icon. Older NIGHT installations need one close/reopen cycle after loading this release before these controls appear.

## Install

- iPadOS / iOS: open the deployed HTTPS URL in Safari → Share → Add to Home Screen → Add. Open the new icon. On versions offering an Open as Web App switch, enable it.
- macOS Safari: File → Add to Dock. Chromium browsers also offer Install in the address bar/menu.
- Installation requires a browser supporting installed web apps. There is no app-store package.

The default screen has only a centered clock. Long press anywhere for about 650 ms to open Settings. Desktop keyboard users can press comma; Escape closes settings and ends editing. The settings interface is English.

## Display and layouts

Choose Minimal Digital, Flip Clock, Analog or Stacked Digital. Toggle seconds/date, set 12/24-hour time, adjust weight and size. Each widget has a color override and text scale. Day and night presets have independent colors and content dimming. Auto mode uses local device time; the night interval includes its beginning and excludes its ending. Equal start/end means night all day. With Auto off the day preset is used.

Dimming changes content opacity from 1–100%; it **does not control system brightness**. Use Control Center for brightness. Very dark colors and low opacity can be difficult to see; long press still opens undimmed settings.

In Layout, add/remove any widget and enter Edit layout. Drag a widget to move it, drag its lower-right corner to resize, and press Done to hide all editing controls. Positions use viewport percentages and are bounded inside the screen. Optional snapping uses a 2% grid and guides show the center axes. Locking blocks direct movement and resize. Select any widget in Layout to customize it. Named layouts save copies of widget arrangements, including sizes, locks and overrides; clock and day/night preferences remain global. Saving an existing name replaces that layout. All widgets can be removed.

## Apple Shortcuts: NIGHT Sync

There is no native EventKit connection and no continuous background synchronization. A shortcut reads data with Apple's permission and sends a user-triggered snapshot to this app. No personal calendar or reminders data is sent to a server. Imports replace the entire prior snapshot and persist in this origin's IndexedDB. The last successful synchronization is shown only in Settings.

### JSON schema

```json
{
  "version": 1,
  "events": [
    {
      "id": "calendar-work-2026-11-30T09:00:00Z-meeting",
      "title": "Meeting",
      "start": "2026-11-30T09:00:00Z",
      "end": "2026-11-30T10:00:00Z",
      "allDay": false
    }
  ],
  "reminders": [
    {
      "id": "reminder-water-plants",
      "title": "Water plants",
      "due": "2026-11-30T12:00:00Z",
      "completed": false
    }
  ]
}
```

Required: version (number 1), events array, reminders array. Event id, title and start are required. end and allDay are optional. Reminder id, title and completed (boolean) are required; due is optional. Dates must be ISO 8601 timestamps with `Z` or an explicit timezone offset. End must not precede start. IDs must be nonempty and unique within each array (under 300 characters); titles must be 1–1,000 characters. Maximum 2,000 entries per array and 1 million characters per JSON import. Unrecognized fields are discarded, titles render as plain text, and invalid payloads leave the previous successful import unchanged. The app stamps the successful import time itself.

### Create the shortcut

Action names can differ slightly by OS release.

1. Open Apple Shortcuts and create a shortcut named **NIGHT Sync**.
2. Add **Find Calendar Events** and filter Start Date between today and seven days from today. Grant calendar access when prompted. Sort by Start Date.
3. **Repeat with Each** event. Use **Get Details of Calendar Events** to obtain Title, Start Date, End Date, Calendar and Is All Day. Use **Format Date**, format ISO 8601, on each date. If using a custom pattern, use `yyyy-MM-dd'T'HH:mm:ssXXX` to include a timezone.
4. Create a **Dictionary** per event: `id` (Text), `title` (Text), `start` (Text), `end` (Text), `allDay` (Boolean). If a unique event identifier is unavailable, construct the ID from calendar name, ISO start, title, and Repeat Index; it only needs to be unique in this snapshot. Collect dictionaries using **Add to Variable** named Events. Initialize an empty List before the repeat so an empty calendar becomes `[]`.
5. Add **Find Reminders**, filter Is Completed to false. Initialize a second empty List named Reminders. Repeat, retrieving Title and Due Date. Build dictionaries with unique `id` Text, `title` Text, and `completed` Boolean false. If a due date exists, format it as ISO 8601 and add a `due` Text key; otherwise omit that key. Add each dictionary to Reminders.
6. Create a top-level **Dictionary** with `version` as Number 1, `events` as the Events list, and `reminders` as the Reminders list. Do not wrap arrays as quoted text.
7. Use **Get Text from Input** on the Dictionary to serialize it as JSON. For the simplest and most reliable route, **Copy to Clipboard**, open the installed app, long press → Sync, paste the JSON, and tap Import data.
8. For URL import, use **URL Encode** on the complete JSON text. Add a **Text** action containing your deployed app origin followed by `/#sync=` and the encoded JSON variable. Pass it to **Open URLs**. Example: `https://your-domain.example/#sync=%7B%22version%22%3A1%2C%22events%22%3A%5B%5D%2C%22reminders%22%3A%5B%5D%7D`.
9. Run the shortcut to sync. URL fragments are not included in HTTP requests. The app removes `#sync=…` from the current history entry before parsing it. Manual JSON never leaves the page. Keep large snapshots in manual imports because browsers and Shortcuts impose URL length limits.

Safari may open links in a normal tab rather than the installed web app. Storage may be separate across browser profiles and installed apps. Use manual import in the target installed app when this occurs. No automatic or guaranteed background sync is claimed. A personal Shortcuts automation can run the shortcut, but iPadOS may require interaction and control which app opens.

## Weather

Weather is disabled by default. Enable it, search for a city and select the location, then add a Weather widget in Layout. Search uses Open-Meteo's geocoding API, and forecasts use its forecast API; only the query and selected coordinates are sent. No GPS permission is requested. Requests are made directly from the browser, not through an app server. Attribution appears in weather settings. Free Open-Meteo access is for non-commercial use; review its terms before changing that usage.

Current Celsius temperature and conditions refresh on selection, when returning to the foreground, and every 30 minutes while visible. Failed refreshes retain the last successful result; a cache older than one hour is marked Cached in the widget. Weather is optional and does not affect offline clock operation.

## iPadOS limitations and privacy

- Wake Lock is requested when supported and reacquired when the app returns to the foreground. It can be denied or released by the OS, Low Power Mode, loss of visibility or browser policy. The current status is in Device settings. Set Auto-Lock appropriately if needed.
- A web app cannot control screen brightness, run a clock while suspended, bypass the lock screen or guarantee all-night operation. Keep the app in the foreground and adjust system settings manually.
- Time uses the device clock. There is no network time service. Seconds are off by default; timers align to minute or second boundaries, and pause when hidden. There is no continuous animation loop.
- Safari may evict storage or caches. Clearing site data deletes settings, layouts, weather and imported snapshots. No server backup exists. Re-run NIGHT Sync to restore source data.
- Safe-area insets and percentage layouts support portrait and landscape. Extreme widget text scales can intentionally crop content; resize or lower the size in settings.
- The app makes no analytics, advertising or authentication requests. Only enabled weather invokes third-party data APIs. App shell delivery is still subject to the selected hosting provider's standard request handling.

## Verification

`npm run build` checks TypeScript and creates a production bundle. `npm test` checks valid/sanitized imports, invalid and oversized payload rejection, duplicate IDs, day and overnight schedule boundaries, layout clamping, service-worker precaching/offline fallback with external-request exclusion, and update checking, installation, activation, save failures and timeouts. Real iPad installation, Wake Lock behavior and Shortcuts permissions require physical-device testing. The managed browser preview route was unavailable during this build, so browser interaction and offline installation have not been verified on a device.
