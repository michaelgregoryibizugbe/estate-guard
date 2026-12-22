'use strict';

/* ============================================================
   Harmony Haven Estate — backend functions (free tier)

   setRole             callable  root-only role changes (doc + custom claim)
   onAlarmWrite        trigger   SOS / alarm fan-out -> notifications docs
   checkinEscalation   schedule  escalates missed check-ins the app was
                                 offline for (deduped against client)
   onUserCreated       trigger   stamps createdAt + custom claim role

   Deploy: firebase deploy --only functions
   NOTE: deploying functions needs the Blaze plan (a card on file).
   Usage inside the free limits stays at $0 — set a budget alert.
   ============================================================ */

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

const ROOT_ADMINS = ['mikegregibi@gmail.com'];
const ESTATE = 'estates/harmony-haven';
const ROLES = ['resident', 'guard', 'security_coordinator', 'admin', 'root_admin'];

function isRootCaller(context) {
  const t = context.auth && context.auth.token;
  return !!(t && t.email_verified && t.email && ROOT_ADMINS.indexOf(t.email) >= 0);
}

async function fanout(kind, payload) {
  const users = await db.collection(ESTATE + '/users').limit(500).get();
  const batch = db.batch();
  let n = 0;
  users.forEach(function (u) {
    const email = u.get('email');
    if (!email) return;
    const ref = db.collection(ESTATE + '/notifications').doc(kind + '_' + payload.id + '_' + n);
    batch.set(ref, Object.assign({ kind: kind, to: email, ts: Date.now(), read: false }, payload));
    n += 1;
  });
  await batch.commit();
  return n;
}

/* ---------- root-only role assignment (doc + custom claim) ---------- */
exports.setRole = onCall({ cors: true }, async function (request) {
  if (!isRootCaller(request)) throw new HttpsError('permission-denied', 'root admins only');
  const email = String(request.data.email || '').toLowerCase().trim();
  const role = String(request.data.role || '');
  if (!email || ROLES.indexOf(role) < 0) throw new HttpsError('invalid-argument', 'bad email or role');
  const user = await admin.auth().getUserByEmail(email);
  await admin.auth().setCustomUserClaims(user.uid, { role: role });
  await db.doc(ESTATE + '/users/' + user.uid).set({ role: role, roleTs: Date.now() }, { merge: true });
  return { ok: true, email: email, role: role };
});

/* ---------- SOS / alarm fan-out ---------- */
exports.onAlarmWrite = onDocumentWritten(ESTATE + '/alarms/{id}', async function (event) {
  const after = event.data && event.data.after;
  if (!after || !after.exists) return null;
  const before = event.data.before;
  if (before && before.exists) return null; // creates only, ack updates skipped
  const a = after.data();
  const n = await fanout('alarm', {
    id: after.id,
    by: a.by || '',
    byName: a.byName || '',
    loc: a.loc || '',
    lat: a.lat || null,
    lng: a.lng || null,
    kind: a.kind || 'sos'
  });
  console.log('alarm fanout docs written:', n);
  return null;
});

/* ---------- official notice fan-out ---------- */
exports.onNoticeCreated = onDocumentCreated(ESTATE + '/notices/{id}', async function (event) {
  const d = event.data && event.data.data();
  if (!d) return null;
  const n = await fanout('notice', {
    id: event.data.id,
    title: d.subject || d.title || 'Security notice',
    by: d.by || ''
  });
  console.log('notice fanout docs written:', n);
  return null;
});

/* ---------- missed check-in escalation (server side) ----------
   The app escalates on its own when open; this catches the case
   where the member's phone is offline at the deadline. Deduped by
   the client alarm convention: kind 'checkin' + ciId. */
exports.checkinEscalation = onSchedule({ schedule: 'every 1 minutes' }, async function () {
  const now = Date.now();
  const cis = await db.collection(ESTATE + '/checkins')
    .where('active', '==', true).limit(300).get();
  let fired = 0;
  for (const doc of cis.docs) {
    const ci = doc.data();
    const nd = Number(ci.nextDue) || 0;
    const grace = (Number(ci.graceMin) || 15) * 60000;
    if (!nd || now <= nd + grace) continue;
    const dupe = await db.collection(ESTATE + '/alarms')
      .where('kind', '==', 'checkin').where('ciId', '==', doc.id).limit(1).get();
    if (!dupe.empty) continue;
    await db.collection(ESTATE + '/alarms').add({
      by: ci.forEmail || '', byName: ci.forName || '', ts: now,
      loc: 'missed check-in · ' + (ci.safePlace || 'location shared'),
      lat: ci.safeLat || null, lng: ci.safeLng || null,
      ack: false, kind: 'checkin', ciId: doc.id
    });
    fired += 1;
  }
  if (fired) console.log('check-in escalations fired:', fired);
  return null;
});

/* ---------- account hygiene ---------- */
exports.onUserCreated = onDocumentCreated(ESTATE + '/users/{uid}', async function (event) {
  const d = event.data && event.data.data();
  if (!d) return null;
  await event.data.ref.set({ createdAt: d.createdAt || Date.now() }, { merge: true });
  return null;
});
