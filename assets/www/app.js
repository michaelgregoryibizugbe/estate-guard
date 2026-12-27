/* EstateGuard demo app — on-device storage backend (localStorage + IndexedDB) */
(function () {
'use strict';

/* ================= helpers ================= */
var $ = function (id) { return document.getElementById(id); };
function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
var ICON_PATHS = {
  apartment: '<path d="M4 21V5l8-3 8 3v16"/><path d="M8 21v-4h8v4"/><path d="M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><path d="M12 17.5v.1"/>',
  attach: '<path d="m8 12 6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l8-8"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2.5h-15L6 16Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  camera: '<path d="M4 7h3l1.5-2h7L17 7h3v12H4V7Z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9h8M8 12h5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  dot: '<circle cx="12" cy="12" r="3"/>',
  draft: '<path d="M6 3h9l4 4v14H6V3Z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
  flame: '<path d="M13 3c1 4-3 5-3 8 0 1.5 1 2 2 2 2 0 3-2 3-4 3 3 4 5 4 7a7 7 0 0 1-14 0c0-5 5-7 8-13Z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5 16c1-2 5-2 6 0M13 10h5M13 14h5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  pin: '<path d="M12 21s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10Z"/><circle cx="12" cy="11" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h3a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.5M8.2 13.2l7.6 4.5"/>',
  shield: '<path d="M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
  star: '<path d="m12 3 2.7 5.5 6 .9-4.4 4.3 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.3 6-.9L12 3Z"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c1-4 3-6 6-6s5 2 6 6M16 5a3 3 0 0 1 0 6M17 14c2 1 3 3 4 6"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m10 21 2-6-3-3 2-5 4 3 3 1M12 15l4 6M9 12l-4 3"/>'
};
function iconSvg(name) {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || ICON_PATHS.dot) + '</svg>';
}
function iconEl(name, cls) {
  var e = el('span', cls);
  e.innerHTML = iconSvg(name);
  return e;
}
function uid() {
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}
function pad(n) { return (n < 10 ? '0' : '') + n; }
function fmtTime(ts) {
  var d = new Date(ts);
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function fmtDT(ts) {
  var d = new Date(ts);
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' }) + ' ' + fmtTime(ts);
}
function fmtDateKey(ts) {
  var d = new Date(ts);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
function sameDay(ts) { return fmtDateKey(ts) === fmtDateKey(Date.now()); }
function fmtAgo(ts) {
  var m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return m + 'm ago';
  var h = Math.round(m / 60);
  if (h < 24) return h + 'h ago';
  return Math.round(h / 24) + 'd ago';
}

function toast(msg, isErr) {
  var t = $('toast');
  t.textContent = msg;
  t.className = isErr ? 'toast err' : 'toast';
  clearTimeout(toast._h);
  toast._h = setTimeout(function () { t.className = 'toast hidden'; }, 2600);
}
function showModal(title, bodyEl) {
  var preferences = title === 'App preferences';
  $('modalTitle').textContent = title;
  $('modalTitle').className = preferences ? 'preferences-title' : '';
  var closeButton = $('modalClose');
  closeButton.textContent = preferences ? '×' : 'Close';
  closeButton.className = preferences ? 'btn modal-x' : 'btn primary';
  closeButton.setAttribute('aria-label', preferences ? 'Close preferences' : 'Close');
  var b = $('modalBody');
  b.innerHTML = '';
  b.appendChild(bodyEl);
  $('modal').classList.remove('hidden');
}
var _mc = $('modalClose'); if (_mc) _mc.setAttribute('aria-label', 'Close');
$('modalClose').addEventListener('click', function () { $('modal').classList.add('hidden'); });
$('modal').addEventListener('click', function (e) {
  if (e.target === $('modal')) $('modal').classList.add('hidden');
});

/* ================= IndexedDB (media blobs) ================= */
function idbOpen() {
  return new Promise(function (resolve, reject) {
    var r = indexedDB.open('eg_media', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('m'); };
    r.onsuccess = function () { resolve(r.result); };
    r.onerror = function () { reject(r.error); };
  });
}
function idbPut(id, blob) {
  return idbOpen().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('m', 'readwrite');
      tx.objectStore('m').put(blob, id);
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { reject(tx.error); };
    });
  });
}
function idbGet(id) {
  return idbOpen().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('m', 'readonly');
      var q = tx.objectStore('m').get(id);
      q.onsuccess = function () { resolve(q.result || null); };
      q.onerror = function () { reject(q.error); };
    });
  });
}
function idbClear() {
  return idbOpen().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('m', 'readwrite');
      tx.objectStore('m').clear();
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { reject(tx.error); };
    });
  });
}

/* ================= state ================= */
var STATE_KEY = 'eg_state_v1';
var ESTATE = { lat: 6.4459, lng: 3.5470, name: 'Harmony Haven Estate', full: 'Harmony Haven Estate, Orchid Rd',
  address: '3B Elder Nwuba St, Lekki - Epe Expy, off Orchid Hotel Road, Lekki Penninsula II, Lekki 106104, Lagos, Nigeria',
  hotline: ['0806 483 9584', '0802 304 4753', '0812 319 5415'],
  assoc: 'Harmony Haven Residents Association', tagline: 'Drive slow. Live safe. Obey the rules.' };

/* Keep every map centered on Elder Nwuba St and inside the Orchid area. */
var MAP_CENTER = [ESTATE.lat, ESTATE.lng];
var MAP_BOUNDS = [[6.4435, 3.5445], [6.4490, 3.5515]];
function estateMapOptions(zoom) {
  return {
    center: MAP_CENTER,
    zoom: zoom || 17,
    minZoom: 17,
    maxZoom: 19,
    maxBounds: MAP_BOUNDS,
    maxBoundsViscosity: 1.0
  };
}
function inEstateMapBounds(lat, lng) {
  return lat >= MAP_BOUNDS[0][0] && lat <= MAP_BOUNDS[1][0] &&
    lng >= MAP_BOUNDS[0][1] && lng <= MAP_BOUNDS[1][1];
}

function suffixDay(n) {
  if (n % 100 >= 11 && n % 100 <= 13) return 'th';
  return n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th';
}


function CPS() { return state.checkpoints; }

function defaultGroups() {
  return [
    { id: 'g-estate', kind: 'estate', name: 'Harmony Haven Estate', code: 'HH-EST1', desc: 'Everyone in the estate — all residents, guards and management.', members: ['admin@estate.demo', 'james@estate.demo', 'sam@estate.demo', 'priya@estate.demo', 'wei@estate.demo', 'raj@estate.demo', 'sara@estate.demo'], createdBy: 'admin@estate.demo' },
    { id: 'g-mcst', kind: 'committee', name: 'Harmony Haven Residents Assoc', code: 'HH-RA', desc: 'Estate management committee — decisions, AGM, budgets, works.', members: ['admin@estate.demo', 'priya@estate.demo', 'wei@estate.demo'], createdBy: 'admin@estate.demo' },
    { id: 'g-nair', kind: 'circle', name: 'Nair Family', code: 'NAIR-1', desc: 'Family & close friends — live location always on.', members: ['priya@estate.demo', 'raj@estate.demo'], createdBy: 'priya@estate.demo' }
  ];
}

function seedState() {
  var s = {
    version: SCHEMA_VERSION,
    users: [],
    session: null,
    checkpoints: [],
    scans: [],
    alarms: [],
    messages: [],
    groups: [{ id: 'g-estate', kind: 'estate', name: 'Harmony Haven Estate', code: 'HH-EST1',
      desc: 'Everyone in the estate — all residents, guards and management.', members: [], createdBy: null }],
    reports: [],
    liveShares: [],
    checkins: [],
    checkinBlocks: [],
    sosContacts: {},
    areaAlerts: [],
    alertsSeen: {},
    dutyStatus: {},
    dutyLog: [],
    mapNews: [],
    cloudSyncedAt: null,
    cloudFingerprints: {},
    registeredBio: [],
    rootAdmins: [],
    tombstones: [],
    guardCode: null,
    auditLog: [],
    errors: [],
    disclosureTs: null,
    streak: { count: 0, lastDay: null },
    ambassador: false,
    rtAlerts: {},
    disclosureSeen: false,
    rules: [],
    notices: [],
    demoSeeded: false
  };
  ensureCoreArrays(s);
  return s;
}

/* ================= schema migrations =================
 * Bump SCHEMA_VERSION and add a step in MIGRATIONS whenever the state
 * shape changes. On boot, every stored state is upgraded in order:
 *   v1 = first release (users/scans/alarms/messages only)
 *   v2 = network, reports, live shares, check-ins, SOS contacts
 *   v3 = hardened defaults + demo seed flag
 *   v4 = streak/ambassador
 *   v5 = saved report drafts
 *   v6 = followed hashtags
 *   v7 = app preferences + real-time alerts permission
 *   v8 = estate rules + official security notices
 *   v9 = re-centred on the real estate address (Lekki)
 *   v10 = map news geolocated around the estate + Lekki copy (current)
 * Old states are backed up under <STATE_KEY>.backup.<version> first.
 */
var SCHEMA_VERSION = 15;

var DEFAULT_PREFS = {
  tapMapReport: true,
  autoSosNear: false,
  showPlaces: true,
  showCircleMap: true,
  clusterRegion: true,
  ciEscalation: true,
  placeAlerts: true,
  safetyNotifs: true,
  theme: 'light'
};

function ensureCoreArrays(s) {
  if (!s || typeof s !== 'object') return s;
  ['scans', 'alarms', 'messages', 'users', 'areaAlerts', 'dutyLog', 'groups', 'reports',
   'liveShares', 'checkins', 'checkinBlocks', 'checkpoints', 'rules', 'notices', 'drafts',
   'followTags', 'mapNews', 'rootAdmins', 'tombstones', 'auditLog', 'errors'].forEach(function (k) {
    if (!Array.isArray(s[k])) s[k] = [];
  });
  ['users', 'groups', 'reports', 'checkins', 'liveShares', 'scans', 'alarms', 'messages'].forEach(function (k) {
    s[k] = s[k].filter(function (x) { return x && typeof x === 'object'; });
  });
  if (s.session === undefined) s.session = null;
  if (typeof s.version !== 'number') s.version = SCHEMA_VERSION;
  if (!s.sosContacts || typeof s.sosContacts !== 'object') s.sosContacts = {};
  Object.keys(s.sosContacts).forEach(function (email) {
    if (!Array.isArray(s.sosContacts[email])) s.sosContacts[email] = [];
  });
  if (!s.dutyStatus || typeof s.dutyStatus !== 'object') s.dutyStatus = {};
  if (s.guardCode === undefined) s.guardCode = null;
  if (s.disclosureTs === undefined) s.disclosureTs = null;
  var now0 = Date.now();
  s.liveShares = s.liveShares.filter(function (ls) { return !ls.until || ls.until > now0; });
  s.liveShares.forEach(function (ls) {
    if (!Array.isArray(ls.path)) ls.path = [];
    if (ls.path.length > 120) ls.path = ls.path.slice(-120);
    if (!ls.audience || typeof ls.audience !== 'object') ls.audience = { type: 'estate', label: 'Whole estate' };
  });
  if (s.alertsSeen && typeof s.alertsSeen === 'object') {
    Object.keys(s.alertsSeen).forEach(function (k) {
      if (!Array.isArray(s.alertsSeen[k])) s.alertsSeen[k] = [];
      if (s.alertsSeen[k].length > 300) s.alertsSeen[k] = s.alertsSeen[k].slice(-300);
    });
  }
  s.users.forEach(function (u) {
    if (!Array.isArray(u.tags)) u.tags = [];
    if (typeof u.email !== 'string') u.email = '';
    if (typeof u.name !== 'string') u.name = u.email || 'Unknown';
    if (typeof u.role !== 'string') u.role = 'resident';
    if (u.active === undefined) u.active = true;
    if (u.bioEnabled === undefined) u.bioEnabled = false;
  });
  s.groups.forEach(function (g) {
    if (!Array.isArray(g.members)) g.members = [];
    if (typeof g.code !== 'string') g.code = '';
    if (typeof g.name !== 'string') g.name = 'Estate group';
    if (typeof g.kind !== 'string') g.kind = 'circle';
  });
  s.reports.forEach(function (r) {
    if (!Array.isArray(r.up)) r.up = [];
    if (!Array.isArray(r.down)) r.down = [];
    if (typeof r.text !== 'string') r.text = '';
    if (typeof r.cat !== 'string') r.cat = 'Other';
  });
  s.checkins.forEach(function (ci) {
    if (!ci.watchers || typeof ci.watchers !== 'object') ci.watchers = { type: 'circle', emails: [] };
    if (!Array.isArray(ci.watchers.emails)) ci.watchers.emails = [];
    if (!Array.isArray(ci.days)) ci.days = [];
    if (!Array.isArray(ci.times)) ci.times = ci.time ? [ci.time] : [];
  });
  if (!s.alertsSeen || typeof s.alertsSeen !== 'object') s.alertsSeen = {};
  if (typeof s.demoSeeded !== 'boolean') s.demoSeeded = false;
  if (typeof s.disclosureSeen !== 'boolean') s.disclosureSeen = false;
  if (!s.streak || typeof s.streak !== 'object') s.streak = { count: 0, lastDay: null };
  if (s.streak.count === undefined) s.streak.count = 0;
  if (s.streak.lastDay === undefined) s.streak.lastDay = null;
  if (s.ambassador === undefined) s.ambassador = false;
  if (!s.registeredBio || typeof s.registeredBio !== 'object') s.registeredBio = [];
  if (s.cloudSyncedAt === undefined) s.cloudSyncedAt = null;
  if (!s.cloudFingerprints || typeof s.cloudFingerprints !== 'object') s.cloudFingerprints = {};
  if (!s.prefs || typeof s.prefs !== 'object') s.prefs = {};
  Object.keys(DEFAULT_PREFS).forEach(function (k) {
    if (s.prefs[k] === undefined) s.prefs[k] = DEFAULT_PREFS[k];
  });
  if (!s.rtAlerts || typeof s.rtAlerts !== 'object') s.rtAlerts = {};
}

var MIGRATIONS = {
  11: function (s) { /* v11 -> v12: remove demo estate data, tombstones for cloud deletes */
    var users = s.users || [];
    var demoOnly = users.length > 0 && users.every(function (u) { return /@estate\.demo$/.test(u.email); });
    if (demoOnly) {
      ['scans', 'reports', 'messages', 'alarms', 'notices', 'rules', 'checkpoints',
       'liveShares', 'checkins', 'checkinBlocks', 'areaAlerts', 'dutyLog'].forEach(function (k) { s[k] = []; });
      s.users = [];
      s.dutyStatus = {};
      s.sosContacts = {};
      s.registeredBio = [];
      s.session = null;
      s.groups = [];
      s.streak = { count: 0, lastDay: null };
      s.rootAdmins = (s.rootAdmins || []).filter(function (e) { return !/@estate\.demo$/.test(e); });
    }
    s.groups = (s.groups || []).filter(function (g) {
      var real = (g.members || []).some(function (m) { return !/@estate\.demo$/.test(m); });
      return real;
    });
    if (!s.groups.some(function (g) { return g.kind === 'estate' && /harmony/i.test(g.name || ''); })) {
      s.groups.unshift({ id: 'g-estate', kind: 'estate', name: 'Harmony Haven Estate', code: 'HH-EST1',
        desc: 'Everyone in the estate — all residents, guards and management.', members: [], createdBy: null });
    }
    if (!Array.isArray(s.tombstones)) s.tombstones = [];
    return s;
  },
  12: function (s) { /* v12 -> v13: audit trail + guard join code */
    if (!Array.isArray(s.auditLog)) s.auditLog = [];
    if (s.guardCode === undefined) s.guardCode = null;
    return s;
  },
  13: function (s) { /* v13 -> v14: crash telemetry, consent record, GPS accuracy */
    if (!Array.isArray(s.errors)) s.errors = [];
    if (s.disclosureTs === undefined) s.disclosureTs = null;
    return s;
  },
  14: function (s) { /* v14 -> v15: remember cloud write fingerprints without changing estate data */
    if (!s.cloudFingerprints || typeof s.cloudFingerprints !== 'object') s.cloudFingerprints = {};
    return s;
  },
  10: function (s) { /* v10 -> v11: rbac - root admins, member tags */
    if (!Array.isArray(s.rootAdmins)) s.rootAdmins = [];
    (s.users || []).forEach(function (u) { if (!Array.isArray(u.tags)) u.tags = []; });
    return s;
  },
  1: function (s) { /* v1 -> v2: introduce network, reports, live shares, check-ins */
    ensureCoreArrays(s);
    [['u-sam', 'Sam Okafor', 'sam@estate.demo', 'guard'],
     ['u-raj', 'Raj Nair', 'raj@estate.demo', 'resident'],
     ['u-sara', 'Sara Osei', 'sara@estate.demo', 'resident']].forEach(function (x) {
      if (!findUserIn(s, x[2])) {
        s.users.push({ id: x[0], name: x[1], email: x[2], role: x[3], bioEnabled: false, active: true });
      }
    });
    if (!s.groups.length) s.groups = defaultGroups();
    var gEstate = null;
    s.groups.forEach(function (g) { if (g.id === 'g-estate') gEstate = g; });
    if (!gEstate) {
      s.groups.unshift(defaultGroups()[0]);
    } else {
      ['sam@estate.demo', 'raj@estate.demo', 'sara@estate.demo'].forEach(function (em) {
        if (gEstate.members.indexOf(em) < 0) gEstate.members.push(em);
      });
    }
    s.messages.forEach(function (m) { if (!m.groupId) m.groupId = 'g-estate'; });
    if (!s.sosContacts['priya@estate.demo']) s.sosContacts['priya@estate.demo'] = ['raj@estate.demo'];
    if (!s.sosContacts['wei@estate.demo']) s.sosContacts['wei@estate.demo'] = ['priya@estate.demo'];
  },
  2: function (s) { /* v2 -> v3: re-run hardening (catches partial states) */
    ensureCoreArrays(s);
    s.users.forEach(function (u) {
      if (u.active === undefined) u.active = true;
      if (u.bioEnabled === undefined) u.bioEnabled = false;
    });
    s.checkpoints.forEach(function (cp) { if (cp.active === undefined) cp.active = true; });
  },
  3: function (s) { /* v3 -> v4: Wahala-style gamification + report capture */
    if (!s.streak || typeof s.streak !== 'object') s.streak = { count: 0, lastDay: null };
    if (s.streak.count === undefined) s.streak.count = 0;
    if (s.streak.lastDay === undefined) s.streak.lastDay = null;
    if (s.ambassador === undefined) s.ambassador = false;
  },
  4: function (s) { /* v4 -> v5: saved report drafts */
    if (!Array.isArray(s.drafts)) s.drafts = [];
  if (!Array.isArray(s.followTags)) s.followTags = [];
  },
  5: function (s) { /* v5 -> v6: followed hashtags */
    if (!Array.isArray(s.followTags)) s.followTags = [];
  },
  6: function (s) { /* v6 -> v7: app preferences + real-time alerts permission */
    if (!s.prefs || typeof s.prefs !== 'object') s.prefs = {};
    Object.keys(DEFAULT_PREFS).forEach(function (k) {
      if (s.prefs[k] === undefined) s.prefs[k] = DEFAULT_PREFS[k];
    });
    if (!s.rtAlerts || typeof s.rtAlerts !== 'object') s.rtAlerts = {};
  },
  7: function (s) { /* v7 -> v8: estate rules + official security notices + Harmony Haven rebrand */
    if (!Array.isArray(s.rules)) s.rules = [];
    if (!Array.isArray(s.notices)) s.notices = [];
    s.groups.forEach(function (g) {
      if (g.name === 'Greenview Estate') { g.name = 'Harmony Haven Estate'; g.code = 'HH-EST1'; }
      if (g.name === 'Greenview MCST') { g.name = 'Harmony Haven Residents Assoc'; g.code = 'HH-RA'; }
    });
  },
  8: function (s) { /* v8 -> v9: move stored demo coordinates from the old placeholder site to the real Harmony Haven address */
    var dLat = ESTATE.lat - 1.33430;
    var dLng = ESTATE.lng - 103.88750;
    function nearOld(lat) { return typeof lat === 'number' && Math.abs(lat - 1.3343) < 0.05; }
    function shift(o) {
      if (!o || typeof o !== 'object') return;
      if (nearOld(o.lat)) { o.lat = Math.round((o.lat + dLat) * 100000) / 100000; o.lng = Math.round((o.lng + dLng) * 100000) / 100000; }
      if (nearOld(o.safeLat)) { o.safeLat = Math.round((o.safeLat + dLat) * 100000) / 100000; o.safeLng = Math.round((o.safeLng + dLng) * 100000) / 100000; }
    }
    (s.reports || []).forEach(shift);
    (s.scans || []).forEach(shift);
    (s.alarms || []).forEach(shift);
    (s.liveShares || []).forEach(shift);
    (s.checkins || []).forEach(shift);
    (s.checkpoints || []).forEach(shift);
  },
  9: function (s) { /* v9 -> v10: geolocate map news around the estate + Lekki street copy */
    var NEWS_POS = [
      [6.44780, 3.54400], [6.44420, 3.54900], [6.44590, 3.54700],
      [6.44850, 3.55100], [6.44380, 3.54520]
    ];
    (s.mapNews || []).forEach(function (n, i) {
      if (n.lat === undefined || n.lat === null) {
        var p = NEWS_POS[i % NEWS_POS.length];
        n.lat = p[0]; n.lng = p[1];
      }
      if (typeof n.title === 'string') n.title = n.title.replace(/Greenview Ave/g, 'Orchid Hotel Road');
      if (typeof n.body === 'string') n.body = n.body.replace(/Greenview Ave/g, 'Orchid Hotel Road').replace(/\bLTA\b/g, 'LASTMA');
    });
    (s.areaAlerts || []).forEach(function (a) {
      if (typeof a.title === 'string') a.title = a.title.replace(/Greenview Ave/g, 'Orchid Hotel Road');
      if (typeof a.body === 'string') a.body = a.body.replace(/Greenview Ave/g, 'Orchid Hotel Road').replace(/\bLTA\b/g, 'LASTMA');
    });
  }
};

function findUserIn(s, email) {
  email = (email || '').trim().toLowerCase();
  for (var i = 0; i < s.users.length; i++) {
    if (s.users[i].email.toLowerCase() === email) return s.users[i];
  }
  return null;
}

function runMigrations(s) {
  if (!s || typeof s !== 'object') return null;
  if (!s.users) return null;
  if (typeof s.version !== 'number') s.version = 1;
  var from = s.version;
  while (s.version < SCHEMA_VERSION) {
    var step = MIGRATIONS[s.version];
    if (!step) break;
    step(s);
    s.version += 1;
  }
  ensureCoreArrays(s);
  if (from !== s.version && s.session === undefined) s.session = null;
  return s;
}

var state = null;
function loadState() {
  var raw = null;
  try {
    raw = localStorage.getItem(STATE_KEY);
  } catch (e) { raw = null; }
  var parsed = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw);
      try {
        localStorage.setItem(STATE_KEY + '.backup.' + (parsed.version || 1), raw);
      } catch (e2) {}
      if (typeof parsed.version === 'number' && parsed.version > SCHEMA_VERSION) {
        parsed = null;
        setTimeout(function () { toast('Data from a newer app version found — install the latest APK', true); }, 1500);
      }
    } catch (e) { parsed = null; }
  }
  state = parsed ? runMigrations(parsed) : null;
  if (!state) {
    state = seedState();
    state.version = SCHEMA_VERSION;
    save();
  }
}
function save() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (e) {
    toast('Storage full — remove large media', true);
  }
}
function currentUser() { return state.session; }

function applyTheme(mode) {
  var theme = mode || (state && state.prefs && state.prefs.theme) || 'light';
  if (theme !== 'dark') theme = 'light';
  document.documentElement.setAttribute('data-theme', theme);
  var light = $('themeLightBtn');
  var dark = $('themeDarkBtn');
  if (light) {
    light.classList.toggle('active', theme === 'light');
    light.setAttribute('aria-checked', theme === 'light' ? 'true' : 'false');
  }
  if (dark) {
    dark.classList.toggle('active', theme === 'dark');
    dark.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
  }
}
function setTheme(mode) {
  if (!state) return;
  if (!state.prefs) state.prefs = {};
  state.prefs.theme = mode === 'dark' ? 'dark' : 'light';
  save();
  applyTheme(state.prefs.theme);
  toast(state.prefs.theme === 'dark' ? 'Dark mode on' : 'Light mode on');
}
$('themeLightBtn').addEventListener('click', function () { setTheme('light'); });
$('themeDarkBtn').addEventListener('click', function () { setTheme('dark'); });

function findUser(email) {
  email = (email || '').trim().toLowerCase();
  for (var i = 0; i < state.users.length; i++) {
    if (state.users[i].email.toLowerCase() === email) return state.users[i];
  }
  return null;
}
function shiftOf(ts) {
  var h = new Date(ts || Date.now()).getHours();
  return (h >= 7 && h < 19) ? 'day' : 'night';
}

/* ================= rbac (root admin, roles, tags) ================= */
var ROLE_RANK = { resident: 0, guard: 1, security_coordinator: 2, admin: 3 };
var ROLE_LABEL = { resident: 'Resident', guard: 'Guard', security_coordinator: 'Security coordinator',
  admin: 'Admin', root_admin: 'Root admin' };
var TAG_DEFS = { chairman: 'Estate chairman', treasurer: 'Estate treasurer',
  security_coordinator: 'Security coordinator' };
var ROOT_CLAIM_CODE = 'HH-ROOT-7412';

function roleRank(u) {
  if (!u) return -1;
  if ((state.rootAdmins || []).indexOf(u.email) >= 0) return 4;
  return ROLE_RANK[u.role] !== undefined ? ROLE_RANK[u.role] : 0;
}
/* note: root_admin rank is only ever granted through the rootAdmins list,
   never through a raw role string on a user record */
function isRootAdmin(u) { return roleRank(u) === 4; }
function hasRole(u, min) { return roleRank(u) >= (ROLE_RANK[min] !== undefined ? ROLE_RANK[min] : 0); }
function roleLabel(u) {
  if (isRootAdmin(u)) return 'Root admin';
  return ROLE_LABEL[u.role] || 'Resident';
}
function userTags(u) { return (u && Array.isArray(u.tags)) ? u.tags : []; }
function tagChips(u) {
  return userTags(u).map(function (t) {
    return '<span class="chip yel">' + (TAG_DEFS[t] || t) + '</span>';
  }).join(' ');
}

/* ================= secure messages (AES-GCM at rest + in cloud) ================= */
var EG_MSG_SECRET = 'HH-msg-v1|a3e635|estate';
var _msgKey = null;
var _msgDecCache = {};
function msgKey() {
  if (_msgKey) return Promise.resolve(_msgKey);
  if (typeof crypto === 'undefined' || !crypto.subtle) return Promise.resolve(null);
  var enc = new TextEncoder();
  return crypto.subtle.importKey('raw', enc.encode(EG_MSG_SECRET), 'PBKDF2', false, ['deriveKey'])
    .then(function (base) {
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: enc.encode('harmony-haven-estate'), iterations: 60000, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    })
    .then(function (k) { _msgKey = k; return k; })
    .catch(function () { return null; });
}
function b64(buf) {
  var bytes = new Uint8Array(buf), bin = '';
  for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function ub64(s) {
  var bin = atob(s), bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
function encText(plain) {
  return msgKey().then(function (k) {
    if (!k) return plain;
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(plain))
      .then(function (ct) { return 'eg1.' + b64(iv) + '.' + b64(ct); });
  });
}
function decText(s) {
  if (typeof s !== 'string' || s.indexOf('eg1.') !== 0) return Promise.resolve(s);
  if (_msgDecCache[s] !== undefined) return Promise.resolve(_msgDecCache[s]);
  return msgKey().then(function (k) {
    if (!k) return 'Encrypted message';
    var parts = s.split('.');
    return crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ub64(parts[1]) }, k, ub64(parts[2]));
  }).then(function (pt) {
    var out = new TextDecoder().decode(pt);
    _msgDecCache[s] = out;
    return out;
  }).catch(function () { return 'Encrypted message'; });
}

/* ================= auth ================= */
var regRole = 'resident';
var pendingOtp = null;   // { code, email }
var pendingNew = null;   // new user awaiting OTP

function showAuthView(name) {
  ['authViewLogin', 'authViewRegister', 'authViewOtp', 'authViewBio'].forEach(function (id) {
    $(id).classList.add('hidden');
  });
  $('authScreen').classList.remove('hidden');
  $(name).classList.remove('hidden');
  if (name !== 'authViewOtp' && otpTimer) {
    clearInterval(otpTimer);
    otpTimer = null;
    pendingOtp = null;
  }
}

$('linkRegister').addEventListener('click', function (e) { e.preventDefault(); showAuthView('authViewRegister'); });
$('linkLogin').addEventListener('click', function (e) { e.preventDefault(); showAuthView('authViewLogin'); });
$('linkLogin2').addEventListener('click', function (e) { e.preventDefault(); showAuthView('authViewLogin'); });
$('linkLogin3').addEventListener('click', function (e) { e.preventDefault(); showAuthView('authViewLogin'); });
$('linkResend').addEventListener('click', function (e) {
  e.preventDefault();
  if (pendingOtp) startOtp(pendingOtp.email);
  else showAuthView('authViewLogin');
});
$('btnGoogle').addEventListener('click', function () {
  toast('Google sign-in lands with the Capacitor build - use email + 2FA here', true);
});

function copyCode(txt) {
  var ta = document.createElement('textarea');
  ta.value = txt;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); toast('Copied'); } catch (e) { toast(txt, true); }
  document.body.removeChild(ta);
}

var seg = $('regRoleSeg');
seg.addEventListener('click', function (e) {
  var b = e.target.closest('.segbtn');
  if (!b) return;
  var btns = seg.querySelectorAll('.segbtn');
  for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
  b.classList.add('active');
  regRole = b.getAttribute('data-role');
  var gw = $('regGuardCodeWrap');
  if (gw) gw.classList.toggle('hidden', regRole !== 'guard');
});

$('btnLogin').addEventListener('click', function () {
  var email = $('loginEmail').value.trim();
  if (!email || email.indexOf('@') < 1) { toast('Enter a valid email', true); return; }
  var u = findUser(email);
  if (!u || u.active === false) { toast('Sign-in failed — check the email or register first', true); return; }
  startOtp(u.email);
});

$('btnRegister').addEventListener('click', function () {
  var name = $('regName').value.trim();
  var email = $('regEmail').value.trim();
  if (name.length < 2) { toast('Enter your full name', true); return; }
  if (!email || email.indexOf('@') < 1) { toast('Enter a valid email', true); return; }
  if (findUser(email)) { toast('An account with this email exists', true); return; }
  if (regRole === 'guard') {
    var gc = $('regGuardCode') ? $('regGuardCode').value.trim().toUpperCase() : '';
    if (!state.guardCode || !gc) { toast('Guard registration needs the estate join code — ask the estate owner', true); return; }
    if (gc !== state.guardCode) { toast('Wrong guard join code', true); return; }
  }
  pendingNew = { id: uid(), name: name, email: email, role: regRole, bioEnabled: false, active: true };
  startOtp(email);
});

$('btnOtpVerify').addEventListener('click', function () {
  var code = $('otpInput').value.trim();
  if (!pendingOtp) { showAuthView('authViewLogin'); return; }
  if (pendingOtp.lockUntil && Date.now() < pendingOtp.lockUntil) {
    toast('Too many wrong attempts — wait ' + Math.ceil((pendingOtp.lockUntil - Date.now()) / 1000) + 's', true);
    return;
  }
  if (Date.now() - pendingOtp.ts > OTP_TTL) {
    toast('Code expired - request a new one', true);
    return;
  }
  if (code !== pendingOtp.code) {
    pendingOtp.attempts = (pendingOtp.attempts || 0) + 1;
    if (pendingOtp.attempts >= OTP_MAX_ATTEMPTS) {
      pendingOtp.lockUntil = Date.now() + OTP_LOCK_MS;
      toast('Too many wrong attempts — request a new code in 60s', true);
    } else {
      toast('Wrong code — ' + (OTP_MAX_ATTEMPTS - pendingOtp.attempts) + ' attempts left', true);
    }
    return;
  }
  var u;
  if (pendingNew) {
    state.users.push(pendingNew);
    u = pendingNew;
    pendingNew = null;
    var eg = state.groups.filter(function (g) { return g.kind === 'estate'; })[0];
    if (eg && eg.members.indexOf(u.email) < 0) eg.members.push(u.email);
  } else {
    u = findUser(pendingOtp.email);
  }
  if (!u) { toast('Session error, please sign in again', true); showAuthView('authViewLogin'); return; }
  u.bioEnabled = $('bioOptIn').checked ? true : (u.bioEnabled || false);
  state.session = u;
  save();
  pendingOtp = null;
  enterApp();
});

$('btnBioLogin').addEventListener('click', function () {
  var email = $('loginEmail').value.trim();
  var u = findUser(email);
  if (!u || !u.bioEnabled) { toast('Sign in with email first, then enable biometrics', true); return; }
  showAuthView('authViewBio');
  runBioPad(function (ok) {
    if (ok) {
      state.session = u;
      save();
      enterApp();
    } else {
      toast('Biometric not verified — keep holding', true);
    }
  });
});

function runBioPad(done) {
  var padEl = $('bioPad');
  var timer = null;
  function start(e) {
    if (e) e.preventDefault();
    padEl.classList.add('holding');
    timer = setTimeout(function () {
      cleanup();
      done(true);
    }, 1500);
  }
  function cancel() {
    if (timer) { clearTimeout(timer); timer = null; }
    cleanup();
  }
  function cleanup() {
    padEl.classList.remove('holding');
    padEl.removeEventListener('touchstart', start);
    padEl.removeEventListener('touchend', cancel);
    padEl.removeEventListener('mousedown', start);
    padEl.removeEventListener('mouseup', cancel);
  }
  padEl.addEventListener('touchstart', start);
  padEl.addEventListener('touchend', cancel);
  padEl.addEventListener('mousedown', start);
  padEl.addEventListener('mouseup', cancel);
}

var OTP_TTL = 60000;
var OTP_MAX_ATTEMPTS = 5;
var OTP_LOCK_MS = 60000;
var otpTimer = null;
function startOtp(email) {
  var code = '';
  for (var i = 0; i < 6; i++) code += Math.floor(Math.random() * 10);
  pendingOtp = { email: email, code: code, ts: Date.now(), attempts: 0, lockUntil: 0 };
  $('otpTarget').textContent = email;
  $('otpDemoCode').textContent = code;
  $('otpDemoCode').classList.remove('otp-expired');
  $('otpInput').value = '';
  $('bioOptIn').checked = false;
  showAuthView('authViewOtp');
  if (otpTimer) clearInterval(otpTimer);
  otpTimer = setInterval(function () {
    if (!pendingOtp) { clearInterval(otpTimer); otpTimer = null; return; }
    var left = OTP_TTL - (Date.now() - pendingOtp.ts);
    var elx = $('otpExpiry');
    if (!elx) { clearInterval(otpTimer); otpTimer = null; return; }
    if (left <= 0) {
      elx.textContent = 'Code expired - tap Resend code';
      elx.classList.add('otp-expired');
      $('otpDemoCode').classList.add('otp-expired');
      clearInterval(otpTimer);
      otpTimer = null;
    } else {
      elx.textContent = 'Expires in ' + Math.ceil(left / 1000) + 's';
      elx.classList.remove('otp-expired');
    }
  }, 500);
}

