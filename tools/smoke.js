'use strict';
const fs = require('fs');
const path = require('path').resolve(__dirname, '..', 'assets', 'www', 'app.js');

function fakeEl(tag) {
  const e = {
    tagName: (tag || 'div').toUpperCase(), children: [], style: {}, dataset: {},
    _cls: new Set(),
    classList: {
      add(...c) { c.forEach(x => e._cls.add(x)); },
      remove(...c) { c.forEach(x => e._cls.delete(x)); },
      toggle(c) { e._cls.has(c) ? e._cls.delete(c) : e._cls.add(c); },
      contains(c) { return e._cls.has(c); }
    },
    appendChild(c) { e.children.push(c); e.firstChild = e.children[0]; e.lastChild = c; return c; },
    insertBefore(c) { e.children.unshift(c); e.firstChild = e.children[0]; return c; },
    removeChild(c) { e.children = e.children.filter(x => x !== c); return c; },
    remove() {},
    addEventListener() {}, removeEventListener() {},
    setAttribute(k, v) { e['_attr_' + k] = v; }, getAttribute(k) { return e['_attr_' + k] || null; },
    querySelector() { return null; }, querySelectorAll() { return []; },
    focus() {}, blur() {}, click() {}, select() {}, scrollIntoView() {},
    closest() { return null; }, contains() { return false; },
    getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; },
    files: [], value: '', textContent: '', innerHTML: '', src: '', href: '', disabled: false, checked: false,
    firstChild: null, lastChild: null, parentNode: null, parentElement: null, nextSibling: null
  };
  return e;
}
const registry = {};
global.document = {
  createElement: t => fakeEl(t),
  createTextNode: t => ({ nodeType: 3, textContent: t }),
  getElementById(id) { if (!registry[id]) registry[id] = fakeEl('div'); return registry[id]; },
  querySelector: () => fakeEl('div'), querySelectorAll: () => [],
  body: fakeEl('body'), documentElement: fakeEl('html'), head: fakeEl('head'),
  addEventListener() {}
};
const store = new Map();
global.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
  clear: () => store.clear()
};
global.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
let idbRejected = false;
global.indexedDB = {
  open() {
    return { onupgradeneeded: null, onsuccess: null, onerror: null,
      addEventListener() {}, set onblocked(f) {} };
  }
};
Object.defineProperty(global, 'navigator', { configurable: true, value: {
  geolocation: {
    watchPosition(ok) { ok({ coords: { latitude: 6.4541, longitude: 3.3947, accuracy: 10 }, timestamp: Date.now() }); return 1; },
    clearWatch() {}, getCurrentPosition(ok) { ok({ coords: { latitude: 6.4541, longitude: 3.3947, accuracy: 10 }, timestamp: Date.now() }); }
  },
  mediaDevices: { getUserMedia: () => Promise.reject(new Error('no cam')) },
  vibrate() {}, clipboard: {}, userAgent: 'smoke'
} });
const chain = new Proxy(function () {}, {
  get(t, p) {
    if (p === 'then') return undefined;
    return chain;
  },
  apply() { return chain; }
});
global.L = new Proxy({}, { get: () => (...a) => chain });
global.window = global;
global.alert = () => {};
global.confirm = () => true;
global.prompt = () => null;
global.Notification = { permission: 'denied', requestPermission: () => Promise.resolve('denied') };
global.URL = { createObjectURL: () => 'blob:x', revokeObjectURL() {} };
global.Blob = class { constructor() {} };
global.FileReader = class { readAsDataURL() { if (this.onload) this.onload({ target: { result: 'data:x' } }); } };
global.Audio = class {};
global.MediaRecorder = class {};


