# Harmony Haven — backend deployment guide

Everything is on free tiers. The only step that needs a card on file is
Cloud Functions (Blaze plan) — usage stays inside the free limits, and the
budget alert in step 2 makes sure it can never bill.

Run all `firebase` commands from a copy of this repository on your machine.
Install the CLI once: `npm install -g firebase-tools`, then `firebase login`.

## A. Do now (10 minutes, no card)

1. **Deploy the security rules** — this is the server-side trust anchor.
   Your email is already in `ROOT_ADMINS()` inside `firestore.rules`.
   ```
   firebase deploy --only firestore:rules,storage
   ```
2. **Budget alert** — console → Billing → Budgets & alerts → create budget,
   amount 1 USD, alert at 50% and 100%. You get an email before anything
   could ever bill.
3. **Auth templates** — console → Authentication → Templates: set the sender
   name to "Harmony Haven Estate". Verification and password-reset emails
   are already wired in the app.
4. **App Check** — console → App Check → register the Android app with
   **Play Integrity** (free). Blocks scripts from hitting your Firestore
   outside the app. Enforce after a week of running in "monitor" mode.
5. **Estate seed** —
   ```
   npm install firebase-admin
   # console → Project settings → Service accounts → Generate new private key
   # save the file as tools/service-account.json
   node tools/seed-estate.js
   ```
   Creates the estate doc, root admins doc, guard join code, the 10 estate
   rules and the 6 patrol checkpoints around 3B Elder Nwuba St.
6. **Google sign-in (Android)** — extract your APK signing fingerprint:
   ```
   keytool -list -printcert -jarfile HarmonyHaven-v3.1-demo.apk | grep SHA-1
   ```
   Console → Project settings → Your apps → Android app → add fingerprint.
   Then Authentication → Sign-in method → Google → enable. The in-app
   Google button starts working after this.

## B. Cloud Functions (needs Blaze — card on file, $0 usage)

```
firebase deploy --only functions
```

What you get:
- `setRole` — root-only role assignment (Firestore doc + auth custom claim)
- `onAlarmWrite` — SOS/alarm fan-out into per-member notification docs
- `onNoticeCreated` — official notice fan-out
- `checkinEscalation` — escalates missed check-ins even when the member's
  phone is offline (deduped against the app's own escalation)
- `onUserCreated` — account hygiene stamp

If you prefer not to add a card, skip this — the app keeps working with
client-side escalation and in-app alerts; push fan-out just waits.

## C. Coming with the native (Capacitor) upgrade

These need app code changes, tracked in PRODUCTION_PLAN.md:
- FCM push notification delivery (device token registration + consume
  the notification docs this backend now writes)
- Crashlytics
- Background location for patrol tracking
- In-app OTP email delivery via Brevo (300 emails/day free) or SendGrid
  (100/day free) — delivered as a function once Blaze is on

## Verification checklist

After step A: sign up in the app with `mikegregibi@gmail.com`, verify the
email, open Settings → Access control → Root admins, claim root with the
code, and confirm Settings → Audit shows your actions. Firestore console
should show `estates/harmony-haven` with `rules/`, `checkpoints/`, `meta/`.