/* ================= app shell ================= */
var currentTab = 'dash';

var SESSION_IDLE_MS = 15 * 60000;
var lastActivity = Date.now();
function touchActivity() { lastActivity = Date.now(); }
['click', 'touchstart', 'keydown'].forEach(function (ev) {
  document.addEventListener(ev, touchActivity, { passive: true });
});
setInterval(function () {
  if (state && state.session && Date.now() - lastActivity > SESSION_IDLE_MS) {
    state.session = null;
    save();
    location.reload();
  }
}, 60000);

function enterApp() {
  $('authScreen').classList.add('hidden');
  $('appScreen').classList.remove('hidden');
  var u = currentUser();
  startGeo();
  switchTab('dash');
  refreshShift();
  refreshDutyChip();
  updateAlertBadge();
  applyRoleTabs();
  checkAlarms();
  setInterval(refreshShift, 60000);
  setInterval(checkAlarms, 5000);
  setInterval(updateAlertBadge, 15000);
  setInterval(radarTick, 1000);
  setInterval(checkinTick, 10000);
  initGuardSim();
  if (!state.disclosureSeen) {
    setTimeout(showDataDisclosure, 800);
  }
  setTimeout(rtAlertsModal, 1200);
  scheduleAutoSync();
}

function showDataDisclosure() {
  var box = el('div');
  box.appendChild(el('p', null, 'This app records your location during patrols, reports and check-ins, photos and media you attach, and the messages you send. Data is stored on this device and synced to the estate cloud.'));
  box.appendChild(el('p', null, 'Who can see it: the estate admins and security coordinators can see patrol logs and reports. Live location is shared only with the audience you choose, and SOS alerts share your location with the whole estate.'));
  box.appendChild(el('p', null, 'You can export or delete your own data anytime in Profile > My data.'));
  var b = el('button', 'btn primary', 'I understand');
  b.addEventListener('click', function () {
    state.disclosureSeen = true;
    state.disclosureTs = Date.now();
    save();
    $('modal').classList.add('hidden');
  });
  box.appendChild(b);
  showModal('How your data is used', box);
}

function myDataModal() {
  var u = currentUser();
  var box = el('div');
  box.appendChild(el('p', 'muted small', 'Everything recorded about you in this estate.'));
  var cnt = el('p', null, (state.scans || []).filter(function (x) { return x.by === u.email; }).length + ' patrol scans · ' +
    (state.reports || []).filter(function (x) { return x.by === u.email; }).length + ' reports · ' +
    (state.messages || []).filter(function (x) { return x.author === u.email; }).length + ' chat messages');
  box.appendChild(cnt);
  var ex = el('button', 'btn ghost', 'Export my data (JSON)');
  ex.addEventListener('click', function () {
    var mine = {
      user: { name: u.name, email: u.email, role: u.role, tags: u.tags || [] },
      scans: (state.scans || []).filter(function (x) { return x.by === u.email; }),
      reports: (state.reports || []).filter(function (x) { return x.by === u.email; }),
      messages: (state.messages || []).filter(function (x) { return x.author === u.email; }),
      checkins: (state.checkins || []).filter(function (x) { return x.forEmail === u.email || x.byEmail === u.email; })
    };
    var ta = document.createElement('textarea');
    ta.value = JSON.stringify(mine, null, 2);
    ta.style.width = '100%';
    ta.style.height = '160px';
    ta.style.fontSize = '11px';
    box.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); toast('Your data copied to clipboard'); } catch (e) {}
    ex.disabled = true;
  });
  box.appendChild(ex);
  if (!isRootAdmin(u)) {
    box.appendChild(el('p', 'muted small', 'Deleting your account removes you from the estate, its groups and your patrol history. Admins are removed by another admin.'));
    var d = el('button', 'btn danger', 'Delete my account');
    d.addEventListener('click', function () {
      askConfirm('Delete my account', 'This removes your account, group memberships and patrol history from the estate. This cannot be undone.', function () {
        tombstone('users', u.id);
        (state.groups || []).forEach(function (g) {
          g.members = g.members.filter(function (m) { return m !== u.email; });
        });
        state.scans = (state.scans || []).filter(function (x) { return x.by !== u.email; });
        delete state.dutyStatus[u.email];
        delete state.sosContacts[u.email];
        logAudit('user_self_delete', u.email);
        state.session = null;
        save();
        location.reload();
      });
    });
    box.appendChild(d);
  }
  showModal('My data', box);
}

var autoSyncTimer = null;
function scheduleAutoSync() {
  if (autoSyncTimer) return;
  if (cloudCfg() && cloudAuth()) {
    setTimeout(function () { cloudSyncNow().catch(function () {}); }, 4000);
  }
  autoSyncTimer = setInterval(function () {
    if (cloudCfg() && cloudAuth() && !cloudSyncing && navigator.onLine !== false) {
      cloudSyncNow().catch(function () {});
    }
  }, 5 * 60000);
  window.addEventListener('online', function () {
    if (cloudCfg() && cloudAuth() && !cloudSyncing) cloudSyncNow().catch(function () {});
  });
}

function refreshDutyChip() {
  var u = currentUser();
  var chip = $('dutyChip');
  if (!chip) return;
  if (u && u.role === 'guard') {
    chip.classList.remove('hidden');
    if (isOnDuty(u.email)) {
      chip.textContent = 'On duty';
      chip.className = 'duty-chip';
    } else {
      chip.textContent = 'Off duty';
      chip.className = 'duty-chip off';
    }
  } else {
    chip.classList.add('hidden');
  }
}

$('dutyChip').addEventListener('click', function () {
  var u = currentUser();
  if (u && u.role === 'guard') toggleDuty(u.email);
});
$('dutyChip').addEventListener('keydown', function (e) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    var u = currentUser();
    if (u && u.role === 'guard') toggleDuty(u.email);
  }
});

function updateAlertBadge() {
  var u = currentUser();
  var badge = $('bellBadge');
  if (!badge) return;
  if (!u) { badge.classList.add('hidden'); return; }
  if (state.prefs.safetyNotifs === false) { badge.classList.add('hidden'); return; }
  var seen = state.alertsSeen[u.email] || [];
  var unread = state.areaAlerts.filter(function (a) { return seen.indexOf(a.id) < 0; }).length;
  if (unread > 0) {
    badge.textContent = unread > 9 ? '9+' : String(unread);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}
$('bellBtn').addEventListener('click', function () { switchTab('alerts'); });
$('btnAlertsBack').addEventListener('click', function () { switchTab('dash'); });

/* floating SOS — hold 2s, available everywhere for residents */
(function () {
  var fab = $('sosFab');
  var holding = null;
  fab.addEventListener('touchstart', function (e) { e.preventDefault(); hold(); });
  fab.addEventListener('touchend', function () { release(); });
  fab.addEventListener('mousedown', function () { hold(); });
  fab.addEventListener('mouseup', function () { release(); });
  function hold() {
    if (holding) return;
    var orig = fab.textContent;
    fab.textContent = 'HOLD…';
    holding = setTimeout(function () {
      holding = null;
      fab.textContent = orig;
      triggerAlarm();
    }, 2000);
  }
  function release() {
    if (holding) { clearTimeout(holding); holding = null; fab.textContent = 'SOS'; }
  }
})();

function refreshShift() {
  var s = shiftOf();
  var chip = $('shiftChip');
  if (s === 'day') { chip.textContent = 'Day shift'; chip.className = 'shift-chip'; }
  else { chip.textContent = 'Night shift'; chip.className = 'shift-chip night'; }
}

var TABS = {
  dash: { view: 'viewDash', title: 'Home' },
  patrol: { view: 'viewPatrol', title: 'Patrol' },
  history: { view: 'viewHistory', title: 'Map' },
  reports: { view: 'viewReports', title: 'Reports' },
  network: { view: 'viewNetwork', title: 'Network' },
  settings: { view: 'viewSettings', title: 'Profile' },
  alerts: { view: 'viewAlerts', title: 'Real-time alerts' }
};

function applyRoleTabs() {
  var u = currentUser();
  if (!u) return;
  $('appScreen').setAttribute('data-user-role', u.role);
  var btns = document.querySelectorAll('.tabbar .tab');
  for (var i = 0; i < btns.length; i++) {
    var roles = (btns[i].getAttribute('data-roles') || '').split(',');
    var myRole = isRootAdmin(u) ? 'admin' : u.role;
    if (roles.indexOf(myRole) < 0) btns[i].classList.add('hidden');
    else btns[i].classList.remove('hidden');
  }
  var fab = $('sosFab');
  if (fab) fab.className = u.role === 'resident' ? 'sos-fab' : 'sos-fab hidden';
}

var tabbar = document.querySelector('.tabbar');
tabbar.addEventListener('click', function (e) {
  var b = e.target.closest('.tab');
  if (b) switchTab(b.getAttribute('data-tab'));
});

function switchTab(tab) {
  currentTab = tab;
  var btns = tabbar.querySelectorAll('.tab');
  for (var i = 0; i < btns.length; i++) {
    var on = btns[i].getAttribute('data-tab') === tab;
    var hidden = btns[i].className.indexOf('hidden') >= 0;
    btns[i].className = 'tab' + (on ? ' active' : '') + (hidden ? ' hidden' : '');
  }
  Object.keys(TABS).forEach(function (t) {
    $(TABS[t].view).className = t === tab ? 'view' : 'view hidden';
  });
  var ht = $('hdrTitle');
  if (ht) ht.textContent = TABS[tab].title;
  var u = currentUser();
  if (u) $('appScreen').setAttribute('data-user-role', u.role);
  $('hdrSub').textContent = u ? (u.name + ' · ' + (ROLE_LABEL[u.role] || u.role)) : '';
  if (tab === 'dash') renderDash();
  if (tab === 'patrol') renderPatrol();
  if (tab === 'history') { renderHistory(); renderSafetyIndex(); scheduleMapFix(); }
  if (tab === 'reports') renderReportsTab();
  if (tab === 'network') renderNetwork();
  if (tab === 'alerts') { renderAlerts(); markAlertsSeen(); updateAlertBadge(); }
  if (tab === 'settings') renderSettings();
}

var mapFixTimer = null;
function scheduleMapFix() {
  if (mapFixTimer) clearTimeout(mapFixTimer);
  mapFixTimer = setTimeout(function () {
    if (leafletMap) leafletMap.invalidateSize();
  }, 250);
}

/* ================= geolocation ================= */
var lastFix = null;
function startGeo() {
  if (!navigator.geolocation) {
    $('geoStatus').textContent = 'Location: not supported on this device';
    return;
  }
  $('geoStatus').textContent = 'Location: acquiring GPS fix…';
  navigator.geolocation.getCurrentPosition(function (pos) {
    lastFix = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy, ts: Date.now(), approx: false };
    updateGeoStatus();
  }, function (err) {
    lastFix = { lat: ESTATE.lat + (Math.random() - 0.5) * 0.002, lng: ESTATE.lng + (Math.random() - 0.5) * 0.002, acc: 50, ts: Date.now(), approx: true };
    updateGeoStatus();
  }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 30000 });
}
function updateGeoStatus() {
  if (!lastFix) return;
  $('geoStatus').textContent = 'Location: ' + lastFix.lat.toFixed(5) + ', ' + lastFix.lng.toFixed(5) +
    ' (±' + Math.round(lastFix.acc) + 'm' + (lastFix.approx ? ', approx — enable GPS for exact fix' : '') + ')';
}
function getFix(cb) {
  if (!navigator.geolocation) { cb(null); return; }
  navigator.geolocation.getCurrentPosition(function (pos) {
    lastFix = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy, ts: Date.now(), approx: false };
    updateGeoStatus();
    cb(lastFix);
  }, function () {
    if (lastFix) cb(lastFix);
    else {
      lastFix = { lat: ESTATE.lat, lng: ESTATE.lng, acc: 999, ts: Date.now(), approx: true };
      cb(lastFix);
    }
  }, { enableHighAccuracy: true, timeout: 7000, maximumAge: 20000 });
}

/* ================= dashboard ================= */
function todayScansFor(email) {
  return state.scans.filter(function (s) { return sameDay(s.ts) && (!email || s.guardEmail === email); });
}
function activeAlarms() { return state.alarms.filter(function (a) { return !a.ack; }); }

function renderDash() {
  var u = currentUser();
  var c = $('dashContent');
  c.innerHTML = '';
  var u2 = currentUser();
  if (!u2) return;
  u = u2;

  renderGateChip(c);

  var alarms = activeAlarms();
  if (alarms.length && hasRole(u, 'guard')) {
    var st = el('div', 'section-title', 'Active alerts');
    c.appendChild(st);
    alarms.forEach(function (a) {
      var row = el('div', 'alarm-item');
      row.appendChild(el('div', null, ''));
      var mid = el('div', null);
      mid.appendChild(el('div', null, a.byName + ' raised an alarm'));
      mid.appendChild(el('div', 'small muted', fmtDT(a.ts) + (a.loc ? ' · near ' + a.loc : '')));
      row.appendChild(mid);
      var b = el('button', 'btn small light', 'Respond');
      b.addEventListener('click', function () { ackAlarm(a.id); });
      row.appendChild(b);
      c.appendChild(row);
    });
  }

  if (u.role === 'resident') {
    var banner = el('button', 'banner-alert');
    banner.appendChild(iconEl('bell', 'rt-pin'));
    banner.appendChild(el('span', 'banner-label', 'Turn on real-time alerts'));
    banner.appendChild(el('span', 'chev', '›'));
    banner.addEventListener('click', function () { switchTab('alerts'); });
    c.appendChild(banner);

    renderHomeSearch(c);

    var rep = el('div', 'card design-report-card');
    var repHead = el('div', 'row between design-report-head');
    var repHeading = el('div', 'report-heading');
    repHeading.appendChild(iconEl('shield', 'report-shield'));
    var repCopy = el('div', 'report-copy');
    repCopy.appendChild(el('h3', null, 'Report now'));
    repCopy.appendChild(el('p', 'muted small', 'See something? Let your estate know.'));
    repHeading.appendChild(repCopy);
    repHead.appendChild(repHeading);
    rep.appendChild(repHead);
    var watcher = el('button', 'community-watcher-row');
    watcher.appendChild(el('span', null, 'Community Watcher · report daily'));
    watcher.appendChild(el('span', 'chev', '›'));
    watcher.addEventListener('click', streakModal);
    rep.appendChild(watcher);
    var streakRow = el('div', 'streak-row');
    streakRow.appendChild(iconEl('flame', 'flame'));
    var smid = el('div', null);
    smid.appendChild(el('div', 't1', state.streak.count > 0
      ? state.streak.count + '-day streak'
      : 'Start a streak'));
    smid.appendChild(el('div', 't2', 'Community Watcher · report daily to grow your flame'));
    streakRow.appendChild(smid);
    streakRow.appendChild(el('span', 'chev', '›'));
    streakRow.addEventListener('click', streakModal);
    repHead.appendChild(streakRow);
    var big = el('button', 'report-big', '');
    big.appendChild(iconEl('plus', 'report-plus'));
    big.appendChild(document.createTextNode('Start a report'));
    big.addEventListener('click', reportModal);
    rep.appendChild(big);
    var sides = el('div', 'report-side');
    var cap = el('button', 'sidebtn', '');
    cap.appendChild(iconEl('camera', ''));
    cap.appendChild(document.createTextNode('Capture'));
    cap.addEventListener('click', captureIncident);
    sides.appendChild(cap);
    var rev = el('button', 'sidebtn', '');
    rev.appendChild(iconEl('search', ''));
    rev.appendChild(document.createTextNode('Review nearby'));
    rev.addEventListener('click', function () { switchTab('reports'); });
    sides.appendChild(rev);
    rep.appendChild(sides);
    c.appendChild(rep);

    var amb = el('button', 'amb-row design-ambassador');
    amb.appendChild(iconEl('star', ''));
    amb.appendChild(document.createTextNode(state.ambassador
      ? 'Gold Ambassador — thanks for keeping the estate safe'
      : 'Become an Ambassador'));
    amb.appendChild(el('span', 'chev', '›'));
    amb.addEventListener('click', ambassadorModal);
    c.appendChild(amb);

    var actsCard = el('div', 'design-safety-card');
    var acts = el('div', 'actions-row');
    var walkBtn = el('button', 'action-btn', '');
    walkBtn.appendChild(iconEl('walk', 'ico'));
    walkBtn.appendChild(document.createTextNode('Walk with me'));
    walkBtn.addEventListener('click', walkWithMeModal);
    acts.appendChild(walkBtn);
    var ciBtn = el('button', 'action-btn', '');
    ciBtn.appendChild(iconEl('id', 'ico'));
    ciBtn.appendChild(document.createTextNode('Check in'));
    ciBtn.addEventListener('click', openCheckinHub);
    acts.appendChild(ciBtn);
    var shareBtn = el('button', 'action-btn', '');
    shareBtn.appendChild(iconEl('share', 'ico'));
    shareBtn.appendChild(document.createTextNode('Share live'));
    shareBtn.addEventListener('click', shareLiveModal);
    acts.appendChild(shareBtn);
    var acts2 = el('div', 'actions-row hidden');
    var circBtn = el('button', 'action-btn', '');
    circBtn.appendChild(iconEl('users', 'ico'));
    circBtn.appendChild(document.createTextNode('Circles'));
    circBtn.addEventListener('click', networkOnboard);
    acts2.appendChild(circBtn);
    var commBtn = el('button', 'action-btn', '');
    commBtn.appendChild(iconEl('users', 'ico'));
    commBtn.appendChild(document.createTextNode('Communities'));
    commBtn.addEventListener('click', networkOnboard);
    acts2.appendChild(commBtn);
    var idBtn = el('button', 'action-btn', '');
    idBtn.appendChild(iconEl('id', 'ico'));
    idBtn.appendChild(document.createTextNode('ID'));
    idBtn.addEventListener('click', idHubModal);
    acts2.appendChild(idBtn);
    var dots = el('div', 'page-dots');
    var dot1 = el('span', 'pd-dot on', '');
    var dot2 = el('span', 'pd-dot', '');
    dot1.addEventListener('click', function () {
      acts.classList.remove('hidden'); acts2.classList.add('hidden');
      dot1.classList.add('on'); dot2.classList.remove('on');
    });
    dot2.addEventListener('click', function () {
      acts2.classList.remove('hidden'); acts.classList.add('hidden');
      dot2.classList.add('on'); dot1.classList.remove('on');
    });
    dots.appendChild(dot1);
    dots.appendChild(dot2);
    actsCard.appendChild(acts);
    actsCard.appendChild(acts2);
    actsCard.appendChild(dots);
    renderLiveShareChips(actsCard);
    c.appendChild(actsCard);

    var hl = el('div', 'card legacy-home-highlights');
    hl.appendChild(el('h3', null, 'Top highlights picked for you'));
    renderHighlights(hl);
    c.appendChild(hl);

    renderMapNews(c);

    renderRulesCard(c);

    var stat = el('div', 'card estate-status-card');
    stat.appendChild(el('h3', null, 'Estate status'));
    stat.appendChild(el('p', 'muted small', '' + ESTATE.address));
    var g = el('div', 'stat-grid');
    var scans = todayScansFor(null);
    var last = scans.length ? scans[scans.length - 1].ts : null;
    g.appendChild(statBox(String(scans.length), 'Checkpoints scanned today'));
    g.appendChild(statBox(last ? fmtTime(last) : '—', 'Last patrol activity'));
    stat.appendChild(g);
    stat.appendChild(el('p', 'muted small', 'Open Map → Live radar to see guards on patrol around you right now.'));
    c.appendChild(stat);
  } else {
    var mine = todayScansFor(u.role === 'guard' ? u.email : null);
    var card = el('div', 'card design-patrol-home-card');
    card.appendChild(el('h3', null, 'Today\u2019s patrol'));
    var g2 = el('div', 'stat-grid design-stat-grid');
    g2.appendChild(statBox(String(mine.length), 'My snaps today'));
    g2.appendChild(statBox(String(todayScansFor(null).length), 'Estate total today'));
    var done = mine.filter(function (s) { return s.shift === shiftOf(); }).length;
    g2.appendChild(statBox(done + '/6', 'Route coverage'));
    g2.appendChild(statBox(String(alarms.length), 'Open alerts'));
    card.appendChild(g2);
    var routeTotal = CPS().length || 6;
    var routeProgress = el('div', 'progress-track home-route-progress');
    routeProgress.setAttribute('role', 'progressbar');
    routeProgress.setAttribute('aria-valuenow', String(done));
    routeProgress.setAttribute('aria-valuemin', '0');
    routeProgress.setAttribute('aria-valuemax', String(routeTotal));
    routeProgress.setAttribute('aria-label', 'Route coverage: ' + done + ' of ' + routeTotal + ' checkpoints');
    var routeFill = el('div', 'progress-fill');
    routeFill.style.width = Math.min(100, (done / routeTotal) * 100) + '%';
    routeProgress.appendChild(routeFill);
    card.appendChild(routeProgress);
    var go = el('button', 'btn primary design-open-patrol', '');
    go.appendChild(iconEl('camera', 'patrol-ico'));
    go.appendChild(document.createTextNode('Open patrol scanner'));
    go.addEventListener('click', function () { switchTab('patrol'); });
    card.appendChild(go);
    c.appendChild(card);

    renderRulesCard(c);

    if (u.role === 'guard') {
      var duty = el('div', 'card legacy-duty-card');
      duty.appendChild(el('h3', null, 'Duty status'));
      var on = isOnDuty(u.email);
      var kv = el('div', 'kv');
      kv.appendChild(el('span', 'k', 'Currently'));
      kv.appendChild(el('span', null, on ? 'On duty' : 'Off duty'));
      duty.appendChild(kv);
      var last = null;
      for (var i = state.dutyLog.length - 1; i >= 0; i--) {
        if (state.dutyLog[i].email === u.email) { last = state.dutyLog[i]; break; }
      }
      if (last) {
        var kv2 = el('div', 'kv');
        kv2.appendChild(el('span', 'k', last.action === 'on' ? 'Clocked in' : 'Clocked out'));
        kv2.appendChild(el('span', null, fmtDT(last.ts)));
        duty.appendChild(kv2);
      }
      var clk = el('button', on ? 'btn danger' : 'btn primary',
        on ? '⏱ Clock out' : '⏱ Clock in (or scan your ID card)');
      clk.addEventListener('click', function () { toggleDuty(u.email); });
      duty.appendChild(clk);
      c.appendChild(duty);

      var myIds = {};
      todayScansFor(u.email).forEach(function (s) { myIds[s.cpId] = true; });
      var missed = CPS().filter(function (cp) { return cp.active !== false && !myIds[cp.id]; });
      if (missed.length) {
      var mCard = el('div', 'card legacy-missed-card');
      mCard.appendChild(el('h3', null, 'Not yet checked in today ✓'));
        missed.forEach(function (cp) {
          var row = el('div', 'missed-item');
          row.appendChild(el('span', null, ''));
          row.appendChild(el('span', null, cp.name + ' · ' + cp.id));
          mCard.appendChild(row);
        });
        c.appendChild(mCard);
      }
    }
  }

  var feed = el('div', 'card legacy-recent-activity');
  feed.appendChild(el('h3', null, 'Recent activity'));
  var items = state.scans.slice(-6).reverse();
  if (!items.length) {
    feed.appendChild(el('div', 'empty', 'No patrol activity yet — scans will appear here.'));
  } else {
    items.forEach(function (s) {
      var row = el('div', 'scan-item');
      var th = el('img', 'scan-thumb');
      th.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
      row.appendChild(th);
      loadThumb(s.photoId, th);
      var m = el('div', 'scan-meta');
      m.appendChild(el('div', 'l1', (s.shift === 'night' ? '' : '') + s.cpName));
      m.appendChild(el('div', 'l2', s.guardName + ' · ' + fmtDT(s.ts) + ' · ' + s.lat.toFixed(5) + ',' + s.lng.toFixed(5)));
      row.appendChild(m);
      feed.appendChild(row);
    });
  }
  c.appendChild(feed);
}
function statBox(v, k) {
  var d = el('div', 'stat');
  d.appendChild(el('div', 'v', v));
  d.appendChild(el('div', 'k', k));
  return d;
}
function loadThumb(id, img) {
  if (!id) return;
  idbGet(id).then(function (blob) {
    if (blob) img.src = URL.createObjectURL(blob);
  }).catch(function () {});
}

/* ================= alarms ================= */
function triggerAlarm() {
  var u = currentUser();
  var alarm = {
    id: uid(), by: u.email, byName: u.name, ts: Date.now(),
    loc: lastFix ? (lastFix.lat.toFixed(5) + ', ' + lastFix.lng.toFixed(5)) : 'location unavailable',
    lat: lastFix ? lastFix.lat : null, lng: lastFix ? lastFix.lng : null, ack: false
  };
  state.alarms.push(alarm);
  state.liveShares.push({
    id: uid(), by: u.email, byName: u.name, ts: Date.now(),
    audience: { type: 'estate', label: 'Whole estate (SOS)' },
    until: Date.now() + 60 * 60000, sos: true, active: true, path: []
  });
  save();
  siren();
  if (navigator.vibrate) { try { navigator.vibrate([400, 200, 400, 200, 600]); } catch (e) {} }
  checkAlarms();
  toast('Alarm sent — live location shared with the whole estate');
}
function ackAlarm(id) {
  for (var i = 0; i < state.alarms.length; i++) {
    if (state.alarms[i].id === id) {
      state.alarms[i].ack = true;
      state.alarms[i].ackBy = currentUser().name;
      state.alarms[i].ackTs = Date.now();
    }
  }
  save();
  checkAlarms();
  renderDash();
  toast('Alarm acknowledged');
}
function checkAlarms() {
  var u = currentUser();
  var b = $('alarmBanner');
  if (!u) { b.classList.add('hidden'); return; }
  var a = activeAlarms();
  if (a.length) {
    var lastA = a[a.length - 1];
    $('alarmBannerText').textContent = ' ' + lastA.byName +
      (lastA.kind === 'checkin' ? ' missed their check-in' : ' needs help') +
      ' · ' + lastA.loc;
    b.classList.remove('hidden');
  } else {
    b.classList.add('hidden');
  }
}
$('alarmBannerAck').addEventListener('click', function () {
  var a = activeAlarms();
  if (a.length) ackAlarm(a[a.length - 1].id);
});
function siren() {
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx = new AC();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.connect(gain);
    gain.connect(ctx.destination);
    var t = ctx.currentTime;
    for (var i = 0; i < 6; i++) {
      osc.frequency.setValueAtTime(i % 2 ? 600 : 900, t + i * 0.35);
    }
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.linearRampToValueAtTime(0.0001, t + 2.1);
    osc.start(t);
    osc.stop(t + 2.2);
  } catch (e) {}
}

/* ================= patrol scanning ================= */
var scanning = false;
var scanStream = null;
var scanTick = null;

function cpById(code) {
  var list = CPS();
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === code && list[i].active !== false) return list[i];
  }
  return null;
}
function nextCpId() {
  var max = 0;
  CPS().forEach(function (cp) {
    var m = /^ESTATE-CP(\d+)$/.exec(cp.id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return 'ESTATE-CP' + (max + 1);
}
function isOnDuty(email) { return !!state.dutyStatus[email]; }

$('btnScanStart').addEventListener('click', function () {
  if (scanning) { stopScan(); return; }
  startScan();
});

function startScan() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('Camera not available — use Simulate scan', true);
    return;
  }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
    .then(function (stream) {
      scanStream = stream;
      var v = $('scanVideo');
      v.srcObject = stream;
      v.setAttribute('playsinline', 'true');
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
      scanning = true;
      $('btnScanStart').textContent = '⏹ Stop camera';
      $('scanHint').textContent = 'Aim at a checkpoint QR or guard ID card…';
      loopScan();
    })
    .catch(function (err) {
      toast('Camera unavailable (' + (err && err.name ? err.name : 'error') + ') — use Simulate scan', true);
    });
}
function stopScan() {
  scanning = false;
  if (scanTick) { cancelAnimationFrame(scanTick); scanTick = null; }
  if (scanStream) {
    var tracks = scanStream.getTracks();
    for (var i = 0; i < tracks.length; i++) tracks[i].stop();
    scanStream = null;
  }
  var v = $('scanVideo');
  if (v && v.srcObject) {
    v.srcObject = null;
    v.pause && v.pause();
  }
  $('btnScanStart').textContent = '▶ Start camera';
  $('scanHint').textContent = 'Camera off — tap Start';
}
function loopScan() {
  if (!scanning) return;
  var v = $('scanVideo');
  if (v && v.readyState === v.HAVE_ENOUGH_DATA && window.jsQR) {
    var cv = $('qrCanvas');
    var w = 420, h = Math.round(420 * (v.videoHeight || 315) / (v.videoWidth || 420));
    if (!h || h < 80) h = 315;
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.drawImage(v, 0, 0, w, h);
    var img = ctx.getImageData(0, 0, w, h);
    var code = window.jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
    if (code && code.data) {
      var payload = code.data.trim();
      if (payload.indexOf('ESTATE-ID:') === 0) {
        handleIdScan(payload.slice('ESTATE-ID:'.length));
        stopScan();
        return;
      }
      var cp = cpById(payload);
      if (cp) { doScan(cp, v); stopScan(); return; }
      if (payload.indexOf('ESTATE-CP') === 0) {
        toast('This checkpoint QR is not registered — ask the admin to generate it', true);
      } else {
        toast('Unknown QR code: ' + payload.slice(0, 24), true);
      }
    }
  }
  scanTick = requestAnimationFrame(loopScan);
}

$('btnScanSim').addEventListener('click', function () {
  var u = currentUser();
  var doneIds = {};
  todayScansFor(u.email).forEach(function (s) { doneIds[s.cpId] = true; });
  var next = null;
  for (var i = 0; i < CPS().length; i++) {
    if (!doneIds[CPS()[i].id]) { next = CPS()[i]; break; }
  }
  if (!next) { toast('Route complete — all ' + CPS().length + ' checkpoints checked in today ✓'); return; }
  doScan(next, null);
});

function haversineM(lat1, lng1, lat2, lng2) {
  var R = 6371000, rad = Math.PI / 180;
  var dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function scanGuard(cp, fix) {
  if (!fix || fix.approx) return 'No GPS fix — turn on location and try again';
  if (fix.acc > 150) return 'GPS too weak (±' + Math.round(fix.acc) + 'm) — step outside and retry';
  var dist = haversineM(fix.lat, fix.lng, cp.lat, cp.lng);
  if (dist > 500) return 'You are ' + Math.round(dist) + 'm from ' + cp.name + ' — go to the checkpoint to scan';
  var mine = todayScansFor(currentUser().email);
  if (mine.length) {
    var last = mine[mine.length - 1];
    var hours = (Date.now() - last.ts) / 3600000;
    if (hours > 0 && hours < 0.5) {
      var km = haversineM(last.lat, last.lng, fix.lat, fix.lng) / 1000;
      if (km / hours > 250) return 'Impossible movement since the last check-in — scan rejected';
    }
  }
  return null;
}

function doScan(cp, videoEl) {
  getFix(function (fix) {
    var guardMsg = scanGuard(cp, fix);
    if (guardMsg) { toast(guardMsg, true); return; }
    var ts = Date.now();
    var scan = {
      id: uid(), cpId: cp.id, cpName: cp.name,
      guardEmail: currentUser().email, guardName: currentUser().name,
      lat: fix.lat, lng: fix.lng, acc: fix.acc, approx: fix.approx,
      ts: ts, shift: shiftOf(ts), photoId: null
    };
    var cap = videoEl ? snapPhoto(videoEl) : Promise.resolve(null);
    cap.then(function (blob) {
      if (blob) {
        scan.photoId = uid();
        return idbPut(scan.photoId, blob);
      }
      return null;
    }).then(function () {
      state.scans.push(scan);
      save();
      toast('✓ ' + cp.name + ' logged (' + scan.shift + ' shift)');
      renderPatrol();
    }).catch(function () {
      state.scans.push(scan);
      save();
      toast('✓ ' + cp.name + ' logged (photo skipped)');
      renderPatrol();
    });
  });
}
function snapPhoto(videoEl) {
  return new Promise(function (resolve) {
    try {
      var cv = document.createElement('canvas');
      var vw = videoEl.videoWidth || 640, vh = videoEl.videoHeight || 480;
      var scale = Math.min(1, 640 / vw);
      cv.width = Math.round(vw * scale);
      cv.height = Math.round(vh * scale);
      cv.getContext('2d').drawImage(videoEl, 0, 0, cv.width, cv.height);
      cv.toBlob(function (b) { resolve(b); }, 'image/jpeg', 0.6);
    } catch (e) { resolve(null); }
  });
}

function renderPatrol() {
  var u = currentUser();
  var rp = $('routeProgress');
  rp.innerHTML = '';
  var done = {};
  todayScansFor(u.email).forEach(function (s) { if (!done[s.cpId] || s.ts > done[s.cpId]) done[s.cpId] = s.ts; });
  var n = 0;
  CPS().forEach(function (cp) { if (done[cp.id]) n++; });
  var routeHead = $('viewPatrol').querySelector('.patrol-route-card h3');
  if (routeHead) {
    var oldCount = routeHead.querySelector('.route-count');
    if (oldCount) oldCount.remove();
    routeHead.appendChild(el('span', 'chip route-count', n + ' of ' + CPS().length + ' scanned'));
  }
  var track = el('div', 'progress-track');
  var fill = el('div', 'progress-fill');
  fill.style.width = Math.round(n / Math.max(1, CPS().length) * 100) + '%';
  track.appendChild(fill);
  rp.appendChild(track);
  CPS().forEach(function (cp, i) {
    if (cp.active === false) return;
    var row = el('div', 'cp-item');
    var dot = el('div', 'cp-dot' + (done[cp.id] ? ' done' : ''), done[cp.id] ? '✓' : String(i + 1));
    row.appendChild(dot);
    var m = el('div', null);
    m.appendChild(el('div', 'cp-name', cp.name));
    m.appendChild(el('div', 'cp-time', done[cp.id]
      ? 'Scanned ' + fmtTime(done[cp.id]) + ' · ' + cp.lat.toFixed(5) + ', ' + cp.lng.toFixed(5)
      : cp.id + ' · not yet scanned'));
    row.appendChild(m);
    rp.appendChild(row);
  });

  var ts2 = $('todayScans');
  ts2.innerHTML = '';
  var mine = todayScansFor(u.email);
  if (!mine.length) {
    ts2.appendChild(el('div', 'empty', 'No snaps yet today.'));
  } else {
    mine.slice().reverse().forEach(function (s) {
      ts2.appendChild(scanRow(s));
    });
  }
}
function scanRow(s) {
  var row = el('div', 'scan-item');
  row.appendChild(el('div', 'hist-badge', s.shift === 'night' ? 'Night' : 'Day'));
  var m = el('div', 'scan-meta');
  m.appendChild(el('div', 'l1', s.cpName));
  m.appendChild(el('div', 'l2', fmtTime(s.ts) + ' · ' + s.lat.toFixed(5) + ', ' + s.lng.toFixed(5) + (s.approx ? ' (approx)' : '')));
  row.appendChild(m);
  if (s.photoId) {
    var th = el('img', 'scan-thumb');
    row.appendChild(th);
    loadThumb(s.photoId, th);
  }
  row.addEventListener('click', function () { showScanDetail(s); });
  return row;
}
function showScanDetail(s) {
  var box = el('div');
  box.appendChild(el('p', null, s.cpName + ' — ' + s.shift + ' shift'));
  var kvs = [
    ['Guard', s.guardName],
    ['Time', fmtDT(s.ts)],
    ['Latitude', s.lat.toFixed(6)],
    ['Longitude', s.lng.toFixed(6)],
    ['Accuracy', '±' + Math.round(s.acc) + ' m'],
    ['Checkpoint', s.cpId]
  ];
  kvs.forEach(function (kv) {
    var r = el('div', 'kv');
    r.appendChild(el('span', 'k', kv[0]));
    r.appendChild(el('span', null, String(kv[1])));
    box.appendChild(r);
  });
  if (s.photoId) {
    var img = el('img', 'att');
    img.style.maxWidth = '100%';
    img.style.borderRadius = '8px';
    img.style.marginTop = '10px';
    box.appendChild(img);
    idbGet(s.photoId).then(function (b) { if (b) img.src = URL.createObjectURL(b); }).catch(function () {});
  }
  showModal('Checkpoint log', box);
}

/* ================= history + map ================= */
var leafletMap = null;
var mapLayer = null;

$('histFilter').addEventListener('change', renderHistory);
$('histToggle').addEventListener('click', function (e) {
  var b = e.target.closest('.segbtn');
  if (!b) return;
  var btns = $('histToggle').querySelectorAll('.segbtn');
  for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
  b.classList.add('active');
  var v = b.getAttribute('data-v');
  $('mapWrap').className = v === 'map' ? 'map-wrap' : 'map-wrap hidden';
  $('radarWrap').className = v === 'live' ? 'map-wrap' : 'map-wrap hidden';
  $('liveStatus').className = v === 'live' ? 'livestatus' : 'livestatus hidden';
  if (v === 'map') {
    ensureMap();
    scheduleMapFix();
    drawMapMarkers();
  }
  if (v === 'live') {
    ensureRadar();
    scheduleRadarFix();
    renderLiveShareChips($('liveStatus'));
  }
});

/* Supplied 2D/3D estate map controls; the Leaflet patrol map remains below. */
var estateMapScale = 1;
function setEstateMapMode(mode) {
  var is3d = mode !== '2d';
  $('estateMap3dLayer').hidden = !is3d;
  $('estateMap2dLayer').hidden = is3d;
  $('estateMap3dBtn').classList.toggle('active', is3d);
  $('estateMap2dBtn').classList.toggle('active', !is3d);
  $('estateMap3dBtn').setAttribute('aria-selected', is3d ? 'true' : 'false');
  $('estateMap2dBtn').setAttribute('aria-selected', !is3d ? 'true' : 'false');
}
function updateEstateMapScale() {
  var image3d = $('estateMap3dLayer').querySelector('img');
  if (image3d) image3d.style.transform = 'scale(' + estateMapScale + ')';
  $('estateMap2dImage').style.transform = 'scale(' + estateMapScale + ')';
}
$('estateMap3dBtn').addEventListener('click', function () { setEstateMapMode('3d'); });
$('estateMap2dBtn').addEventListener('click', function () { setEstateMapMode('2d'); });
$('estateMapZoomIn').addEventListener('click', function () {
  estateMapScale = Math.min(1.25, Math.round((estateMapScale + 0.12) * 100) / 100);
  updateEstateMapScale();
});
$('estateMapZoomOut').addEventListener('click', function () {
  estateMapScale = Math.max(1, Math.round((estateMapScale - 0.12) * 100) / 100);
  updateEstateMapScale();
});
$('estateMapRecenter').addEventListener('click', function () {
  estateMapScale = 1;
  updateEstateMapScale();
  toast('Estate map recentered');
});
$('estateMapBack').addEventListener('click', function () { switchTab('dash'); });
$('estateMapNavigate').addEventListener('click', function () {
  getFix(function (fix) {
    if (!fix) { toast('Location unavailable', true); return; }
    toast('Navigation ready · ' + fix.lat.toFixed(5) + ', ' + fix.lng.toFixed(5));
  });
});
$('estateMapShare').addEventListener('click', function () { shareLiveModal(); });
var estateMapPins = document.querySelectorAll('[data-estate-pin]');
for (var estateMapPinIndex = 0; estateMapPinIndex < estateMapPins.length; estateMapPinIndex++) {
  (function (pin) {
    pin.addEventListener('click', function () {
      var kind = pin.getAttribute('data-estate-pin');
      if (kind === 'gate') {
        $('estateMapTitle').textContent = 'Patrol Unit 01 — Orchid Rd';
        $('estateMapSubtitle').textContent = 'Night shift · ' + todayScansFor(null).length + '/' + (CPS().length || 6) + ' checkpoints scanned';
      } else if (kind === 'service') {
        $('estateMapTitle').textContent = 'Access Rd — Maintenance';
        $('estateMapSubtitle').textContent = 'Closed 00:00–06:00 · Detour via Elder Nwuba St';
      } else {
        $('estateMapTitle').textContent = 'Elder Nwuba St — South Gate';
        $('estateMapSubtitle').textContent = 'Patrol Unit 01 · James Lim active on route';
      }
    });
  })(estateMapPins[estateMapPinIndex]);
}

function ensureMap() {
  if (leafletMap || !window.L) return;
  leafletMap = L.map('map', estateMapOptions(17));
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, bounds: MAP_BOUNDS, noWrap: true, attribution: '© OpenStreetMap'
  }).addTo(leafletMap);
  leafletMap.on('click', function () {
    if (!state.prefs.tapMapReport) return;
    var u = currentUser();
    if (!u || u.role === 'guard') return;
    reportModal();
  });
  var note = el('div', 'map-note', 'Map tiles © OpenStreetMap contributors — loads when the device is online.');
  $('mapWrap').appendChild(note);
}

