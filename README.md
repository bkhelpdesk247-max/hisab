# Hisab

Personal income and expense tracker for Android and computer.

- Record income and expenses with date, payee, payment mode and category
- Automatic categories from the payee name; learns from your corrections
- Receipt photos, read on-device (amount, date, shop) with Tesseract OCR
- Month, year, recurring-expense and receipt views
- Data in your own Firebase project, synced live between phone and computer
- CSV export

## Install on Android

Open the **Releases** page of this repository on your phone, download `Hisab.apk`, and open it.
Android will ask you to allow installs from your browser or file manager the first time.

## Use on computer

Open the GitHub Pages link of this repository (Settings → Pages) and sign in with the same email and password.

## Setup (one time)

1. Create a Firebase project, enable **Authentication → Email/Password** and **Firestore Database**.
2. Paste your web app config into `src/firebase-config.js`.
3. Paste `firestore.rules` into **Firestore → Rules** and publish.
4. Push to `main`. GitHub Actions builds the APK (Releases) and the web version (Pages).
