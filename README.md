# WWASD? — What Would Al Stogden Do?

Custody sergeant quick reference. Installs on a phone like an app, opens on a desktop, works offline.

## Put it online (GitHub Pages, same as ShelfScan)

1. On GitHub, create a new **public** repository named `wwasd`.
2. Upload **everything** in this folder, keeping the folders (`icons`, `watch`, `.github/workflows`).
   - The `.github` folder is hidden on some computers. If it doesn't upload, use **Add file > Create new file**, type the name `.github/workflows/policy-watch.yml`, and paste in that file's contents.
3. **Settings > Pages**: Source = *Deploy from a branch*, Branch = `main`, folder `/ (root)`. Save.
4. After a minute or two the app is at `https://YOUR-USERNAME.github.io/wwasd/`.

## Install on a phone

Open the link in Chrome (Android) or Safari (iPhone), then **Add to Home screen**. It opens full screen with the Stogden icon and works without a signal after the first visit.

## Turn on the weekly policy check

1. **Settings > Actions > General > Workflow permissions**: choose *Read and write permissions*. Save.
2. **Actions** tab > *Weekly policy check* > **Run workflow** (leave "approve" unchecked). The first run records today's version of every linked policy page as the baseline.

After that it runs every Monday. If a PARS page changes:
- The cards that cite it show a yellow **"Policy revised – under review"** banner in everyone's app.
- GitHub opens an issue listing what changed (you get an email if notifications are on).

When you've reviewed and updated the cards: **Actions > Weekly policy check > Run workflow**, check **approve**, run. The banners clear.

Limitation: PARS sometimes publishes a revised section at a new address. The watcher only sees the addresses in `watch/policy-sources.json`, so update those links when you find a newer version.

## Department phones: first-time setup

- Open **Settings & My Info** and enter rank, last name, and employee number. These fill in the interview introductions, video file names, and timer logs.
- Pick a reminder voice and tap **Test voice**.
- On the **Contacts** card, tap **Load on-call schedule (.docx)** and choose the CFIT schedule the facility sends out. It stays on that phone only. Load the new file when a new schedule comes out.
- The first time someone records an interview, Chrome asks for camera and microphone permission. Videos save to **Downloads**.

## Adding forms and phone numbers

- **Contacts:** edit `CONTACTS` in `data.js` (IAB, JIU, and anything else). Never put personal cell numbers there; the site is public.
- **Forms:** edit `FORMS` in `data.js`. Put a direct eForms link in `eforms`. To add a stored backup copy, create a `forms` folder, add the blank PDF (for example `forms/SH-J-480.pdf`), and set `copy: "forms/SH-J-480.pdf"`. The Forms button shows on desktop only.

## Policy text

`policytext.js` holds the "Show policy text" excerpts. Entries marked `exact: true` are word-for-word. Entries marked `exact: false` are labeled summaries with a PARS link. To replace one with exact text, print the PARS section to PDF and paste the wording in, then set `exact: true`.

## Editing cards

- All card text is in **`data.js`**. Each card has its on-screen content (`blocks`) and, for pocket cards, its 3x5 print version (`print.front` / `print.back`).
- Set `pocket: true` on any card to add it to the printable set.
- After any change, open `sw.js` and bump `VERSION` (for example `wwasd-v0.1.1`) so phones pick up the update.

## Printing the 3x5 cards

Open the app, tap **Print**, choose the cards, then print double-sided, flip on the **short edge**, paper size 3x5 / index card, margins none.