function filteredScans() {
  var f = $('histFilter').value;
  var u = currentUser();
  return state.scans.filter(function (s) {
    if (f === 'day') return s.shift === 'day';
    if (f === 'night') return s.shift === 'night';
    if (f === 'mine') return s.guardEmail === u.email;
    return true;
  });
}

function renderHistory() {
  var list = $('histList');
  list.innerHTML = '';
  var scans = filteredScans().slice().reverse();
  if (!scans.length) {
    list.appendChild(el('div', 'empty', 'No patrol logs match this filter.'));
  } else {
    var byDay = {};
    scans.forEach(function (s) {
      var k = fmtDateKey(s.ts);
      (byDay[k] = byDay[k] || []).push(s);
    });
    Object.keys(byDay).sort().reverse().forEach(function (day) {
      var head = el('div', 'section-title', day);
      list.appendChild(head);
      byDay[day].forEach(function (s) {
        var row = el('div', 'hist-item');
        row.appendChild(el('div', 'hist-badge', s.shift === 'night' ? 'Night' : 'Day'));
        var m = el('div', 'scan-meta');
        m.appendChild(el('div', 'l1', s.cpName));
        m.appendChild(el('div', 'l2', fmtTime(s.ts) + ' · ' + s.guardName + ' · ' + s.lat.toFixed(5) + ', ' + s.lng.toFixed(5)));
        row.appendChild(m);
        row.addEventListener('click', function () { showScanDetail(s); });
        list.appendChild(row);
      });
    });
  }
  drawMapMarkers();
}

function drawMapMarkers() {
  ensureMap();
  if (!leafletMap) return;
  if (mapLayer) { leafletMap.removeLayer(mapLayer); mapLayer = null; }
  mapLayer = L.layerGroup();
  if (state.prefs.showPlaces !== false) {
    var layerCps = CPS().filter(function (cp) { return cp.active !== false; });
    layerCps.forEach(function (cp) {
      L.circleMarker([cp.lat, cp.lng], {
        radius: 6, color: '#64748b', fillColor: '#94a3b8', fillOpacity: 0.9, weight: 2
      }).bindTooltip(cp.name).addTo(mapLayer);
    });
  }
  var scans = filteredScans();
  var line = [];
  if (state.prefs.clusterRegion !== false) {
    var groups = {};
    scans.slice().sort(function (a, b) { return a.ts - b.ts; }).forEach(function (s) {
      line.push([s.lat, s.lng]);
      var k = s.cpName + '|' + s.shift;
      (groups[k] = groups[k] || []).push(s);
    });
    Object.keys(groups).forEach(function (k) {
      var arr = groups[k];
      var last = arr[arr.length - 1];
      var night = k.indexOf('|night') >= 0;
      L.circleMarker([last.lat, last.lng], {
        radius: 8 + Math.min(arr.length * 2, 10),
        color: night ? '#a78bfa' : '#fbbf24',
        fillColor: night ? '#7c3aed' : '#f59e0b', fillOpacity: 0.95, weight: 2
      }).bindPopup('<b>' + esc(last.cpName) + '</b><br>' + arr.length + ' check-ins · ' + (night ? 'Night' : 'Day') +
        '<br>last: ' + esc(last.guardName) + '<br>' + fmtDT(last.ts)).addTo(mapLayer);
    });
  } else {
    scans.slice().sort(function (a, b) { return a.ts - b.ts; }).forEach(function (s) {
      line.push([s.lat, s.lng]);
      L.circleMarker([s.lat, s.lng], {
        radius: 7, color: s.shift === 'night' ? '#a78bfa' : '#fbbf24',
        fillColor: s.shift === 'night' ? '#7c3aed' : '#f59e0b', fillOpacity: 0.95, weight: 2
      }).bindPopup('<b>' + esc(s.cpName) + '</b><br>' + esc(s.guardName) + '<br>' + fmtDT(s.ts)).addTo(mapLayer);
    });
  }
  if (line.length > 1) {
    L.polyline(line, { color: '#3b82f6', weight: 3, opacity: 0.6, dashArray: '6 6' }).addTo(mapLayer);
  }
  L.circle([ESTATE.lat, ESTATE.lng], {
    radius: 170, color: '#a3e635', weight: 2, dashArray: '6 8', fill: false, opacity: 0.55
  }).bindTooltip('Harmony Haven Estate — 3B Elder Nwuba St, off Orchid Hotel Road, Lekki').addTo(mapLayer);
  if (state.prefs.showPlaces !== false) {
    var NEWS_ICO = { Traffic: '', Roads: '', Utilities: '', Safety: '', Community: '' };
    state.mapNews.forEach(function (n) {
      if (typeof n.lat !== 'number' || typeof n.lng !== 'number') return;
      var ico = NEWS_ICO[n.cat] || '';
      L.marker([n.lat, n.lng], {
        icon: L.divIcon({ className: '', html: '<div class="newspin">' + ico + '</div>', iconSize: [30, 30], iconAnchor: [15, 15] })
      }).bindPopup('<b>' + esc(n.title) + '</b><br>' + esc(n.src || '') + (n.dist ? ' · ' + esc(n.dist) : '') + '<br>' + fmtDT(n.ts)).addTo(mapLayer);
    });
  }
  mapLayer.addTo(leafletMap);
  leafletMap.setView(MAP_CENTER, 17);
}

/* ================= network: circles / committees / estates ================= */
var netKind = 'estate';
var netOpenGroup = null;

function myGroups(kind) {
  var u = currentUser();
  return state.groups.filter(function (g) {
    return g.kind === kind && g.members.indexOf(u.email) >= 0;
  });
}
function groupById(id) {
  for (var i = 0; i < state.groups.length; i++) if (state.groups[i].id === id) return state.groups[i];
  return null;
}
function genCode() {
  var s = '';
  var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for (var i = 0; i < 6; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}

function ensureGuardCode() {
  if (!state.guardCode) {
    state.guardCode = genCode();
    save();
  }
  return state.guardCode;
}
function logAudit(action, detail) {
  var u = currentUser();
  state.auditLog = state.auditLog || [];
  state.auditLog.push({ id: uid(), ts: Date.now(), by: u ? u.email : 'system',
    byName: u ? u.name : 'System', action: action, detail: detail || '' });
  if (state.auditLog.length > 500) state.auditLog = state.auditLog.slice(-500);
}
function askConfirm(title, msg, onYes) {
  var box = el('div');
  box.appendChild(el('p', null, msg));
  var row = el('div', 'row');
  var no = el('button', 'btn ghost2', 'Cancel');
  no.addEventListener('click', function () { $('modal').classList.add('hidden'); });
  var yes = el('button', 'btn danger', 'Confirm');
  yes.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    onYes();
  });
  row.appendChild(no); row.appendChild(yes);
  box.appendChild(row);
  showModal(title, box);
}
function askText(title, label, value, onOk) {
  var box = el('div');
  box.appendChild(el('p', 'muted small', label));
  var inp = document.createElement('input');
  inp.type = 'text';
  inp.value = value || '';
  box.appendChild(inp);
  var row = el('div', 'row');
  var no = el('button', 'btn ghost2', 'Cancel');
  no.addEventListener('click', function () { $('modal').classList.add('hidden'); });
  var ok = el('button', 'btn primary', 'Save');
  ok.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    onOk(inp.value.trim());
  });
  row.appendChild(no); row.appendChild(ok);
  box.appendChild(row);
  showModal(title, box);
}

function renderNetwork() {
  var root = $('netRoot');
  root.classList.remove('design-group-detail');
  root.innerHTML = '';
  if (netOpenGroup) { renderGroupDetail(root); return; }
  var u = currentUser();

  var segCard = el('div', 'card design-network-hub');
  var seg = el('div', 'seg');
  [['circle', 'Circles'], ['committee', 'Committees'], ['estate', 'Estates']].forEach(function (p) {
    var b = el('button', 'segbtn' + (netKind === p[0] ? ' active' : ''), p[1]);
    b.addEventListener('click', function () {
      netKind = p[0];
      netOpenGroup = null;
      renderNetwork();
    });
    seg.appendChild(b);
  });
  segCard.appendChild(seg);

  var desc = {
    circle: 'Family & friends — live location shared with the people you trust, always.',
    committee: 'Organisation, groups & neighbourhood — create committees for your estate.',
    estate: 'Your estate, CDA or housing community — everyone in one place.'
  }[netKind];
  segCard.appendChild(el('p', 'muted small', desc));

  var row = el('div', 'row');
  var codeIn = document.createElement('input');
  codeIn.type = 'text';
  codeIn.placeholder = 'Join with a code…';
  codeIn.style.flex = '1';
  codeIn.style.marginTop = '0';
  row.appendChild(codeIn);
  var join = el('button', 'btn primary small', 'Join');
  join.addEventListener('click', function () {
    var c = codeIn.value.trim().toUpperCase();
    if (!c) { toast('Enter a join code', true); return; }
    var g = null;
    for (var i = 0; i < state.groups.length; i++) {
      if (state.groups[i].code.toUpperCase() === c) { g = state.groups[i]; break; }
    }
    if (!g) { toast('No group with that code', true); return; }
    if (g.members.indexOf(u.email) >= 0) { toast('You are already in ' + g.name); openGroup(g.id); return; }
    g.members.push(u.email);
    save();
    toast('Joined ' + g.name + ' ✓');
    openGroup(g.id);
  });
  row.appendChild(join);
  segCard.appendChild(row);
  var mkLabel = { circle: 'Create circle', committee: 'Create committee', estate: 'Register estate' }[netKind];
  var create = el('button', 'btn ghost', mkLabel);
  create.addEventListener('click', function () { createGroupModal(netKind); });
  segCard.appendChild(create);
  root.appendChild(segCard);

  var gs = myGroups(netKind);
  var listCard = el('div', 'card design-network-list');
  var listHead = el('div', 'row between');
  listHead.appendChild(el('h3', null, 'Your ' + (netKind === 'circle' ? 'circles' : netKind === 'committee' ? 'committees' : 'estates')));
  listHead.appendChild(el('span', 'muted small', gs.length + ' joined'));
  listCard.appendChild(listHead);
  if (!gs.length) {
    listCard.appendChild(el('div', 'empty', 'Nothing here yet — create one or join with a code.'));
  }
  gs.forEach(function (g) {
    var item = el('div', 'group-item');
    item.appendChild(iconEl(g.kind === 'circle' ? 'users' : g.kind === 'committee' ? 'shield' : 'apartment', 'net-ico'));
    var m = el('div', 'scan-meta');
    m.appendChild(el('div', 'l1', g.name));
    var groupSub = g.kind === 'circle' ? 'location sharing on' :
      g.kind === 'committee' ? (g.desc || 'Committee') : 'Everyone in the estate';
    m.appendChild(el('div', 'l2', g.members.length + ' member' + (g.members.length === 1 ? '' : 's') +
      ' · ' + groupSub));
    item.appendChild(m);
    item.appendChild(el('span', 'code-chip', g.code));
    item.addEventListener('click', function () { openGroup(g.id); });
    listCard.appendChild(item);
  });
  root.appendChild(listCard);
}

function createGroupModal(kind) {
  var u = currentUser();
  var box = el('div');
  var nameIn = document.createElement('input');
  nameIn.type = 'text';
  nameIn.placeholder = kind === 'circle' ? 'Circle name — e.g. "Okafor Family"' :
    kind === 'committee' ? 'Committee name — e.g. "Estate Security Committee"' :
    'Estate name — e.g. "Palm Grove Court"';
  box.appendChild(nameIn);
  var dIn = document.createElement('textarea');
  dIn.placeholder = 'What is this group about? (optional)';
  box.appendChild(dIn);
  var mk = el('button', 'btn primary', 'Create & get join code');
  mk.addEventListener('click', function () {
    var nm = nameIn.value.trim();
    if (nm.length < 2) { toast('Enter a name', true); return; }
    var g = {
      id: uid(), kind: kind, name: nm, code: genCode(), desc: dIn.value.trim(),
      members: [u.email], createdBy: u.email
    };
    state.groups.push(g);
    save();
    $('modal').classList.add('hidden');
    netKind = kind;
    openGroup(g.id);
    toast('Created — share code ' + g.code);
  });
  box.appendChild(mk);
  showModal(kind === 'circle' ? 'New circle' : kind === 'committee' ? 'New committee' : 'New estate', box);
}

function openGroup(id) {
  netOpenGroup = id;
  switchTab('network');
}

function renderGroupDetail(root) {
  var u = currentUser();
  var g = groupById(netOpenGroup);
  if (!g) { netOpenGroup = null; renderNetwork(); return; }
  root.classList.add('design-group-detail');
  root.innerHTML = '';

  var back = el('div', 'backrow');
  var bk = el('button', 'btn small ghost2', '← Network');
  bk.addEventListener('click', function () { netOpenGroup = null; renderNetwork(); });
  back.appendChild(bk);
  root.appendChild(back);

  var head = el('div', 'card');
  var hh = el('div', 'net-head');
  hh.appendChild(iconEl(g.kind === 'circle' ? 'users' : g.kind === 'committee' ? 'shield' : 'apartment', 'net-ico'));
  var m = el('div', 'scan-meta');
  m.appendChild(el('div', 'l1', g.name));
  m.appendChild(el('div', 'l2', (g.kind === 'circle' ? 'Circle' : g.kind === 'committee' ? 'Committee' : 'Estate') + ' · ' + g.members.length + ' members'));
  hh.appendChild(m);
  hh.appendChild(el('span', 'code-chip', g.code));
  head.appendChild(hh);
  if (g.desc) head.appendChild(el('p', 'muted small', g.desc));

  if (g.kind === 'circle') {
    var tl = el('div', 'toggleline');
    tl.appendChild(el('span', null, 'Live location sharing'));
    var sw = el('div', 'switch' + (g.shareLoc !== false ? ' on' : ''));
    sw.addEventListener('click', function () {
      g.shareLoc = g.shareLoc === false ? true : false;
      save();
      renderGroupDetail(root);
      toast(g.shareLoc === false ? 'Location sharing paused' : 'Location sharing on — members can always see you');
    });
    tl.appendChild(sw);
    head.appendChild(tl);
    var mm = el('div', 'mini-map');
    mm.id = 'circleMap';
    head.appendChild(mm);
    root.appendChild(head);
    renderCircleMap(g);
  } else {
    root.appendChild(head);
  }

  var memCard = el('div', 'card');
  var memHead = el('div', 'row between');
  memHead.appendChild(el('h3', null, 'Members'));
  memHead.appendChild(el('span', 'muted small', g.members.length + ' active'));
  memCard.appendChild(memHead);
  g.members.forEach(function (em) {
    var mu = findUser(em);
    if (!mu) return;
    var r = el('div', 'memrow');
    r.appendChild(el('div', 'avatar', (mu.name || '?').charAt(0).toUpperCase()));
    var mm2 = el('div', 'scan-meta');
    var roleChip = mu.role === 'guard' ? '' : mu.role === 'admin' ? '' : '';
    mm2.appendChild(el('div', 'l1', mu.name + roleChip));
    var extra = em === g.createdBy ? ' · owner' : '';
    if (g.kind === 'circle' && mu.email !== u.email) extra += ' · ' + (isOnDuty(em) ? 'on duty' : 'location visible');
    mm2.appendChild(el('div', 'l2', mu.email + extra));
    r.appendChild(mm2);
    memCard.appendChild(r);
  });
  var leave = el('button', 'btn small ghost2', 'Leave group');
  leave.addEventListener('click', function () {
    var i = g.members.indexOf(u.email);
    if (i >= 0) g.members.splice(i, 1);
    save();
    netOpenGroup = null;
    renderNetwork();
    toast('Left ' + g.name);
  });
  memCard.appendChild(leave);
  root.appendChild(memCard);

  var chatEntry = el('button', 'design-chat-entry', '');
  chatEntry.appendChild(iconEl('chat', 'design-chat-entry-icon'));
  chatEntry.appendChild(el('span', null, g.name + ' chat'));
  chatEntry.appendChild(el('span', 'chev', '›'));
  chatEntry.addEventListener('click', function () { chat.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  root.appendChild(chatEntry);

  var chat = el('div', 'chatarea');
  chat.appendChild(el('div', 'chat-head', '' + g.name + ' chat'));
  var list = el('div', 'chat-list');
  list.id = 'chatList';
  chat.appendChild(list);
  var tools = el('div', 'chat-tools');
  var bA = el('button', 'tool', ''); bA.id = 'btnRecAudio'; bA.innerHTML = iconSvg('mic');
  var bV = el('button', 'tool', ''); bV.id = 'btnRecVideo'; bV.innerHTML = iconSvg('video');
  var bF = el('button', 'tool', ''); bF.id = 'btnAttach'; bF.innerHTML = iconSvg('attach');
  var fi = document.createElement('input');
  fi.type = 'file'; fi.className = 'hidden'; fi.id = 'fileInput';
  var ci = document.createElement('input');
  ci.type = 'text'; ci.id = 'chatInput'; ci.placeholder = 'Message ' + g.name + '…';
  var send = el('button', 'btn primary small', 'Send'); send.id = 'btnSend';
  tools.appendChild(bA); tools.appendChild(bV); tools.appendChild(bF); tools.appendChild(fi); tools.appendChild(ci); tools.appendChild(send);
  chat.appendChild(tools);
  var rs = el('div', 'rec-status hidden'); rs.id = 'recStatus';
  chat.appendChild(rs);
  root.appendChild(chat);

  renderChat(g.id);
  bindChatTools(g.id);
  ci.addEventListener('keydown', function (e) { if (e.key === 'Enter') sendGroupChat(g.id); });
  send.addEventListener('click', function () { sendGroupChat(g.id); });
}

function sendGroupChat(groupId) {
  var t = $('chatInput').value.trim();
  if (!t) return;
  $('chatInput').value = '';
  pushMessage('text', { text: t }, groupId);
}

function renderChat(groupId) {
  var list = $('chatList');
  if (!list) return;
  list.innerHTML = '';
  var u = currentUser();
  var msgs = state.messages.filter(function (m) { return (m.groupId || 'g-estate') === groupId; })
    .sort(function (a, b) { return a.ts - b.ts; });
  if (!msgs.length) {
    list.appendChild(el('div', 'empty', 'No messages yet'));
  }
  msgs.forEach(function (m) {
    var div = el('div', 'msg' + (m.author === u.email ? ' mine' : ''));
    if (m.author !== u.email) div.appendChild(el('div', 'author', m.authorName + ' · ' + m.role));
    if (m.kind === 'text') {
      var tnode = document.createTextNode('');
      div.appendChild(tnode);
      decText(m.text).then(function (plain) { tnode.textContent = plain; });
    } else if (m.kind === 'image') {
      var img = el('img', 'att');
      div.appendChild(img);
      hydrateMedia(m, function (url) { img.src = url; });
    } else if (m.kind === 'audio') {
      var au = el('audio');
      au.controls = true;
      div.appendChild(au);
      hydrateMedia(m, function (url) { au.src = url; });
    } else if (m.kind === 'video') {
      var vd = el('video');
      vd.controls = true;
      div.appendChild(vd);
      hydrateMedia(m, function (url) { vd.src = url; });
    } else if (m.kind === 'file') {
      var a = el('a', 'filelink', '' + (m.fileName || 'file'));
      a.href = '#';
      a.addEventListener('click', function (e) {
        e.preventDefault();
        hydrateMedia(m, function (url) { window.open(url, '_blank'); });
      });
      div.appendChild(a);
    }
    div.appendChild(el('div', 'meta', fmtDT(m.ts)));
    list.appendChild(div);
  });
  list.scrollTop = list.scrollHeight;
}
function hydrateMedia(m, cb) {
  if (m.dataUrl) { cb(m.dataUrl); return; }
  idbGet(m.mediaId).then(function (blob) {
    if (blob) cb(URL.createObjectURL(blob));
  }).catch(function () {});
}
function pushMessage(kind, payload, groupId) {
  var u = currentUser();
  var m = {
    id: uid(), ts: Date.now(), author: u.email, authorName: u.name, role: u.role,
    kind: kind, groupId: groupId || 'g-estate'
  };
  if (kind === 'text') {
    encText(payload.text).then(function (enc) {
      m.text = enc;
      state.messages.push(m);
      if (state.messages.length > 400) state.messages = state.messages.slice(-400);
      save();
      renderChat(m.groupId);
    });
    return;
  }
  else {
    m.mediaId = payload.mediaId;
    m.mediaMime = payload.mediaMime;
    m.fileName = payload.fileName;
  }
  state.messages.push(m);
  if (state.messages.length > 400) state.messages = state.messages.slice(-400);
  save();
  renderChat(m.groupId);
}

function bindChatTools(groupId) {
  var bA = $('btnRecAudio');
  var bV = $('btnRecVideo');
  var bF = $('btnAttach');
  var fi = $('fileInput');
  if (!bA) return;
  bA.onclick = function () { toggleRec('audio', groupId); };
  bV.onclick = function () { toggleRec('video', groupId); };
  bF.onclick = function () { fi.click(); };
  fi.onchange = function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) { toast('File too large (max 8 MB in demo)', true); return; }
    var kind = f.type.indexOf('image/') === 0 ? 'image' : 'file';
    if (f.type.indexOf('audio/') === 0) kind = 'audio';
    if (f.type.indexOf('video/') === 0) kind = 'video';
    f.arrayBuffer().then(function (buf) {
      var id = uid();
      return idbPut(id, new Blob([buf], { type: f.type || 'application/octet-stream' })).then(function () {
        pushMessage(kind, { mediaId: id, mediaMime: f.type, fileName: f.name }, groupId);
        toast('Attached ' + f.name);
      });
    }).catch(function () { toast('Could not attach file', true); });
  };
}

/* voice + video recording */
var mediaRec = null;
var recKind = null;
var recStream = null;
var recGroup = null;

function toggleRec(kind, groupId) {
  if (mediaRec && recKind) { stopRec(); return; }
  var btn = kind === 'audio' ? $('btnRecAudio') : $('btnRecVideo');
  var constraints = kind === 'audio'
    ? { audio: true }
    : { audio: true, video: { width: 640, height: 480, facingMode: 'environment' } };
  navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
    recStream = stream;
    recKind = kind;
    recGroup = groupId || 'g-estate';
    var opts = {};
    if (kind === 'audio' && window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm')) {
      opts = { mimeType: 'audio/webm' };
    }
    try {
      mediaRec = new MediaRecorder(stream, opts.mimeType ? opts : undefined);
    } catch (e) {
      mediaRec = new MediaRecorder(stream);
    }
    var chunks = [];
    mediaRec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    mediaRec.onstop = function () {
      cleanupRec();
      var blob = new Blob(chunks, { type: mediaRec.mimeType || (kind === 'audio' ? 'audio/webm' : 'video/webm') });
      if (!blob.size) { toast('Recording was empty', true); return; }
      var id = uid();
      idbPut(id, blob).then(function () {
        pushMessage(kind, { mediaId: id, mediaMime: blob.type, fileName: (kind === 'audio' ? 'voice' : 'video') + '-note.webm' }, recGroup);
        toast((kind === 'audio' ? 'Voice' : 'Video') + ' note sent');
      }).catch(function () { toast('Could not save recording', true); });
    };
    mediaRec.start();
    btn.classList.add('recording');
    var st = $('recStatus');
    st.textContent = kind === 'audio' ? 'Recording voice… tapagain to stop' : 'Recording video… tapagain to stop';
    st.classList.remove('hidden');
  }).catch(function (err) {
    toast((kind === 'audio' ? 'Microphone' : 'Camera + mic') + ' unavailable — check app permissions', true);
  });
}
function stopRec() {
  if (mediaRec && mediaRec.state !== 'inactive') {
    try { mediaRec.stop(); } catch (e) { cleanupRec(); }
  } else {
    cleanupRec();
  }
}
function cleanupRec() {
  mediaRec = null;
  var k = recKind;
  recKind = null;
  if (recStream) {
    var tracks = recStream.getTracks();
    for (var i = 0; i < tracks.length; i++) tracks[i].stop();
    recStream = null;
  }
  var bA = $('btnRecAudio');
  var bV = $('btnRecVideo');
  if (bA) bA.classList.remove('recording');
  if (bV) bV.classList.remove('recording');
  var rs = $('recStatus');
  if (rs) rs.classList.add('hidden');
  if (k) toast('Processing recording…');
}

/* circle live map */
var circleMapObj = null;
function renderCircleMap(g) {
  setTimeout(function () {
    var holder = $('circleMap');
    if (!holder || !window.L) return;
    if (circleMapObj) { circleMapObj.remove(); circleMapObj = null; }
    circleMapObj = L.map('circleMap', estateMapOptions(17));
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, bounds: MAP_BOUNDS, noWrap: true }).addTo(circleMapObj);
    var lg = L.layerGroup().addTo(circleMapObj);
    g.members.forEach(function (em) {
      if (em === currentUser().email) return;
      var mu = findUser(em);
      if (!mu) return;
      var p = simPersonPos(em);
      L.marker([p.lat, p.lng], {
        icon: L.divIcon({ className: '', html: memberPinHtml(mu.name), iconSize: [40, 50], iconAnchor: [20, 44] })
      }).addTo(lg);
    });
    circleMapObj.setView(MAP_CENTER, 17);
  }, 60);
}
/* ================= cloud store (Phase 0 - Firebase REST, zero native deps) ================= */
var CLOUD_KEY = 'eg_cloud_auth_v1';
var ESTATE_ID = 'harmony-haven';
var SYNC_COLLS = ['users', 'scans', 'reports', 'messages', 'notices', 'rules', 'checkpoints', 'checkins', 'alarms', 'groups', 'areaAlerts', 'liveShares', 'checkinBlocks', 'dutyLog', 'tombstones', 'auditLog', 'errors', 'sosContacts'];
var cloudSyncing = false;

