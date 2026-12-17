# Lab Manager (version 2: new menu and per-person access)

A free web app for laboratory staff attendance.
- **Google Sheet** stores the data.
- **Google Apps Script** runs the server.
- **GitHub Pages** hosts the website your staff open on their phones.

## What it does
- Staff log in on their **own phone** with their phone number and PIN.
- **Check In / Check Out** works only when the phone's **GPS shows them inside the lab area** (you set the radius).
- Each account is **locked to one phone**. The first phone used becomes the registered one, and other phones are blocked. An admin can **Reset phone** when someone gets a new phone.
- Check-ins after the shift start time plus the grace minutes are marked **LATE**.
- Night shifts are supported: a check-out the next morning closes the previous day's record.
- **Super Admin**: manages labs and Lab Admins, decides which labs or individual staff each admin can access, and decides what each admin may do.
- **Lab Admin**: sees and manages only the staff the Super Admin gave them, and only with the permissions they were given.
- Every login, check-in and change is recorded in the `AuditLog` sheet.


## Menu and access (version 2)
| Menu | Sub-menu | Feature (who can get it) |
|---|---|---|
| Home | Check In / Out | `checkin` (staff ✔, default ON) |
| Attendance | Roster · Monthly View · Over Time · Reports | see roster ✔ · monthly view ✔ · request OT ✔ · approve OT ✖ · reports ✖ · correct attendance ✖ |
| Profile | My Attendance Summary · Leave Balance · Payslips · Leave Request · Account | all ✔ (default ON); approve leave ✖ |
| Payroll | Staff · Pay Setup | ✖ manager only |
| Admin | Staff · Staff Access · Labs · Lab Admins | ✖ manager only (Lab Admins = Super Admin only) |
| Sales / Expenses / Inventory | | ✔ can be given to staff (default OFF) |

✔ = can be given to staff, ✖ = only Super Admin can give it, and only to Lab Admins.

**Who decides**
1. **Super Admin** decides everything. In **Admin → Lab Admins** they tick each admin's features, labs and staff. In **Admin → Staff Access** they can set any staff member's access.
2. **Lab Admin** with "Set staff access" opens **Admin → Staff Access**, picks a staff member and ticks features, one person at a time. An admin can only give features they have themself.
3. A menu only appears when the person has at least one feature in it. The server checks every request too.

Screens marked 🚧 are coming in the next updates: Roster, Over Time, Leave, Payslips, Payroll, Sales, Expenses, Inventory.

## Files
```
apps-script/      ← paste these into Google Apps Script (the server)
  appsscript.json   Config.gs   Setup.gs   Utils.gs   Auth.gs
  Labs.gs   Users.gs   Attendance.gs   Api.gs
index.html  css/style.css  js/config.js  js/api.js  js/app.js   ← the website (GitHub Pages)
```

---

## STEP 1: Create the Google Sheet and the script
1. Go to **sheets.google.com** and create a blank sheet. Name it `Lab Manager DB`.
2. Click **Extensions → Apps Script**.
3. Click ⚙ **Project Settings** and tick **"Show appsscript.json manifest file in editor"**.
4. Go back to **Editor** (`< >`):
   - Open `appsscript.json` and replace everything with the content of `apps-script/appsscript.json`.
   - Rename `Code.gs` to `Config.gs` and paste `Config.gs`.
   - Click **+ → Script** for each remaining file: `Setup`, `Utils`, `Auth`, `Labs`, `Users`, `Attendance`, `Api`. Paste each file's content.
5. Click 💾 **Save**.

## STEP 2: Create your Super Admin
1. Open `Setup.gs` and change `phone` and `pin` in `FIRST_SUPER_ADMIN`.
2. Choose **`setup`** in the function dropdown at the top and click **▶ Run**.
3. Google asks for permission. Click **Review permissions**, choose your account, then **Advanced → Go to (project) → Allow**.
4. Your sheet now has the tabs `Labs`, `Users`, `Attendance` and `AuditLog`.

## STEP 3: Publish the server (Web App)
1. Click **Deploy → New deployment**.
2. ⚙ Select type: **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
4. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. Test: open the URL in a browser. You should see `{"ok":true,...}`.

> **Updating server code later:** use **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy**. The URL stays the same. Choosing "New deployment" again creates a new URL.

## STEP 4: Put the website on GitHub (free link)
1. Create a free account at **github.com**.
2. Click **+ → New repository** and name it `lab-manager`. Choose **Public** (GitHub Pages is free for public repos), then **Create**.
3. Click **"uploading an existing file"** and drag in `index.html`, `README.md` and the `css`, `js` and `apps-script` folders. Click **Commit changes**.
4. Open `js/config.js` in GitHub, click ✏, paste your Web app URL in place of `PASTE_YOUR_WEB_APP_URL_HERE`, and commit.
5. Go to **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
6. After 1–2 minutes your app is live at:
   **`https://YOUR-USERNAME.github.io/lab-manager/`**

> The repo is public, so **never put real PINs or passwords in files you upload.** After the first login, clear the PIN in `Setup.gs` (`pin: ''`) before uploading it. The server checks every request, so a public website is safe.

## STEP 5: First login and setup in the app
1. Open your GitHub link and log in with the Super Admin phone and PIN. You'll be asked to set a new PIN.
2. **Labs tab → + Add lab**: stand inside the lab and press **📍 Use my current location**. Then set:
   - Radius: 50–150 m is typical. Use a larger value if GPS indoors is weak.
   - Shift start and end times, and the grace minutes before someone counts as late.
3. **Admins tab → + Add admin**: tick what they can do (View attendance, Correct attendance, Manage staff) and which labs or individual staff they can access.
4. **Staff tab → + Add staff**: enter the name, phone, lab and a starting PIN. Give staff the link, their phone number and the starting PIN.

## STEP 6: Staff use
1. Staff open the link on their **own phone** (Chrome on Android, Safari on iPhone).
2. They log in and set their own PIN.
3. They tap **Check In**. When the browser asks for location, they tap **Allow**.
4. Tip: use the browser menu → **Add to Home screen** to make it work like an app.

---

## Common problems
| Message | Fix |
|---|---|
| "Location permission denied" | Phone **Settings → Apps → Chrome (or Safari) → Location → Allow**, then the 🔒 icon in the address bar → **Location → Allow** |
| "You are 240 m from …" | Staff are outside the radius. Check the lab pin on the **Map ↗** link, or increase the radius. |
| "GPS signal is weak" | Go near a window. You can raise `MAX_GPS_ACCURACY_M` in `Config.gs`. |
| "Registered to another phone" | An admin presses **Reset phone** in the Staff tab. This also happens if the staff member cleared browser data or used a different browser. |
| "Setup needed: put your Apps Script URL…" | Edit `js/config.js` on GitHub. |
| Changes to `.gs` files have no effect | Deploy a **New version** (see Step 3). |
| Locked out | In Apps Script run `clearAllSessions`, or fix the user's row in the `Users` sheet. |

## Honest limits
- GPS can be faked with special apps on rooted phones. The phone lock and the audit log make this harder, but no web app can fully stop it.
- Google's free Apps Script quotas are enough for a lab with dozens of staff.
- All data lives in your Google Sheet, so you can filter or export it there anytime.

## Next modules (planned)
Roster → Payroll (uses attendance worked minutes) → Inventory → Sales → Expenses.
The permissions for these already exist in the Admin form.
