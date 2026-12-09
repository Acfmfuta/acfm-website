# Website forms → Google Sheet, Gmail and Brevo

Takes about 15 minutes, once. Sign in as **acfmfuta@gmail.com** for every step, so the emails come from the church account.

## 1. Make the sheet and paste the script
1. Go to **sheets.new** and name the sheet **ACFM Website Forms**.
2. Menu **Extensions → Apps Script**.
3. Delete what's in `Code.gs`, paste everything from `forms-backend/Code.gs`, and click **Save** (the disk icon).

## 2. Allow it to send email
1. In the toolbar's function list, pick **testSetup** and click **Run**.
2. Google asks for permission: **Review permissions → acfmfuta@gmail.com → Advanced → Go to (unsafe) → Allow**.
   ("Unsafe" only means Google hasn't reviewed a script you wrote yourself.)
3. Check the inbox: an email titled "ACFM forms script is connected" should arrive.

## 3. Put it online
1. Click **Deploy → New deployment**. Click the gear icon and choose **Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone**.
3. Click **Deploy**, then copy the **Web app URL** (it ends in `/exec`).
4. Send that URL to Claude. It goes into the website so the forms send here.

## 4. Connect Brevo (only for people who tick "updates")
1. In Brevo: **Contacts → Lists → Create a list** (for example "Website subscribers"). Note its **ID** number.
2. In Brevo: **your name (top right) → SMTP & API → API Keys → Generate a new API key**. Copy it.
3. Back in Apps Script: **Project Settings (gear on the left) → Script properties → Add script property**
   - Property: `BREVO_API_KEY`   Value: the key you copied
4. In `Code.gs`, change `BREVO_LIST_ID: 0` to your list's ID number and **Save**.
5. **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.**
   (Do this every time you change the code; the URL stays the same.)

Keep the API key private: don't paste it into the code, a chat or an email.

## Using it
- Each form has its own tab: **Prayer & Contact**, **New Here**, **Join a Unit**. New rows say **New** in Status.
- To answer someone: click their row → menu **ACFM → Reply to selected person**. Status changes to "Replied (date)".
  You can also just reply to the notification email in Gmail.
- Newsletters: send them from Brevo to your "Website subscribers" list. Brevo adds the unsubscribe link.
- Limit: a free Gmail account can send about **100 emails a day** from scripts (notifications + thank-yous).
  That's roughly 50 form entries a day. Bulk mail always goes through Brevo, not this script.