function cloudCfg() { return (typeof window !== 'undefined' && window.EG_FIREBASE_CONFIG) || null; }
function cloudAuth() {
  try { return JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null'); } catch (e) { return null; }
}
function cloudAuthId(a) {
  return a ? String(a.localId || a.email || '') : '';
}
function cloudSaveAuth(a) {
  var previousId = cloudAuthId(cloudAuth());
  var nextId = cloudAuthId(a);
  if (state && previousId !== nextId) {
    state.cloudFingerprints = {};
    save();
  }
  if (a) localStorage.setItem(CLOUD_KEY, JSON.stringify(a));
  else localStorage.removeItem(CLOUD_KEY);
}
function toFs(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFs) } };
  if (typeof v === 'object') {
    var f = {};
    Object.keys(v).forEach(function (k) { f[k] = toFs(v[k]); });
    return { mapValue: { fields: f } };
  }
  return { stringValue: String(v) };
}
function toFsFields(o) {
  var f = {};
  Object.keys(o).forEach(function (k) { f[k] = toFs(o[k]); });
  return f;
}
function fromFsFields(f) {
  var o = {};
  if (!f) return o;
  Object.keys(f).forEach(function (k) { o[k] = fromFs(f[k]); });
  return o;
}
function fromFs(f) {
  if (!f) return null;
  if (f.nullValue !== undefined) return null;
  if (f.integerValue !== undefined) return parseInt(f.integerValue, 10);
  if (f.doubleValue !== undefined) return f.doubleValue;
  if (f.booleanValue !== undefined) return f.booleanValue;
  if (f.stringValue !== undefined) return f.stringValue;
  if (f.arrayValue) return (f.arrayValue.values || []).map(fromFs);
  if (f.mapValue) {
    var o = {};
    Object.keys(f.mapValue.fields || {}).forEach(function (k) { o[k] = fromFs(f.mapValue.fields[k]); });
    return o;
  }
  return null;
}
function cloudApi(url, body, method, token) {
  var headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  return fetch(url, {
    method: method || 'POST',
    headers: headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  }).then(function (r) {
    return r.json().then(function (j) {
      if (!r.ok) {
        var msg = (j.error && j.error.message) || ('HTTP ' + r.status);
        throw new Error(msg);
      }
      return j;
    });
  });
}
function cloudRefresh() {
  var a = cloudAuth();
  var cfg = cloudCfg();
  if (!a || !cfg) return Promise.resolve(null);
  return cloudApi('https://securetoken.googleapis.com/v1/token?key=' + cfg.apiKey,
    { grantType: 'refresh_token', refresh_token: a.refreshToken })
    .then(function (j) {
      a.idToken = j.id_token || j.idToken;
      a.refreshToken = j.refresh_token || j.refreshToken;
      cloudSaveAuth(a);
      return a;
    })
    .catch(function () { return a; });
}
function cloudSignUp(email, pass) {
  var cfg = cloudCfg();
  if (!cfg) return Promise.reject(new Error('Cloud not configured'));
  return cloudApi('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + cfg.apiKey,
    { email: email, password: pass, returnSecureToken: true })
    .then(function (j) {
      var a = { idToken: j.idToken, refreshToken: j.refreshToken, localId: j.localId, email: email,
        emailVerified: j.emailVerified || false };
      cloudSaveAuth(a);
      return cloudSendVerification(a).catch(function () {}).then(function () { return a; });
    });
}
function cloudSignIn(email, pass) {
  var cfg = cloudCfg();
  if (!cfg) return Promise.reject(new Error('Cloud not configured'));
  return cloudApi('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + cfg.apiKey,
    { email: email, password: pass, returnSecureToken: true })
    .then(function (j) {
      var a = { idToken: j.idToken, refreshToken: j.refreshToken, localId: j.localId, email: email,
        emailVerified: j.emailVerified || false };
      cloudSaveAuth(a);
      return a;
    });
}
function cloudSendVerification(a) {
  var cfg = cloudCfg();
  if (!cfg || !a) return Promise.reject(new Error('Sign in first'));
  return cloudApi('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + cfg.apiKey,
    { requestType: 'VERIFY_EMAIL', idToken: a.idToken });
}
function cloudLookupVerified(a) {
  var cfg = cloudCfg();
  if (!cfg || !a) return Promise.resolve(a);
  return cloudApi('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + cfg.apiKey,
    { idToken: a.idToken })
    .then(function (j) {
      var u = (j.users || [])[0];
      if (u) {
        a.emailVerified = !!u.emailVerified;
        cloudSaveAuth(a);
      }
      return a;
    })
    .catch(function () { return a; });
}
function cloudSignOut() { cloudSaveAuth(null); }
function cloudWipeAll() {
  var cfg = cloudCfg();
  var a = cloudAuth();
  if (!cfg || !a) return Promise.reject(new Error('Sign in first'));
  var names = [];
  function collectNames(coll, token) {
    return cloudApi('https://firestore.googleapis.com/v1/' + collPath(cfg, coll) +
      '?pageSize=300' + (token ? '&pageToken=' + encodeURIComponent(token) : ''), undefined, 'GET', a.idToken)
      .then(function (j) {
        (j.documents || []).forEach(function (d) { names.push(d.name); });
        if (j.nextPageToken) return collectNames(coll, j.nextPageToken);
        return 0;
      });
  }
  return Promise.all(SYNC_COLLS.map(function (coll) { return collectNames(coll, null); })).then(function () {
    var chunks = [];
    for (var i = 0; i < names.length; i += 400) chunks.push(names.slice(i, i + 400));
    return chunks.reduce(function (p, ch) {
      return p.then(function () {
        return cloudApi('https://firestore.googleapis.com/v1/projects/' + cfg.projectId +
          '/databases/(default)/documents:commit',
          { writes: ch.map(function (n) { return { delete: n }; }) }, undefined, a.idToken);
      });
    }, Promise.resolve()).then(function () {
      state.cloudFingerprints = {};
      save();
      return names.length;
    });
  });
}
function freshEstate() {
  var me = state.session;
  var admin = me ? findUser(me.email) : null;
  var keepRoots = (state.rootAdmins || []).filter(function (e) { return admin && e === admin.email; });
  var s = seedState();
  s.version = SCHEMA_VERSION;
  s.rootAdmins = keepRoots;
  s.users = admin ? [admin] : [];
  s.session = me || null;
  if (admin) s.groups[0].members = [admin.email];
  state = s;
  ensureGuardCode();
  logAudit('fresh_estate', 'estate wiped and restarted');
  save();
}
var WEAK_PASSWORDS = ['password1', 'password123', '12345678a', 'qwerty123', 'abc12345', 'password12', 'estate123', 'harmony123', 'iloveyou1', 'letmein123'];
function cloudValidPassword(p) {
  if (typeof p !== 'string' || p.length < 8 || p.length > 72) return false;
  if (!/[a-zA-Z]/.test(p) || !/[0-9]/.test(p)) return false;
  if (WEAK_PASSWORDS.indexOf(p.toLowerCase()) >= 0) return false;
  return true;
}
function cloudResetPassword(email) {
  var cfg = cloudCfg();
  if (!cfg) return Promise.reject(new Error('Cloud not configured'));
  return cloudApi('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + cfg.apiKey,
    { requestType: 'PASSWORD_RESET', email: email });
}
function cloudChangePassword(newPass) {
  var cfg = cloudCfg();
  var a = cloudAuth();
  if (!cfg || !a) return Promise.reject(new Error('Sign in first'));
  return cloudApi('https://identitytoolkit.googleapis.com/v1/accounts:update?key=' + cfg.apiKey,
    { idToken: a.idToken, password: newPass, returnSecureToken: true })
    .then(function (j) {
      a.idToken = j.idToken;
      cloudSaveAuth(a);
    });
}
function cloudSendVerification() {
  var cfg = cloudCfg();
  var a = cloudAuth();
  if (!cfg || !a) return Promise.reject(new Error('Sign in first'));
  return cloudApi('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + cfg.apiKey,
    { requestType: 'VERIFY_EMAIL', idToken: a.idToken });
}
function collPath(cfg, coll) {
  return 'projects/' + cfg.projectId + '/databases/(default)/documents/estates/' + ESTATE_ID + '/' + coll;
}
function docPath(cfg, coll, id) {
  return collPath(cfg, coll) + '/' + encodeURIComponent(id);
}
function docTs(doc) { return doc && typeof doc.ts === 'number' ? doc.ts : 0; }
function tombstone(coll, id) {
  state.tombstones = state.tombstones || [];
  state.tombstones.push({ id: uid(), coll: coll, targetId: id, ts: Date.now() });
  if (state.tombstones.length > 500) state.tombstones = state.tombstones.slice(-500);
  var arr = state[coll];
  if (Array.isArray(arr)) state[coll] = arr.filter(function (d) { return !d || d.id !== id; });
}
function cleanCloudDoc(doc) {
  var clean = {};
  Object.keys(doc).forEach(function (k) {
    if (k === 'photoId') return;
    clean[k] = doc[k];
  });
  clean.estateId = ESTATE_ID;
  return clean;
}
function cloudHash(value) {
  var text = JSON.stringify(value);
  if (text === undefined) text = 'undefined';
  var hash = 0;
  for (var i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  return text.length + ':' + (hash >>> 0).toString(16);
}
function cloudFingerprintState() {
  var fp = {};
  SYNC_COLLS.forEach(function (coll) {
    if (coll === 'sosContacts') {
      fp[coll] = cloudHash(state.sosContacts || {});
      return;
    }
    if (!Array.isArray(state[coll])) return;
    fp[coll] = cloudHash(state[coll].filter(function (d) { return d && d.id; }).map(cleanCloudDoc));
  });
  fp.metaRootAdmins = cloudHash(state.rootAdmins || []);
  fp.metaDutyStatus = cloudHash(state.dutyStatus || {});
  fp.metaGuardCode = cloudHash(state.guardCode || '');
  return fp;
}
function cloudPushAll() {
  var cfg = cloudCfg();
  var a = cloudAuth();
  if (!cfg || !a) return Promise.reject(new Error('Sign in first'));
  var previous = state.cloudFingerprints || {};
  var next = cloudFingerprintState();
  var writes = [];
  SYNC_COLLS.forEach(function (coll) {
    if (coll === 'sosContacts' || previous[coll] === next[coll]) return;
    var arr = state[coll];
    if (!Array.isArray(arr)) return;
    arr.forEach(function (doc) {
      if (!doc || !doc.id) return;
      writes.push({ update: { name: docPath(cfg, coll, doc.id), fields: toFsFields(cleanCloudDoc(doc)) } });
    });
  });
  if (previous.sosContacts !== next.sosContacts) {
    Object.keys(state.sosContacts || {}).forEach(function (em) {
      writes.push({
        update: {
          name: docPath(cfg, 'sosContacts', em.replace(/@/g, '_at_')),
          fields: toFsFields({ estateId: ESTATE_ID, email: em, contacts: state.sosContacts[em] })
        }
      });
    });
  }
  if (previous.metaRootAdmins !== next.metaRootAdmins) {
    writes.push({
      update: {
        name: docPath(cfg, 'meta', 'rootAdmins'),
        fields: toFsFields({ estateId: ESTATE_ID, emails: state.rootAdmins || [] })
      }
    });
  }
  if (previous.metaDutyStatus !== next.metaDutyStatus) {
    writes.push({
      update: {
        name: docPath(cfg, 'meta', 'dutyStatus'),
        fields: toFsFields({ estateId: ESTATE_ID, map: state.dutyStatus || {} })
      }
    });
  }
  if (state.guardCode && previous.metaGuardCode !== next.metaGuardCode) {
    writes.push({
      update: {
        name: docPath(cfg, 'meta', 'guardCode'),
        fields: toFsFields({ estateId: ESTATE_ID, code: state.guardCode })
      }
    });
  }
  var chunks = [];
  for (var i = 0; i < writes.length; i += 400) chunks.push(writes.slice(i, i + 400));
  return chunks.reduce(function (p, chunk) {
    return p.then(function (n) {
      return cloudApi('https://firestore.googleapis.com/v1/projects/' + cfg.projectId +
        '/databases/(default)/documents:commit', { writes: chunk }, undefined, a.idToken)
        .then(function () { return n + chunk.length; });
    });
  }, Promise.resolve(0)).then(function (n) {
    state.cloudFingerprints = next;
    save();
    return n;
  });
}
function mergeDoc(coll, doc) {
  var arr = state[coll];
  if (!Array.isArray(arr) || !doc || !doc.id) return false;
  var i = -1;
  for (var k = 0; k < arr.length; k++) { if (arr[k] && arr[k].id === doc.id) { i = k; break; } }
  if (i < 0) { arr.push(doc); return true; }
  if (docTs(doc) >= docTs(arr[i])) { arr[i] = doc; return true; }
  return false;
}
function cloudPullAll() {
  var cfg = cloudCfg();
  var a = cloudAuth();
  if (!cfg || !a) return Promise.reject(new Error('Sign in first'));
  ensureCoreArrays(state);
  function pullColl(coll, token, acc) {
    return cloudApi('https://firestore.googleapis.com/v1/' + collPath(cfg, coll) +
      '?pageSize=300' + (token ? '&pageToken=' + encodeURIComponent(token) : ''), undefined, 'GET', a.idToken)
      .then(function (j) {
        acc.push(j);
        if (j.nextPageToken) return pullColl(coll, j.nextPageToken, acc);
        return acc;
      });
  }
  var pulls = SYNC_COLLS.map(function (coll) {
    return pullColl(coll, null, [])
      .then(function (pages) {
        var n = 0;
        pages.forEach(function (j) {
        (j.documents || []).forEach(function (d) {
          var parts = d.name.split('/');
          var id = decodeURIComponent(parts[parts.length - 1]);
          var doc = fromFsFields(d.fields);
          doc.id = id;
          if (coll === 'tombstones') {
            if (!doc || !doc.targetId || !doc.coll) return;
            state.tombstones = state.tombstones || [];
            if (!state.tombstones.some(function (t) { return t.targetId === doc.targetId; })) {
              state.tombstones.push(doc);
            }
            return;
          }
          if (state.tombstones.some(function (t) { return t.targetId === id; })) return;
          if (coll === 'sosContacts') {
            if (doc.email && Array.isArray(doc.contacts)) {
              state.sosContacts[doc.email] = doc.contacts;
              n++;
            }
            return;
          }
          if (mergeDoc(coll, doc)) n++;
        });
        });
        return n;
      })
      .catch(function () { return 0; });
  });
  pulls.push(cloudApi('https://firestore.googleapis.com/v1/' + docPath(cfg, 'meta', 'rootAdmins'),
    undefined, 'GET', a.idToken)
    .then(function (j) {
      var emails = fromFsFields(j.fields).emails;
      if (Array.isArray(emails)) {
        var cur = JSON.stringify((state.rootAdmins || []).slice().sort());
        var next = JSON.stringify(emails.slice().sort());
        if (cur !== next) { state.rootAdmins = emails; return 1; }
      }
      return 0;
    })
    .catch(function () { return 0; }));
  pulls.push(cloudApi('https://firestore.googleapis.com/v1/' + docPath(cfg, 'meta', 'dutyStatus'),
    undefined, 'GET', a.idToken)
    .then(function (j) {
      var map = fromFsFields(j.fields).map;
      if (map && typeof map === 'object') {
        state.dutyStatus = map;
        return 1;
      }
      return 0;
    })
    .catch(function () { return 0; }));
  pulls.push(cloudApi('https://firestore.googleapis.com/v1/' + docPath(cfg, 'meta', 'guardCode'),
    undefined, 'GET', a.idToken)
    .then(function (j) {
      var code = fromFsFields(j.fields).code;
      if (code && !state.guardCode) { state.guardCode = code; return 1; }
      return 0;
    })
    .catch(function () { return 0; }));
  return Promise.all(pulls).then(function (res) {
    var n = res.reduce(function (x, y) { return x + y; }, 0);
    (state.tombstones || []).forEach(function (t) {
      var arr = state[t.coll];
      if (Array.isArray(arr)) {
        var before = arr.length;
        state[t.coll] = arr.filter(function (d) { return !d || d.id !== t.targetId; });
        n += before - state[t.coll].length;
      }
    });
    ensureCoreArrays(state);
    return n;
  });
}
function cloudSyncNow() {
  if (cloudSyncing) return Promise.resolve('busy');
  if (!cloudCfg()) return Promise.reject(new Error('Cloud not configured - add assets/www/firebase-config.js'));
  var preAuth = cloudAuth();
  if (!preAuth) return Promise.reject(new Error('Sign in to the cloud first'));
  if (preAuth.emailVerified === false) {
    return cloudLookupVerified(preAuth).then(function (a2) {
      if (a2.emailVerified === false) {
        throw new Error('Verify your email to sync - check your inbox (Profile > Cloud sync to resend)');
      }
      return cloudSyncNow();
    });
  }
  cloudSyncing = true;
  return cloudRefresh()
    .then(function () { return cloudPushAll(); })
    .then(function (pushed) { return cloudPullAll().then(function (pulled) { return { pushed: pushed, pulled: pulled }; }); })
    .then(function (res) {
      state.cloudSyncedAt = Date.now();
      save();
      cloudSyncing = false;
      toast('Synced - ' + res.pushed + ' pushed, ' + res.pulled + ' updated from cloud');
      if (currentTab === 'settings') renderSettings();
      return res;
    })
    .catch(function (e) {
      var retriable = /401|UNAUTHENTICATED|Invalid authentication/i.test(e.message || '');
      if (!retriable) {
        cloudSyncing = false;
        recordError('Cloud sync failed: ' + e.message, 'cloud', 0);
        toast('Cloud sync failed: ' + e.message, true);
        throw e;
      }
      return cloudRefresh().then(function () {
        return cloudPushAll();
      }).then(function (pushed) {
        return cloudPullAll().then(function (pulled) {
          state.cloudSyncedAt = Date.now();
          save();
          cloudSyncing = false;
          toast('Synced after re-auth - ' + pushed + ' pushed, ' + pulled + ' updated');
          if (currentTab === 'settings') renderSettings();
          return { pushed: pushed, pulled: pulled };
        });
      }).catch(function (e2) {
        cloudSyncing = false;
        recordError('Cloud sync failed: ' + (e2.message || 'sign in again'), 'cloud', 0);
        toast('Cloud sync failed: ' + (e2.message || 'sign in again'), true);
        throw e2;
      });
    });
}
function renderCloudCard() {
  var box = $('cloudBox');
  if (!box) return;
  box.innerHTML = '';
  var cfg = cloudCfg();
  var a = cloudAuth();
  var card = el('div', 'card');
  var h3 = el('h3', null, 'Cloud sync ');
  if (!cfg) h3.appendChild(el('span', 'chip', 'not configured'));
  card.appendChild(h3);
  if (!cfg) {
    card.appendChild(el('p', 'muted small',
      'Real cloud is one paste away: create a free Firebase project, then copy its web config into assets/www/firebase-config.js (see PRODUCTION_PLAN.md). Until then the app runs fully on-device.'));
    card.appendChild(el('div', 'muted small', state.cloudSyncedAt ? 'Last demo sync: ' + fmtDT(state.cloudSyncedAt) : 'Never synced'));
    box.appendChild(card);
    return;
  }
  card.appendChild(el('p', 'muted small', 'Estate: ' + ESTATE_ID + ' | Firebase: ' + cfg.projectId));
  if (!a) {
    var em = document.createElement('input');
    em.type = 'email'; em.placeholder = 'you@harmonyhaven.ng';
    var pw = document.createElement('input');
    pw.type = 'password'; pw.placeholder = 'Cloud password (min 6 chars)';
    var row = el('div', 'row');
    var up = el('button', 'btn primary', 'Create cloud account');
    var inb = el('button', 'btn ghost', 'Sign in');
    up.addEventListener('click', function () {
      if (!cloudValidPassword(pw.value)) {
        toast('Password needs 8+ characters with letters and numbers', true);
        return;
      }
      cloudSignUp(em.value.trim(), pw.value)
        .then(function () {
          renderCloudCard();
          toast('Cloud account created - syncing estate data');
          return cloudSyncNow();
        })
        .catch(function (e) { toast(e.message, true); });
    });
    inb.addEventListener('click', function () {
      cloudSignIn(em.value.trim(), pw.value)
        .then(function () { renderCloudCard(); toast('Signed in to cloud'); })
        .catch(function (e) { toast(e.message, true); });
    });
    var forgot = el('button', 'btn ghost2', 'Forgot password');
    forgot.addEventListener('click', function () {
      if (!em.value.trim()) { toast('Enter your email above first', true); return; }
      cloudResetPassword(em.value.trim())
        .then(function () { toast('If that email has an account, a reset link is on the way'); })
        .catch(function () { toast('If that email has an account, a reset link is on the way'); });
    });
    row.appendChild(up); row.appendChild(inb);
    card.appendChild(em); card.appendChild(pw);
    card.appendChild(el('div', 'form-hint', '8+ characters with letters and numbers'));
    card.appendChild(row); card.appendChild(forgot);
  } else {
    var kv = el('div', 'kv');
    kv.appendChild(el('span', 'k', 'Signed in'));
    kv.appendChild(el('span', null, a.email));
    card.appendChild(kv);
    if (a.emailVerified === false) {
      card.appendChild(el('p', 'chip warn', 'Email not verified - sync is blocked'));
      var rv = el('button', 'btn ghost2', 'Resend verification email');
      rv.addEventListener('click', function () {
        cloudSendVerification(a)
          .then(function () { toast('Verification email sent to ' + a.email); })
          .catch(function () { toast('Could not send - sign in again', true); });
      });
      card.appendChild(rv);
    }
    var st = el('button', 'btn primary', cloudSyncing ? 'Syncing...' : 'Sync now (push + pull)');
    st.addEventListener('click', function () { cloudSyncNow().catch(function () {}); });
    var out = el('button', 'btn ghost', 'Sign out of cloud');
    out.addEventListener('click', function () { cloudSignOut(); renderCloudCard(); });
    card.appendChild(st); card.appendChild(out);
    var npw = document.createElement('input');
    npw.type = 'password'; npw.placeholder = 'New password (8+ chars, letters and numbers)';
    var npwBtn = el('button', 'btn ghost2', 'Change password');
    npwBtn.addEventListener('click', function () {
      if (!cloudValidPassword(npw.value)) {
        toast('Password needs 8+ characters with letters and numbers', true);
        return;
      }
      cloudChangePassword(npw.value)
        .then(function () { npw.value = ''; toast('Cloud password changed'); })
        .catch(function (e) { toast(e.message, true); });
    });
    var ver = el('button', 'btn ghost2', 'Send verification email');
    ver.addEventListener('click', function () {
      cloudSendVerification()
        .then(function () { toast('Verification email sent'); })
        .catch(function (e) { toast(e.message, true); });
    });
    card.appendChild(npw); card.appendChild(npwBtn); card.appendChild(ver);
    card.appendChild(el('div', 'muted small', state.cloudSyncedAt ? 'Last sync: ' + fmtDT(state.cloudSyncedAt) : 'Never synced'));
  }
  box.appendChild(card);
}


/* ================= access control card ================= */
var accessTab = 'roster';
function renderAccessCard() {
  var box = $('accessBox');
  if (!box) return;
  var me = currentUser();
  if (!hasRole(me, 'security_coordinator')) { box.innerHTML = ''; return; }
  box.innerHTML = '';

  var card = el('div', 'card design-access-control');
  card.appendChild(el('h3', null, 'Access control'));
  var pills = el('div', 'chip-row tight design-access-tabs');
  [['roster', 'Guard roster'], ['codes', 'Guard codes'], ['roles', 'Roles & tags'], ['groups', 'Groups'], ['root', 'Root admins'], ['audit', 'Audit']].forEach(function (p) {
    var b = el('button', 'btn small design-access-tab' + (accessTab === p[0] ? ' primary' : ' ghost2'), p[1]);
    b.addEventListener('click', function () { accessTab = p[0]; renderAccessCard(); });
    pills.appendChild(b);
  });
  card.appendChild(pills);

  if (accessTab === 'roster') {
    var guards = state.users.filter(function (x) { return (x.role === 'guard' || x.role === 'security_coordinator') && x.active !== false; });
    if (!guards.length) card.appendChild(el('p', 'muted small', 'No guards registered yet'));
    guards.forEach(function (g) {
      var row = el('div', 'user-row design-roster-row');
      var onD = isOnDuty(g.email);
      var identity = el('div', 'design-roster-identity');
      identity.appendChild(el('div', 'design-roster-name', g.name));
      var roleLine = el('div', 'design-roster-role', ROLE_LABEL[g.role] || g.role);
      userTags(g).forEach(function (t) {
        roleLine.appendChild(el('span', 'chip yel', TAG_DEFS[t] || t));
      });
      identity.appendChild(roleLine);
      row.appendChild(identity);
      row.appendChild(el('span', onD ? 'chip live design-duty-badge' : 'chip design-duty-badge', onD ? 'On duty' : 'Off duty'));
      card.appendChild(row);
    });
    card.appendChild(el('p', 'muted small', 'The coordinator refers to this list when assigning patrol shifts.'));
    if (hasRole(me, 'admin')) {
      var gcRow = el('div', 'user-row design-join-code');
      var gcInfo = el('div', 'design-join-code-info');
      gcInfo.appendChild(el('span', 'design-join-code-label', 'Guard join code'));
      gcInfo.appendChild(el('span', 'design-join-code-value', ensureGuardCode()));
      gcRow.appendChild(gcInfo);
      var rgc = el('button', 'btn small ghost2', 'Rotate');
      rgc.addEventListener('click', function () {
        state.guardCode = genCode();
        logAudit('guard_code_rotate', state.guardCode);
        save();
        renderAccessCard();
        toast('Guard join code is now ' + state.guardCode);
      });
      gcRow.appendChild(rgc);
      card.appendChild(gcRow);
    }
  }

  if (accessTab === 'codes') {
    var groups = state.groups || [];
    if (!groups.length) card.appendChild(el('p', 'muted small', 'No groups yet - create one in Network'));
    groups.forEach(function (g) {
      var row = el('div', 'user-row');
      row.appendChild(el('span', null, g.name + ' · code ' + (g.code || '-')));
      var cp = el('button', 'btn small ghost2', 'Copy');
      cp.addEventListener('click', function () { copyCode(g.code || ''); });
      row.appendChild(cp);
      card.appendChild(row);
    });
    card.appendChild(el('p', 'muted small', 'Share these codes so guards join the right groups'));
  }

  if (accessTab === 'roles') {
    if (!hasRole(me, 'admin')) {
      card.appendChild(el('p', 'muted small', 'Only admins and the root admin can change roles and tags'));
    } else {
      var addHead = el('div', 'user-row');
      addHead.appendChild(el('span', null, 'Add an account'));
      card.appendChild(addHead);
      var an = document.createElement('input');
      an.type = 'text'; an.placeholder = 'Full name';
      var ae = document.createElement('input');
      ae.type = 'email'; ae.placeholder = 'email';
      var asel = document.createElement('select');
      asel.className = 'sel';
      ['resident', 'guard', 'security_coordinator', 'admin'].forEach(function (r) {
        var o = document.createElement('option');
        o.value = r; o.textContent = ROLE_LABEL[r];
        if (r === 'resident') o.selected = true;
        asel.appendChild(o);
      });
      var abtn = el('button', 'btn ghost2', 'Add');
      abtn.addEventListener('click', function () {
        var nm = an.value.trim(), em = ae.value.trim().toLowerCase();
        if (nm.length < 2) { toast('Enter the full name', true); return; }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('Enter a valid email', true); return; }
        if (findUser(em)) { toast('That email already has an account', true); return; }
        var nu = { id: uid(), tags: [], name: nm, email: em, role: asel.value, bioEnabled: false, active: true };
        state.users.push(nu);
        var eg = state.groups.filter(function (g) { return g.kind === 'estate'; })[0];
        if (eg && eg.members.indexOf(em) < 0) eg.members.push(em);
        logAudit('user_add', em + ' as ' + asel.value);
        save();
        renderAccessCard();
        toast(nm + ' added as ' + ROLE_LABEL[asel.value]);
      });
      var addRow = el('div', 'row');
      addRow.appendChild(an); addRow.appendChild(ae);
      card.appendChild(addRow);
      var addRow2 = el('div', 'row');
      addRow2.appendChild(asel); addRow2.appendChild(abtn);
      card.appendChild(addRow2);
      var hr = el('p', 'muted small', 'Accounts below — change role, attach tags, or remove');
      card.appendChild(hr);
      state.users.forEach(function (x) {
        var row = el('div', 'user-row');
        row.appendChild(el('span', null, x.name + ' · ' + x.email));
        var sel = document.createElement('select');
        sel.className = 'sel';
        ['resident', 'guard', 'security_coordinator', 'admin'].forEach(function (r) {
          var o = document.createElement('option');
          o.value = r; o.textContent = ROLE_LABEL[r];
          if (x.role === r) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener('change', function () {
          logAudit('role_change', x.email + ' -> ' + sel.value);
          x.role = sel.value;
          if (!Array.isArray(x.tags)) x.tags = [];
          save();
          renderAccessCard();
          toast(x.name + ' is now ' + ROLE_LABEL[sel.value]);
        });
        row.appendChild(sel);
        if (x.email !== me.email) {
          var del = el('button', 'btn small danger', 'Remove');
          del.addEventListener('click', function () {
            askConfirm('Remove account', 'Remove ' + x.name + ' from the estate? Their account and group memberships are deleted.', function () {
              tombstone('users', x.id);
              (state.groups || []).forEach(function (g) {
                g.members = g.members.filter(function (m) { return m !== x.email; });
              });
              delete state.dutyStatus[x.email];
              delete state.sosContacts[x.email];
              logAudit('user_remove', x.email);
              save();
              renderAccessCard();
              toast(x.name + ' removed');
            });
          });
          row.appendChild(del);
        }
        card.appendChild(row);
        var tagRow = el('div', 'chip-row tight');
        Object.keys(TAG_DEFS).forEach(function (t) {
          var on = userTags(x).indexOf(t) >= 0;
          var b = el('button', 'btn small' + (on ? ' primary' : ' ghost2'), TAG_DEFS[t]);
          b.addEventListener('click', function () {
            if (!Array.isArray(x.tags)) x.tags = [];
            if (on) x.tags = x.tags.filter(function (q) { return q !== t; });
            else x.tags.push(t);
            save();
            renderAccessCard();
          });
          tagRow.appendChild(b);
        });
        card.appendChild(tagRow);
      });
    }
  }

  if (accessTab === 'groups') {
    if (!hasRole(me, 'admin')) {
      card.appendChild(el('p', 'muted small', 'Only admins and the root admin can manage groups'));
    } else {
      (state.groups || []).forEach(function (g) {
        card.appendChild(el('p', null, g.name + ' · ' + (g.kind === 'estate' ? 'Estate' : g.kind === 'committee' ? 'Committee' : 'Circle') + ' · ' + g.members.length + ' member' + (g.members.length === 1 ? '' : 's') + ' · code ' + (g.code || '-')));
        g.members.slice().forEach(function (m) {
          var mm = findUser(m);
          var row = el('div', 'user-row');
          row.appendChild(el('span', null, mm ? mm.name : m));
          var rm = el('button', 'btn small ghost2', 'Remove');
          rm.addEventListener('click', function () {
            g.members = g.members.filter(function (q) { return q !== m; });
            save();
            renderAccessCard();
            toast('Removed from ' + g.name);
          });
          row.appendChild(rm);
          card.appendChild(row);
        });
        var dg = el('button', 'btn small danger', 'Delete ' + g.name);
        dg.addEventListener('click', function () {
          askConfirm('Delete group', 'Delete the group ' + g.name + '? Its chat history stays but the group and its codes go.', function () {
            tombstone('groups', g.id);
            logAudit('group_delete', g.name);
            save();
            renderAccessCard();
            toast(g.name + ' deleted');
          });
        });
        var rg = el('button', 'btn small ghost2', 'Rotate code');
        rg.addEventListener('click', function () {
          g.code = genCode();
          logAudit('group_code_rotate', g.name);
          save();
          renderAccessCard();
          toast(g.name + ' join code is now ' + g.code);
        });
        card.appendChild(rg);
        card.appendChild(dg);
      });
      if (!(state.groups || []).length) card.appendChild(el('p', 'muted small', 'No groups yet'));
    }
  }

  if (accessTab === 'audit') {
    if (!hasRole(me, 'admin')) {
      card.appendChild(el('p', 'muted small', 'Only admins and the root admin can see the audit trail'));
    } else {
      var entries = (state.auditLog || []).slice().reverse();
      if (!entries.length) card.appendChild(el('p', 'muted small', 'No admin actions recorded yet'));
      entries.slice(0, 100).forEach(function (a) {
        var row = el('div', 'user-row');
        row.appendChild(el('span', null, fmtDT(a.ts) + ' · ' + a.byName + ' · ' + a.action + (a.detail ? ' · ' + a.detail : '')));
        card.appendChild(row);
      });
      if (entries.length > 100) card.appendChild(el('p', 'muted small', 'Showing the last 100 of ' + entries.length + ' actions'));
      var errs = (state.errors || []).slice().reverse();
      if (errs.length) {
        card.appendChild(el('p', null, 'Device errors (' + errs.length + ')'));
        errs.slice(0, 20).forEach(function (er) {
          var row = el('div', 'user-row');
          row.appendChild(el('span', null, fmtDT(er.ts) + ' · ' + (er.msg || 'unknown').slice(0, 90)));
          card.appendChild(row);
        });
      }
    }
  }

  if (accessTab === 'root') {
    if (!isRootAdmin(me)) {
      card.appendChild(el('p', 'muted small', 'Root admins only'));
    } else {
      var list = state.rootAdmins || [];
      card.appendChild(el('p', 'muted small', list.length
        ? 'Root admins: ' + list.join(', ')
        : 'No root admins assigned yet'));
      list.forEach(function (em) {
        if (em === me.email) return;
        var row = el('div', 'user-row');
        row.appendChild(el('span', null, em));
        var rm = el('button', 'btn small danger', 'Remove');
        rm.addEventListener('click', function () {
          state.rootAdmins = (state.rootAdmins || []).filter(function (q) { return q !== em; });
          logAudit('root_admin_remove', em);
          save();
          renderAccessCard();
          toast('Removed ' + em);
        });
        row.appendChild(rm);
        card.appendChild(row);
      });
      var addWrap = el('div', 'row');
      var inp = document.createElement('input');
      inp.type = 'email';
      inp.placeholder = 'email@estate.com';
      var ab = el('button', 'btn ghost2', 'Assign root admin');
      ab.addEventListener('click', function () {
        var em2 = inp.value.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em2)) { toast('Enter a valid email', true); return; }
        state.rootAdmins = state.rootAdmins || [];
        if (state.rootAdmins.indexOf(em2) < 0) state.rootAdmins.push(em2);
        logAudit('root_admin_add', em2);
        save();
        renderAccessCard();
        toast(em2 + ' added as root admin');
      });
      addWrap.appendChild(inp);
      addWrap.appendChild(ab);
      card.appendChild(addWrap);
    }
    var claimWrap = el('div', 'row');
    var cinp = document.createElement('input');
    cinp.type = 'text';
    cinp.placeholder = 'Root claim code';
    var cb = el('button', 'btn ghost2', 'Claim root');
    cb.addEventListener('click', function () {
      if (!me) { toast('Sign in first', true); return; }
      if (cinp.value.trim() !== ROOT_CLAIM_CODE) { toast('Wrong claim code', true); return; }
      state.rootAdmins = state.rootAdmins || [];
      if (state.rootAdmins.indexOf(me.email) < 0) state.rootAdmins.push(me.email);
      ensureGuardCode();
      logAudit('root_claim', me.email);
      save();
      renderAccessCard();
      renderSettings();
      toast('You are now a root admin');
    });
    claimWrap.appendChild(cinp);
    claimWrap.appendChild(cb);
    card.appendChild(claimWrap);
    card.appendChild(el('p', 'muted small', 'The claim code is held by the estate owner only'));
  }

  box.appendChild(card);
}

/* ================= settings ================= */
var profTab = 'reports';

function profStats(u) {
  var mine = state.reports.filter(function (r) { return r.by === u.email; });
  var ups = state.reports.filter(function (r) { return r.up.indexOf(u.email) >= 0; });
  var downs = state.reports.filter(function (r) { return r.down.indexOf(u.email) >= 0; });
  return { reports: mine, updates: ups, disproves: downs };
}

function profActivityRow(r, label) {
  var d = el('div', 'report-item');
  var top = el('div', 'report-top');
  top.appendChild(el('span', 'report-cat', r.cat));
  top.appendChild(el('span', 'report-time', label));
  d.appendChild(top);
  d.appendChild(el('div', 'report-body', r.text));
  d.addEventListener('click', function () { reportDetail(r.id); });
  return d;
}

function renderProfList(u) {
  var box = $('profList');
  if (!box) return;
  box.innerHTML = '';
  var st = profStats(u);
  var items = profTab === 'reports' ? st.reports : profTab === 'updates' ? st.updates : st.disproves;
  if (!items.length) {
    var msg = profTab === 'reports' ? 'No reports posted yet.' :
      profTab === 'updates' ? 'No updated incidents yet.' : 'No disproved incidents yet.';
    box.appendChild(el('div', 'empty', msg));
    return;
  }
  items.slice().sort(function (a, b) { return b.ts - a.ts; }).forEach(function (r) {
    var label = profTab === 'updates' ? (r.up.length + ' confirmations') :
      profTab === 'disproves' ? (r.down.length + ' disprovals') : fmtAgo(r.ts);
    box.appendChild(profActivityRow(r, label));
  });
}

function renderSettings() {
  var u = currentUser();
  var pb = $('profileBox');
  pb.innerHTML = '';

  var head = el('div', 'prof-head');
  head.appendChild(el('h2', 'prof-title', 'Profile & setup'));
  var gear = el('button', 'prof-gear', '');
  gear.innerHTML = iconSvg('settings');
  gear.addEventListener('click', profileSetup);
  head.appendChild(gear);
  pb.appendChild(head);

  var statRow = el('div', 'prof-stats');
  var st = profStats(u);
  [['Reports', st.reports.length], ['Updates', st.updates.length], ['Disproves', st.disproves.length]].forEach(function (s) {
    var c = el('div', 'pstat');
    c.appendChild(el('div', 'pstat-n', String(s[1])));
    c.appendChild(el('div', 'pstat-l', s[0]));
    statRow.appendChild(c);
  });
  pb.appendChild(statRow);

  var idRow = el('div', 'prof-id');
  idRow.appendChild(el('div', 'avatar', (u.name || '?').charAt(0).toUpperCase()));
  idRow.appendChild(el('span', null, u.name));
  idRow.appendChild(el('span', 'vbadge', '✓'));
  pb.appendChild(idRow);

  var pills = el('div', 'prof-pills');
  [['reports', 'Reports'], ['updates', 'Updates'], ['disproves', 'Disproves']].forEach(function (p) {
    var b = el('button', 'prof-pill' + (profTab === p[0] ? ' active' : ''), p[1]);
    b.addEventListener('click', function () {
      profTab = p[0];
      renderSettings();
    });
    pills.appendChild(b);
  });
  pb.appendChild(pills);

  var listWrap = el('div');
  listWrap.id = 'profList';
  pb.appendChild(listWrap);
  renderProfList(u);
  renderSosContacts();
  renderCloudCard();
  renderAccessCard();
  var mdb = $('btnMyData');
  if (mdb && !mdb.dataset.bound) {
    mdb.dataset.bound = '1';
    mdb.addEventListener('click', myDataModal);
  }

  var schemaLine = ' · data schema v' + state.version;
  $('syncInfo').textContent = (state.cloudSyncedAt
    ? 'Last sync: ' + fmtDT(state.cloudSyncedAt) + ' · ' + state.scans.length + ' location records stored'
    : 'Not synced yet · ' + state.scans.length + ' location records stored locally') + schemaLine;

  var ub = $('userListBox');
  ub.innerHTML = '';
  var u2 = currentUser();
  if (hasRole(u2, 'admin')) {
    state.users.forEach(function (x) {
      var row = el('div', 'user-row');
      var l = el('span', null, x.name + ' · ' + x.role + (x.active === false ? ' (disabled)' : ''));
      row.appendChild(l);
      if (x.email !== u2.email) {
        var b = el('button', 'btn small', x.active === false ? 'Enable' : 'Disable');
        b.addEventListener('click', function () {
          x.active = x.active === false;
          save();
          renderSettings();
          toast((x.active ? 'Enabled ' : 'Disabled ') + x.name);
        });
        row.appendChild(b);
      }
      ub.appendChild(row);
    });
  } else {
    ub.appendChild(el('div', 'empty', 'Admin access required to manage users.'));
  }
  renderAdminQr();
}

