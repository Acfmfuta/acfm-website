# ACFM FUTA app (Android and iPhone)

The church's own app, built with **Expo** (React Native). It replaces the first
version in `../android-app/`, which only showed the website in a frame.

## What's in it

| Tab / screen | What it does |
|---|---|
| **Home** | Countdown to the next service, "Remind me", the daily nugget, today's Bible reading, upcoming programmes, latest announcement. Shows "Happening now · Watch live" while a service is on. |
| **Calendar** | Month view of every service and programme. Each one has **Remind me** and **Add to calendar**. |
| **Bible** | A Bible-in-a-Year plan, about 3 chapters a day, with ticks, a streak and progress. The KJV reader keeps every chapter you open on the phone, so it works offline afterwards. |
| **Sermons** | Plays the audio messages, even with the screen off, with a mini player. Also lists service videos and the live stream. |
| **Give** | Church accounts with one-tap **Copy**, the anti-scam notice, and a **Become a partner** pledge that is sent on WhatsApp. |
| **Reminders** (alarm icon) | When to be reminded (1 day, 1 h 30, 1 hour or 30 min before), which services to be reminded about, plus alerts for new programmes, announcements and a daily nugget. |
| **Announcements** (bell icon) | The church's weekly notices. |

## How the church updates the app (no new app version needed)

Everything in the app comes from the website. Anyone who edits the website at
**https://acfmfuta.org/admin/** is also updating the app:

| To change this in the app… | …edit this in /admin |
|---|---|
| Announcements | **📣 Announcements (app)**: new. Each new one also sends a notification to phones. |
| Upcoming programmes | **📅 Programmes & events** (phones are notified about new ones) |
| Sermons | **🎧 Sermons (audio)** |
| Daily nugget | **✨ Sermon excerpts (graphics)**. The app shows a different one each day. |
| Service times | **⚙️ Church info & settings → ⛪ Services** |
| Bank accounts, hotline, partnership text | **⚙️ Church info & settings → 💳 Accounts…** |

Phones pick up changes when the app is opened, and in the background a few times a day.
That is about 2–5 minutes after the website finishes rebuilding.

How reminders work: they are scheduled **on each phone**, so they ring even without
internet. No server, sign-in or monthly bill is needed.

## Trying it on your computer

```powershell
cd mobile
npx expo start --web
```

This opens the app in a browser, which is good for checking screens and content.
Reminders, background checks and lock-screen audio controls only work on a real phone.

## Building the Android app (for Google Play)

Builds run on Expo's free cloud service (EAS), so you don't need Android Studio.

1. Create a free account at https://expo.dev/signup. You type your own password.
2. Sign in from the `mobile` folder:
   ```powershell
   npx eas-cli@latest login
   ```
3. Link the project once:
   ```powershell
   npx eas-cli@latest init
   ```
4. **Use the same signing key as before.** The Play Store listing `org.acfmfuta.app`
   is tied to `android-app/acfmfuta-upload.keystore`. Run:
   ```powershell
   npx eas-cli@latest credentials
   ```
   Choose *Android → production → Keystore → Upload a keystore*. Give it the
   keystore file, the alias `acfmfuta` and your password. You type the password yourself.
5. Make a test APK for your phone:
   ```powershell
   npx eas-cli@latest build -p android --profile preview
   ```
   Then make the Play Store bundle (`.aab`):
   ```powershell
   npx eas-cli@latest build -p android --profile production
   ```
   Each build gives you a download link.
6. Upload the `.aab` in Play Console as a new release. In `app.json`, raise
   `android.versionCode` by 1 for every upload. It starts at 2, because the first
   app used 1.

## Fixing small things without a new store release

Text, colours and screens (JavaScript changes) can be pushed straight to phones with
`npx eas-cli@latest update --channel production`. New phone features (native modules)
still need a new build.

## iPhone

The same code runs on iPhone. Publishing it needs an Apple Developer account
(US$99/year) and `npx eas-cli@latest build -p ios`.

## For developers

- Expo SDK 58, Expo Router (`src/app`), TypeScript. Logic lives in `src/lib/`:
  - `api.ts`: website data and the offline cache.
  - `schedule.ts`: service rules turned into dates.
  - `reminders.ts`: local notifications.
  - `background.ts`: new-content checks.
  - `bible.ts`: the reading plan and KJV text from bible-api.com.
- Data source: `https://acfmfuta.org/data/*.json`, written by `../scripts/build.mjs`.
- Check the code before a build: `npx tsc --noEmit` and `npx expo lint`.