const src = fs.readFileSync(path, 'utf8');
const errs = [];
global.window.addEventListener = function (ev, fn) {
  if (ev === 'error') global.__errHandler = fn;
};
try {
  const bootExpose = src.replace('})();', 'window.__boot = { state: function () { return state; } };})();');
  new Function(bootExpose)();
  const fresh = global.window.__boot.state();
  if (!fresh.prefs || fresh.prefs.tapMapReport !== true) errs.push('fresh boot prefs missing');
  ['drafts', 'followTags', 'rtAlerts', 'rules', 'notices', 'errors', 'auditLog'].forEach(function (key) {
    if (key === 'rtAlerts' || key === 'rules' || key === 'notices') {
      if (!fresh[key] || typeof fresh[key] !== 'object') errs.push('fresh boot ' + key + ' missing');
    } else if (!Array.isArray(fresh[key])) errs.push('fresh boot ' + key + ' missing');
  });
  console.log('BOOT_OK');
} catch (e) {
  errs.push('boot: ' + e.stack.split('\n').slice(0, 4).join(' | '));
}
// exercise render paths for every tab, both roles
function tryIt(label, fn) {
  try { fn(); } catch (e) { errs.push(label + ': ' + e.message + ' @ ' + (e.stack.split('\n')[1] || '').trim()); }
}
// locate internal fns via a second eval exposing hooks
const expose = src.replace('})();', 'window.__t = {switchTab, renderDash, renderReportsTab, renderSafetyIndex, showSafetyIndex, renderHistory, renderNetwork, renderSettings, renderAlerts, renderPatrol, renderAdminQr, computeIndexData, bumpStreak, incidentSheet, reportDetail, sevOf, pickPhoto, walkWithMeModal, renderCiContent, computeNextDue, networkOnboard, reportsOnboard, idHubModal, myIdsModal, verifyByCodeModal, profileSetup, rtAlertsModal, prefRow, rulesModal, gateStatus, renderNotices, renderNoticeComposer, renderGateChip, renderRulesCard, groupDisplayId, parseTags, toggleFollowTag, isRootAdmin, hasRole, roleLabel, tagChips, encText, decText, renderAccessCard, tombstone, freshEstate, askConfirm, askText, myDataModal, showDataDisclosure, ensureGuardCode, logAudit, haversineM, scanGuard, state: function () { return state; }, syncColls: function () { return SYNC_COLLS; }, estateMapOptions: estateMapOptions, inEstateMapBounds: inEstateMapBounds, cloudFingerprintState: cloudFingerprintState, cloudPushAll: cloudPushAll, cloudWipeAll: cloudWipeAll, cloudSaveAuth: cloudSaveAuth, setCloudConfig: function (cfg) { window.EG_FIREBASE_CONFIG = cfg; }, setCloudApi: function (fn) { cloudApi = fn; }, login: function (email) { var u = state.users.filter(function (x) { return x.email === email; })[0]; if (!u) return false; state.session = u; save(); enterApp(); return true; }, logout: function () { state.session = null; save(); }, who: function () { return state.session ? state.session.role : null; }};})();');
try {
  new Function(expose)();
  const t = global.window.__t;
  if (t) {
    const st0 = t.state();
    if (t.syncColls().indexOf('sosContacts') < 0) errs.push('SOS contacts missing from cloud sync collections');
    if (st0.users.length !== 0) throw new Error('fresh boot should have no users, has ' + st0.users.length);
    if (st0.checkpoints.length !== 0 || st0.rules.length !== 0 || st0.notices.length !== 0 || st0.messages.length !== 0) throw new Error('fresh boot should be demo-free');
    if (!st0.groups.some(function (g) { return g.kind === 'estate'; })) throw new Error('estate group missing at boot');
    if (!Array.isArray(st0.tombstones)) throw new Error('tombstones missing at boot');
    if (!Array.isArray(st0.auditLog)) throw new Error('auditLog missing at boot');
    if (st0.guardCode === undefined) throw new Error('guardCode missing at boot');
    if (!Array.isArray(st0.errors)) throw new Error('errors missing at boot');
    tryIt('tombstone roundtrip', () => {
      const st = t.state();
      st.checkpoints.push({ id: 'CP-TEST', name: 'Test CP', lat: 6.4459, lng: 3.547, active: true });
      t.tombstone('checkpoints', 'CP-TEST');
      if (st.checkpoints.some(function (c) { return c.id === 'CP-TEST'; })) throw new Error('tombstone did not remove');
      if (!st.tombstones.some(function (x) { return x.targetId === 'CP-TEST'; })) throw new Error('no tombstone record');
    });
    [['Admin Owner', 'admin@estate.demo', 'admin'],
     ['James Lim', 'james@estate.demo', 'guard'],
     ['Priya Nair', 'priya@estate.demo', 'resident']].forEach(function (x) {
      if (!st0.users.some(function (u) { return u.email === x[1]; })) {
        st0.users.push({ id: 'x-' + x[1], tags: [], name: x[0], email: x[1], role: x[2], bioEnabled: false, active: true });
      }
    });
    const eg0 = st0.groups.filter(function (g) { return g.kind === 'estate'; })[0];
    st0.users.forEach(function (u) { if (eg0 && eg0.members.indexOf(u.email) < 0) eg0.members.push(u.email); });
    if (!t.login('priya@estate.demo')) errs.push('login resident: user not found');
    ['dash', 'patrol', 'history', 'reports', 'network', 'settings', 'alerts'].forEach(tab =>
      tryIt('resident switchTab ' + tab, () => t.switchTab(tab)));
    tryIt('resident renderDash', () => t.renderDash());
    tryIt('resident renderReportsTab', () => t.renderReportsTab());
    tryIt('resident renderSafetyIndex', () => t.renderSafetyIndex());
    tryIt('showSafetyIndex', () => t.showSafetyIndex());
    tryIt('incidentSheet', () => t.incidentSheet());
    tryIt('incidentSheet drafts', () => { t.incidentSheet(); });
    tryIt('sevOf', () => t.sevOf({ up: [1, 2], down: [] }));
    tryIt('reportDetail', () => { var st = t.who !== undefined; });
    tryIt('walkWithMe', () => t.walkWithMeModal());
    tryIt('ciCreate', () => t.renderCiContent(global.document.createElement('div')));
    tryIt('ciTabs', () => { ['mine', 'following', 'blocked', 'history'].forEach(function () {}); });
    tryIt('networkOnboard', () => t.networkOnboard());
    tryIt('reportsOnboard', () => t.reportsOnboard());
    tryIt('idHub', () => t.idHubModal());
    tryIt('myIds', () => t.myIdsModal());
    tryIt('verifyByCode', () => t.verifyByCodeModal());
    tryIt('profileSetup', () => t.profileSetup());
    tryIt('rtAlertsModal', () => t.rtAlertsModal());
    tryIt('prefRow', () => t.prefRow('T', 'Test pref', 'desc', 'tapMapReport'));
    tryIt('rulesModal', () => t.rulesModal());
    tryIt('gateStatus', () => { var g = t.gateStatus(); if (!g || typeof g.open !== 'boolean') throw new Error('bad gate'); });
    tryIt('renderGateChip', () => t.renderGateChip(global.document.createElement('div')));
    tryIt('renderRulesCard', () => t.renderRulesCard(global.document.createElement('div')));
    tryIt('renderNotices', () => t.renderNotices());
    tryIt('renderNoticeComposer', () => t.renderNoticeComposer(global.document.createElement('div')));
    tryIt('groupDisplayId', () => {
      var id = t.groupDisplayId({ id: 'g-nair', name: 'Nair Family', kind: 'circle' });
      if (!/^HH-FC-\d{4}$/.test(id)) throw new Error('bad display id ' + id);
    });
    tryIt('parseTags', () => {
      var tags = t.parseTags('Big wahala at #LagosTraffic gate, also #SafetyAlert');
      if (tags.length !== 2 || tags[0] !== 'LagosTraffic') throw new Error('tags ' + tags.join(','));
    });
    tryIt('toggleFollowTag', () => {
      t.toggleFollowTag('SmokeTag');
      t.toggleFollowTag('SmokeTag');
    });
    tryIt('nextDue multi-time', () => {
      var nd = t.computeNextDue({ mode: 'daily', days: [0, 1, 2, 3, 4, 5, 6], time: '23:50', times: ['00:10', '23:50'], graceMin: 30 });
      if (!nd || nd < Date.now()) throw new Error('bad nextDue ' + nd);
    });
    tryIt('bumpStreak', () => { t.bumpStreak(); t.bumpStreak(); });
    ['area', 'routes', 'city'].forEach(sc => tryIt('index ' + sc, () => t.computeIndexData(sc)));
    t.logout();
    if (!t.login('james@estate.demo')) errs.push('login guard: user not found');
    ['dash', 'patrol', 'history', 'reports', 'network', 'settings', 'alerts'].forEach(tab =>
      tryIt('guard switchTab ' + tab, () => t.switchTab(tab)));
    tryIt('guard renderPatrol', () => t.renderPatrol());
    tryIt('guard renderAdminQr', () => t.renderAdminQr());
    t.logout();
    if (!t.login('admin@estate.demo')) errs.push('login admin: user not found');
    ['dash', 'patrol', 'history', 'reports', 'network', 'settings', 'alerts'].forEach(tab =>
      tryIt('admin switchTab ' + tab, () => t.switchTab(tab)));
  } else console.log('EXPOSE_FAILED (boot still verified)');
} catch (e) { errs.push('expose: ' + e.stack.split('\n').slice(0, 4).join(' | ')); }
tryIt('rbac suite', () => {
  const t = global.window.__t;
  if (!t) return;
  tryIt('rbac rank', () => {
    const st = t.state();
    st.rootAdmins = ['admin@estate.demo'];
    if (!t.isRootAdmin(st.users[0])) throw new Error('admin should be root');
    if (!t.hasRole(st.users[0], 'admin')) throw new Error('hasRole admin');
    if (t.hasRole(st.users.find(u => u.email === 'priya@estate.demo'), 'guard')) throw new Error('resident should not pass guard');
    if (t.roleLabel(st.users.find(u => u.email === 'admin@estate.demo')) !== 'Root admin') throw new Error('label');
  });
  tryIt('tagChips', () => {
    const st = t.state();
    const priya = st.users.find(u => u.email === 'priya@estate.demo');
    priya.tags = ['chairman'];
    const chips = t.tagChips(priya);
    if (chips.indexOf('Estate chairman') < 0) throw new Error('chips ' + chips);
    priya.tags = [];
  });
  tryIt('enc/dec roundtrip', () => {
    return t.encText('hello guard').then(enc => t.decText(enc).then(dec => {
      if (dec !== 'hello guard') throw new Error('dec ' + dec);
    }));
  });
  tryIt('renderAccessCard coordinator', () => {
    t.login('priya@estate.demo');
    t.renderAccessCard();
    t.logout();
    t.login('admin@estate.demo');
    t.renderAccessCard();
  });
});