/* ================= profile & setup (Account / App / ID) ================= */
var setupTab = 'account';
var setupSub = 'prefs';

function prefRow(icon, title, desc, key) {
  var row = el('div', 'set-row');
  var main = el('div', 'set-main');
  main.appendChild(el('div', 'set-t', title));
  if (desc) main.appendChild(el('div', 'set-d', desc));
  row.appendChild(main);
  var sw = el('div', 'switch' + (state.prefs[key] ? ' on' : ''));
  sw.addEventListener('click', function () {
    state.prefs[key] = !state.prefs[key];
    save();
    sw.className = 'switch' + (state.prefs[key] ? ' on' : '');
    toast(title + (state.prefs[key] ? ' on' : ' off'));
  });
  row.appendChild(sw);
  return row;
}

function profileSetup() {
  var u = currentUser();
  var box = el('div', 'design-profile-setup');
  var tabs = el('div', 'setup-tabs');
  [['account', 'Account'], ['app', 'App'], ['id', 'ID']].forEach(function (t) {
    var b = el('button', 'setup-tab' + (setupTab === t[0] ? ' active' : ''), t[1]);
    b.addEventListener('click', function () {
      setupTab = t[0];
      $('modal').classList.add('hidden');
      profileSetup();
    });
    tabs.appendChild(b);
  });
  box.appendChild(tabs);

  var body = el('div', 'setup-body');
  if (setupTab === 'account') {
    var pr = el('div', 'profile-row');
    var av = el('div', 'avatar', (u.name || '?').charAt(0).toUpperCase());
    pr.appendChild(av);
    var nm = el('div', null);
    nm.appendChild(el('div', null, u.name));
    nm.appendChild(el('div', 'small muted', u.email));
    pr.appendChild(nm);
    body.appendChild(pr);
    [['Role', u.role], ['2FA', 'Email OTP' + (u.bioEnabled ? ' + biometric' : '')], ['Status', u.active === false ? 'Disabled' : 'Active']].forEach(function (kv) {
      var r = el('div', 'kv');
      r.appendChild(el('span', 'k', kv[0]));
      r.appendChild(el('span', null, kv[1]));
      body.appendChild(r);
    });
    var lbl = el('label', 'lbl', 'Demo: switch role');
    body.appendChild(lbl);
    var segEl = el('div', 'seg');
    ['guard', 'resident', 'admin'].forEach(function (r) {
      var b = el('button', 'segbtn' + (u.role === r ? ' active' : ''), r);
      b.addEventListener('click', function () {
        u.role = r;
        save();
        renderSettings();
        switchTab(currentTab);
        toast('Now viewing as ' + r);
      });
      segEl.appendChild(b);
    });
    body.appendChild(segEl);
    if (u.role === 'resident') {
      var act = el('div', 'setup-body');
      var r1 = el('button', 'btn ghost', 'My reports & community votes');
      r1.addEventListener('click', function () {
        $('modal').classList.add('hidden');
        showMyReports();
      });
      var r2 = el('button', 'btn ghost', 'My SOS history');
      r2.addEventListener('click', function () {
        $('modal').classList.add('hidden');
        showMySos();
      });
      act.appendChild(r1);
      act.appendChild(r2);
      body.appendChild(act);
    }
    if (u.role === 'guard') {
      var idBtn = el('button', 'btn ghost', 'My duty ID QR');
      idBtn.addEventListener('click', function () {
        showQrModal(u.name + ' — ID card', 'ESTATE-ID:' + u.email, u.name, 'Personal duty & identity QR');
      });
      body.appendChild(idBtn);
    }
    var out = el('button', 'btn ghost', 'Sign out');
    out.addEventListener('click', function () {
      stopScan();
      state.session = null;
      save();
      location.reload();
    });
    body.appendChild(out);
  } else if (setupTab === 'app') {
    box.classList.add('design-preferences');
    var subs = el('div', 'subtabs');
    [['prefs', 'Prefs'], ['safety', 'Safety'], ['map', 'Map']].forEach(function (t) {
      var b = el('button', 'subtab' + (setupSub === t[0] ? ' active' : ''), t[1]);
      b.addEventListener('click', function () {
        setupSub = t[0];
        $('modal').classList.add('hidden');
        profileSetup();
      });
      subs.appendChild(b);
    });
    body.appendChild(subs);
    if (setupSub === 'prefs') {
      body.appendChild(prefRow('', 'Tap map to report', 'Single tap on the map opens create report', 'tapMapReport'));
      body.appendChild(prefRow('', 'Auto SOS near incidents', 'When on, entering the danger zone around a high severity incident sends SOS to your contacts immediately. When off, you confirm in a popup first (default: off).', 'autoSosNear'));
    } else if (setupSub === 'map') {
      body.appendChild(prefRow('', 'Show places on map', 'Applies to the Globe / general map only. Focused circle or community map still shows its network.', 'showPlaces'));
      body.appendChild(prefRow('', 'Show circle / family on map', 'Applies to the Globe / general map only. Focused circle or community map still shows its network.', 'showCircleMap'));
      body.appendChild(prefRow('', 'Cluster by region', 'Group pins into country, zone, and state clusters when zoomed out. Turn off to see individual pins.', 'clusterRegion'));
    } else {
      body.appendChild(prefRow('⏰', 'Failed check-in escalation', 'Missed check-ins can escalate from reminder to shared context.', 'ciEscalation'));
      body.appendChild(prefRow('', 'Safety place alerts', 'Place alerts can notify for arrivals, exits, and dwell rules.', 'placeAlerts'));
      body.appendChild(prefRow('', 'Safety notifications', 'Show local alerts for safety events, SOS activation and check-in misses on this device.', 'safetyNotifs'));
    }
    var done = el('button', 'btn primary setup-done', 'Done');
    done.addEventListener('click', function () { $('modal').classList.add('hidden'); });
    body.appendChild(done);
  } else {
    var hero = el('div', 'walk-hero');
    hero.appendChild(iconEl('id', 'walk-ico'));
    hero.appendChild(el('h4', null, 'IDs & verification'));
    hero.appendChild(el('p', 'walk-sub', 'Show a QR or code for your circle or community. Verify someone in person before letting them in.'));
    body.appendChild(hero);
    var idOpen = el('button', 'btn primary walk-cta', 'Open ID hub');
    idOpen.addEventListener('click', function () {
      $('modal').classList.add('hidden');
      idHubModal();
    });
    body.appendChild(idOpen);
    var idsOpen = el('button', 'btn ghost walk-cta2', 'My IDs');
    idsOpen.addEventListener('click', function () {
      $('modal').classList.add('hidden');
      myIdsModal();
    });
    body.appendChild(idsOpen);
  }
  box.appendChild(body);
  showModal(setupTab === 'app' ? 'App preferences' : 'Profile & Setup', box);
}

/* ================= real-time alerts permission ================= */
function rtAlertsModal() {
  var u = currentUser();
  if (!u || state.rtAlerts[u.email]) return;
  var box = el('div');
  box.appendChild(el('h3', 'rt-title', 'Turn on real-time alerts'));
  var close = el('button', 'rt-close', '');
  close.innerHTML = iconSvg('close');
  close.setAttribute('aria-label', 'Dismiss');
  close.addEventListener('click', function () {
    state.rtAlerts[u.email] = 'later';
    save();
    $('modal').classList.add('hidden');
  });
  box.appendChild(close);
  var prev = el('div', 'rt-preview');
  var pin = iconEl('bell', 'rt-pin');
  prev.appendChild(pin);
  var pill = el('div', 'rt-pill', 'Nearby alerts in real time');
  prev.appendChild(pill);
  box.appendChild(prev);
  box.appendChild(el('p', 'rt-copy', '"Always" or "Allow all the time" lets EstateGuard keep monitoring nearby events after the app leaves the screen.'));
  var en = el('button', 'btn primary rt-enable', 'Enable');
  en.addEventListener('click', function () {
    state.rtAlerts[u.email] = 'on';
    save();
    $('modal').classList.add('hidden');
    toast('Real-time alerts on — you will hear nearby events as they happen');
  });
  box.appendChild(en);
  showModal('Real-time alerts', box);
}

$('btnSync').addEventListener('click', function () {
  state.cloudSyncedAt = Date.now();
  save();
  renderSettings();
  toast('Location logs synced (demo)');
});

$('btnExport').addEventListener('click', function () {
  var data = JSON.stringify(state, null, 2);
  var box = el('div');
  var ta = document.createElement('textarea');
  ta.value = data;
  ta.style.width = '100%';
  ta.style.height = '200px';
  ta.style.background = 'var(--bg2)';
  ta.style.color = 'var(--text)';
  ta.style.border = '1px solid var(--line)';
  ta.style.borderRadius = '8px';
  ta.style.padding = '8px';
  box.appendChild(ta);
  var cp = el('button', 'btn ghost', 'Copy to clipboard');
  cp.addEventListener('click', function () {
    ta.select();
    try { document.execCommand('copy'); toast('Copied'); } catch (e) { toast('Select and copy manually', true); }
  });
  box.appendChild(cp);
  showModal('Export data (JSON)', box);
});

$('btnReset').addEventListener('click', function () {
  var box = el('div');
  box.appendChild(el('p', null, 'This wipes everything on this device — accounts, patrols, reports, chats — and starts from an empty estate. Continue?'));
  var b = el('button', 'btn danger', 'Yes, reset everything');
  b.addEventListener('click', function () {
    try {
      var kill = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(STATE_KEY) === 0) kill.push(k);
      }
      kill.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
    idbClear().catch(function () {}).then(function () { location.reload(); });
  });
  box.appendChild(b);
  showModal('Reset app', box);
});

$('btnFresh').addEventListener('click', function () {
  var u = currentUser();
  if (!u || !hasRole(u, 'admin')) { toast('Admin only', true); return; }
  var box = el('div');
  box.appendChild(el('p', null, 'This wipes every account and all activity on this device, keeps only your own admin account, and — if signed in to the cloud — deletes the stale documents there, then syncs the clean estate. This cannot be undone. Continue?'));
  var b = el('button', 'btn danger', 'Yes, start fresh estate');
  b.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    freshEstate();
    toast('Estate reset - clearing cloud demo data');
    if (cloudCfg() && cloudAuth()) {
      cloudWipeAll()
        .then(function (n) {
          toast('Cloud cleaned - ' + n + ' stale documents removed');
          return cloudSyncNow();
        })
        .then(function () { location.reload(); })
        .catch(function (e) { toast('Cloud cleanup failed: ' + e.message, true); location.reload(); });
    } else {
      location.reload();
    }
  });
  box.appendChild(b);
  showModal('Start fresh estate', box);
});
(function () {
  try {
    var u0 = currentUser();
    if (!u0 || !hasRole(u0, 'admin')) $('btnFresh').classList.add('hidden');
  } catch (e) {}
})();

/* ================= demo activity seeder ================= */

/* ================= duty / ID cards ================= */
function toggleDuty(email) {
  var u = currentUser();
  if (u.email !== email) return;
  var on = !isOnDuty(email);
  state.dutyStatus[email] = on;
  state.dutyLog.push({ id: uid(), email: email, name: u.name, action: on ? 'on' : 'off', ts: Date.now(), loc: lastFix ? lastFix.lat.toFixed(5) + ', ' + lastFix.lng.toFixed(5) : null });
  if (state.dutyLog.length > 400) state.dutyLog = state.dutyLog.slice(-400);
  save();
  refreshDutyChip();
  if (currentTab === 'dash') renderDash();
  toast(on ? 'On duty — shift clocked in' : 'Off duty — shift clocked out');
}

function handleIdScan(idEmail) {
  var u = currentUser();
  var target = null;
  for (var i = 0; i < state.users.length; i++) {
    if (state.users[i].email.toLowerCase() === idEmail.toLowerCase()) { target = state.users[i]; break; }
  }
  if (!target) { toast('Unknown ID card', true); return; }
  if (target.email === u.email) {
    if (u.role !== 'guard') { toast('Duty clock-in is for guards', true); return; }
    toggleDuty(u.email);
    return;
  }
  var box = el('div');
  var pr = el('div', 'profile-row');
  pr.appendChild(el('div', 'avatar', (target.name || '?').charAt(0).toUpperCase()));
  var nm = el('div', null);
  nm.appendChild(el('div', null, target.name));
  nm.appendChild(el('div', 'small muted', target.email + ' · ' + target.role));
  pr.appendChild(nm);
  box.appendChild(pr);
  var on = isOnDuty(target.email);
  var kv = el('div', 'kv');
  kv.appendChild(el('span', 'k', 'Duty status'));
  kv.appendChild(el('span', null, on ? 'On duty' : 'Off duty'));
  box.appendChild(kv);
  var kv2 = el('div', 'kv');
  kv2.appendChild(el('span', 'k', 'Identity'));
  kv2.appendChild(el('span', 'chip ok', 'Verified ✓'));
  box.appendChild(kv2);
  showModal('ID verified', box);
}

function showQrModal(title, payload, line1, line2) {
  var box = el('div');
  var wrap = el('div', 'qrbox');
  var img = el('img');
  try {
    var qr = window.qrcode(0, 'M');
    qr.addData(payload);
    qr.make();
    var n = qr.getModuleCount();
    var cell = 5;
    var size = (n + 8) * cell;
    var cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#000000';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect((c + 4) * cell, (r + 4) * cell, cell, cell);
        }
      }
    }
    img.src = cv.toDataURL('image/png');
  } catch (e) {
    img.src = '';
  }
  wrap.appendChild(img);
  wrap.appendChild(el('div', 'idline', line1));
  if (line2) wrap.appendChild(el('div', 'idsub', line2));
  wrap.appendChild(el('div', 'idsub', 'Payload: ' + payload));
  box.appendChild(wrap);
  box.appendChild(el('p', 'muted small center', 'Screenshot or print this code and place it at the checkpoint / card.'));
  showModal(title, box);
}

/* ================= area alerts ================= */
function unseenAlertCount() {
  var u = currentUser();
  if (!u) return 0;
  var seen = state.alertsSeen[u.email] || [];
  return state.areaAlerts.filter(function (a) { return seen.indexOf(a.id) < 0; }).length;
}
function markAlertsSeen() {
  var u = currentUser();
  if (!u) return;
  state.alertsSeen[u.email] = state.areaAlerts.map(function (a) { return a.id; });
  save();
}

var SEV = {
  info: { label: 'Info', cls: 'chip info' },
  warning: { label: 'Warning', cls: 'chip warn' },
  critical: { label: 'Critical', cls: 'chip dang' }
};

function renderAlerts() {
  var u = currentUser();
  var cw = $('alertComposeWrap');
  cw.innerHTML = '';
  renderNoticeComposer(cw);
  renderNotices();
  if (hasRole(u, 'admin')) {
    var card = el('div', 'card alert-form');
    card.appendChild(el('h3', null, 'Post area update'));
    var t = document.createElement('input');
    t.type = 'text'; t.id = 'alertTitle'; t.placeholder = 'Title — e.g. "Police advisory: carpark thefts"';
    var b = document.createElement('textarea');
    b.id = 'alertBody'; b.placeholder = 'What is happening around the estate?';
    var s = document.createElement('select');
    s.id = 'alertSev';
    Object.keys(SEV).forEach(function (k) {
      var o = document.createElement('option');
      o.value = k; o.textContent = SEV[k].label;
      s.appendChild(o);
    });
    card.appendChild(t);
    card.appendChild(b);
    card.appendChild(s);
    var post = el('button', 'btn primary', 'Post to estate');
    post.addEventListener('click', function () {
      var title = t.value.trim();
      var body = b.value.trim();
      if (title.length < 3) { toast('Give the update a title', true); return; }
      state.areaAlerts.push({
        id: uid(), ts: Date.now(), title: title, body: body,
        sev: s.value, by: u.email, byName: u.name
      });
      save();
      renderAlerts();
      updateAlertBadge();
      toast('Area update posted');
    });
    card.appendChild(post);
    cw.appendChild(card);
  }

  var list = $('areaAlerts');
  list.innerHTML = '';
  var seen = state.alertsSeen[u.email] || [];
  var items = state.areaAlerts.slice().sort(function (a, b2) { return b2.ts - a.ts; });
  if (!items.length) {
    list.appendChild(el('div', 'empty', 'No area updates yet. The admin team will post advisories, tips and news here.'));
    return;
  }
  items.forEach(function (a) {
    var d = el('div', 'area-alert sev-' + a.sev);
    var meta = el('div', null);
    var chip = el('span', SEV[a.sev] ? SEV[a.sev].cls : 'chip', SEV[a.sev] ? SEV[a.sev].label : a.sev);
    meta.appendChild(chip);
    if (seen.indexOf(a.id) < 0) meta.appendChild(el('span', 'chip dang', 'NEW'));
    d.appendChild(meta);
    d.appendChild(el('h4', null, a.title));
    if (a.body) d.appendChild(el('p', null, a.body));
    d.appendChild(el('div', 'stamp', 'Posted by ' + a.byName + ' · ' + fmtDT(a.ts)));
    list.appendChild(d);
  });
}
$('btnMarkSeen').addEventListener('click', function () {
  markAlertsSeen();
  updateAlertBadge();
  renderAlerts();
  toast('All updates marked as read');
});

/* ================= Harmony Haven: gate, estate rules, official notices ================= */
function parseWindow(w) {
  var m = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s+to\s+(\d{1,2}):(\d{2})\s*(AM|PM)\s*$/i.exec(w || '');
  if (!m) return null;
  function mins(h, mi, ap) {
    var H = parseInt(h, 10) % 12;
    if (ap.toUpperCase() === 'PM') H += 12;
    return H * 60 + parseInt(mi, 10);
  }
  return [mins(m[1], m[2], m[3]), mins(m[4], m[5], m[6])];
}
function gateStatus() {
  var now = new Date();
  var mins = now.getHours() * 60 + now.getMinutes();
  var act = state.notices.filter(function (n) { return n.active !== false; });
  for (var i = 0; i < act.length; i++) {
    var w = parseWindow(act[i].window);
    if (!w) continue;
    var inWin = w[0] <= w[1] ? (mins >= w[0] && mins < w[1]) : (mins >= w[0] || mins < w[1]);
    if (inWin) return { open: false, label: 'Access restricted', sub: act[i].subject + ' · ' + act[i].window };
  }
  if (mins >= 22 * 60 || mins < 6 * 60) return { open: false, label: 'Gate closed', sub: 'Reopens by 6 a.m · Rule 2' };
  return { open: true, label: 'Gate open', sub: 'Closes by 10 p.m · Rule 2' };
}
function renderGateChip(c) {
  var g = gateStatus();
  var chip = el('button', 'gate-chip design-access-alert ' + (g.open ? 'open' : 'closed'));
  chip.appendChild(iconEl('shield', 'gate-icon'));
  var copy = el('div', 'gate-copy');
  copy.appendChild(el('span', 'gc-l', g.label));
  copy.appendChild(el('span', 'gc-s', g.sub));
  chip.appendChild(copy);
  chip.addEventListener('click', function () { showSafetyRulesHub('rules'); });
  c.appendChild(chip);
}
function ruleTextHtml(r) {
  var t = esc(r.text);
  (r.hi || []).forEach(function (h) {
    var eh = esc(h);
    if (!eh) return;
    t = t.split(eh).join('<mark>' + eh + '</mark>');
  });
  return t;
}
function rulesModal() {
  var u = currentUser();
  var box = el('div');
  var head = el('div', 'rules-head');
  head.appendChild(iconEl('shield', 'rules-logo'));
  var ht = el('div', null);
  ht.appendChild(el('div', 'rules-t', 'Harmony Haven'));
  ht.appendChild(el('div', 'rules-s', 'Estate, Orchid Rd · Lekki Penninsula II'));
  head.appendChild(ht);
  head.appendChild(el('div', 'rules-num', String(state.rules.length)));
  box.appendChild(head);
  box.appendChild(el('p', 'rules-addr', '' + ESTATE.address));
  box.appendChild(el('div', 'rules-cap', 'ESTATE RULES — PLEASE OBSERVE AT ALL TIMES'));
  box.appendChild(el('p', 'rules-sub', 'For residents, visitors, and everyone.'));
  var list = el('div', 'rules-list');
  state.rules.forEach(function (r, i) {
    var row = el('div', 'rule-row');
    row.appendChild(el('span', 'rule-n', String(i + 1)));
    var tx = el('span', 'rule-t');
    tx.innerHTML = ruleTextHtml(r);
    row.appendChild(tx);
    if (hasRole(u, 'admin')) {
      var rm = el('button', 'btn small ghost2', '');
      rm.addEventListener('click', function () {
        tombstone('rules', r.id);
        logAudit('rule_delete', r.id);
        save();
        rulesModal();
        toast('Rule removed');
      });
      row.appendChild(rm);
    }
    list.appendChild(row);
  });
  box.appendChild(list);
  if (hasRole(u, 'admin')) {
    var addRow = el('div', 'rules-addrow');
    var inp = document.createElement('input');
    inp.type = 'text';
    inp.placeholder = 'New estate rule…';
    addRow.appendChild(inp);
    var add = el('button', 'btn small primary', 'Add');
    add.addEventListener('click', function () {
      var txt = inp.value.trim();
      if (txt.length < 5) { toast('Write the rule first', true); return; }
      state.rules.push({ id: uid(), text: txt, hi: [] });
      save();
      rulesModal();
      renderDash();
      toast('Rule added');
    });
    addRow.appendChild(add);
    box.appendChild(addRow);
  }
  box.appendChild(el('p', 'rules-tag', ESTATE.tagline));
  var hot = el('div', 'hotline');
  hot.appendChild(el('div', 'hotline-l', 'ESTATE SECURITY'));
  hot.appendChild(el('div', 'hotline-n', ESTATE.hotline.join(' · ')));
  box.appendChild(hot);
  box.appendChild(el('p', 'rules-by', 'BY ORDER OF ' + ESTATE.assoc.toUpperCase()));
  showModal('Estate rules', box);
}
function renderRulesCard(c) {
  var card = el('div', 'card rules-card');
  var head = el('div', 'row between');
  head.appendChild(el('h3', null, 'Estate rules'));
  var vb = el('button', 'btn small ghost2', 'View all ' + state.rules.length);
  vb.addEventListener('click', function () { showSafetyRulesHub('rules'); });
  head.appendChild(vb);
  card.appendChild(head);
  card.appendChild(el('p', 'muted small', 'Estate rules for residents, visitors, and everyone — please observe at all times.'));
  var prev = el('div', 'rules-mini');
  state.rules.slice(0, 3).forEach(function (r, i) {
    var row = el('div', 'rule-row slim');
    row.appendChild(el('span', 'rule-n', String(i + 1)));
    var tx = el('span', 'rule-t');
    tx.innerHTML = ruleTextHtml(r);
    row.appendChild(tx);
    prev.appendChild(row);
  });
  card.appendChild(prev);
  c.appendChild(card);
}
function noticeCard(n, u) {
  var d = el('div', 'notice-card' + (n.active === false ? ' ended' : ''));
  var head = el('div', 'notice-head');
  head.appendChild(iconEl('shield', 'notice-shield'));
  head.appendChild(el('span', 'notice-official', 'OFFICIAL'));
  head.appendChild(el('span', 'notice-type', 'SECURITY NOTICE'));
  if (n.active === false) head.appendChild(el('span', 'chip', 'ENDED'));
  d.appendChild(head);
  [['To', n.to], ['Subject', n.subject], ['Starting', n.start], ['Time', n.window]].forEach(function (kv) {
    var row = el('div', 'notice-row');
    row.appendChild(el('span', 'notice-k', kv[0] + ':'));
    row.appendChild(el('span', 'notice-v', kv[1] || '—'));
    d.appendChild(row);
  });
  if (n.body) d.appendChild(el('p', 'notice-body', n.body));
  d.appendChild(el('p', 'notice-safety', 'This measure is for your safety and security. Please plan accordingly.'));
  d.appendChild(el('div', 'stamp', 'Posted by ' + n.byName + ' · ' + fmtDT(n.ts)));
  if (hasRole(u, 'admin') && n.active !== false) {
    var end = el('button', 'btn small ghost2', 'End notice');
    end.addEventListener('click', function () {
      n.active = false;
      save();
      renderAlerts();
      renderDash();
      toast('Notice ended');
    });
    d.appendChild(end);
  }
  return d;
}
function renderNotices() {
  var u = currentUser();
  var box = $('noticeBox');
  if (!box) return;
  box.innerHTML = '';
  var card = el('div', 'card');
  var head = el('div', 'row between');
  head.appendChild(el('h3', null, 'Official security notices'));
  card.appendChild(head);
  var act = state.notices.filter(function (n) { return n.active !== false; });
  var old = state.notices.filter(function (n) { return n.active === false; });
  if (!state.notices.length) {
    card.appendChild(el('div', 'empty', 'No official notices. The security team will post closures and advisories here.'));
  }
  act.slice().sort(function (a, b2) { return b2.ts - a.ts; }).forEach(function (n) {
    card.appendChild(noticeCard(n, u));
  });
  if (old.length && hasRole(u, 'admin')) {
    card.appendChild(el('div', 'section-title', 'Ended notices'));
    old.slice().sort(function (a, b2) { return b2.ts - a.ts; }).forEach(function (n) {
      card.appendChild(noticeCard(n, u));
    });
  }
  box.appendChild(card);
}
function renderNoticeComposer(cw) {
  var u = currentUser();
  if (u.role !== 'admin') return;
  var card = el('div', 'card alert-form');
  card.appendChild(el('h3', null, 'Post official security notice'));
  var mk = function (id, ph) {
    var i = document.createElement('input');
    i.type = 'text'; i.id = id; i.placeholder = ph;
    return i;
  };
  var to = mk('noticeTo', 'To — e.g. "All Residents, Visitors and Road Users"');
  var subject = mk('noticeSubject', 'Subject — e.g. "Closure of Access Road"');
  var start = mk('noticeStart', 'Starting — e.g. "15th December, 2026"');
  var win = mk('noticeWindow', 'Time window — e.g. "12:00 AM to 6:00 AM"');
  var body = document.createElement('textarea');
  body.id = 'noticeBody';
  body.placeholder = 'Details — what is happening, which road/gate, what residents should do';
  [to, subject, start, win, body].forEach(function (x) { card.appendChild(x); });
  var post = el('button', 'btn primary', 'Issue official notice');
  post.addEventListener('click', function () {
    var sub = subject.value.trim();
    if (sub.length < 5) { toast('Give the notice a subject', true); return; }
    state.notices.push({
      id: uid(), ts: Date.now(), by: u.email, byName: 'Estate Security', active: true,
      to: to.value.trim() || 'All Residents', subject: sub,
      start: start.value.trim() || 'Immediately', window: win.value.trim() || 'All day',
      body: body.value.trim()
    });
    save();
    renderAlerts();
    renderDash();
    updateAlertBadge();
    toast('Official security notice issued');
  });
  card.appendChild(post);
  cw.appendChild(card);
}

/* ================= admin: checkpoint QRs + guard IDs ================= */
function renderAdminQr() {
  var u = currentUser();
  var box = $('adminQrBox');
  box.innerHTML = '';
  if (!hasRole(u, 'admin')) return;

  var cpCard = el('div', 'card');
  cpCard.appendChild(el('h3', null, 'Checkpoint QR codes'));
  cpCard.appendChild(el('p', 'muted small', 'Generate a QR for each patrol point. Guards scan it to check in — geotagged and timestamped.'));

  CPS().forEach(function (cp) {
    var row = el('div', 'user-row');
    var l = el('span', null, (cp.active === false ? '' : '') + cp.name + ' · ' + cp.id);
    row.appendChild(l);
    var right = el('span', null);
    var qb = el('button', 'btn small ghost2', 'QR');
    qb.addEventListener('click', function () {
      showQrModal(cp.name, cp.id, cp.name, 'Place this QR at the physical location');
    });
    right.appendChild(qb);
    var rn = el('button', 'btn small ghost2', 'Rename');
    rn.addEventListener('click', function () {
      askText('Rename checkpoint', 'Checkpoint name', cp.name, function (nm) {
        if (nm.length < 2) { toast('Name too short', true); return; }
        cp.name = nm;
        logAudit('checkpoint_rename', cp.id + ' -> ' + nm);
        save();
        renderAdminQr();
        toast('Checkpoint renamed');
      });
    });
    right.appendChild(rn);
    var db = el('button', 'btn small ghost2', 'Delete');
    db.addEventListener('click', function () {
      askConfirm('Delete checkpoint', 'Delete ' + cp.name + '? Guards can no longer scan it.', function () {
        tombstone('checkpoints', cp.id);
        logAudit('checkpoint_delete', cp.id);
        save();
        renderAdminQr();
        toast('Checkpoint deleted');
      });
    });
    right.appendChild(db);
    var tb = el('button', 'btn small ghost2', cp.active === false ? 'Activate' : 'Retire');
    tb.addEventListener('click', function () {
      cp.active = cp.active === false;
      save();
      renderAdminQr();
      toast(cp.active ? 'Checkpoint activated' : 'Checkpoint retired — it no longer appears on routes');
    });
    right.appendChild(tb);
    row.appendChild(right);
    cpCard.appendChild(row);
  });
  if (!CPS().length) cpCard.appendChild(el('p', 'muted small', 'No checkpoints yet — create the first one below so guards have a patrol route'));

  var nameIn = document.createElement('input');
  nameIn.type = 'text';
  nameIn.id = 'newCpName';
  nameIn.placeholder = 'New checkpoint name — e.g. "Clubhouse"';
  nameIn.style.marginTop = '10px';
  cpCard.appendChild(nameIn);
  var add = el('button', 'btn ghost', 'Create checkpoint & QR');
  add.addEventListener('click', function () {
    var nm = nameIn.value.trim();
    if (nm.length < 2) { toast('Enter a checkpoint name', true); return; }
    var cp = { id: nextCpId(), name: nm, lat: lastFix ? lastFix.lat : ESTATE.lat, lng: lastFix ? lastFix.lng : ESTATE.lng, active: true };
    state.checkpoints.push(cp);
    logAudit('checkpoint_add', cp.id + ' ' + nm);
    save();
    renderAdminQr();
    showQrModal('Checkpoint created', cp.id, cp.name, 'Scan payload: ' + cp.id);
  });
  cpCard.appendChild(add);
  box.appendChild(cpCard);

  var idCard = el('div', 'card');
  idCard.appendChild(el('h3', null, 'Guard ID cards'));
  idCard.appendChild(el('p', 'muted small', 'Each guard gets a personal ID QR. They scan it to clock on/off duty; any guard or admin can scan a card to verify identity.'));
  state.users.forEach(function (x) {
    if (x.role !== 'guard') return;
    var row = el('div', 'idcard');
    row.appendChild(el('div', 'avatar', (x.name || '?').charAt(0).toUpperCase()));
    var m = el('div', 'scan-meta');
    m.appendChild(el('div', 'l1', x.name));
    m.appendChild(el('div', 'l2', x.email + ' · ' + (isOnDuty(x.email) ? 'on duty' : 'off duty')));
    row.appendChild(m);
    var qb = el('button', 'btn small ghost2', 'ID QR');
    qb.addEventListener('click', function () {
      showQrModal(x.name + ' — ID card', 'ESTATE-ID:' + x.email, x.name, 'Personal duty & identity QR');
    });
    row.appendChild(qb);
    idCard.appendChild(row);
  });
  box.appendChild(idCard);
}

/* ================= live radar (simulated realtime layer) ================= */
var GUARD_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none">' +
  '<rect x="7.4" y="1.6" width="9.2" height="2.6" rx="1.3" fill="#fff"/>' +
  '<rect x="9.2" y="3.4" width="5.6" height="1.4" rx="0.7" fill="#dbeafe"/>' +
  '<circle cx="12" cy="7" r="2.7" fill="#fff"/>' +
  '<path d="M12 10.4 L12 15.4 M12 15.4 L9.2 20.6 M12 15.4 L14.8 20.6 M12 11.2 L8.4 13.6 M12 11.2 L15.6 13.6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' +
  '</svg>';

var SIM = { guards: {} };
var radarMapObj = null;
var radarLayer = null;
var radarMarkers = {};

function routePath() {
  var p = [];
  CPS().forEach(function (cp) { if (cp.active !== false) p.push([cp.lat, cp.lng]); });
  return p.length ? p : [[ESTATE.lat, ESTATE.lng]];
}
function initGuardSim() {
  var path = routePath();
  var guards = state.users.filter(function (u) { return u.role === 'guard' && u.active !== false; });
  guards.forEach(function (gu, i) {
    if (!SIM.guards[gu.email]) {
      SIM.guards[gu.email] = {
        name: gu.name, path: path, seg: i % path.length,
        t: (i * 0.37) % 1, speed: 0.016 + i * 0.006, off: (i - (guards.length - 1) / 2) * 0.0006
      };
    } else {
      SIM.guards[gu.email].path = path;
      SIM.guards[gu.email].name = gu.name;
    }
  });
}
function lerp(a, b, t) { return a + (b - a) * t; }
function advanceSim() {
  var path = routePath();
  Object.keys(SIM.guards).forEach(function (em) {
    var s = SIM.guards[em];
    if (s.path !== path) s.path = path;
    s.t += s.speed;
    while (s.t >= 1) { s.t -= 1; s.seg = (s.seg + 1) % s.path.length; }
  });
}
function guardPos(email) {
  var s = SIM.guards[email];
  if (!s) { initGuardSim(); s = SIM.guards[email]; }
  if (!s) return { lat: ESTATE.lat, lng: ESTATE.lng };
  var a = s.path[s.seg], b = s.path[(s.seg + 1) % s.path.length];
  return { lat: lerp(a[0], b[0], s.t) + s.off, lng: lerp(a[1], b[1], s.t) - s.off * 0.6 };
}
function hashStr(s) {
  var h = 0;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
  return h / 100000;
}
function simPersonPos(email) {
  var h = hashStr(email);
  var now = Date.now() / 60000;
  return {
    lat: ESTATE.lat + (h - 0.5) * 0.004 + Math.sin(now + h * 10) * 0.0009,
    lng: ESTATE.lng + (hashStr(email + 'x') - 0.5) * 0.004 + Math.cos(now + h * 10) * 0.0009
  };
}
function guardPinHtml(name) {
  return '<div class="guardpin"><div class="av">' + GUARD_SVG + '</div><div class="nm">' + esc(name) + '</div></div>';
}
function memberPinHtml(name, cls) {
  return '<div class="guardpin memberpin' + (cls ? ' ' + cls : '') + '"><div class="av">' +
    esc((name || '?').charAt(0).toUpperCase()) + '</div><div class="nm">' + esc(name) + '</div></div>';
}
function sosPinHtml(name) {
  return '<div class="guardpin sospin"><div class="av" style="background:linear-gradient(150deg,#ff4d67,#b3122a);border-color:#fecdd3;"></div><div class="nm">' + esc(name) + ' · SOS</div></div>';
}

