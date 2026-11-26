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

1. **Settings > Actions > General > Workflow permissions**: choose *Read and write permissions* and check *Allow GitHub Actions to create and approve pull requests*. Save.
2. **Actions** tab > *Weekly policy check* > **Run workflow** (leave "approve" unchecked). The first run records today's version of every linked policy page as the baseline and saves the page text.

After that it runs every Monday.

**Automatic:** the current text of each linked PARS page is saved to `policy-live.json`. In the app it shows under **Current text from PARS** on each card, marked with the date it was updated.

**When a page changes:**
- The cards that cite it show a yellow **"Policy revised – under review"** banner in everyone's app.
- If the Anthropic key is set up (below), Claude drafts updated card wording and GitHub opens a **pull request** showing each card's before and after. GitHub emails you.
  - **Approve:** read the changes against the policy, then **Merge**. The cards update in everyone's app and the banner clears.
  - **Reject:** **Close** the pull request, fix the cards by hand in `data.js`, then run the workflow with **approve** checked.
- Without the key, GitHub opens an issue instead; update the cards by hand and run the workflow with **approve** checked.

Approved drafts are stored in `card-updates.js`, separate from `data.js`. Deleting an entry there puts that card back to the `data.js` version.

### Set up the Anthropic key (for drafted card changes)
1. Go to **console.anthropic.com**, create an account, and add a small prepaid balance (Billing). A typical draft costs a few cents.
2. **API Keys > Create Key**. Copy it.
3. In the GitHub repo: **Settings > Secrets and variables > Actions > New repository secret**. Name: `ANTHROPIC_API_KEY`. Paste the key. Save.

The draft only changes what the policy change requires, never touches the interactive tools, and is checked before it is offered. Nothing reaches the app until you merge.

Limitation: PARS sometimes publishes a revised section at a new address. The watcher only sees the addresses in `watch/policy-sources.json`, so update those links when you find a newer version.

## WRAP and Safety Chair: shared log (concept demo)
- **Partners:** each phone keeps its own copy of the log and keeps working offline. *Show my QR* on one phone, *Scan partner's QR* on the other (long logs show a short series of codes that change automatically). Scan both ways to merge. Entries are never duplicated or lost. *Send as file / Open file* does the same through the phone's share menu. A new phone can join from the timer's start screen.
- **Medical entry:** hand the phone to healthcare staff. They enter the assessment, name, title, and employee or license number. The entry is locked once saved. The phone remembers staff who entered before.
- **Form details:** header, personnel, locations, and force fields for the SH-J-480 or SH-R-637. They merge between phones like the log.
- **Email form (PDF):** builds the completed form as a PDF and opens the share menu with it attached. Use department email only. *Save / print PDF* downloads it.
- The PDF is marked as prepared from the device log (concept demo).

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

## What's new in v0.3
- **Camera:** rear camera by default; small corner window (tap to enlarge, drag to any corner); Record/Stop bar pinned to the bottom so you can scroll the questions.
- **Force Package Tracker:** multiple packages, URN / Reference / eForce tracking #, inmates and booking numbers, four deadline check-offs, red/amber/green list, home banner and header badge. "Add to calendar" makes an .ics file with reminders (URN and reference numbers only). Optional notification when the app opens (Settings).
- **Notifications:** CFIT box (Cat 2 and 3) with today's on-call from the built-in roster; CFRT business hours (323) 526-5510, after hours the on-call Lt via the DOC (213) 229-2222; IAB (323) 890-5300.
- **Inmate Death:** step-by-step, call log in SH-J-431 order, homicide sheet, SH-J-431 info, Inmate Death Book checklist (8 copies), What Happens Next, and letter-size printing (cover, tab pages, prefilled medical records request, 431 info). The timeline itself stays in Word/Excel.
- **Share:** Settings › Share this app shows a QR code. Android shows an Install button; iPhone shows Add to Home Screen steps.
- The site is marked noindex (robots.txt plus meta tag). It is still public to anyone with the link.

## Updating the CFIT roster
The roster lives in `cfit-roster.js`. When a new schedule comes out, either load the .docx on the phone (Contacts › Load a newer schedule) or replace `cfit-roster.js` with a regenerated one. After the last date on the roster, the app says to contact the on-call Lt.


## v0.3.1
- Side menu: Pocket Cards group at the top (with Print pocket cards); stars removed.
- Settings › Interview camera: default position, size (Small/Medium/Large), and start enlarged.
- New Inmate Death pocket card. Front prints sideways (turn the card to read it); add `frontSide: true` to any card's `print` to do the same.