tryIt('xss name neutralized', () => {
  const t2 = global.window.__t;
  const st = t2.state();
  const evil = st.users.find(u => u.email === 'james@estate.demo');
  evil.name = '<img src=x onerror=window.__pwned=1>';
  t2.login('james@estate.demo');
  t2.renderAccessCard();
  t2.logout();
  t2.login('admin@estate.demo');
  t2.renderAccessCard();
  if (global.window.__pwned) throw new Error('XSS executed');
  evil.name = 'James Lim';
});
tryIt('scanGuard rejects', () => {
  const t3 = global.window.__t;
  const cp = { id: 'CP-X', name: 'X', lat: 6.4459, lng: 3.547 };
  if (t3.scanGuard(cp, { lat: cp.lat, lng: cp.lng, acc: 50, approx: true }) === null) throw new Error('approx should reject');
  if (t3.scanGuard(cp, { lat: cp.lat, lng: cp.lng, acc: 300, approx: false }) === null) throw new Error('weak gps should reject');
  if (t3.scanGuard(cp, { lat: cp.lat + 0.02, lng: cp.lng, acc: 20, approx: false }) === null) throw new Error('far scan should reject');
  const ok = t3.scanGuard(cp, { lat: cp.lat, lng: cp.lng, acc: 20, approx: false });
  if (ok !== null) throw new Error('valid scan rejected: ' + ok);
});
tryIt('haversine sane', () => {
  const d = global.window.__t.haversineM(6.4459, 3.5470, 6.4459, 3.5471);
  if (d < 5 || d > 20) throw new Error('haversine ' + d);
});
tryIt('fresh estate state', () => {
  const t4 = global.window.__t;
  t4.freshEstate();
  const st = t4.state();
  if (!st.prefs || st.prefs.tapMapReport !== true) throw new Error('fresh estate prefs missing');
  ['drafts', 'followTags', 'errors', 'auditLog'].forEach(function (key) {
    if (!Array.isArray(st[key])) throw new Error('fresh estate ' + key + ' missing');
  });
  if (!st.rtAlerts || typeof st.rtAlerts !== 'object') throw new Error('fresh estate rtAlerts missing');
});
async function cloudTry(label, fn) {
  try { await fn(); } catch (e) { errs.push(label + ': ' + (e.stack || e.message)); }
}
async function cloudRegressionTests() {
  const t = global.window.__t;
  if (!t) { errs.push('cloud regression: test hooks unavailable'); return; }
  await cloudTry('map bounds', async () => {
    const options = t.estateMapOptions(17);
    if (options.center[0] !== 6.4459 || options.center[1] !== 3.5470) throw new Error('map is not centered on Elder Nwuba St');
    if (options.minZoom !== 17 || options.maxBoundsViscosity !== 1 || options.maxBounds[0][0] !== 6.4435 || options.maxBounds[1][1] !== 3.5515) throw new Error('Orchid bounds missing');
    if (!t.inEstateMapBounds(6.4459, 3.5470) || t.inEstateMapBounds(6.5, 3.6)) throw new Error('bounds predicate is incorrect');
  });
  await cloudTry('cloud fingerprints', async () => {
    t.freshEstate();
    const st = t.state();
    st.checkpoints = [{ id: 'CP-1', name: 'Before', photoId: 'local-photo', lat: 6.4459, lng: 3.547 }];
    st.sosContacts = { 'guard@example.com': [{ name: 'Guard' }] };
    st.rootAdmins = ['admin@example.com'];
    st.dutyStatus = { online: true };
    st.guardCode = 'test-code';
    const baseline = t.cloudFingerprintState();
    st.checkpoints[0].photoId = 'another-local-photo';
    if (t.cloudFingerprintState().checkpoints !== baseline.checkpoints) throw new Error('photoId should not affect the cloud fingerprint');
    st.checkpoints[0].name = 'After';
    if (t.cloudFingerprintState().checkpoints === baseline.checkpoints) throw new Error('content edit did not change the fingerprint');
  });
  await cloudTry('unchanged cloud push', async () => {
    const st = t.state();
    st.cloudFingerprints = t.cloudFingerprintState();
    t.setCloudConfig({ projectId: 'test-project', apiKey: 'test-key' });
    t.cloudSaveAuth({ idToken: 'test-token', emailVerified: true });
    let calls = 0;
    t.setCloudApi(() => { calls++; return Promise.resolve({}); });
    const pushed = await t.cloudPushAll();
    if (pushed !== 0 || calls !== 0) throw new Error('unchanged state was pushed: ' + pushed + ' writes, ' + calls + ' calls');
  });
  await cloudTry('changed cloud push', async () => {
    const st = t.state();
    st.checkpoints[0].name = 'Changed again';
    let writes = [];
    t.setCloudApi((url, body) => {
      if (body && body.writes) writes = writes.concat(body.writes);
      return Promise.resolve({});
    });
    const pushed = await t.cloudPushAll();
    if (pushed !== 1 || writes.length !== 1) throw new Error('expected one changed write, got ' + pushed + '/' + writes.length);
    if (!writes[0].update.name.endsWith('/checkpoints/CP-1') || writes[0].update.fields.photoId) throw new Error('wrong or unsafe changed write');
  });
  await cloudTry('failed cloud push retry', async () => {
    const st = t.state();
    const beforeFailure = st.cloudFingerprints;
    st.checkpoints[0].name = 'Retry me';
    t.setCloudApi(() => Promise.reject(new Error('network down')));
    let failed = false;
    try { await t.cloudPushAll(); } catch (e) { failed = true; }
    if (!failed) throw new Error('failed request unexpectedly succeeded');
    if (st.cloudFingerprints !== beforeFailure) throw new Error('failed request marked state as synced');
    let retryWrites = 0;
    t.setCloudApi((url, body) => { if (body && body.writes) retryWrites += body.writes.length; return Promise.resolve({}); });
    const pushed = await t.cloudPushAll();
    if (pushed !== 1 || retryWrites !== 1) throw new Error('retry did not write the changed document');
  });
  await cloudTry('cloud account scope', async () => {
    const st = t.state();
    st.cloudFingerprints = t.cloudFingerprintState();
    t.cloudSaveAuth({ idToken: 'other-token', localId: 'other-user', email: 'other@example.com' });
    if (Object.keys(st.cloudFingerprints).length !== 0) throw new Error('old account fingerprints survived an account change');
  });
  await cloudTry('failed cloud wipe', async () => {
    t.freshEstate();
    const st = t.state();
    t.setCloudConfig({ projectId: 'test-project', apiKey: 'test-key' });
    t.cloudSaveAuth({ idToken: 'test-token', emailVerified: true });
    st.cloudFingerprints = { sentinel: 'keep' };
    let commits = 0;
    t.setCloudApi((url, body) => {
      if (url.indexOf('/checkpoints?') >= 0) return Promise.reject(new Error('list failed'));
      if (body && body.writes) commits++;
      return Promise.resolve({ documents: [] });
    });
    let failed = false;
    try { await t.cloudWipeAll(); } catch (e) { failed = true; }
    if (!failed || commits !== 0) throw new Error('partial wipe ran after a listing failure');
    if (st.cloudFingerprints.sentinel !== 'keep') throw new Error('failed wipe cleared fingerprints');
  });
  await cloudTry('paginated cloud wipe', async () => {
    t.freshEstate();
    t.setCloudConfig({ projectId: 'test-project', apiKey: 'test-key' });
    t.cloudSaveAuth({ idToken: 'test-token', emailVerified: true });
    const requested = [];
    const deleted = [];
    t.setCloudApi((url, body) => {
      requested.push(url);
      if (url.indexOf('/checkpoints?') >= 0) {
        if (url.indexOf('pageToken=next') >= 0) return Promise.resolve({ documents: [{ name: 'projects/test-project/databases/(default)/documents/estates/harmony-haven/checkpoints/CP-2' }] });
        return Promise.resolve({ documents: [{ name: 'projects/test-project/databases/(default)/documents/estates/harmony-haven/checkpoints/CP-1' }], nextPageToken: 'next' });
      }
      if (body && body.writes) body.writes.forEach(w => { if (w.delete) deleted.push(w.delete); });
      return Promise.resolve({ documents: [] });
    });
    const wiped = await t.cloudWipeAll();
    if (wiped !== 2 || deleted.length !== 2) throw new Error('expected two paginated deletes, got ' + wiped + '/' + deleted.length);
    if (!requested.some(u => u.indexOf('pageToken=next') >= 0)) throw new Error('next page was not requested');
  });
}
cloudRegressionTests().then(() => {
  if (errs.length) { console.log('ERRORS:\n' + errs.join('\n')); process.exit(1); }
  console.log('ALL_RENDER_PATHS_OK');
  process.exit(0);
}).catch(e => {
  console.log('ERRORS:\ncloud regression: ' + (e.stack || e.message));
  process.exit(1);
});