function ensureRadar() {
  if (radarMapObj || !window.L) { drawRadarMarkers(); return; }
  radarMapObj = L.map('radarMap', estateMapOptions(17));
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, bounds: MAP_BOUNDS, noWrap: true, attribution: '© OpenStreetMap'
  }).addTo(radarMapObj);
  var note = el('div', 'map-note', 'Live demo: guard positions update every second (simulated patrol).');
  $('radarWrap').appendChild(note);
  var legend = $('radarLegend');
  legend.innerHTML = '';
  legend.appendChild(el('span', null, 'Guards on patrol'));
  legend.appendChild(el('span', null, 'Live shares'));
  legend.appendChild(el('span', null, 'SOS'));
  radarLayer = L.layerGroup().addTo(radarMapObj);
  initGuardSim();
  drawRadarMarkers();
}
function scheduleRadarFix() {
  setTimeout(function () { if (radarMapObj) radarMapObj.invalidateSize(); }, 250);
}
function clearRadarMarkers() {
  Object.keys(radarMarkers).forEach(function (k) {
    try { radarLayer.removeLayer(radarMarkers[k]); } catch (e) {}
  });
  radarMarkers = {};
}
function upsertPin(key, lat, lng, html) {
  if (!radarMapObj) return;
  if (!radarMarkers[key]) {
    radarMarkers[key] = L.marker([lat, lng], {
      icon: L.divIcon({ className: '', html: html, iconSize: [44, 54], iconAnchor: [22, 48] })
    }).addTo(radarLayer);
  } else {
    radarMarkers[key].setLatLng([lat, lng]);
  }
}
function drawRadarMarkers() {
  if (!radarMapObj) return;
  clearRadarMarkers();
  var u = currentUser();
  var path = routePath();
  L.polyline(path.concat([path[0]]), { color: '#3b82f6', weight: 2, opacity: 0.35, dashArray: '4 8' }).addTo(radarLayer);
  state.users.filter(function (x) { return x.role === 'guard' && x.active !== false; }).forEach(function (gu) {
    var p = guardPos(gu.email);
    upsertPin('guard:' + gu.email, p.lat, p.lng, guardPinHtml(gu.name));
  });
  visibleShares().forEach(function (s) {
    if (!s.sos && state.prefs.showCircleMap === false) return;
    var p = sharePos(s);
    if (!p) return;
    var html = s.sos ? sosPinHtml(s.byName) : memberPinHtml(s.byName, 'sharepin');
    upsertPin('share:' + s.id, p.lat, p.lng, html);
    if (s.path && s.path.length > 1) {
      L.polyline(s.path.slice(-12), { color: s.sos ? '#ff4d67' : '#22c55e', weight: 3, opacity: 0.5 }).addTo(radarLayer);
    }
  });
  activeAlarms().forEach(function (a) {
    if (a.lat && a.lng) {
      upsertPin('sos:' + a.id, a.lat, a.lng, sosPinHtml(a.byName));
    }
  });
  radarMapObj.setView(MAP_CENTER, 17);
}
function visibleShares() {
  var u = currentUser();
  return state.liveShares.filter(function (s) {
    if (!s.active || Date.now() > s.until) return false;
    if (s.by === u.email) return true;
    if (s.audience.type === 'estate') return true;
    if (s.audience.type === 'circle') {
      var g = groupById(s.audience.circleId);
      return g && g.members.indexOf(u.email) >= 0;
    }
    if (s.audience.type === 'member') return s.audience.memberEmail === u.email;
    return false;
  });
}
function sharePos(s) {
  var u = currentUser();
  if (s.by === u.email) {
    var p = lastFix ? { lat: lastFix.lat, lng: lastFix.lng } : simPersonPos(s.by);
    if (!s.path.length || Math.abs(s.path[s.path.length - 1][0] - p.lat) > 0.00001) {
      s.path.push([p.lat, p.lng]);
      if (s.path.length > 120) s.path = s.path.slice(-120);
      if (s.path.length > 30) s.path = s.path.slice(-30);
    }
    return p;
  }
  var p2 = simPersonPos(s.by);
  s.path.push([p2.lat, p2.lng]);
  if (s.path.length > 30) s.path = s.path.slice(-30);
  return p2;
}
function radarTick() {
  advanceSim();
  proximityWatch();
  if (radarMapObj && !$('radarWrap').className.match(/hidden/)) {
    initGuardSim();
    Object.keys(SIM.guards).forEach(function (em) {
      var p = guardPos(em);
      if (radarMarkers['guard:' + em]) radarMarkers['guard:' + em].setLatLng([p.lat, p.lng]);
    });
    visibleShares().forEach(function (s) {
      var p = sharePos(s);
      var key = 'share:' + s.id;
      if (radarMarkers[key]) radarMarkers[key].setLatLng([p.lat, p.lng]);
    });
  }
}

var sosNearDone = {};
var placePingDone = {};
function distM(aLat, aLng, bLat, bLng) {
  var R = 6371000;
  var dLat = (bLat - aLat) * Math.PI / 180;
  var dLng = (bLng - aLng) * Math.PI / 180;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}
function proximityWatch() {
  var u = currentUser();
  if (!u || !lastFix) return;
  if (state.prefs.autoSosNear && u.role !== 'guard') {
    state.reports.forEach(function (r) {
      if (sosNearDone[r.id]) return;
      if (sevOf(r).label !== 'High') return;
      if (distM(lastFix.lat, lastFix.lng, r.lat, r.lng) > 150) return;
      sosNearDone[r.id] = true;
      triggerAlarm();
      toast('Automatic SOS sent — you are near a high severity incident');
    });
  }
  if (state.prefs.placeAlerts) {
    state.checkpoints.forEach(function (cp) {
      if (cp.active === false) return;
      var k = cp.id + '|' + new Date().toDateString();
      if (placePingDone[k]) return;
      if (distM(lastFix.lat, lastFix.lng, cp.lat, cp.lng) > 80) return;
      placePingDone[k] = true;
      toast('Near checkpoint: ' + cp.name);
    });
  }
}

/* ================= share live location ================= */
function myActiveShares() {
  var u = currentUser();
  return state.liveShares.filter(function (s) { return s.active && s.by === u.email && Date.now() < s.until; });
}
function stopShare(id) {
  for (var i = 0; i < state.liveShares.length; i++) {
    if (state.liveShares[i].id === id) { state.liveShares[i].active = false; }
  }
  save();
  toast('Live sharing stopped');
  if (currentTab === 'dash') renderDash();
  var ls = $('liveStatus');
  if (ls && !ls.className.match(/hidden/)) renderLiveShareChips(ls);
}
function renderLiveShareChips(container) {
  if (!container) return;
  var old = container.querySelector('.sharechips');
  if (old) old.remove();
  var mine = myActiveShares();
  if (!mine.length) return;
  var wrap = el('div', 'sharechips livestatus');
  mine.forEach(function (s) {
    var chip = el('span', 'chip live', 'Sharing with ' + s.audience.label + ' · until ' + fmtTime(s.until) + ' ');
    var stop = el('button', 'stopbtn', 'Stop');
    stop.addEventListener('click', function () { stopShare(s.id); });
    chip.appendChild(stop);
    wrap.appendChild(chip);
  });
  container.appendChild(wrap);
}
function shareLiveModal() {
  var u = currentUser();
  var box = el('div');
  box.appendChild(el('p', 'form-hint', 'Share your live location — not an emergency. People you choose can see you move in real time until it expires.'));

  box.appendChild(el('label', 'lbl', 'Who can see you?'));
  var aud = el('div', 'cats');
  var choices = [
    { t: 'estate', label: 'Community (estate)' },
    { t: 'circle', label: 'A circle' },
    { t: 'member', label: 'Selected member' }
  ];
  var picked = 'estate';
  choices.forEach(function (ch, i) {
    var b = el('button', 'cat' + (i === 0 ? ' on' : ''), ch.label);
    b.addEventListener('click', function () {
      picked = ch.t;
      var all = aud.querySelectorAll('.cat');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('on');
      b.classList.add('on');
      updateSub();
    });
    aud.appendChild(b);
  });
  box.appendChild(aud);

  var sub = el('div', null);
  box.appendChild(sub);
  function updateSub() {
    sub.innerHTML = '';
    if (picked === 'circle') {
      var circles = myGroups('circle');
      if (!circles.length) { sub.appendChild(el('p', 'form-hint', 'No circles yet — create one in Network first.')); return; }
      var s1 = document.createElement('select');
      circles.forEach(function (g) {
        var o = document.createElement('option');
        o.value = g.id; o.textContent = g.name;
        s1.appendChild(o);
      });
      sub.appendChild(s1);
    } else if (picked === 'member') {
      var s2 = document.createElement('select');
      state.users.forEach(function (x) {
        if (x.email === u.email) return;
        var o = document.createElement('option');
        o.value = x.email; o.textContent = x.name + ' (' + x.role + ')';
        s2.appendChild(o);
      });
      sub.appendChild(s2);
    }
  }
  updateSub();

  box.appendChild(el('label', 'lbl', 'How long?'));
  var dur = el('div', 'cats');
  var durs = [[1, '1 hr'], [4, '4 hrs'], [8, '8 hrs'], [24, '24 hrs']];
  var dPick = 4;
  durs.forEach(function (d, i) {
    var b = el('button', 'cat' + (i === 1 ? ' on' : ''), d[1]);
    b.addEventListener('click', function () {
      dPick = d[0];
      var all = dur.querySelectorAll('.cat');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('on');
      b.classList.add('on');
    });
    dur.appendChild(b);
  });
  box.appendChild(dur);

  var go = el('button', 'btn primary', 'Start sharing live');
  go.addEventListener('click', function () {
    var audience = { type: picked, label: 'Community (estate)' };
    if (picked === 'circle') {
      var sel = sub.querySelector('select');
      var g = groupById(sel ? sel.value : '');
      if (!g) { toast('Create a circle first', true); return; }
      audience = { type: 'circle', circleId: g.id, label: 'Circle · ' + g.name };
    } else if (picked === 'member') {
      var sel2 = sub.querySelector('select');
      var mu = findUser(sel2 ? sel2.value : '');
      if (!mu) { toast('Pick a member', true); return; }
      audience = { type: 'member', memberEmail: mu.email, label: mu.name };
    }
    state.liveShares.push({
      id: uid(), by: u.email, byName: u.name, ts: Date.now(),
      audience: audience, until: Date.now() + dPick * 3600000, sos: false, active: true, path: []
    });
    save();
    $('modal').classList.add('hidden');
    toast('Live — ' + audience.label + ' can see you for ' + dPick + 'h');
    if (currentTab === 'dash') renderDash();
  });
  box.appendChild(go);
  showModal('Share live location', box);
}

/* ================= community reports ================= */
var REPORT_CATS = ['Suspicious', 'Theft', 'Assault', 'Banditry', 'Beating', 'Alcohol',
  'Noise', 'Traffic', 'Vandalism', 'Fire', 'Civil unrest', 'Infrastructure',
  'Blocking Justice', 'Lost & found', 'Other'];
var CAT_ICONS = {
  'Suspicious': ['k-red', ''], 'Theft': ['k-dark', ''],
  'Assault': ['k-red', ''], 'Banditry': ['k-red', ''],
  'Beating': ['k-red', ''], 'Alcohol': ['k-orange', ''],
  'Noise': ['k-blue', ''], 'Traffic': ['k-blue', ''],
  'Vandalism': ['k-orange', ''], 'Fire': ['k-orange', ''],
  'Civil unrest': ['k-dark', ''], 'Infrastructure': ['k-teal', ''],
  'Blocking Justice': ['k-dark', ''], 'Lost & found': ['k-teal', ''],
  'Other': ['k-blue', '']
};
function categoryIcon(kind) {
  var icons = {
    Suspicious: 'alert', Theft: 'alert', Assault: 'alert', Banditry: 'alert', Beating: 'alert',
    Alcohol: 'alert', Noise: 'bell', Traffic: 'route', Vandalism: 'alert', Fire: 'flame',
    'Civil unrest': 'users', Infrastructure: 'route', 'Blocking Justice': 'shield',
    'Lost & found': 'search', Other: 'dot', critical: 'alert', warning: 'alert',
    news: 'globe', welcome: 'shield'
  };
  return icons[kind] || 'dot';
}

function renderReportsNow(c) {
  var u = currentUser();
  var card = el('div', 'card');
  var head = el('div', 'row between');
  head.appendChild(el('h3', null, 'Reports now'));
  var rb = el('button', 'btn small primary', '＋ Report');
  rb.addEventListener('click', reportModal);
  head.appendChild(rb);
  card.appendChild(head);
  card.appendChild(el('p', 'muted small', 'What people are reporting around the estate right now — confirm or dismiss reports.'));

  var items = state.reports.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 5);
  if (!items.length) {
    card.appendChild(el('div', 'empty', 'No reports yet. See something? Say something.'));
  }
  items.forEach(function (r) {
    card.appendChild(reportItem(r, u));
  });
  c.appendChild(card);
}
function reportItem(r, u) {
  var d = el('div', 'report-item');
  var top = el('div', 'report-top');
  top.appendChild(el('span', 'report-cat', r.cat));
  var verified = r.up.length - r.down.length >= 2;
  if (verified) top.appendChild(el('span', 'chip ok', '✓ community verified'));
  top.appendChild(el('span', 'report-time', fmtDT(r.ts)));
  d.appendChild(top);
  d.appendChild(el('div', 'report-body', r.text));
  var rtags = reportTags(r);
  if (rtags.length) {
    var tr = el('div', 'chip-row tight');
    rtags.forEach(function (t) {
      tr.appendChild(tagChip(t, state.followTags.indexOf(t) >= 0, function () { renderDash(); }));
    });
    d.appendChild(tr);
  }
  var foot = el('div', 'report-foot');
  var up = el('button', 'vote' + (r.up.indexOf(u.email) >= 0 ? ' on-up' : ''), '+ ' + r.up.length);
  up.addEventListener('click', function () { voteReport(r.id, 'up'); });
  var down = el('button', 'vote' + (r.down.indexOf(u.email) >= 0 ? ' on-down' : ''), '− ' + r.down.length);
  down.addEventListener('click', function () { voteReport(r.id, 'down'); });
  foot.appendChild(up);
  foot.appendChild(down);
  foot.appendChild(el('span', 'report-loc', 'by ' + r.byName + ' · ' + (r.dist || 'in estate')));
  d.appendChild(foot);
  if (r.photoId) {
    var img = el('img', 'att');
    img.style.maxWidth = '100%';
    img.style.borderRadius = '10px';
    img.style.marginTop = '8px';
    d.appendChild(img);
    idbGet(r.photoId).then(function (b) { if (b) img.src = URL.createObjectURL(b); }).catch(function () {});
  }
  return d;
}
function voteReport(id, dir) {
  var u = currentUser();
  for (var i = 0; i < state.reports.length; i++) {
    var r = state.reports[i];
    if (r.id !== id) continue;
    var other = dir === 'up' ? r.down : r.up;
    var mine = dir === 'up' ? r.up : r.down;
    var oi = other.indexOf(u.email);
    if (oi >= 0) other.splice(oi, 1);
    var mi = mine.indexOf(u.email);
    if (mi >= 0) mine.splice(mi, 1);
    else mine.push(u.email);
    break;
  }
  save();
  renderDash();
}
var incidentTab = 'types';
var incidentSearch = '';
var incidentPick = '';

function incidentSheet() {
  var u = currentUser();
  var box = el('div');

  var tabs = el('div', 'sheet-tabs');
  var t1 = el('button', 'sheet-tab' + (incidentTab === 'types' ? ' on' : ''), ' Incident types');
  var t2 = el('button', 'sheet-tab' + (incidentTab === 'drafts' ? ' on' : ''), ' Drafts ');
  var badge = el('span', 'sheet-badge', String(state.drafts.length));
  t2.appendChild(badge);
  t1.addEventListener('click', function () { incidentTab = 'types'; incidentSheet(); });
  t2.addEventListener('click', function () { incidentTab = 'drafts'; incidentSheet(); });
  tabs.appendChild(t1);
  tabs.appendChild(t2);
  box.appendChild(tabs);

  if (incidentTab === 'types') {
    var inp = document.createElement('input');
    inp.type = 'text';
    inp.placeholder = 'Search incident types…';
    inp.value = incidentSearch;
    inp.addEventListener('input', function () {
      incidentSearch = inp.value;
      refreshList();
    });
    box.appendChild(inp);

    var media = el('div', 'media-tiles');
    [['camera', 'Take photo', function () { pickPhoto('image/*'); }],
     ['video', 'Record video', function () { pickPhoto('video/*'); }],
     ['image', 'Evidence gallery', function () { pickPhoto('image/*', true); }]
    ].forEach(function (m) {
      var tile = el('button', 'media-tile', '');
      tile.appendChild(iconEl(m[0], 'mt-ico'));
      tile.appendChild(el('span', 'mt-lbl', m[1]));
      tile.addEventListener('click', m[2]);
      media.appendChild(tile);
    });
    box.appendChild(media);

    var listWrap = el('div', 'cat-grid');
    box.appendChild(listWrap);
    var incidentContinue = el('button', 'btn primary incident-continue', incidentPick ? 'Continue with ' + incidentPick : 'Continue');
    incidentContinue.addEventListener('click', function () { reportModal(incidentPick || 'Other'); });
    function refreshList() {
      listWrap.innerHTML = '';
      var q = incidentSearch.trim().toLowerCase();
      var shown = 0;
      REPORT_CATS.forEach(function (c) {
        if (q && c.toLowerCase().indexOf(q) < 0) return;
        if (shown >= 12) return;
        shown++;
        var ic = CAT_ICONS[c] || ['k-blue', ''];
        var chip = el('button', 'cat-chip', '');
        chip.appendChild(iconEl(categoryIcon(c), 'cc-ico ' + ic[0]));
        chip.appendChild(el('span', 'cc-lbl', c));
        chip.addEventListener('click', function () {
          incidentPick = c;
          var chipList = listWrap.querySelectorAll('.cat-chip');
          for (var ci = 0; ci < chipList.length; ci++) chipList[ci].classList.remove('on');
          chip.classList.add('on');
          incidentContinue.textContent = 'Continue with ' + c;
        });
        listWrap.appendChild(chip);
      });
      if (!shown) listWrap.appendChild(el('div', 'empty', 'No incident type matches. Pick Other and describe it.'));
    }
    refreshList();
    box.appendChild(incidentContinue);
  } else {
    box.appendChild(el('h4', 'sheet-h', 'Your saved drafts'));
    if (!state.drafts.length) {
      box.appendChild(el('div', 'draft-empty', ''));
      box.lastChild.appendChild(iconEl('draft', 'de-ico'));
      box.lastChild.appendChild(el('div', 'de-t', 'No saved drafts yet'));
      box.lastChild.appendChild(el('div', 'de-s', 'Save a report as a draft to continue it here.'));
    } else {
      state.drafts.slice().sort(function (a, b) { return b.ts - a.ts; }).forEach(function (d) {
        var row = el('div', 'draft-row');
        row.appendChild(el('div', 'dr-cat', d.cat));
        row.appendChild(el('div', 'dr-txt', (d.text || '(no text)') ));
        row.appendChild(el('div', 'dr-ago', fmtAgo(d.ts)));
        var open = el('button', 'btn small', 'Continue');
        open.addEventListener('click', function () { reportModal(d.cat, d.id); });
        var del = el('button', 'btn small ghost', '');
        del.addEventListener('click', function () {
          state.drafts = state.drafts.filter(function (x) { return x.id !== d.id; });
          save();
          toast('Draft deleted');
          incidentSheet();
        });
        row.appendChild(open);
        row.appendChild(del);
        box.appendChild(row);
      });
    }
  }
  showModal('Select incident type', box);
  $('modalClose').className = 'btn ghost2';
  $('modalClose').textContent = 'Close';
}

function pickPhoto(mime, multiple) {
  var fi = document.createElement('input');
  fi.type = 'file';
  fi.accept = mime;
  if (multiple) fi.multiple = true;
  fi.onchange = function () {
    var f = this.files && this.files[0];
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) { toast('File too large (max 8 MB)', true); return; }
    f.arrayBuffer().then(function (buf) {
      var id = uid();
      return idbPut(id, new Blob([buf], { type: f.type || 'image/jpeg' })).then(function () {
        pendingReportPhoto = id;
        toast(mime.indexOf('video') === 0 ? ' Video attached' : ' Photo attached');
        incidentTab = 'types';
        incidentSheet();
      });
    }).catch(function () { toast('Could not read file', true); });
  };
  fi.click();
}

function reportModal(prefCat, draftId) {
  var u = currentUser();
  var box = el('div');
  var pick = prefCat || 'Other';
  var chipRow = el('div', 'cat');
  chipRow.classList.add('on');
  chipRow.classList.add('single');
  var ic = CAT_ICONS[pick] || ['k-blue', ''];
  chipRow.appendChild(iconEl(categoryIcon(pick), 'cc-ico ' + ic[0]));
  chipRow.appendChild(el('span', 'cc-lbl', pick));
  var chBtn = el('button', 'btn small ghost', 'Change type');
  chBtn.addEventListener('click', function () { incidentSheet(); });
  chipRow.appendChild(chBtn);
  box.appendChild(chipRow);
  var ta = document.createElement('textarea');
  var draft = draftId ? state.drafts.filter(function (d) { return d.id === draftId; })[0] : null;
  if (draft && draft.text) ta.value = draft.text;
  ta.placeholder = 'Describe what you see \u2014 where, who, what happened\u2026 Add #hashtags so neighbours can follow it.';
  box.appendChild(ta);
  var geo = lastFix ? ' will be attached (' + lastFix.lat.toFixed(4) + ', ' + lastFix.lng.toFixed(4) + ')' : ' location unavailable \u2014 estate centre used';
  box.appendChild(el('p', 'form-hint', geo));
  if (pendingReportPhoto) box.appendChild(el('p', 'form-hint ok', ' Evidence attached \u2014 it will be verified by stewards'));
  var go = el('button', 'btn primary', draftId ? 'Update & post report' : 'Post report');
  go.addEventListener('click', function () {
    var txt = ta.value.trim();
    if (txt.length < 5) { toast('Add a short description', true); return; }
    var fix = lastFix || { lat: ESTATE.lat, lng: ESTATE.lng, approx: true };
    state.reports.push({
      id: uid(), by: u.email, byName: u.name, cat: pick, text: txt,
      lat: fix.lat, lng: fix.lng, ts: Date.now(), up: [], down: [],
      photoId: pendingReportPhoto || null
    });
    pendingReportPhoto = null;
    if (draftId) state.drafts = state.drafts.filter(function (d) { return d.id !== draftId; });
    bumpStreak();
    save();
    $('modal').classList.add('hidden');
    toast(' Report posted to the estate');
    renderDash();
    if (currentTab === 'reports') renderReportsTab();
  });
  box.appendChild(go);
  var sd = el('button', 'btn ghost', ' Save as draft');
  sd.addEventListener('click', function () {
    var txt = ta.value.trim();
    if (txt.length < 3 && !pendingReportPhoto) { toast('Nothing to save yet', true); return; }
    if (draftId) {
      draft.text = txt || draft.text;
      draft.cat = pick;
      draft.ts = Date.now();
    } else {
      state.drafts.push({ id: uid(), cat: pick, text: txt, ts: Date.now() });
    }
    save();
    $('modal').classList.add('hidden');
    toast(' Saved to drafts');
  });
  box.appendChild(sd);
  showModal(draftId ? 'Continue draft' : 'New report', box);
}

function sevOf(r) {
  var v = r.up.length - r.down.length;
  var sc = 3 + v * 0.7;
  if (sc < 0) sc = 0;
  if (sc > 9.5) sc = 9.5;
  sc = Math.round(sc * 10) / 10;
  var lbl = sc < 4.5 ? 'Low' : (sc < 7 ? 'Moderate' : 'High');
  return { val: sc, label: lbl, pill: lbl + ' \u00b7 ' + sc.toFixed(1) + '/10',
    cls: sc < 4.5 ? 'ok' : (sc < 7 ? 'warn' : 'dang') };
}

function reportDetail(id) {
  var u = currentUser();
  var r = null;
  state.reports.forEach(function (x) { if (x.id === id) r = x; });
  if (!r) return;
  var box = el('div');
  var head = el('div', 'rd-head');
  var ic = CAT_ICONS[r.cat] || ['k-blue', ''];
  head.appendChild(iconEl(categoryIcon(r.cat), 'hl-ico ' + ic[0]));
  var t = el('div', 'rd-tt');
  t.appendChild(el('h4', null, r.cat + ': ' + r.text.slice(0, 60)));
  t.appendChild(el('div', 'hl-addr', (r.dist || 'In estate') + ' \u00b7 ' + fmtAgo(r.ts)));
  head.appendChild(t);
  box.appendChild(head);
  var sev = sevOf(r);
  var pillRow = el('div', 'row between');
  pillRow.appendChild(el('span', 'sev-pill ' + sev.cls, sev.pill));
  if (r.up.length - r.down.length >= 2) pillRow.appendChild(el('span', 'chip ok', ' verified'));
  box.appendChild(pillRow);
  box.appendChild(el('p', 'rd-body', r.text));
  var dtags = reportTags(r);
  if (dtags.length) {
    var dr = el('div', 'chip-row tight');
    dtags.forEach(function (t) {
      dr.appendChild(tagChip(t, state.followTags.indexOf(t) >= 0, function () { reportDetail(id); }));
    });
    box.appendChild(dr);
  }
  box.appendChild(el('div', 'hl-addr', 'by ' + r.byName + ' \u00b7 ' + fmtDT(r.ts) + (lastFix ? ' \u00b7 near you' : '')));
  if (r.photoId) {
    var img = el('img', 'att');
    img.style.maxWidth = '100%';
    img.style.borderRadius = '12px';
    idbGet(r.photoId).then(function (b) { if (b) img.src = URL.createObjectURL(b); }).catch(function () {});
    box.appendChild(img);
  }
  var foot = el('div', 'actions-row');
  var up = el('button', 'vote' + (r.up.indexOf(u.email) >= 0 ? ' on-up' : ''), ' ' + r.up.length);
  up.addEventListener('click', function () { voteReport(r.id, 'up'); reportDetail(id); });
  var down = el('button', 'vote' + (r.down.indexOf(u.email) >= 0 ? ' on-down' : ''), ' ' + r.down.length);
  down.addEventListener('click', function () { voteReport(r.id, 'down'); reportDetail(id); });
  foot.appendChild(up);
  foot.appendChild(down);
  box.appendChild(foot);
  box.appendChild(el('p', 'muted small', 'Help verify what is happening around you. Verified reports raise the area safety index and can trigger estate advisories.'));
  showModal('Report details', box);
}

/* ================= highlights + live from your map ================= */
function hlIcon(kind) {
  var map = {
    critical: ['k-red', ''], warning: ['k-orange', ''],
    Suspicious: ['k-red', ''], Theft: ['k-dark', ''], Noise: ['k-blue', ''],
    Traffic: ['k-blue', ''], Vandalism: ['k-orange', ''], 'Lost & found': ['k-teal', ''],
    Other: ['k-teal', ''], news: ['k-blue', ''], welcome: ['k-teal', '']
  };
  var m = CAT_ICONS[kind] || map[kind] || ['k-blue', ''];
  return '<div class="hl-ico ' + m[0] + '">' + iconSvg(categoryIcon(kind)) + '</div>';
}
function hlCard(iconKind, title, body, addr, ago, score, onClick) {
  var d = el('div', 'hl-card');
  var tmp = document.createElement('div');
  tmp.innerHTML = hlIcon(iconKind);
  d.appendChild(tmp.firstChild);
  var main = el('div', 'hl-main');
  main.appendChild(el('h5', null, title));
  if (body) main.appendChild(el('p', null, body));
  var meta = [addr, ago].filter(Boolean).join(' · ');
  if (meta) main.appendChild(el('div', 'hl-addr', meta));
  d.appendChild(main);
  if (score) d.appendChild(el('span', 'chip ' + score[1], score[0]));
  d.appendChild(el('span', 'hl-chev', '›'));
  if (onClick) d.addEventListener('click', onClick);
  return d;
}
function reportScore(r) {
  var v = r.up.length - r.down.length;
  if (v >= 2) return ['✓ verified', 'ok'];
  if (v <= -1) return ['dismissed', 'dang'];
  return ['new', 'info'];
}
function renderHighlights(card) {
  var items = [];
  var crit = state.areaAlerts.filter(function (a) { return a.sev === 'critical'; })
    .sort(function (a, b) { return b.ts - a.ts; })[0];
  if (crit) {
    items.push({ kind: 'critical', title: crit.title, body: crit.body || 'Critical advisory — open alerts for details.',
      addr: 'Estate advisory', ago: fmtAgo(crit.ts), score: ['Critical', 'dang'],
      go: function () { switchTab('alerts'); } });
  }
  var topRep = state.reports.slice()
    .sort(function (a, b) { return (b.up.length - b.down.length) - (a.up.length - a.down.length); })[0];
  if (topRep) {
    items.push({ kind: topRep.cat, title: topRep.cat + ': ' + topRep.text.slice(0, 70),
      body: topRep.up.length + ' neighbour' + (topRep.up.length === 1 ? '' : 's') + ' confirmed this report.',
      addr: topRep.dist || 'in estate', ago: fmtAgo(topRep.ts), score: reportScore(topRep),
      go: function () { switchTab('reports'); } });
  }
  var news = state.mapNews.slice().sort(function (a, b) { return b.ts - a.ts; })[0];
  if (news) {
    items.push({ kind: 'news', title: news.title, body: news.body,
      addr: news.dist + ' away', ago: fmtAgo(news.ts), score: [news.cat, 'yel'],
      go: null });
  }
  if (!items.length) {
    items.push({ kind: 'welcome', title: 'Welcome to ' + ESTATE.name,
      body: 'Highlights from your estate and surroundings will appear here.',
      addr: '', ago: '', score: null, go: null });
  }
  items.slice(0, 3).forEach(function (it) {
    card.appendChild(hlCard(it.kind, it.title, it.body, it.addr, it.ago, it.score, it.go));
  });
}

var mapNewsFilter = 'All';
function renderMapNews(c) {
  var card = el('div', 'card');
  card.id = 'mapNewsCard';
  card.appendChild(el('h3', null, 'Live from your map'));
  card.appendChild(el('p', 'muted small', 'Street-level updates around you — traffic, roadworks, utilities and safety news.'));
  var chips = el('div', 'cats');
  ['All', 'Traffic', 'Roads', 'Utilities', 'Safety', 'Community'].forEach(function (f) {
    var b = el('button', 'cat' + (mapNewsFilter === f ? ' on' : ''), f);
    b.addEventListener('click', function () {
      mapNewsFilter = f;
      var all = chips.querySelectorAll('.cat');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('on');
      b.classList.add('on');
      updateList();
    });
    chips.appendChild(b);
  });
  card.appendChild(chips);
  var list = el('div', null);
  card.appendChild(list);
  c.appendChild(card);

  function updateList() {
    list.innerHTML = '';
    var items = state.mapNews
      .filter(function (n) { return mapNewsFilter === 'All' || n.cat === mapNewsFilter; })
      .sort(function (a, b) { return b.ts - a.ts; });
    if (!items.length) {
      list.appendChild(el('div', 'empty', 'Nothing under this filter right now.'));
      return;
    }
    items.forEach(function (n) {
      list.appendChild(hlCard('news', n.cat + ' · ' + n.title, n.body, n.dist + ' away · ' + n.src, fmtAgo(n.ts), null, null));
    });
  }
}

/* ================= safety check-ins ================= */
var ciTab = 'create';
var CI_DRAFT = null;

function openCheckinHub() {
  var box = el('div');
  var tabs = el('div', 'ci-tabs');
  [['create', 'Create'], ['mine', 'Mine'], ['following', 'Follow'], ['blocked', 'Blocked'], ['history', 'History']].forEach(function (t) {
    var b = el('button', 'ci-tab' + (ciTab === t[0] ? ' on' : ''), t[1]);
    b.addEventListener('click', function () {
      ciTab = t[0];
      var all = tabs.querySelectorAll('.ci-tab');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('on');
      b.classList.add('on');
      renderCiContent(content);
    });
    tabs.appendChild(b);
  });
  box.appendChild(tabs);
  var content = el('div', null);
  box.appendChild(content);
  renderCiContent(content);
  showModal('Safety check-ins', box);
}

function myCircles() { return myGroups('circle'); }
function circleMembersOf(email) {
  var out = [];
  state.groups.forEach(function (g) {
    if (g.kind === 'circle' && g.members.indexOf(email) >= 0) {
      g.members.forEach(function (m) { if (m !== email && out.indexOf(m) < 0) out.push(m); });
    }
  });
  return out;
}
function isBlocked(ownerEmail, requesterEmail) {
  return state.checkinBlocks.some(function (b) { return b.owner === ownerEmail && b.blocked === requesterEmail; });
}
function fmtSchedule(ci) {
  if (ci.mode === 'once') return 'One-off · ' + fmtDT(ci.dueTs);
  var names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var d = ci.days.map(function (x) { return names[x]; }).join(' ');
  var tms = Array.isArray(ci.times) && ci.times.length ? ci.times.join(', ') : ci.time;
  return 'Every ' + d + ' at ' + tms + (ci.intervalH ? ' · every ' + ci.intervalH + 'h while out' : '');
}
function computeNextDue(ci) {
  if (ci.mode === 'once') return ci.dueTs;
  var now = new Date();
  for (var add = 0; add <= 7; add++) {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add);
    if (ci.days.indexOf(d.getDay()) < 0) continue;
    var times = Array.isArray(ci.times) && ci.times.length ? ci.times : [ci.time];
    for (var ti = 0; ti < times.length; ti++) {
      var parts = times[ti].split(':');
      var due = new Date(d.getFullYear(), d.getMonth(), d.getDate(), parseInt(parts[0], 10), parseInt(parts[1], 10));
      if (due.getTime() > Date.now()) return due.getTime();
    }
  }
  return Date.now() + 86400000;
}
function checkinState(ci) {
  if (!ci.active) return { cls: 'ok', label: 'done' };
  var nd = ci.nextDue;
  var grace = (ci.graceMin || 15) * 60000;
  if (!nd) return { cls: 'wait', label: 'scheduled' };
  if (Date.now() < nd) return { cls: 'wait', label: 'due ' + fmtDT(nd) };
  if (Date.now() < nd + grace) return { cls: 'wait', label: 'awaiting you — confirm' };
  return { cls: 'miss', label: 'MISSED — watchers alerted' };
}

