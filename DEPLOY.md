# Harmony Haven — backend setup, step by step

One action per step. Everything is on free tiers — the only step that
needs a card on file is Blaze (step 6–7), and the budget alert makes sure
it can never actually bill you. Run terminal commands from a copy of this
repository on your PC.

---

## Part 1 — Set up your computer (once)

**Step 1.** Open the terminal / Node.js command prompt on your PC.

**Step 2.** Install the Firebase tool:
```
npm install -g firebase-tools
```

**Step 3.** Log in:
```
firebase login
```
A browser window opens — sign in with **mikegregibi@gmail.com**.

**Step 4.** Download this repo to your PC (GitHub → Code → Download ZIP,
then unzip it), and `cd` into that folder in the terminal.

---

## Part 2 — Turn on the security rules (5 min)

**Step 5.** In the terminal, type:
```
firebase deploy --only firestore:rules,storage
```
Done. The app's data is now locked to verified users, and your Gmail is
the root admin.

---

## Part 2b — Never get charged (2 min)

**Step 6.** Firebase console → bottom-left **Upgrade** → select **Blaze** →
add your card. Blaze is required to run the backend functions, but this
app stays inside the free limits — you pay $0.

**Step 7.** Console → **Billing** → **Budgets & alerts** → **Create
budget** → amount: **1** → alerts at 50% and 100%. You get an email the
moment anything is about to cost money.

---

## Part 3 — Small console settings (5 min)

**Step 8.** Console → **Authentication** → **Templates** → set the sender
name to "Harmony Haven Estate". This is the name on verification and
password-reset emails.

**Step 9.** Console → **App Check** → **Apps** → your Android app →
register with **Play Integrity**. Blocks your database being used outside
the app. Leave it in "monitor" mode for a week — do not click "enforce"
yet.

---

## Part 4 — Build the estate in the database (5 min)

**Step 10.** Console → gear icon **Project settings** → **Service
accounts** → button **"Generate new private key"** → a JSON file downloads.

**Step 11.** Rename that file to `service-account.json` and put it inside
the `tools` folder of your repo copy. This file is a key — never send it
to anyone, never upload it anywhere.

**Step 12.** In the terminal, inside the repo folder:
```
cd tools
npm install firebase-admin
node seed-estate.js
```
Done. The database now has the estate, your admin record, the guard join
code, the 10 estate rules, and 6 patrol checkpoints around 3B Elder Nwuba
St.

---

## Part 5 — Make the Google button work (3 min)

**Step 13.** In the terminal, from the repo folder:
```
keytool -list -printcert -jarfile HarmonyHaven-v3.1-demo.apk | grep SHA-1
```
Copy the SHA-1 string it prints.

**Step 14.** Console → **Project settings** → **General** → your Android
app → **Add fingerprint** → paste the SHA-1 → save.

**Step 15.** Console → **Authentication** → **Sign-in method** →
**Google** → Enable → save.

---

## Part 6 — Switch on the backend functions (2 min, optional today)

**Step 16.** In the terminal, from the repo folder:
```
firebase deploy --only functions
```
This turns on: root-only role changes, SOS fan-out to everyone, notice
fan-out, and missed check-in alerts even when a phone is offline.

Skip it for now if you like — the app still works. Do it any time.

---

## Final check (2 min)

1. Install the APK, sign up with **mikegregibi@gmail.com**
2. Tap the verification link in the email Firebase sends
3. App → Settings → Access control → **Root admins** → enter claim code
4. Firebase console → **Firestore Database** → you should see
   `estates/harmony-haven` with rules, checkpoints and meta inside

If all four pass, the backend is fully live.

---

## What comes later (needs app code, tracked in PRODUCTION_PLAN.md)

- FCM push notification delivery (device token registration + consuming
  the notification docs the functions now write)
- Crashlytics
- Background location for patrol tracking
- OTP email delivery via Brevo (300 emails/day free) or SendGrid
  (100/day free)
