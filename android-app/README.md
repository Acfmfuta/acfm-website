# ACFM FUTA Android app

This folder holds the Android app for **acfmfuta.org**. The app is a "Trusted Web
Activity": when someone opens it, it shows the live website full-screen, with no
browser address bar. When you change the website, the app shows the change at once.
You don't need to publish an app update.

- App name: **ACFM FUTA**
- Package id (the app's permanent ID on Google Play): `org.acfmfuta.app`
- Opens: `https://acfmfuta.org/`
- Colours and icons come from the website's `manifest.webmanifest`.

## The files that matter

| File | What it is |
|---|---|
| `app-release-signed.apk` | The app for **testing on a phone**. |
| `app-release-bundle.aab` | The app for **uploading to Google Play**. |
| `acfmfuta-upload.keystore` | Your **signing key**. See the warning below. |
| `twa-manifest.json` | The app's settings: name, colours, icon, version. |
| `build-app.ps1` | The script that builds the two app files. |
| `../site/.well-known/assetlinks.json` | Proves to Android that the app and the website belong together. |

> ### ⚠️ Keep the signing key safe
> `acfmfuta-upload.keystore` and its password are the only proof that future updates
> come from you. **If you lose either one, you can never update the app again.** You
> would have to publish a brand-new app under a new name.
> - Copy the keystore file to at least two safe places, such as a USB stick and a
>   private cloud folder.
> - Store the password in a password manager.
> - **Never** push the keystore to GitHub or share it. The `.gitignore` in this folder
>   already keeps it out of git.

## Building the app (and rebuilding it later)

Open PowerShell in the website folder (`acfmfuta-website`) and run:

```powershell
powershell -ExecutionPolicy Bypass -File "android-app\build-app.ps1"
```

On the first run it:
1. Creates your signing key. Choose a password, type it twice and write it down.
   Nothing appears on screen while you type. That is normal.
2. Shows Google's Android SDK licence. Read it and type `y` to accept.
3. Builds the app. When it asks for the "KeyStore password" and the "Key password",
   type the same password both times.

The first build takes 5–15 minutes. Later builds are faster.

**Updating the app later.** You only need this if you change the app itself, such as
its name, icon or colours. Website changes don't need it. In `twa-manifest.json`,
raise `appVersionCode` by 1 (for example 1 → 2) and change `appVersionName` (for
example "1.0.1"). Then run the script again and upload the new `.aab`.

---

## Step 1: Test the app on an Android phone

1. Copy `app-release-signed.apk` to the phone. You can send it to yourself on
   WhatsApp or by email, or use a USB cable.
2. On the phone, tap the file. Android asks you to allow installs from that app
   (for example Files or WhatsApp). Allow it.
3. Tap **Install**, then open **ACFM FUTA**.

Until Step 2 is done, the app shows a small browser bar at the top. That is
expected. The bar goes away once `assetlinks.json` is live.

## Step 2: Put `assetlinks.json` on the website

The file `site/.well-known/assetlinks.json` tells Android: "the app
`org.acfmfuta.app` signed with this key belongs to acfmfuta.org". Android checks it
before it hides the browser bar.

1. Push the website to GitHub as usual. The build copies the file to
   `https://acfmfuta.org/.well-known/assetlinks.json`.
2. After a few minutes, open that address in a browser. You should see a short
   text file, not a "404" page.
3. To make the phone check again: uninstall the test app, install it again, and
   open it. The browser bar should be gone.

## Step 3: Create a Google Play developer account (you do this)

1. Go to <https://play.google.com/console/signup> and sign in with the Google
   account the church will own the app with. A shared church account is better
   than a personal one.
2. Choose **Organization** if the church has its official registration documents
   ready. Otherwise choose **Personal**.
3. Pay the one-time **US$25** fee and complete identity verification. Google can
   take a few days to approve the account.

> New *personal* accounts must run a **closed test with at least 12 testers for
> 14 days** before Google lets them publish to everyone. Ask 12+ church members
> with Android phones to join the test early. *Organization* accounts don't have
> this rule.

## Step 4: Upload the app and fill in the store listing

1. In Play Console, click **Create app**. Enter the name "ACFM FUTA", choose
   **App** and **Free**, and accept the declarations.
2. Go to **Test and release → Production** (or **Closed testing** first, see
   the note above) and click **Create new release**.
3. When asked about **Play App Signing**, keep Google's recommended option. Upload
   **`app-release-bundle.aab`**.
4. Fill in the **Store listing**:
   - Short description (up to 80 characters) and full description.
   - App icon, 512×512: use `store_icon.png` in this folder.
   - Feature graphic, 1024×500.
   - At least 2 phone screenshots. Take them on your test phone.
5. Complete the **App content** forms:
   - **Privacy policy URL**: this is required. A privacy page on acfmfuta.org works.
   - Ads: answer "No".
   - Content rating questionnaire.
   - Target audience.
   - Data safety form.
6. Send the release for review. Reviews usually take a few days.

## Step 5: Add Google's key to `assetlinks.json` (important)

With Play App Signing, Google re-signs the app with **its own key** before
installing it on people's phones. Your `assetlinks.json` must therefore list
**both** keys. If it doesn't, people who install from the Play Store will see a
browser bar.

1. In Play Console, open your app → **Test and release → App integrity → App
   signing**.
2. Under **App signing key certificate**, copy the **SHA-256 certificate
   fingerprint**. It looks like `AB:CD:12:...`.
3. In `site/.well-known/assetlinks.json`, add it to the list after the
   fingerprint that is already there. Add a comma between the two and put
   quotes around each:

   ```json
   "sha256_cert_fingerprints": [
     "THE-FINGERPRINT-ALREADY-THERE",
     "PASTE-GOOGLE'S-FINGERPRINT-HERE"
   ]
   ```

4. Push the website again. Install the app from the Play Store and check that
   there is no browser bar.

---

### If something goes wrong

- **Build error mentioning `jcenter.bintray.com`**: that old library server has
  shut down. In `android-app/build.gradle`, replace both `jcenter()` lines with
  `mavenCentral()`. This can happen if the project files are generated again,
  for example after you change `twa-manifest.json`.

- **The browser bar is still showing**: open
  `https://acfmfuta.org/.well-known/assetlinks.json` and check that it loads and
  lists both fingerprints. Then clear the app's data on the phone, or reinstall it.
- **The build failed**: copy the red error text and ask for help.
- **You forgot the keystore password**: it can't be recovered. Ask Google Play
  support to reset your *upload* key. This is only possible because Play App
  Signing is on.