function renderCiContent(root) {
  root.innerHTML = '';
  if (ciTab === 'create') renderCiCreate(root);
  if (ciTab === 'mine') renderCiMine(root);
  if (ciTab === 'following') renderCiFollowing(root);
  if (ciTab === 'blocked') renderCiBlocked(root);
  if (ciTab === 'history') renderCiHistory(root);
}

function renderCiCreate(root) {
  var u = currentUser();
  CI_DRAFT = CI_DRAFT || {
    target: 'me', subject: u.email,
    watchers: { type: 'circle', circleId: (myCircles()[0] || {}).id, emails: [] },
    days: [1, 2, 3, 4, 5], times: ['21:30'], mode: 'daily', date: '',
    intervalH: 0, graceMin: 30, safePlace: '', safeLat: null, safeLng: null,
    codeWord: '', dueMode: 'ask', note: ''
  };
  var d = CI_DRAFT;
  if (!Array.isArray(d.times) || !d.times.length) d.times = [d.time || '21:30'];

  function iconCard(icon, title, sub) {
    var c = el('div', 'icon-card');
    var row = el('div', 'ic-row');
    var badge = el('div', 'ic-badge');
    if (ICON_PATHS[icon]) badge.innerHTML = iconSvg(icon);
    else badge.textContent = icon;
    row.appendChild(badge);
    var tt = el('div', 'ic-tt');
    tt.appendChild(el('div', 'ic-t', title));
    if (sub) tt.appendChild(el('div', 'ic-s', sub));
    row.appendChild(tt);
    c.appendChild(row);
    return c;
  }
  function chip(text, on) { return el('button', 'big-chip' + (on ? ' on' : ''), text); }
  function chipRow(card) {
    var r = el('div', 'chip-row');
    card.appendChild(r);
    return r;
  }

  /* --- who is this for --- */
  var whoCard = iconCard('users', 'Who is this for?',
    'Create a check-in for yourself, or request one from someone in your circle (they must accept).');
  var whoRow = chipRow(whoCard);
  var bMe = chip('For me', d.target === 'me');
  var bReq = chip('Request someone', d.target === 'other');
  whoRow.appendChild(bMe);
  whoRow.appendChild(bReq);
  var subjectWrap = el('div', null);
  whoCard.appendChild(subjectWrap);
  function renderSubject() {
    subjectWrap.innerHTML = '';
    if (d.target !== 'other') return;
    subjectWrap.appendChild(el('label', 'lbl', 'Request a check-in from'));
    var s = document.createElement('select');
    circleMembersOf(u.email).forEach(function (em) {
      if (isBlocked(em, u.email)) return;
      var mu = findUser(em);
      if (!mu) return;
      var o = document.createElement('option');
      o.value = em; o.textContent = mu.name + ' (' + mu.email + ')';
      s.appendChild(o);
    });
    s.addEventListener('change', function () { d.subject = s.value; });
    d.subject = s.value || d.subject;
    subjectWrap.appendChild(s);
  }
  bMe.addEventListener('click', function () {
    d.target = 'me'; bMe.classList.add('on'); bReq.classList.remove('on'); renderSubject();
  });
  bReq.addEventListener('click', function () {
    d.target = 'other'; bReq.classList.add('on'); bMe.classList.remove('on'); renderSubject();
  });
  renderSubject();
  root.appendChild(whoCard);

  /* --- alert who --- */
  var alertCard = iconCard('bell', 'Alert who',
    'Whole circle, selected members, or SOS contacts. Watchers always get your location when you check in or if you miss.');
  var alertRow = chipRow(alertCard);
  var wBtns = {};
  [['circle', 'Whole circle'], ['members', 'Selected members'], ['sos', 'SOS']].forEach(function (w) {
    var b = chip(w[1], d.watchers.type === w[0]);
    wBtns[w[0]] = b;
    b.addEventListener('click', function () {
      d.watchers.type = w[0];
      for (var k in wBtns) wBtns[k].classList.toggle('on', k === w[0]);
      renderWatcherSub();
    });
    alertRow.appendChild(b);
  });
  var wSub = el('div', null);
  alertCard.appendChild(wSub);
  function renderWatcherSub() {
    wSub.innerHTML = '';
    if (d.watchers.type === 'circle') {
      var circles = myCircles();
      if (!circles.length) {
        var hint = el('div', 'choose-row');
        hint.appendChild(iconEl('users', 'cr-ico'));
        var hz = el('div', null);
        hz.appendChild(el('div', 'ic-t', 'No circle yet'));
        hz.appendChild(el('div', 'ic-s', 'Create one in Network — any circle member will see your check-ins.'));
        hint.appendChild(hz);
        wSub.appendChild(hint);
        return;
      }
      var pick = el('div', 'choose-row');
      pick.appendChild(iconEl('users', 'cr-ico'));
      var pz = el('div', null);
      pz.appendChild(el('div', 'ic-t', 'Choose a circle'));
      var sel = document.createElement('select');
      sel.className = 'cr-sel';
      circles.forEach(function (g) {
        var o = document.createElement('option');
        o.value = g.id; o.textContent = g.name;
        if (g.id === d.watchers.circleId) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () { d.watchers.circleId = sel.value; });
      pz.appendChild(sel);
      pz.appendChild(el('div', 'ic-s', 'Tap to pick who is alerted'));
      pick.appendChild(pz);
      pick.appendChild(el('span', 'cr-chev', '\u2304'));
      wSub.appendChild(pick);
    } else if (d.watchers.type === 'members') {
      var chips = el('div', 'cats');
      var pool = circleMembersOf(u.email).concat([u.email]);
      state.users.forEach(function (x) {
        if (x.email === u.email || pool.indexOf(x.email) >= 0) {
          if (x.email === u.email) return;
          var on = d.watchers.emails.indexOf(x.email) >= 0;
          var b = el('button', 'cat' + (on ? ' on' : ''), x.name);
          b.addEventListener('click', function () {
            var i = d.watchers.emails.indexOf(x.email);
            if (i >= 0) d.watchers.emails.splice(i, 1);
            else d.watchers.emails.push(x.email);
            b.className = 'cat' + (d.watchers.emails.indexOf(x.email) >= 0 ? ' on' : '');
          });
          chips.appendChild(b);
        }
      });
      wSub.appendChild(chips);
    } else {
      var list = state.sosContacts[u.email] || [];
      if (!list.length) {
        wSub.appendChild(el('p', 'form-hint', 'No SOS contacts yet — add them in Profile \u2192 SOS contacts.'));
      } else {
        list.forEach(function (em) {
          var mu = findUser(em);
          wSub.appendChild(el('p', 'form-hint', ' ' + (mu ? mu.name : em)));
        });
      }
    }
  }
  renderWatcherSub();
  root.appendChild(alertCard);

  /* --- when should we ping you --- */
  var whenCard = iconCard('clock', 'When should we ping you?', 'Weekdays and one or more times');
  var whenRow = chipRow(whenCard);
  var wdBtn = chip('Weekdays & times', d.mode === 'daily');
  var ivBtn = chip('Every interval', d.mode === 'once');
  whenRow.appendChild(wdBtn);
  whenRow.appendChild(ivBtn);
  var whenWrap = el('div', null);
  whenCard.appendChild(whenWrap);
  function renderWhen() {
    whenWrap.innerHTML = '';
    if (d.mode === 'daily') {
      var days = el('div', 'day-pills');
      [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 0]].forEach(function (dd) {
        var p = el('button', 'day-pill2' + (d.days.indexOf(dd[1]) >= 0 ? ' on' : ''), dd[0]);
        p.addEventListener('click', function () {
          var ix = d.days.indexOf(dd[1]);
          if (ix >= 0) d.days.splice(ix, 1); else d.days.push(dd[1]);
          p.classList.toggle('on', d.days.indexOf(dd[1]) >= 0);
        });
        days.appendChild(p);
      });
      whenWrap.appendChild(days);
    } else {
      var once = el('div', 'day-pills');
      var dt = document.createElement('input');
      dt.type = 'datetime-local';
      dt.addEventListener('change', function () { d.date = dt.value; });
      once.appendChild(dt);
      whenWrap.appendChild(once);
    }
    d.times.forEach(function (tm, ix) {
      var tRow = el('div', 'time-chip');
      tRow.appendChild(iconEl('clock', 'tc-ico'));
      var t = document.createElement('input');
      t.type = 'time';
      t.value = tm;
      t.addEventListener('change', function () { d.times[ix] = t.value; });
      tRow.appendChild(t);
      if (d.times.length > 1) {
        var rm = el('button', 'tc-rm', '\u00d7');
        rm.addEventListener('click', function () {
          d.times.splice(ix, 1);
          renderWhen();
        });
        tRow.appendChild(rm);
      }
      whenWrap.appendChild(tRow);
    });
    var addT = el('button', 'add-time', '\uff0b Add another time');
    addT.addEventListener('click', function () {
      d.times.push('08:00');
      renderWhen();
    });
    whenWrap.appendChild(addT);
    var ih = document.createElement('input');
    ih.type = 'number';
    ih.placeholder = d.mode === 'daily'
      ? 'Optional: also ping every N hours while out'
      : 'Ping every N hours until you confirm';
    ih.min = '1';
    ih.value = d.intervalH || '';
    ih.style.marginTop = '10px';
    ih.addEventListener('change', function () { d.intervalH = parseInt(ih.value, 10) || 0; });
    whenWrap.appendChild(ih);
  }
  wdBtn.addEventListener('click', function () {
    d.mode = 'daily'; wdBtn.classList.add('on'); ivBtn.classList.remove('on'); renderWhen();
  });
  ivBtn.addEventListener('click', function () {
    d.mode = 'once'; ivBtn.classList.add('on'); wdBtn.classList.remove('on'); renderWhen();
  });
  renderWhen();
  root.appendChild(whenCard);

  /* --- grace window --- */
  var graceCard = iconCard('clock', 'Grace window',
    'You have this long to respond after a check-in is due');
  var graceRow = chipRow(graceCard);
  [5, 10, 15, 30, 45, 60, 90, 120].forEach(function (g) {
    var b = chip(g + ' min', d.graceMin === g);
    b.addEventListener('click', function () {
      d.graceMin = g;
      var all = graceRow.querySelectorAll('.big-chip');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('on');
      b.classList.add('on');
    });
    graceRow.appendChild(b);
  });
  root.appendChild(graceCard);

  /* --- place optional --- */
  var placeCard = iconCard('pin', 'Place (optional)',
    'Optional gate: verify you\u2019re at a saved place when you respond. Location sharing to your audience is separate and always on.');
  var sp = document.createElement('input');
  sp.type = 'text';
  sp.placeholder = 'e.g. Home, Gym, Office';
  sp.value = d.safePlace;
  sp.addEventListener('change', function () { d.safePlace = sp.value; });
  placeCard.appendChild(sp);
  placeCard.appendChild(el('p', 'form-hint', 'Save places from Walk With Me or your circle to use here.'));
  var saveLoc = el('button', 'btn ghost small2', ' Save my current place');
  saveLoc.addEventListener('click', function () {
    if (!lastFix) { toast('No location yet', true); return; }
    d.safeLat = lastFix.lat;
    d.safeLng = lastFix.lng;
    if (!d.safePlace) d.safePlace = 'My current place';
    sp.value = d.safePlace;
    toast(' Place saved');
  });
  placeCard.appendChild(saveLoc);
  root.appendChild(placeCard);

  /* --- when it's due --- */
  var dueCard = iconCard('check', 'When it\u2019s due',
    'Pick a saved place above to enable confirm-when-at-place. Watchers still get your location on check-in or miss.');
  var dueRow = chipRow(dueCard);
  var askBtn = chip('Ask me', d.dueMode !== 'atplace');
  var atBtn = chip('Confirm when at place', d.dueMode === 'atplace');
  dueRow.appendChild(askBtn);
  dueRow.appendChild(atBtn);
  askBtn.addEventListener('click', function () { d.dueMode = 'ask'; askBtn.classList.add('on'); atBtn.classList.remove('on'); });
  atBtn.addEventListener('click', function () {
    if (!d.safePlace) { toast('Save a place first to confirm-when-at-place', true); return; }
    d.dueMode = 'atplace'; atBtn.classList.add('on'); askBtn.classList.remove('on');
  });
  root.appendChild(dueCard);

  /* --- verification --- */
  var verCard = iconCard('shield', 'Verification', 'Optional shared phrases (comma-separated)');
  var cw = document.createElement('input');
  cw.type = 'text';
  cw.placeholder = 'e.g. blue door, all good';
  cw.value = d.codeWord;
  cw.addEventListener('change', function () { d.codeWord = cw.value.trim(); });
  verCard.appendChild(cw);
  root.appendChild(verCard);

  /* --- note --- */
  var noteCard = el('div', 'icon-card');
  var note = document.createElement('textarea');
  note.placeholder = 'Add a note (e.g. evening jog)';
  note.value = d.note || '';
  note.addEventListener('change', function () { d.note = note.value.trim(); });
  noteCard.appendChild(note);
  root.appendChild(noteCard);

  var go = el('button', 'btn primary save-ci', ' Save check-in');
  go.addEventListener('click', function () {
    var ci = {
      id: uid(), forEmail: d.target === 'me' ? u.email : d.subject,
      forName: (findUser(d.target === 'me' ? u.email : d.subject) || {}).name || '?',
      byEmail: u.email, byName: u.name,
      watchers: JSON.parse(JSON.stringify(d.watchers)),
      days: d.days.slice(), time: d.times[0], times: d.times.slice(),
      mode: d.mode, dueTs: 0,
      intervalH: d.intervalH, graceMin: d.graceMin,
      safePlace: d.safePlace, safeLat: d.safeLat, safeLng: d.safeLng,
      codeWord: d.codeWord, dueMode: d.dueMode, note: d.note || '',
      created: Date.now(), active: true, history: []
    };
    if (ci.mode !== 'daily') {
      if (!d.date) { toast('Pick a date & time for the one-off check-in', true); return; }
      ci.dueTs = new Date(d.date).getTime();
    }
    ci.nextDue = computeNextDue(ci);
    state.checkins.push(ci);
    save();
    CI_DRAFT = null;
    renderCiContent(root);
    toast(' Check-in set \u2014 next ping ' + fmtDT(ci.nextDue));
  });
  root.appendChild(go);
  root.appendChild(el('p', 'form-hint', 'Watchers always get your location when you check in \u2014 and if you miss one, they get your location plus a missed-check-in alert.'));
}

function watcherEmails(ci) {
  if (ci.watchers.type === 'circle') {
    var g = groupById(ci.watchers.circleId);
    return g ? g.members.filter(function (m) { return m !== ci.forEmail; }) : [];
  }
  if (ci.watchers.type === 'sos') return (state.sosContacts[ci.forEmail] || []).slice();
  return ci.watchers.emails.slice();
}
function renderCiMine(root) {
  var u = currentUser();
  var mine = state.checkins.filter(function (c) { return c.forEmail === u.email; })
    .sort(function (a, b) { return b.created - a.created; });
  if (!mine.length) {
    var em = el('div', 'ci-empty');
    em.appendChild(iconEl('check', 'e-ico'));
    em.appendChild(el('div', 'e-t', 'Nothing for you to confirm yet'));
    em.appendChild(el('div', 'e-s', 'Mine is for check-ins you respond to. Create one for yourself, or accept an invite when someone asks you to check in.'));
    var cta = el('button', 'btn primary e-cta', 'Create a check-in');
    cta.addEventListener('click', function () {
      ciTab = 'create';
      renderCiContent(root);
    });
    em.appendChild(cta);
    root.appendChild(em);
    return;
  }
  mine.forEach(function (ci) {
    var st = checkinState(ci);
    var d = el('div', 'ci-card');
    var top = el('div', 'top');
    top.appendChild(el('span', 'who', ci.forEmail === ci.byEmail ? 'For you' : 'Requested by ' + ci.byName));
    top.appendChild(el('span', 'duedot ' + st.cls, st.label));
    d.appendChild(top);
    d.appendChild(el('div', 'sub', fmtSchedule(ci) +
      ' · watchers: ' + (watcherEmails(ci).length || 0) +
      (ci.codeWord ? ' · code word set' : '') +
      (ci.safePlace ? ' · safe place: ' + ci.safePlace : '')));
    if (ci.active) {
      var confirm = el('button', 'btn primary', 'I\u2019m OK — check in now');
      confirm.addEventListener('click', function () { confirmCheckin(ci, root); });
      d.appendChild(confirm);
      var stop = el('button', 'btn small ghost2', 'Delete check-in');
      stop.addEventListener('click', function () {
        ci.active = false;
        save();
        renderCiContent(root);
      });
      d.appendChild(stop);
    }
    root.appendChild(d);
  });
}
function confirmCheckin(ci, root) {
  function done() {
    ci.history.push({ due: ci.nextDue, confirmedTs: Date.now(), missed: false });
    if (ci.mode === 'once') ci.active = false;
    ci.nextDue = computeNextDue(ci);
    save();
    toast('Checked in — watchers notified you\u2019re OK');
    if (root) renderCiContent(root);
  }
  if (ci.codeWord) {
    var box = el('div');
    box.appendChild(el('p', null, 'Enter the code word to confirm:'));
    var inp = document.createElement('input');
    inp.type = 'text';
    box.appendChild(inp);
    var go = el('button', 'btn primary', 'Confirm');
    go.addEventListener('click', function () {
      if (inp.value.trim().toUpperCase() === ci.codeWord) {
        $('modal').classList.add('hidden');
        done();
      } else {
        toast('Wrong code word', true);
      }
    });
    box.appendChild(go);
    showModal('Code word', box);
  } else {
    done();
  }
}
function renderCiFollowing(root) {
  var u = currentUser();
  var following = state.checkins.filter(function (c) {
    return c.active && c.forEmail !== u.email && watcherEmails(c).indexOf(u.email) >= 0;
  });
  if (!following.length) {
    root.appendChild(el('div', 'empty', 'You\u2019re not watching anyone\u2019s check-ins yet. Request one for a neighbour, or be added to a circle.'));
    return;
  }
  following.forEach(function (ci) {
    var st = checkinState(ci);
    var d = el('div', 'ci-card');
    var top = el('div', 'top');
    top.appendChild(el('span', 'who', ci.forName));
    top.appendChild(el('span', 'duedot ' + st.cls, st.label));
    d.appendChild(top);
    d.appendChild(el('div', 'sub', fmtSchedule(ci) + ' · set up by ' + ci.byName +
      (ci.safePlace ? ' · safe place: ' + ci.safePlace : '')));
    var row = el('div', 'row');
    var ping = el('button', 'btn small ghost2', 'Nudge now');
    ping.addEventListener('click', function () {
      toast('Nudge sent to ' + ci.forName + ' — they\u2019ll be asked to confirm now');
    });
    var block = el('button', 'btn small danger', 'Stop check-ins from ' + ci.byName);
    block.addEventListener('click', function () {
      state.checkinBlocks.push({ owner: u.email, blocked: ci.byEmail, ts: Date.now() });
      save();
      renderCiContent(root);
      toast(ci.byName.split(' ')[0] + ' can no longer request check-ins from you');
    });
    row.appendChild(ping);
    row.appendChild(block);
    d.appendChild(row);
    root.appendChild(d);
  });
}
function renderCiBlocked(root) {
  var u = currentUser();
  var blocked = state.checkinBlocks.filter(function (b) { return b.owner === u.email; });
  if (!blocked.length) {
    root.appendChild(el('div', 'empty', 'Nobody is blocked. People you block can\u2019t request check-ins from you.'));
    return;
  }
  blocked.forEach(function (b) {
    var mu = findUser(b.blocked);
    var d = el('div', 'ci-card');
    var top = el('div', 'top');
    top.appendChild(el('span', 'who', '' + (mu ? mu.name : b.blocked)));
    top.appendChild(el('span', 'duedot wait', 'blocked'));
    d.appendChild(top);
    d.appendChild(el('div', 'sub', 'Blocked ' + fmtDT(b.ts) + ' — they cannot request check-ins from you.'));
    var un = el('button', 'btn small ghost2', 'Unblock');
    un.addEventListener('click', function () {
      var i = state.checkinBlocks.indexOf(b);
      if (i >= 0) state.checkinBlocks.splice(i, 1);
      save();
      renderCiContent(root);
    });
    d.appendChild(un);
    root.appendChild(d);
  });
}
function renderCiHistory(root) {
  var u = currentUser();
  var rows = [];
  state.checkins.forEach(function (ci) {
    if (ci.forEmail !== u.email && watcherEmails(ci).indexOf(u.email) < 0) return;
    ci.history.forEach(function (h) {
      rows.push({ ci: ci, h: h });
    });
  });
  rows.sort(function (a, b) { return (b.h.confirmedTs || b.h.due) - (a.h.confirmedTs || a.h.due); });
  if (!rows.length) {
    root.appendChild(el('div', 'empty', 'No check-in history yet.'));
    return;
  }
  rows.slice(0, 20).forEach(function (r) {
    var d = el('div', 'ci-card');
    var top = el('div', 'top');
    top.appendChild(el('span', 'who', (r.ci.forEmail === u.email ? 'You' : r.ci.forName)));
    top.appendChild(el('span', 'duedot ' + (r.h.missed ? 'miss' : 'ok'), r.h.missed ? 'MISSED' : 'checked in'));
    d.appendChild(top);
    d.appendChild(el('div', 'sub', 'Due ' + fmtDT(r.h.due) +
      (r.h.confirmedTs ? ' · confirmed ' + fmtTime(r.h.confirmedTs) : ' · watchers got the location') +
      (r.ci.safePlace ? ' · ' + r.ci.safePlace : '')));
    root.appendChild(d);
  });
}
function checkinTick() {
  var changed = false;
  state.checkins.forEach(function (ci) {
    if (!ci.active || !ci.nextDue) return;
    var grace = (ci.graceMin || 15) * 60000;
    if (Date.now() > ci.nextDue + grace) {
      ci.history.push({ due: ci.nextDue, confirmedTs: 0, missed: true });
      if (state.prefs.ciEscalation !== false) {
        state.alarms.push({
          id: uid(), by: ci.forEmail, byName: ci.forName, ts: Date.now(),
          loc: 'missed check-in · ' + (ci.safePlace || 'location shared'),
          lat: ci.safeLat || (lastFix ? lastFix.lat : null),
          lng: ci.safeLng || (lastFix ? lastFix.lng : null),
          ack: false, kind: 'checkin', ciId: ci.id
        });
        state.liveShares.push({
          id: uid(), by: ci.forEmail, byName: ci.forName, ts: Date.now(),
          audience: { type: 'member', memberEmail: watcherEmails(ci)[0], label: 'watchers (missed check-in)' },
          until: Date.now() + 3600000, sos: true, active: true, path: []
        });
      } else if (ci.forEmail === (currentUser() || {}).email) {
        toast('⏰ Check-in missed — reminder only (escalation is off in Profile & Setup)');
      }
      if (ci.mode === 'once') ci.active = false;
      ci.nextDue = computeNextDue(ci);
      changed = true;
    }
  });
  if (changed) {
    save();
    checkAlarms();
    if (currentTab === 'dash' && currentUser() && hasRole(currentUser(), 'guard')) renderDash();
  }
}

/* ================= SOS contacts (settings) ================= */
function renderSosContacts() {
  var u = currentUser();
  var box = $('sosBox');
  if (!box) return;
  box.innerHTML = '';
  var card = el('div', 'card sos-card');
  var head = el('div', 'row between');
  head.appendChild(el('h3', null, 'SOS contacts'));
  card.appendChild(head);
  card.appendChild(el('div', 'sos-info', 'These contacts will be notified with your location when you trigger an SOS alert.'));
  var list = state.sosContacts[u.email] || [];
  var addRow = el('div', 'sos-addrow');
  var inp = document.createElement('input');
  inp.type = 'email';
  inp.placeholder = 'Enter email address';
  inp.className = 'sos-input';
  addRow.appendChild(inp);
  var add = el('button', 'sos-addbtn', 'Add');
  add.addEventListener('click', function () {
    var em = (inp.value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast('Enter a valid email address', true); return; }
    if (em === u.email) { toast('You are already your own contact', true); return; }
    if (!state.sosContacts[u.email]) state.sosContacts[u.email] = [];
    if (state.sosContacts[u.email].indexOf(em) >= 0) { toast('Already in your SOS contacts', true); return; }
    state.sosContacts[u.email].push(em);
    save();
    renderSosContacts();
    toast('SOS contact added');
  });
  addRow.appendChild(add);
  card.appendChild(addRow);
  var quick = document.createElement('select');
  quick.className = 'sos-quick';
  var opt0 = document.createElement('option');
  opt0.value = ''; opt0.textContent = 'Quick add from estate…';
  quick.appendChild(opt0);
  state.users.forEach(function (x) {
    if (x.email === u.email || list.indexOf(x.email) >= 0) return;
    var o = document.createElement('option');
    o.value = x.email; o.textContent = x.name + ' (' + x.role + ')';
    quick.appendChild(o);
  });
  quick.addEventListener('change', function () {
    if (!quick.value) return;
    if (!state.sosContacts[u.email]) state.sosContacts[u.email] = [];
    state.sosContacts[u.email].push(quick.value);
    save();
    renderSosContacts();
    toast('SOS contact added');
  });
  card.appendChild(quick);

  card.appendChild(el('div', 'sos-lbl', 'YOUR CONTACTS'));
  if (!list.length) {
    card.appendChild(el('div', 'empty', 'No SOS contacts yet.'));
  }
  list.forEach(function (em) {
    var mu = findUser(em);
    var row = el('div', 'user-row');
    row.appendChild(el('span', null, (mu ? mu.name : em) + (mu ? ' · ' + mu.role : '')));
    var rm = el('button', 'btn small ghost2', 'Remove');
    rm.addEventListener('click', function () {
      var arr = state.sosContacts[u.email];
      arr.splice(arr.indexOf(em), 1);
      save();
      renderSosContacts();
    });
    row.appendChild(rm);
    card.appendChild(row);
  });
  box.appendChild(card);
}

/* ================= profile activity (resident) ================= */
function showMyReports() {
  var u = currentUser();
  var box = el('div');
  var mine = state.reports.filter(function (r) { return r.by === u.email; })
    .sort(function (a, b) { return b.ts - a.ts; });
  if (!mine.length) {
    box.appendChild(el('div', 'empty', 'You haven\u2019t posted any reports yet.'));
  }
  mine.forEach(function (r) {
    var d = el('div', 'report-item');
    d.appendChild(el('div', 'report-top', ''));
    var t = el('div', 'report-top');
    t.appendChild(el('span', 'report-cat', r.cat));
    t.appendChild(el('span', 'report-time', fmtDT(r.ts)));
    d.appendChild(t);
    d.appendChild(el('div', 'report-body', r.text));
    d.appendChild(el('div', 'report-foot',
      el('span', 'vote on-up', '+ ' + r.up.length) ));
    var dv = el('span', 'vote on-down', '− ' + r.down.length);
    d.appendChild(dv);
    var st = r.up.length - r.down.length >= 2;
    d.appendChild(el('span', 'chip ' + (st ? 'ok' : 'info'), st ? 'verified' : 'pending review'));
    box.appendChild(d);
  });
  showModal('My reports', box);
}
function showMySos() {
  var u = currentUser();
  var box = el('div');
  var mine = state.alarms.filter(function (a) { return a.by === u.email; })
    .sort(function (a, b) { return b.ts - a.ts; });
  if (!mine.length) {
    box.appendChild(el('div', 'empty', 'No SOS events'));
  }
  mine.forEach(function (a) {
    var d = el('div', 'ci-card');
    var top = el('div', 'top');
    top.appendChild(el('span', 'who', a.kind === 'checkin' ? 'Missed check-in alert' : 'SOS'));
    top.appendChild(el('span', 'duedot ' + (a.ack ? 'ok' : 'miss'), a.ack ? 'resolved' : 'active'));
    d.appendChild(top);
    d.appendChild(el('div', 'sub', fmtDT(a.ts) + ' · ' + a.loc + (a.ackBy ? ' · handled by ' + a.ackBy : '')));
    box.appendChild(d);
  });
  showModal('My SOS history', box);
}

/* ================= Wahala-style: search, streak, ambassador, walk, reports tab, index ================= */
var searchQ = '';

function renderHomeSearch(c) {
  var row = el('div', 'search-row legacy-home-search');
  var inp = document.createElement('input');
  inp.type = 'text';
  inp.placeholder = 'Search crime, location, #hashtag…';
  inp.value = searchQ;
  function refreshSearch() {
    if (currentTab === 'reports') renderReportsTab();
    else renderDash();
  }
  var cancel = el('button', 'cancel', 'Cancel');
  cancel.addEventListener('click', function () {
    searchQ = '';
    inp.value = '';
    refreshSearch();
  });
  inp.addEventListener('input', function () {
    searchQ = inp.value;
    refreshSearch();
  });
  row.appendChild(inp);
  row.appendChild(cancel);
  c.appendChild(row);
  if (searchQ.trim().length >= 2) renderSearchResults(c);
}

function renderSearchResults(c) {
  var q = searchQ.trim().toLowerCase();
  var card = el('div', 'card legacy-home-search');
  card.appendChild(el('h3', null, 'Results for \u201c' + searchQ.trim() + '\u201d'));
  var n = 0;
  state.reports.forEach(function (r) {
    if (n >= 4) return;
    if ((r.text + ' ' + r.cat).toLowerCase().indexOf(q) >= 0) {
      card.appendChild(hlCard(r.cat, r.cat + ': ' + r.text.slice(0, 70), null,
        r.dist || 'in estate', fmtAgo(r.ts), reportScore(r), function () { switchTab('reports'); }));
      n++;
    }
  });
  state.areaAlerts.forEach(function (a) {
    if (n >= 6) return;
    if ((a.title + ' ' + (a.body || '')).toLowerCase().indexOf(q) >= 0) {
      card.appendChild(hlCard(a.sev === 'critical' ? 'critical' : 'warning', a.title, a.body,
        'Estate advisory', fmtAgo(a.ts), a.sev === 'critical' ? ['Critical', 'dang'] : ['Warning', 'warn'],
        function () { switchTab('alerts'); }));
      n++;
    }
  });
  state.mapNews.forEach(function (nw) {
    if (n >= 8) return;
    if ((nw.title + ' ' + nw.body).toLowerCase().indexOf(q) >= 0) {
      card.appendChild(hlCard('news', nw.title, nw.body, nw.dist + ' away · ' + nw.src, fmtAgo(nw.ts), null, null));
      n++;
    }
  });
  if (!n) card.appendChild(el('div', 'empty', 'Nothing found. Try \u201ctheft\u201d, \u201cwater\u201d, \u201ctraffic\u201d…'));
  c.appendChild(card);
}

function bumpStreak() {
  var today = fmtDateKey(Date.now());
  var s = state.streak;
  if (!s || typeof s !== 'object') s = state.streak = { count: 0, lastDay: null };
  if (s.lastDay === today) return;
  var yest = fmtDateKey(Date.now() - 86400000);
  s.count = (s.lastDay === yest) ? s.count + 1 : 1;
  s.lastDay = today;
}

function streakModal() {
  var box = el('div');
  box.appendChild(el('div', 'qrbox', ''));
  box.lastChild.remove();
  var wrap = el('div', 'qrbox');
  wrap.appendChild(el('div', 'otp-demo', '' + state.streak.count));
  wrap.appendChild(el('div', 'idline', state.streak.count > 0 ? state.streak.count + '-day reporting streak' : 'No streak yet'));
  wrap.appendChild(el('div', 'idsub', 'Community Watcher'));
  box.appendChild(wrap);
  box.appendChild(el('p', 'muted small', 'Post a report (or capture an incident) every day to keep your flame alive. Skips reset it to 1. Top watchers earn Ambassador status and priority review of their reports.'));
  showModal('Community Watcher', box);
}

function ambassadorModal() {
  var box = el('div');
  box.appendChild(el('p', null, 'Ambassadors are the estate\u2019s most trusted watchers: they review disputed reports, welcome new neighbours and coordinate with the guards.'));
  var kv1 = el('div', 'kv');
  kv1.appendChild(el('span', 'k', 'Requirement'));
  kv1.appendChild(el('span', null, '7+ day streak'));
  box.appendChild(kv1);
  var kv2 = el('div', 'kv');
  kv2.appendChild(el('span', 'k', 'Perks'));
  kv2.appendChild(el('span', null, 'Gold badge · priority review'));
  box.appendChild(kv2);
  var go = el('button', 'btn primary', state.ambassador ? 'You are an Ambassador' : 'Apply now');
  if (!state.ambassador) {
    go.addEventListener('click', function () {
      if (state.streak.count < 7) {
        toast('Build a 7-day streak first — keep reporting', true);
        return;
      }
      state.ambassador = true;
      save();
      $('modal').classList.add('hidden');
      toast('You are now an Ambassador');
      renderDash();
    });
  }
  box.appendChild(go);
  showModal('Become an Ambassador', box);
}

function walkWithMeModal() {
  var u = currentUser();
  var box = el('div');

  var hero = el('div', 'walk-hero');
  hero.appendChild(iconEl('route', 'walk-ico'));
  hero.appendChild(el('h4', null, 'Share a live walk'));
  hero.appendChild(el('p', 'walk-sub', 'Pick a destination, choose who can watch, and they follow your route until you arrive safely.'));
  box.appendChild(hero);

  var mapMock = el('div', 'walk-map');
  mapMock.appendChild(el('span', 'walk-home', ' Home'));
  mapMock.appendChild(el('div', 'walk-route', ''));
  mapMock.appendChild(el('div', 'walk-dot', ''));
  mapMock.appendChild(el('div', 'walk-me', ''));
  box.appendChild(mapMock);

  box.appendChild(el('label', 'lbl', 'Where are you headed?'));
  var dest = document.createElement('input');
  dest.type = 'text';
  dest.placeholder = 'Pick a destination or just start walking';
  box.appendChild(dest);
  box.appendChild(el('label', 'lbl', 'Who walks with you?'));
  var sel = document.createElement('select');
  var g0 = document.createElement('option');
  g0.value = 'estate'; g0.textContent = ' Community (estate)';
  sel.appendChild(g0);
  myGroups('circle').forEach(function (g) {
    var o = document.createElement('option');
    o.value = 'c:' + g.id; o.textContent = ' ' + g.name;
    sel.appendChild(o);
  });
  box.appendChild(sel);

  var list = el('div', 'wl-checkcard');
  [['End the walk anytime; history stays on your Walk With Me hub'],
   ['Watchers are notified immediately if you trigger SOS.']].forEach(function (item) {
    var row = el('div', 'wl-check');
    row.appendChild(iconEl('check', 'wl-ck'));
    row.appendChild(el('span', null, item[0]));
    list.appendChild(row);
  });
  box.appendChild(list);

  var go = el('button', 'btn primary walk-cta', ' Start walk');
  go.addEventListener('click', function () {
    var v = sel.value;
    var audience, label;
    if (v === 'estate') { audience = { type: 'estate' }; label = 'Community (estate)'; }
    else {
      var g = groupById(v.slice(2));
      if (!g) { toast('Pick who walks with you', true); return; }
      audience = { type: 'circle', circleId: g.id }; label = 'Circle \u00b7 ' + g.name;
    }
    state.liveShares.push({
      id: uid(), by: u.email, byName: u.name, ts: Date.now(),
      audience: audience, label: label,
      walk: dest.value.trim() || 'a walk',
      until: Date.now() + 2 * 3600000, sos: false, active: true, path: []
    });
    save();
    $('modal').classList.add('hidden');
    toast(' Walk started \u2014 ' + label + ' can see you for 2h');
    if (currentTab === 'dash') renderDash();
  });
  box.appendChild(go);
  box.appendChild(el('p', 'muted small walk-note', 'Pick a destination or just start walking \u2014 you can stop anytime.'));
  showModal('Walk with me', box);
}

