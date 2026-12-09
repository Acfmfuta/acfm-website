# ACFM FUTA website: how to update it

Everything on acfmfuta.org can be changed from the dashboard at **https://acfmfuta.org/admin/**, with no coding. When you click **Save** (or **Publish**), the change goes to GitHub and the live site updates by itself in about **2 minutes**.

---

## 1. First-time setup (once per person)

The dashboard signs in with a GitHub "access token". It works like a password that only lets the dashboard edit this website.

1. Sign in to GitHub as **Acfmfuta**, or as your own account if it has been added as a collaborator (see section 5).
2. Open **https://github.com/settings/personal-access-tokens/new**
3. Fill it in:
   - **Token name:** `ACFM website dashboard`
   - **Expiration:** 1 year (set a reminder to make a new one before it expires)
   - **Repository access:** *Only select repositories* → **Acfmfuta/acfm-website**
   - **Permissions → Repository permissions → Contents:** **Read and write**
4. Click **Generate token**, then **copy** it. GitHub only shows it once.
5. Go to **https://acfmfuta.org/admin/** and choose **Sign in with Access Token**. Paste the token and sign in.

The browser remembers you, so next time you go straight in. Never share the token, and never post it in a chat or group. If one leaks, delete it on GitHub (Settings → Developer settings → Personal access tokens) and make a new one.

---

## 2. What you can update

| Dashboard section | What it controls |
|---|---|
| 📅 **Programmes & events** | Upcoming programmes, with banner/flyer, date and time, venue, a special account, a needs/budget list and photos. A programme hides itself automatically once its end date passes. |
| 🎧 **Sermons (audio)** | Upload MP3 messages with title, preacher, series and date. |
| ✨ **Sermon excerpts** | Sermon graphics for the home-page slider and the Sermon Excerpts page. |
| 💛 **Recorded gifts** | Finance team only: record real gifts for the "Recent gifts" feed. Untick *Show name* to keep a giver anonymous. |
| 📝 **Blog** | Study notes, sermon notes and manuals, each with a cover image. |
| ⚙️ **Church info & settings** → 🖼️ Gallery | Photo albums. |
| ⚙️ → 💳 Accounts, socials, live stream & partnership | Bank accounts, hotline, WhatsApp, social links, Food in the House, special requests, partnership text. |
| ⚙️ → 🏗️ Building project | "Raised so far", target, renders, plans and budget. |
| ⚙️ → ⛪ Services, leadership, units & departments | Service times, monthly specials, leaders (with photos), units, departments. |
| ⚙️ → 📚 Library | Book catalogue and librarian. |

YouTube livestreams and videos appear on the site **automatically**. You don't need to add them.

---

## 3. Common tasks

### Add an upcoming programme
1. **📅 Programmes & events → New Programme**.
2. Fill in the title, start and end date/time, venue and a short summary.
3. **Banner:** upload the flyer. Large photos are shrunk automatically.
4. Optional: choose a **special account** if donations for this programme must go to a different account, then add a **needs list** (items and costs).
5. Click **Save**. The programme appears on the home page and the Programmes page, gets its own page, and is removed by itself when it ends.

### Update the building fund
**⚙️ → 🏗️ Building project → Raised so far** → type the new amount (numbers only, e.g. `1250000`) → **Save**. The progress bars across the site update.

### Add a blog post / study note
**📝 Blog → New** → title, category, cover image, then write the body. Use the toolbar for **bold**, headings and lists. **Save**.

### Add photos to the gallery
**⚙️ → 🖼️ Gallery** → open an album (or **Add album**) → **Add photo** → upload → **Save**.

### Change service times or add a leader
**⚙️ → ⛪ Services, leadership, units & departments** → edit the entry, or use **Add** at the bottom of a list → **Save**.

### Record a gift (finance team)
**💛 Recorded gifts → New Gift** → name as it should appear (e.g. *Sister Peace*), amount, what it was towards, date and time → **Save**. Only record gifts that were actually received.

---

## 4. Good habits

- **One change, one save.** If something looks wrong on the site, it's easy to see which save caused it.
- **Wait about 2 minutes** after saving, then refresh the site. On a phone, pull down to refresh.
- **Images:** use clear photos; flyers in portrait or landscape both work.
- **Mistakes can always be undone.** Every save is kept in the history on GitHub (Acfmfuta/acfm-website → *Commits*). Ask the web admin to restore an older version.

---

## 5. Giving someone else access

1. On GitHub as **Acfmfuta**: **Acfmfuta/acfm-website → Settings → Collaborators → Add people** → enter their GitHub username.
2. They accept the email invitation, then follow **section 1** with their own GitHub account.
3. To remove someone, go back to Collaborators and click **Remove**.

---

## 6. If something goes wrong

- **The dashboard says the token is invalid:** it has expired or was deleted. Make a new one (section 1).
- **The site didn't update:** open Acfmfuta/acfm-website → **Actions**. A red ✗ means the build failed. Click it to see why, or send a screenshot to the web admin.
- **The site is down:** check the **Actions** tab, and **Settings → Pages**, which should show acfmfuta.org with "HTTPS enforced".
