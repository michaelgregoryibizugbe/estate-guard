# Security policy — Harmony Haven Estate

## Reporting a vulnerability
Report to the estate Security Coordinator or the repository owner. Please do not open a public issue for exploitable findings.

## Trust model
- The server-side trust anchor is the `ROOT_ADMINS` allowlist at the top of `firestore.rules`.
  Only those Google accounts can change the root-admin list. Everything else derives from it.
- All Firestore writes require a signed-in account with a **verified email**.
- Clients enforce UX permissions; Firestore rules are the real enforcement. Never rely on the app alone.

## Deploying the rules
1. Put the owner's email in `ROOT_ADMINS` in `firestore.rules`.
2. `npm i -g firebase-tools && firebase login`
3. `firebase deploy --only firestore:rules` (this repo's `firebase.json` / `.firebaserc` point at project `harmony-haven-estate`).

## Known limitations (demo build)
- The root-claim code inside the app is a convenience gate only; the rules allowlist is the enforcement.
- Real-time OTP delivery, push notifications and background location require the native (Capacitor) build.
- The signing keystore in this repo is for demo distribution; production installs must be signed with a privately held keystore.