var pendingReportPhoto = null;
function captureIncident() {
  var fi = document.createElement('input');
  fi.type = 'file';
  fi.accept = 'image/*';
  fi.onchange = function () {
    var f = this.files && this.files[0];
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) { toast('Photo too large (max 8 MB)', true); return; }
    f.arrayBuffer().then(function (buf) {
      var id = uid();
      return idbPut(id, new Blob([buf], { type: f.type || 'image/jpeg' })).then(function () {
        pendingReportPhoto = id;
        reportModal();
      });
    }).catch(function () { toast('Could not read photo', true); });
  };
  fi.click();
}

var reportsFilter = 'all';
var reportsView = 'nearby';
function renderReportsSearch(root) {
  var row = el('div', 'search-row reports-search-row');
  var inp = document.createElement('input');
  inp.type = 'search';
  inp.placeholder = 'Search crime, location, #hashtag…';
  inp.value = searchQ;
  var results = el('div', 'reports-search-results');
  inp.addEventListener('input', function () {
    searchQ = inp.value;
    results.innerHTML = '';
    if (searchQ.trim().length >= 2) renderSearchResults(results);
  });
  row.appendChild(inp);
  root.appendChild(row);
  root.appendChild(results);
  if (searchQ.trim().length >= 2) renderSearchResults(results);
}
function renderReportsTab() {
  var u = currentUser();
  var root = $('reportsRoot');
  root.innerHTML = '';
  renderReportsSearch(root);

  var createCard = el('div', 'card reports-create-card');
  var createRow = el('div', 'row reports-create-row');
  var big = el('button', 'btn primary report-big', '');
  big.appendChild(el('span', null, '+'));
  big.appendChild(document.createTextNode('Start a report'));
  big.addEventListener('click', incidentSheet);
  createRow.appendChild(big);
  var cap = el('button', 'btn ghost2 reports-capture-btn', '');
  cap.setAttribute('aria-label', 'Capture incident photo');
  cap.appendChild(iconEl('camera', ''));
  cap.addEventListener('click', captureIncident);
  createRow.appendChild(cap);
  createCard.appendChild(createRow);
  root.appendChild(createCard);

  var seg = el('div', 'seg');
  [['nearby', 'Nearby active'], ['map', 'Map filtered (' + state.reports.length + ')']].forEach(function (v) {
    var b = el('button', 'segbtn' + (reportsView === v[0] ? ' active' : ''), v[1]);
    b.addEventListener('click', function () { reportsView = v[0]; renderReportsTab(); });
    seg.appendChild(b);
  });
  var segCard = el('div', 'card');
  segCard.appendChild(seg);
  root.appendChild(segCard);

  if (reportsView === 'nearby') {
    var list = el('div', 'card');
    var head = el('div', 'row between');
    head.appendChild(el('h3', null, 'Around you'));
    var sel = document.createElement('select');
    [['all', 'All reports'], ['verified', ' Verified'], ['mine', 'My reports'], ['tags', 'Following hashtags']].forEach(function (f) {
      var o = document.createElement('option');
      o.value = f[0]; o.textContent = f[1];
      if (reportsFilter === f[0]) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () {
      reportsFilter = sel.value;
      renderReportsTab();
    });
    head.appendChild(sel);
    list.appendChild(head);

    var items = state.reports.slice().sort(function (a, b) { return b.ts - a.ts; });
    if (reportsFilter === 'verified') items = items.filter(function (r) { return r.up.length - r.down.length >= 2; });
    if (reportsFilter === 'mine') items = items.filter(function (r) { return r.by === u.email; });
    if (reportsFilter === 'tags') {
      items = items.filter(function (r) {
        var rt = reportTags(r);
        for (var i = 0; i < rt.length; i++) {
          if (state.followTags.indexOf(rt[i]) >= 0) return true;
        }
        return false;
      });
    }
    if (state.followTags.length) {
      var tagRow = el('div', 'chip-row tight');
      tagRow.appendChild(el('span', 'tag-lbl', 'Hashtags you follow'));
      state.followTags.forEach(function (t) {
        tagRow.appendChild(tagChip(t, true, function () { renderReportsTab(); }));
      });
      list.appendChild(tagRow);
    }
    if (!items.length) {
      list.appendChild(el('div', 'empty', reportsFilter === 'mine' ? 'You haven\u2019t posted any reports yet.' : 'No reports match. All quiet.'));
    }
    items.forEach(function (r) {
      list.appendChild(reportItem(r, u));
    });
    root.appendChild(list);
  } else {
    var mf = el('div', 'card');
    mf.appendChild(el('h3', null, 'Map filtered'));
    mf.appendChild(el('p', 'muted small', 'All reports matching your map filters'));
    var mitems = state.reports.slice().sort(function (a, b) { return b.ts - a.ts; });
    if (!mitems.length) mf.appendChild(el('div', 'empty', 'Nothing on the map yet.'));
    mitems.forEach(function (r) {
      var ic = CAT_ICONS[r.cat] || ['k-blue', ''];
      var card = el('div', 'mf-card');
      var head = el('div', 'rd-head');
      head.appendChild(iconEl(categoryIcon(r.cat), 'hl-ico ' + ic[0]));
      var t = el('div', 'rd-tt');
      t.appendChild(el('h5', null, r.cat + ' \u2014 ' + r.text.slice(0, 56)));
      t.appendChild(el('div', 'hl-addr', (r.dist || 'In estate') + ' \u00b7 ' + fmtAgo(r.ts)));
      head.appendChild(t);
      card.appendChild(head);
      var foot = el('div', 'row between');
      foot.appendChild(el('span', 'sev-pill ' + sevOf(r).cls, sevOf(r).pill));
      var btn = el('button', 'btn small', 'View details');
      btn.addEventListener('click', function () { reportDetail(r.id); });
      foot.appendChild(btn);
      card.appendChild(foot);
      mf.appendChild(card);
    });
    root.appendChild(mf);
  }
}

/* ================= estate safety index ================= */
var idxScope = 'area';
function renderSafetyIndex() {
  var box = $('idxBox');
  if (!box) return;
  box.innerHTML = '';
  var card = el('div', 'card');
  var head = el('div', 'row between');
  head.appendChild(el('h3', null, 'Estate safety index'));
  var open = el('button', 'btn small primary', 'Open index');
  open.addEventListener('click', function () { showSafetyRulesHub('index'); });
  head.appendChild(open);
  card.appendChild(head);
  var d = computeIndexData(idxScope);
  card.appendChild(indexMeterHtml(d));
  box.appendChild(card);
}
function indexBucket(buckets, ts) {
  var h = Math.floor((Date.now() - ts) / 3600000);
  if (h >= 0 && h < 24) buckets[23 - h] += 1;
}
function computeIndexData(scope) {
  var now = Date.now();
  var dayAgo = now - 86400000;
  var buckets = [];
  for (var i = 0; i < 24; i++) buckets.push(0);
  var score = 0;
  var prevScore = 0;
  var movers = {};
  function addMover(key, label, icon, w) {
    if (!movers[key]) movers[key] = { key: key, label: label, icon: icon, count: 0, score: 0 };
    movers[key].count += 1;
    movers[key].score += w;
  }
  if (scope === 'area') {
    state.reports.forEach(function (r) {
      var w = 1 + Math.max(0, r.up.length - r.down.length);
      if (r.ts >= dayAgo) {
        score += w;
        addMover(r.cat, r.cat, categoryIcon(r.cat), w);
        indexBucket(buckets, r.ts);
      } else if (r.ts >= dayAgo - 86400000) {
        prevScore += w;
      }
    });
    state.areaAlerts.forEach(function (a) {
      var w = a.sev === 'critical' ? 3 : 1;
      if (a.ts >= dayAgo) {
        score += w;
        addMover('Advisories', 'Estate advisories', 'bell', w);
        indexBucket(buckets, a.ts);
      } else if (a.ts >= dayAgo - 86400000) {
        prevScore += w;
      }
    });
  } else if (scope === 'routes') {
    state.alarms.forEach(function (a) {
      var w = a.ack ? 1 : 3;
      if (a.ts >= dayAgo) {
        score += w;
        addMover(a.ack ? 'Acked alarms' : 'Open alarms', a.ack ? 'Acknowledged alarms' : 'Open alarms', 'alert', w);
        indexBucket(buckets, a.ts);
      } else if (a.ts >= dayAgo - 86400000) {
        prevScore += w;
      }
    });
    state.scans.forEach(function (sc) {
      if (sc.ts >= dayAgo) {
        indexBucket(buckets, sc.ts);
        score += 0.2;
      } else if (sc.ts >= dayAgo - 86400000) {
        prevScore += 0.2;
      }
    });
  } else {
    state.mapNews.forEach(function (n) {
      if (n.ts >= dayAgo) {
        score += 1;
        addMover(n.src, n.src, 'globe', 1);
        indexBucket(buckets, n.ts);
      } else if (n.ts >= dayAgo - 86400000) {
        prevScore += 1;
      }
    });
  }
  var val = Math.min(10, Math.round(score * 10) / 10);
  var prevVal = Math.min(10, prevScore);
  var trendPct = prevVal > 0 ? Math.round((val - prevVal) / prevVal * 100) : 0;
  var label, lbl2;
  if (val <= 2) { label = 'LOW SIGNAL'; lbl2 = 'Calm — not enough activity nearby'; }
  else if (val <= 5) { label = 'ELEVATED'; lbl2 = 'Some incidents reported — stay aware'; }
  else { label = 'CRITICAL'; lbl2 = 'Multiple incidents — avoid the area'; }
  var moverList = [];
  for (var k in movers) moverList.push(movers[k]);
  moverList.sort(function (a, b) { return b.score - a.score; });
  return { val: val, label: label, lbl2: lbl2, buckets: buckets, trendPct: trendPct, movers: moverList };
}
function indexMeterHtml(d) {
  var wrap = el('div', null);
  var sc = el('div', 'idx-score');
  sc.appendChild(el('div', 'num', String(Math.round(d.val))));
  var t = el('div', null);
  t.appendChild(el('div', 'lbl1', d.label));
  var up = d.trendPct > 0;
  t.appendChild(el('div', 'idx-trend ' + (up ? 'dang' : 'ok'),
    (up ? '\u2191 ' + d.trendPct + '%' : '\u2193 ' + Math.abs(d.trendPct) + '%') + ' vs 24h \u00b7 up is worse'));
  t.appendChild(el('div', 'lbl2', d.lbl2));
  sc.appendChild(t);
  wrap.appendChild(sc);
  var meter = el('div', 'idx-meter');
  var mark = el('div', 'mark');
  mark.style.left = 'calc(' + (d.val / 10 * 100) + '% - 3px)';
  meter.appendChild(mark);
  wrap.appendChild(meter);
  var ml = el('div', 'idx-mlabels');
  ml.appendChild(el('span', null, 'Calm'));
  ml.appendChild(el('span', null, 'Crit'));
  wrap.appendChild(ml);
  return wrap;
}
function indexTrendHtml(d) {
  var wrap = el('div', null);
  var bars = el('div', 'trend-bars');
  var max = 1;
  d.buckets.forEach(function (b) { max = Math.max(max, b); });
  d.buckets.forEach(function (b) {
    var bar = el('div', 'bar');
    bar.style.height = Math.max(6, Math.round(b / max * 60)) + 'px';
    bars.appendChild(bar);
  });
  wrap.appendChild(bars);
  wrap.appendChild(el('div', 'trend-note', 'Up means more incidents. Silence is not safety.'));
  return wrap;
}
function indexMoversHtml(d) {
  var wrap = el('div', null);
  if (!d.movers.length) {
    wrap.appendChild(el('div', 'empty', 'Nothing is moving the index right now.'));
    return wrap;
  }
  var maxSc = 1;
  d.movers.forEach(function (m) { maxSc = Math.max(maxSc, m.score); });
  d.movers.slice(0, 6).forEach(function (m) {
    var row = el('div', 'mover');
    var top = el('div', 'mover-top');
    var left = el('div', 'mover-left');
    left.appendChild(iconEl(m.icon, 'hl-ico k-dark'));
    var tt = el('div', 'mover-tt');
    tt.appendChild(el('div', 'mover-name', m.label));
    tt.appendChild(el('div', 'mover-count', m.count + ' report' + (m.count === 1 ? '' : 's')));
    left.appendChild(tt);
    top.appendChild(left);
    top.appendChild(el('span', 'mover-delta', '+' + Math.round(m.score)));
    row.appendChild(top);
    var bar = el('div', 'mover-bar');
    var fill = el('div', 'mover-fill');
    fill.style.width = Math.max(8, Math.round(m.score / maxSc * 100)) + '%';
    bar.appendChild(fill);
    row.appendChild(bar);
    wrap.appendChild(row);
  });
  return wrap;
}
function showSafetyRulesHub(initialTab) {
  var box = el('div', 'design-safety-rules');
  var tabs = el('div', 'design-hub-tabs');
  var indexPanel = el('div', 'design-hub-panel');
  var rulesPanel = el('div', 'design-hub-panel hidden');

  function renderIndex() {
    indexPanel.innerHTML = '';
    var scopes = el('div', 'design-scope-pills');
    [['area', 'My Area'], ['routes', 'Routes'], ['city', 'City']].forEach(function (t) {
      var b = el('button', 'design-scope-pill' + (idxScope === t[0] ? ' on' : ''), t[1]);
      b.addEventListener('click', function () {
        idxScope = t[0];
        renderIndex();
      });
      scopes.appendChild(b);
    });
    indexPanel.appendChild(scopes);
    var d = computeIndexData(idxScope);
    var score = el('div', 'card design-score-card');
    score.appendChild(indexMeterHtml(d));
    indexPanel.appendChild(score);
    var movers = el('div', 'card');
    movers.appendChild(el('h4', 'idx-h', 'What’s moving the index'));
    movers.appendChild(indexMoversHtml(d));
    indexPanel.appendChild(movers);
    var trend = el('div', 'card');
    trend.appendChild(el('h4', 'idx-h', '24H TREND'));
    trend.appendChild(indexTrendHtml(d));
    indexPanel.appendChild(trend);
  }

  function renderRules() {
    rulesPanel.innerHTML = '';
    var head = el('div', 'card design-rules-head');
    var title = el('div', null);
    title.appendChild(el('h3', null, 'Harmony Haven'));
    title.appendChild(el('p', 'muted small', 'Orchid Rd · Lekki Peninsula II'));
    head.appendChild(title);
    head.appendChild(el('span', 'rules-num', String(state.rules.length)));
    head.appendChild(el('p', 'muted small', ESTATE.address));
    rulesPanel.appendChild(head);
    var card = el('div', 'card');
    card.appendChild(el('h3', null, 'Estate rules'));
    card.appendChild(el('p', 'muted small', 'For residents, visitors, and patrol teams.'));
    var list = el('div', 'rules-list');
    state.rules.forEach(function (r, i) {
      var row = el('div', 'rule-row');
      row.appendChild(el('span', 'rule-n', String(i + 1)));
      var tx = el('span', 'rule-t');
      tx.innerHTML = ruleTextHtml(r);
      row.appendChild(tx);
      list.appendChild(row);
    });
    card.appendChild(list);
    var hot = el('div', 'hotline');
    hot.appendChild(el('div', 'hotline-l', 'ESTATE SECURITY DESK'));
    hot.appendChild(el('div', 'hotline-n', ESTATE.hotline.join(' · ')));
    card.appendChild(hot);
    if (hasRole(currentUser(), 'admin')) {
      var manage = el('button', 'btn ghost', 'Manage rules');
      manage.addEventListener('click', rulesModal);
      card.appendChild(manage);
    }
    rulesPanel.appendChild(card);
  }

  function showPanel(which) {
    var indexActive = which === 'index';
    indexPanel.className = indexActive ? 'design-hub-panel' : 'design-hub-panel hidden';
    rulesPanel.className = indexActive ? 'design-hub-panel hidden' : 'design-hub-panel';
    var buttons = tabs.querySelectorAll('.design-hub-tab');
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute('data-hub-tab') === which;
      buttons[i].className = 'design-hub-tab' + (active ? ' active' : '');
      buttons[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    if (indexActive) renderIndex(); else renderRules();
  }

  [['index', 'Safety index'], ['rules', 'Estate rules']].forEach(function (t) {
    var b = el('button', 'design-hub-tab', t[1]);
    b.setAttribute('data-hub-tab', t[0]);
    b.setAttribute('role', 'tab');
    b.addEventListener('click', function () { showPanel(t[0]); });
    tabs.appendChild(b);
  });
  box.appendChild(tabs);
  box.appendChild(indexPanel);
  box.appendChild(rulesPanel);
  showPanel(initialTab || 'index');
  showModal('Safety & rules', box);
}

function showSafetyIndex() {
  var box = el('div');
  var tabs = el('div', 'idx-tabs');
  [['area', 'My Area'], ['routes', 'Routes'], ['city', 'City']].forEach(function (t) {
    var b = el('button', 'idx-tab' + (idxScope === t[0] ? ' on' : ''), t[1]);
    b.addEventListener('click', function () {
      idxScope = t[0];
      var all = tabs.querySelectorAll('.idx-tab');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('on');
      b.classList.add('on');
      var old = box.querySelector('.idx-body');
      if (old) old.remove();
      var body = el('div', 'idx-body');
      body.appendChild(indexBodyHtml());
      box.appendChild(body);
    });
    tabs.appendChild(b);
  });
  box.appendChild(tabs);
  var body = el('div', 'idx-body');
  body.appendChild(indexBodyHtml());
  box.appendChild(body);
  showModal('Safety index', box);
}
function indexBodyHtml() {
  var d = computeIndexData(idxScope);
  var frag = el('div', null);
  if (idxScope === 'city') {
    var chipRow = el('div', 'row');
    chipRow.appendChild(el('span', 'loc-chip', ' Lagos'));
    frag.appendChild(chipRow);
  }
  var scoreCard = el('div', 'card');
  scoreCard.appendChild(indexMeterHtml(d));
  frag.appendChild(scoreCard);
  var moversCard = el('div', 'card');
  moversCard.appendChild(el('h4', 'idx-h', "WHAT'S MOVING THE INDEX"));
  moversCard.appendChild(indexMoversHtml(d));
  frag.appendChild(moversCard);
  var trendCard = el('div', 'card');
  trendCard.appendChild(el('h4', 'idx-h', '24H TREND'));
  trendCard.appendChild(indexTrendHtml(d));
  frag.appendChild(trendCard);
  var toolsCard = el('div', 'card');
  toolsCard.appendChild(el('h4', 'idx-h', 'INDEX TOOLS'));
  toolsCard.appendChild(el('p', 'muted small', 'Early access active on this account'));
  [['', 'Index history', function () { toast('Index history opens with the open beta'); }],
   ['', 'Band alerts', function () { toast('Band alerts open with the open beta'); }],
   ['', 'Watchlist', function () { toast('Watchlist opens with the open beta'); }]
  ].forEach(function (t) {
    var row = el('button', 'tool-row');
    row.appendChild(el('span', 'tr-ico', t[0]));
    var tt = el('div', 'tr-tt');
    tt.appendChild(el('div', 'tr-name', t[1]));
    tt.appendChild(el('div', 'tr-sub', 'Early access enabled. Open beta surface'));
    row.appendChild(tt);
    row.appendChild(el('span', 'beta-badge', 'BETA'));
    row.addEventListener('click', t[2]);
    toolsCard.appendChild(row);
  });
  frag.appendChild(toolsCard);
  return frag;
}

/* ================= onboarding screens + IDs + hashtags ================= */
function groupDisplayId(g) {
  var kindCode = g.kind === 'circle' ? 'FC' : (g.kind === 'committee' ? 'CM' : 'ES');
  var h = 0;
  var str = g.id + g.name;
  for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return 'HH-' + kindCode + '-' + (1000 + (h % 9000));
}
function parseTags(text) {
  var out = [];
  var re = /#([A-Za-z0-9_]+)/g;
  var m;
  while ((m = re.exec(text || '')) !== null) {
    if (out.indexOf(m[1]) < 0) out.push(m[1]);
  }
  return out;
}
function reportTags(r) {
  return parseTags(r.text);
}
function toggleFollowTag(tag, after) {
  var ix = state.followTags.indexOf(tag);
  if (ix >= 0) {
    state.followTags.splice(ix, 1);
    toast('#' + tag + ' unfollowed');
  } else {
    state.followTags.push(tag);
    toast('#' + tag + ' followed — new posts will show in your feed');
  }
  save();
  if (after) after();
}

function tagChip(tag, on, after) {
  var b = el('button', 'tagchip' + (on ? ' on' : ''), '#' + tag);
  b.addEventListener('click', function () {
    toggleFollowTag(tag, after);
  });
  return b;
}

/* ---------- Network onboarding ---------- */
var onbNetTab = 'communities';
function networkOnboard() {
  var box = el('div');
  var hero = el('div', 'walk-hero');
  hero.appendChild(iconEl('users', 'walk-ico'));
  hero.appendChild(el('p', 'walk-sub', 'Your Circles, Communities, and Estates in one place. Switch tabs to join or create groups, see who is live, and open hubs for safety and updates.'));
  box.appendChild(hero);

  var prev = el('div', 'onb-prev');
  var tabs = el('div', 'sheet-tabs');
  [['circles', 'Circles'], ['communities', 'Communities'], ['estates', 'Estates']].forEach(function (t) {
    var b = el('button', 'sheet-tab' + (onbNetTab === t[0] ? ' on' : ''), t[1]);
    b.addEventListener('click', function () {
      onbNetTab = t[0];
      var all = tabs.querySelectorAll('.sheet-tab');
      for (var j = 0; j < all.length; j++) all[j].classList.remove('on');
      b.classList.add('on');
      renderPrev();
    });
    tabs.appendChild(b);
  });
  prev.appendChild(tabs);
  var prevBody = el('div', null);
  prev.appendChild(prevBody);
  var caption = el('div', 'onb-cap', '');
  prev.appendChild(caption);
  box.appendChild(prev);

  function renderPrev() {
    prevBody.innerHTML = '';
    var kind = onbNetTab === 'circles' ? 'circle' : (onbNetTab === 'communities' ? 'committee' : 'estate');
    var g = myGroups(kind)[0];
    var row = el('div', 'grp-row');
    row.appendChild(iconEl(kind === 'circle' ? 'users' : kind === 'committee' ? 'shield' : 'globe', 'hl-ico k-dark'));
    var tt = el('div', 'grp-tt');
    tt.appendChild(el('div', 'grp-name', g ? g.name : (kind === 'circle' ? 'Family Circle' : (kind === 'committee' ? 'Neighborhood Watch' : 'Palm Grove Estate'))));
    tt.appendChild(el('div', 'ic-s', kind === 'circle' ? 'Live location shared with family' :
      (kind === 'committee' ? 'Join with a code or create yours' : 'Units, guest passes, admin tools')));
    row.appendChild(tt);
    row.appendChild(el('span', 'grp-badge', kind === 'circle' ? 'Live' : (kind === 'committee' ? 'Broadcast' : 'Invite code')));
    prevBody.appendChild(row);
    var btns = el('div', 'chip-row');
    if (kind === 'estate') {
      var jb = el('button', 'btn primary', 'Join with code');
      jb.addEventListener('click', function () { $('modal').classList.add('hidden'); switchTab('network'); });
      btns.appendChild(jb);
    } else {
      var cb = el('button', 'btn primary', 'Create');
      cb.addEventListener('click', function () { $('modal').classList.add('hidden'); switchTab('network'); });
      var jn = el('button', 'btn ghost', 'Join');
      jn.addEventListener('click', function () { $('modal').classList.add('hidden'); switchTab('network'); });
      btns.appendChild(cb);
      btns.appendChild(jn);
    }
    prevBody.appendChild(btns);
    caption.textContent = (kind === 'circle' ? 'Circles \u00b7 family & friends' :
      (kind === 'committee' ? 'Communities \u00b7 orgs & neighborhoods' : 'Estates \u00b7 gated residential tools'));
  }
  renderPrev();

  var list = el('div', 'wl-checkcard');
  [['Circles for family and friends, live location and safety'],
   ['Communities for orgs, groups, and neighborhoods'],
   ['Estates for Estate CDAs and housing estates (join with a code)']].forEach(function (item) {
    var row = el('div', 'wl-check');
    row.appendChild(iconEl('check', 'wl-ck'));
    row.appendChild(el('span', null, item[0]));
    list.appendChild(row);
  });
  box.appendChild(list);

  var go = el('button', 'btn primary walk-cta', ' Open Network');
  go.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    switchTab('network');
  });
  box.appendChild(go);
  showModal('Network', box);
}

/* ---------- Reports onboarding ---------- */
function reportsOnboard() {
  var box = el('div');
  var hero = el('div', 'walk-hero');
  hero.appendChild(iconEl('search', 'walk-ico'));
  hero.appendChild(el('h4', null, 'What are Reports?'));
  hero.appendChild(el('p', 'walk-sub', 'Browse alerts in a list, follow hashtags you care about, and create a report when something happens.'));
  box.appendChild(hero);

  var tags = el('div', 'icon-card');
  tags.appendChild(el('div', 'ic-t', 'Hashtags you follow'));
  var tagRow = el('div', 'chip-row');
  ['LagosTraffic', 'SafetyAlert'].forEach(function (t) {
    tagRow.appendChild(tagChip(t, state.followTags.indexOf(t) >= 0, function () {
      reportsOnboard();
    }));
  });
  tags.appendChild(tagRow);
  tags.appendChild(el('p', 'form-hint', 'New posts from followed tags show up in your feed'));
  box.appendChild(tags);
  box.appendChild(el('div', 'onb-cap center', 'Follow hashtags you care about'));

  var what = el('div', 'icon-card');
  what.appendChild(el('div', 'ic-t', 'What happened?'));
  var tiles = el('div', 'media-tiles');
  [['route', 'Traffic'], ['alert', 'Theft'], ['flame', 'Fire']].forEach(function (t) {
    var tile = el('button', 'media-tile', '');
    tile.appendChild(iconEl(t[0], 'mt-ico round'));
    tile.appendChild(el('span', 'mt-lbl', t[1]));
    tiles.appendChild(tile);
  });
  what.appendChild(tiles);
  var cr = el('button', 'btn primary', '\uff0b Create report');
  cr.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    incidentSheet();
  });
  what.appendChild(cr);
  box.appendChild(what);
  box.appendChild(el('div', 'onb-cap center', 'Create a report when something happens'));

  var alertCard = el('div', 'icon-card');
  var aRow = el('div', 'grp-row');
  aRow.appendChild(iconEl('alert', 'hl-ico k-red'));
  var att = el('div', 'grp-tt');
  att.appendChild(el('div', 'grp-name', 'Theft'));
  att.appendChild(el('div', 'ic-s', 'Ikeja \u00b7 1hr ago'));
  aRow.appendChild(att);
  aRow.appendChild(el('span', 'grp-badge', '2 updates'));
  alertCard.appendChild(aRow);
  alertCard.appendChild(el('p', 'form-hint', 'Witness notes and location on one screen'));
  var vd = el('button', 'btn primary', 'View details');
  vd.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    switchTab('reports');
  });
  alertCard.appendChild(vd);
  box.appendChild(alertCard);
  box.appendChild(el('div', 'onb-cap center', 'Open any alert for details and updates'));

  var list = el('div', 'wl-checkcard');
  [['Filter by type, date, and hashtags'],
   ['Open any alert for details and updates'],
   ['Create a report from the + action']].forEach(function (item) {
    var row = el('div', 'wl-check');
    row.appendChild(iconEl('check', 'wl-ck'));
    row.appendChild(el('span', null, item[0]));
    list.appendChild(row);
  });
  box.appendChild(list);

  var go = el('button', 'btn primary walk-cta', '\u2295 Open Reports');
  go.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    switchTab('reports');
  });
  box.appendChild(go);
  showModal('Reports', box);
}
/* ---------- ID hub: my IDs + verify ---------- */
function idHubModal() {
  var box = el('div', 'design-id-hub');
  var u = currentUser();
  var hero = el('div', 'walk-hero');
  hero.appendChild(iconEl('id', 'walk-ico'));
  hero.appendChild(el('h4', null, 'IDs & verification'));
  hero.appendChild(el('p', 'walk-sub', 'Show a QR or code for your circle or community. Verify someone in person before letting them in.'));
  box.appendChild(hero);

  var g = myGroups()[0] || myGroups('estate')[0];
  if (g) {
    var qrCard = el('div', 'icon-card center');
    qrCard.appendChild(el('div', 'ic-t', g.name));
    var qrBox = el('div', 'id-qr');
    qrBox.appendChild(el('div', 'id-code', groupDisplayId(g)));
    qrCard.appendChild(qrBox);
    var sq = el('button', 'btn primary', 'Show QR');
    sq.addEventListener('click', function () {
      showQrModal(g.name + ' \u2014 member ID', 'EGROUP:' + g.code, groupDisplayId(g), 'Show this at the gate or to verify in person');
    });
    qrCard.appendChild(sq);
    box.appendChild(qrCard);
    box.appendChild(el('div', 'onb-cap center', 'Show a QR or code for your circle or community'));
  }

  var ver = el('div', 'icon-card');
  ver.appendChild(el('div', 'ic-t', 'Verify someone'));
  var scanLine = el('div', 'scanbox');
  scanLine.appendChild(el('div', 'scanline', ''));
  ver.appendChild(scanLine);
  var vr = el('div', 'chip-row');
  var scanBtn = el('button', 'btn primary', 'Scan QR');
  scanBtn.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    switchTab('patrol');
    toast('Point the camera at their group QR or ID card');
  });
  var codeBtn = el('button', 'btn ghost', 'Enter code');
  codeBtn.addEventListener('click', verifyByCodeModal);
  vr.appendChild(scanBtn);
  vr.appendChild(codeBtn);
  ver.appendChild(vr);
  box.appendChild(ver);
  box.appendChild(el('div', 'onb-cap center', 'Scan a QR or enter a code to verify someone'));

  var list = el('div', 'wl-checkcard');
  [['Tap one of your IDs to present it right away'],
   ['Scan a QR or enter a code to verify someone'],
   ['Each group has its own display ID and approval rules']].forEach(function (item) {
    var row = el('div', 'wl-check');
    row.appendChild(iconEl('check', 'wl-ck'));
    row.appendChild(el('span', null, item[0]));
    list.appendChild(row);
  });
  box.appendChild(list);

  var idsBtn = el('button', 'btn primary walk-cta', ' Open my IDs');
  idsBtn.addEventListener('click', myIdsModal);
  box.appendChild(idsBtn);
  var scanBtn2 = el('button', 'btn ghost walk-cta2', ' Scan or verify');
  scanBtn2.addEventListener('click', function () {
    $('modal').classList.add('hidden');
    switchTab('patrol');
  });
  box.appendChild(scanBtn2);
  showModal('IDs & verification', box);
}

function myIdsModal() {
  var u = currentUser();
  var box = el('div');
  var mine = state.groups.filter(function (g) { return g.members.indexOf(u.email) >= 0; });
  if (!mine.length) box.appendChild(el('div', 'empty', 'You are not in any group yet.'));
  mine.forEach(function (g) {
    var row = el('div', 'icon-card');
    var r = el('div', 'grp-row');
    r.appendChild(iconEl(g.kind === 'circle' ? 'users' : g.kind === 'committee' ? 'shield' : 'id', 'hl-ico k-dark'));
    var tt = el('div', 'grp-tt');
    tt.appendChild(el('div', 'grp-name', g.name));
    tt.appendChild(el('div', 'ic-s', groupDisplayId(g) + ' \u00b7 code ' + g.code));
    r.appendChild(tt);
    row.appendChild(r);
    var sq = el('button', 'btn primary small2', 'Show QR');
    sq.addEventListener('click', function () {
      showQrModal(g.name + ' \u2014 member ID', 'EGROUP:' + g.code, groupDisplayId(g), 'Show this at the gate or to verify in person');
    });
    row.appendChild(sq);
    box.appendChild(row);
  });
  showModal('My IDs', box);
}

function verifyByCodeModal() {
  var box = el('div');
  box.appendChild(el('p', 'form-hint', 'Ask them for their group code (e.g. GV-EST1) and enter it here.'));
  var inp = document.createElement('input');
  inp.type = 'text';
  inp.placeholder = 'e.g. GV-EST1';
  box.appendChild(inp);
  var go = el('button', 'btn primary', 'Verify');
  go.addEventListener('click', function () {
    var c = inp.value.trim().toUpperCase();
    if (!c) { toast('Enter a code', true); return; }
    var g = null;
    state.groups.forEach(function (x) { if (x.code.toUpperCase() === c) g = x; });
    if (!g) { toast(' No group with that code', true); return; }
    var u = currentUser();
    var isMember = g.members.indexOf(u.email) >= 0;
    $('modal').classList.add('hidden');
    toast(' Verified \u2014 ' + g.name + (isMember ? ' (member)' : ' (guest)'));
  });
  box.appendChild(go);
  showModal('Verify someone', box);
}

/* ================= boot ================= */
var APP_VERSION_CODE = 22;
function checkForcedUpdate() {
  try {
    fetch('https://raw.githubusercontent.com/michaelgregoryibizugbe/estate-guard/main/MIN_VERSION.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || typeof j.minVersionCode !== 'number') return;
        if (APP_VERSION_CODE >= j.minVersionCode) return;
        var ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0b1220;color:#f4f4f5;' +
          'display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center';
        var h = document.createElement('h2');
        h.textContent = 'Update required';
        var p = document.createElement('p');
        p.style.cssText = 'max-width:320px;line-height:1.5;opacity:.8';
        p.textContent = j.message || 'This app version is no longer supported. Install the latest APK from the estate repository to continue.';
        ov.appendChild(h); ov.appendChild(p);
        document.body.appendChild(ov);
      })
      .catch(function () {});
  } catch (e) {}
}
setTimeout(checkForcedUpdate, 2500);

function recordError(message, source, line) {
  if (!state) return;
  if (!Array.isArray(state.errors)) state.errors = [];
  state.errors.push({ id: uid(), msg: String(message || 'unknown').slice(0, 300),
    src: String(source || '').slice(-80), line: line || 0, ts: Date.now() });
  if (state.errors.length > 50) state.errors = state.errors.slice(-50);
  save();
}
var lastErrMsg = '', lastErrAt = 0;
function reportRuntimeError(message, source, line) {
  var m = String(message || 'unknown');
  var now = Date.now();
  if (m === lastErrMsg && now - lastErrAt < 3000) return;
  lastErrMsg = m;
  lastErrAt = now;
  try { recordError(m, source, line); } catch (err) {}
  toast('Error: ' + m, true);
}
window.addEventListener('error', function (e) {
  reportRuntimeError(e.message, e.filename, e.lineno);
});
window.addEventListener('unhandledrejection', function (e) {
  var reason = e.reason;
  reportRuntimeError(reason && reason.message ? reason.message : reason, 'promise', 0);
});
loadState();
applyTheme();
if (state.session) {
  enterApp();
} else {
  showAuthView('authViewLogin');
}
})();
