'use strict';

/* ============================================================
   Harmony Haven Estate — one-command estate bootstrap
   Creates the estate skeleton in Firestore: root admins doc,
   the 10 estate rules, patrol checkpoints, guard join code.

   Run ON YOUR MACHINE (never commit the key file):
     1. Firebase console -> Project settings -> Service accounts
     2. "Generate new private key" -> save as service-account.json
        next to this script (it is git-ignored)
     3. npm install firebase-admin
     4. node tools/seed-estate.js
   ============================================================ */

const fs = require('fs');
const path = require('path');

const keyPath = path.resolve(__dirname, 'service-account.json');
if (!fs.existsSync(keyPath)) {
  console.error('Missing tools/service-account.json — see the steps in this file header.');
  process.exit(1);
}
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(require(keyPath)) });

const db = admin.firestore();
const ESTATE = db.collection('estates').doc('harmony-haven');

const RULES = [
  'Every resident and visitor must present a valid estate ID at the gate.',
  'All vehicles are subject to inspection at the estate gate.',
  'Patrol guards must scan every checkpoint QR along their route per shift.',
  'Solicitation and unauthorised hawking are not permitted within the estate.',
  'Domestic staff must be registered with the estate office and wear their tags.',
  'Noise nuisances are prohibited between 10:00 PM and 6:00 AM.',
  'Speed limit within the estate is 20 km/h.',
  'Construction and renovation work is permitted only between 8:00 AM and 6:00 PM on weekdays.',
  'Report suspicious activity to the estate security immediately via the app or the hotlines.',
  'The Residents Association rules and estate levies apply to every household.'
];

const CHECKPOINTS = [
  { name: 'Main Gate', lat: 6.441285, lng: 3.552184, radiusM: 60 },
  { name: 'Orchid Hotel Road Junction', lat: 6.442813, lng: 3.554007, radiusM: 60 },
  { name: 'Elder Nwuba Close Entrance', lat: 6.440707, lng: 3.550923, radiusM: 50 },
  { name: 'Perimeter Fence — North', lat: 6.442041, lng: 3.551418, radiusM: 50 },
  { name: 'Perimeter Fence — South', lat: 6.440032, lng: 3.553411, radiusM: 50 },
  { name: 'Service Gate', lat: 6.441662, lng: 3.553607, radiusM: 40 }
];

async function main() {
  const batch = db.batch();

  batch.set(ESTATE, { name: 'Harmony Haven Estate', estateId: 'harmony-haven', seededTs: Date.now() });

  batch.set(ESTATE.collection('meta').doc('rootAdmins'), {
    emails: ['mikegregibi@gmail.com'], updatedTs: Date.now()
  });
  batch.set(ESTATE.collection('meta').doc('guardCode'), {
    code: 'HH-GUARD-' + Math.floor(1000 + Math.random() * 9000), updatedTs: Date.now()
  });
  batch.set(ESTATE.collection('meta').doc('dutyStatus'), { gate: 'open', updatedTs: Date.now() });

  RULES.forEach(function (text, i) {
    batch.set(ESTATE.collection('rules').doc('rule' + (i + 1)), {
      n: i + 1, text: text, ts: Date.now()
    });
  });

  CHECKPOINTS.forEach(function (cp, i) {
    batch.set(ESTATE.collection('checkpoints').doc('cp' + (i + 1)), {
      name: cp.name, lat: cp.lat, lng: cp.lng, radiusM: cp.radiusM, ts: Date.now()
    });
  });

  await batch.commit();
  console.log('Estate seeded: rules=' + RULES.length + ' checkpoints=' + CHECKPOINTS.length +
    ' + rootAdmins + guardCode. Your account becomes root by signing up with mikegregibi@gmail.com' +
    ' and entering the root claim code, or set claims via the setRole function.');
  process.exit(0);
}

main().catch(function (e) { console.error(e); process.exit(1); });
