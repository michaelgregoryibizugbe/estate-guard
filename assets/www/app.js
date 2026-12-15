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
function esc(s) { return String(s == null ? '' : s); }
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

function toast(msg, isErr) {
  var t = $('toast');
  t.textContent = msg;
  t.className = isErr ? 'toast err' : 'toast';
  clearTimeout(toast._h);
  toast._h = setTimeout(function () { t.className = 'toast hidden'; }, 2600);
}
function showModal(title, bodyEl) {
  $('modalTitle').textContent = title;
  var b = $('modalBody');
  b.innerHTML = '';
  b.appendChild(bodyEl);
  $('modal').classList.remove('hidden');
}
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
var ESTATE = { lat: 1.33430, lng: 103.88750, name: 'Greenview Estate' };

var DEFAULT_CHECKPOINTS = [
  { id: 'ESTATE-CP1', name: 'Main Gate',       lat: 1.33510, lng: 103.88690 },
  { id: 'ESTATE-CP2', name: 'Guard House',     lat: 1.33460, lng: 103.88740 },
  { id: 'ESTATE-CP3', name: 'Block A Lift Lobby', lat: 1.33400, lng: 103.88810 },
  { id: 'ESTATE-CP4', name: 'Car Park B2',     lat: 1.33370, lng: 103.88700 },
  { id: 'ESTATE-CP5', name: 'Playground',      lat: 1.33390, lng: 103.88860 },
  { id: 'ESTATE-CP6', name: 'Rear Service Gate', lat: 1.33500, lng: 103.88830 }
];

function CPS() { return state.checkpoints; }

function seedState() {
  return {
    users: [
      { id: 'u-admin', name: 'Admin', email: 'admin@estate.demo', role: 'admin', bioEnabled: true, active: true },
      { id: 'u-james', name: 'James Lim', email: 'james@estate.demo', role: 'guard', bioEnabled: true, active: true },
      { id: 'u-priya', name: 'Priya Nair', email: 'priya@estate.demo', role: 'resident', bioEnabled: false, active: true },
      { id: 'u-wei', name: 'Wei Ming', email: 'wei@estate.demo', role: 'resident', bioEnabled: false, active: true }
    ],
    session: null,
    checkpoints: JSON.parse(JSON.stringify(DEFAULT_CHECKPOINTS)),
    scans: [],
    alarms: [],
    messages: [],
    areaAlerts: [],
    alertsSeen: {},
    dutyStatus: {},
    dutyLog: [],
    cloudSyncedAt: null,
    registeredBio: []
  };
}
var state = null;
function loadState() {
  try {
    var raw = localStorage.getItem(STATE_KEY);
    state = raw ? JSON.parse(raw) : null;
  } catch (e) { state = null; }
  if (!state || !state.users) state = seedState();
  ['scans', 'alarms', 'messages', 'users', 'areaAlerts', 'dutyLog'].forEach(function (k) {
    if (!Array.isArray(state[k])) state[k] = [];
  });
  if (!Array.isArray(state.checkpoints) || !state.checkpoints.length) {
    state.checkpoints = JSON.parse(JSON.stringify(DEFAULT_CHECKPOINTS));
  }
  if (!state.dutyStatus || typeof state.dutyStatus !== 'object') state.dutyStatus = {};
  if (!state.alertsSeen || typeof state.alertsSeen !== 'object') state.alertsSeen = {};
}
function save() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (e) {
    toast('Storage full — remove large media', true);
  }
}
function currentUser() { return state.session; }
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
}

$('linkRegister').addEventListener('click', function (e) { e.preventDefault(); showAuthView('authViewRegister'); });
$('linkLogin').addEventListener('click', function (e) { e.preventDefault(); showAuthView('authViewLogin'); });
$('linkLogin2').addEventListener('click', function (e) { e.preventDefault(); showAuthView('authViewLogin'); });
$('linkLogin3').addEventListener('click', function (e) { e.preventDefault(); showAuthView('authViewLogin'); });

var seg = $('regRoleSeg');
seg.addEventListener('click', function (e) {
  var b = e.target.closest('.segbtn');
  if (!b) return;
  var btns = seg.querySelectorAll('.segbtn');
  for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
  b.classList.add('active');
  regRole = b.getAttribute('data-role');
});

$('btnLogin').addEventListener('click', function () {
  var email = $('loginEmail').value.trim();
  if (!email || email.indexOf('@') < 1) { toast('Enter a valid email', true); return; }
  var u = findUser(email);
  if (!u) { toast('No account found. Register first.', true); return; }
  if (u.active === false) { toast('Account disabled — contact admin', true); return; }
  startOtp(u.email);
});

$('btnRegister').addEventListener('click', function () {
  var name = $('regName').value.trim();
  var email = $('regEmail').value.trim();
  if (name.length < 2) { toast('Enter your full name', true); return; }
  if (!email || email.indexOf('@') < 1) { toast('Enter a valid email', true); return; }
  if (findUser(email)) { toast('An account with this email exists', true); return; }
  pendingNew = { id: uid(), name: name, email: email, role: regRole, bioEnabled: false, active: true };
  startOtp(email);
});

$('btnOtpVerify').addEventListener('click', function () {
  var code = $('otpInput').value.trim();
  if (!pendingOtp) { showAuthView('authViewLogin'); return; }
  if (code !== pendingOtp.code) { toast('Wrong code — check the demo code shown', true); return; }
  var u;
  if (pendingNew) {
    state.users.push(pendingNew);
    u = pendingNew;
    pendingNew = null;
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

function startOtp(email) {
  var code = '';
  for (var i = 0; i < 6; i++) code += Math.floor(Math.random() * 10);
  pendingOtp = { email: email, code: code };
  $('otpTarget').textContent = email;
  $('otpDemoCode').textContent = code;
  $('otpInput').value = '';
  $('bioOptIn').checked = false;
  showAuthView('authViewOtp');
}

/* ================= app shell ================= */
var currentTab = 'dash';

function enterApp() {
  $('authScreen').classList.add('hidden');
  $('appScreen').classList.remove('hidden');
  var u = currentUser();
  startGeo();
  switchTab('dash');
  refreshShift();
  refreshDutyChip();
  updateAlertBadge();
  checkAlarms();
  setInterval(refreshShift, 60000);
  setInterval(checkAlarms, 5000);
  setInterval(updateAlertBadge, 15000);
}

function refreshDutyChip() {
  var u = currentUser();
  var chip = $('dutyChip');
  if (!chip) return;
  if (u && u.role === 'guard') {
    chip.classList.remove('hidden');
    if (isOnDuty(u.email)) {
      chip.textContent = '🟢 On duty';
      chip.className = 'duty-chip';
    } else {
      chip.textContent = '⚪ Off duty';
      chip.className = 'duty-chip off';
    }
  } else {
    chip.classList.add('hidden');
  }
}

function updateAlertBadge() {
  var u = currentUser();
  var badge = $('alertBadge');
  if (!badge) return;
  if (!u) { badge.classList.add('hidden'); return; }
  var seen = state.alertsSeen[u.email] || [];
  var unread = state.areaAlerts.filter(function (a) { return seen.indexOf(a.id) < 0; }).length;
  if (unread > 0) {
    badge.textContent = unread > 9 ? '9+' : String(unread);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function refreshShift() {
  var s = shiftOf();
  var chip = $('shiftChip');
  if (s === 'day') { chip.textContent = '☀️ Day shift'; chip.className = 'shift-chip'; }
  else { chip.textContent = '🌙 Night shift'; chip.className = 'shift-chip night'; }
}

var TABS = {
  dash: { view: 'viewDash', title: 'Dashboard' },
  patrol: { view: 'viewPatrol', title: 'Patrol' },
  history: { view: 'viewHistory', title: 'History' },
  chat: { view: 'viewChat', title: 'Community' },
  alerts: { view: 'viewAlerts', title: 'Area Alerts' },
  settings: { view: 'viewSettings', title: 'Settings' }
};

var tabbar = document.querySelector('.tabbar');
tabbar.addEventListener('click', function (e) {
  var b = e.target.closest('.tab');
  if (b) switchTab(b.getAttribute('data-tab'));
});

function switchTab(tab) {
  currentTab = tab;
  var btns = tabbar.querySelectorAll('.tab');
  for (var i = 0; i < btns.length; i++) {
    btns[i].className = btns[i].getAttribute('data-tab') === tab ? 'tab active' : 'tab';
  }
  Object.keys(TABS).forEach(function (t) {
    $(TABS[t].view).className = t === tab ? 'view' : 'view hidden';
  });
  $('hdrTitle').textContent = TABS[tab].title;
  var u = currentUser();
  $('hdrSub').textContent = u ? (u.name + ' · ' + u.role + ' · ' + ESTATE.name) : '';
  if (tab === 'dash') renderDash();
  if (tab === 'patrol') renderPatrol();
  if (tab === 'history') { renderHistory(); scheduleMapFix(); }
  if (tab === 'chat') renderChat();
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

  var alarms = activeAlarms();
  if (alarms.length && (u.role === 'guard' || u.role === 'admin')) {
    var st = el('div', 'section-title', 'Active alerts');
    c.appendChild(st);
    alarms.forEach(function (a) {
      var row = el('div', 'alarm-item');
      row.appendChild(el('div', null, '🚨'));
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
    var sosCard = el('div', 'card');
    var sosWrap = el('div', 'sos-wrap');
    var sos = el('button', 'sos-btn', 'SOS');
    var holding = null;
    sos.addEventListener('touchstart', function (e) { e.preventDefault(); hold(); });
    sos.addEventListener('touchend', function () { release(); });
    sos.addEventListener('mousedown', function () { hold(); });
    sos.addEventListener('mouseup', function () { release(); });
    function hold() {
      if (holding) return;
      sos._orig = sos.textContent;
      sos.textContent = 'Hold…';
      holding = setTimeout(function () {
        holding = null;
        sos.textContent = sos._orig;
        triggerAlarm();
      }, 2000);
    }
    function release() {
      if (holding) { clearTimeout(holding); holding = null; sos.textContent = sos._orig; }
    }
    sosWrap.appendChild(sos);
    sosWrap.appendChild(el('div', 'sos-hint', 'Press and hold for 2 seconds'));
    sosCard.appendChild(sosWrap);
    c.appendChild(sosCard);

    var stat = el('div', 'card');
    stat.appendChild(el('h3', null, 'Estate status'));
    var g = el('div', 'stat-grid');
    var scans = todayScansFor(null);
    var last = scans.length ? scans[scans.length - 1].ts : null;
    g.appendChild(statBox(String(scans.length), 'Checkpoints scanned today'));
    g.appendChild(statBox(last ? fmtTime(last) : '—', 'Last patrol activity'));
    stat.appendChild(g);
    stat.appendChild(el('p', 'muted small', 'In an emergency, guards are alerted instantly and can see your location.'));
    c.appendChild(stat);
  } else {
    var mine = todayScansFor(u.role === 'guard' ? u.email : null);
    var card = el('div', 'card');
    card.appendChild(el('h3', null, 'Today\u2019s patrol'));
    var g2 = el('div', 'stat-grid');
    g2.appendChild(statBox(String(mine.length), 'My snaps today'));
    g2.appendChild(statBox(String(todayScansFor(null).length), 'Estate total today'));
    var done = mine.filter(function (s) { return s.shift === shiftOf(); }).length;
    g2.appendChild(statBox(done + '/6', 'Route coverage'));
    g2.appendChild(statBox(String(alarms.length), 'Open alerts'));
    card.appendChild(g2);
    var go = el('button', 'btn primary', '📷 Open patrol scanner');
    go.addEventListener('click', function () { switchTab('patrol'); });
    card.appendChild(go);
    c.appendChild(card);

    if (u.role === 'guard') {
      var duty = el('div', 'card');
      duty.appendChild(el('h3', null, 'Duty status'));
      var on = isOnDuty(u.email);
      var kv = el('div', 'kv');
      kv.appendChild(el('span', 'k', 'Currently'));
      kv.appendChild(el('span', null, on ? '🟢 On duty' : '⚪ Off duty'));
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
      var mCard = el('div', 'card');
      mCard.appendChild(el('h3', null, '⚠️ Not yet checked in today'));
        missed.forEach(function (cp) {
          var row = el('div', 'missed-item');
          row.appendChild(el('span', null, '🔴'));
          row.appendChild(el('span', null, cp.name + ' · ' + cp.id));
          mCard.appendChild(row);
        });
        c.appendChild(mCard);
      }
    }
  }

  var feed = el('div', 'card');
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
      m.appendChild(el('div', 'l1', (s.shift === 'night' ? '🌙 ' : '☀️ ') + s.cpName));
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
  save();
  siren();
  if (navigator.vibrate) { try { navigator.vibrate([400, 200, 400, 200, 600]); } catch (e) {} }
  checkAlarms();
  toast('🚨 Alarm sent to all guards');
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
    $('alarmBannerText').textContent = ' ' + a[a.length - 1].byName + ' needs help! · ' + a[a.length - 1].loc;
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

function doScan(cp, videoEl) {
  getFix(function (fix) {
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
  row.appendChild(el('div', 'hist-badge', s.shift === 'night' ? '🌙' : '☀️'));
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
  if (v === 'map') {
    ensureMap();
    scheduleMapFix();
    drawMapMarkers();
  }
});

function ensureMap() {
  if (leafletMap || !window.L) return;
  leafletMap = L.map('map', { center: [ESTATE.lat, ESTATE.lng], zoom: 17 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '© OpenStreetMap'
  }).addTo(leafletMap);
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
        row.appendChild(el('div', 'hist-badge', s.shift === 'night' ? '🌙' : '☀️'));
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
  var layerCps = CPS().filter(function (cp) { return cp.active !== false; });
  layerCps.forEach(function (cp) {
    L.circleMarker([cp.lat, cp.lng], {
      radius: 6, color: '#64748b', fillColor: '#94a3b8', fillOpacity: 0.9, weight: 2
    }).bindTooltip(cp.name).addTo(mapLayer);
  });
  var scans = filteredScans();
  var line = [];
  scans.slice().sort(function (a, b) { return a.ts - b.ts; }).forEach(function (s) {
    line.push([s.lat, s.lng]);
    L.circleMarker([s.lat, s.lng], {
      radius: 7, color: s.shift === 'night' ? '#a78bfa' : '#fbbf24',
      fillColor: s.shift === 'night' ? '#7c3aed' : '#f59e0b', fillOpacity: 0.95, weight: 2
    }).bindPopup('<b>' + esc(s.cpName) + '</b><br>' + esc(s.guardName) + '<br>' + fmtDT(s.ts)).addTo(mapLayer);
  });
  if (line.length > 1) {
    L.polyline(line, { color: '#3b82f6', weight: 3, opacity: 0.6, dashArray: '6 6' }).addTo(mapLayer);
  }
  mapLayer.addTo(leafletMap);
  if (line.length) {
    leafletMap.fitBounds(line, { padding: [30, 30], maxZoom: 18 });
  } else {
    leafletMap.setView([ESTATE.lat, ESTATE.lng], 17);
  }
}

/* ================= chat ================= */
function renderChat() {
  var list = $('chatList');
  list.innerHTML = '';
  var msgs = state.messages.slice().sort(function (a, b) { return a.ts - b.ts; });
  if (!msgs.length) {
    list.appendChild(el('div', 'empty', 'No messages yet. Say hello to the community! 👋'));
  }
  var u = currentUser();
  msgs.forEach(function (m) {
    var div = el('div', 'msg' + (m.author === u.email ? ' mine' : ''));
    if (m.author !== u.email) div.appendChild(el('div', 'author', m.authorName + ' · ' + m.role));
    if (m.kind === 'text') {
      div.appendChild(document.createTextNode(m.text));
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
      var a = el('a', 'filelink', '📎 ' + (m.fileName || 'file'));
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
function pushMessage(kind, payload) {
  var u = currentUser();
  var m = {
    id: uid(), ts: Date.now(), author: u.email, authorName: u.name, role: u.role, kind: kind
  };
  if (kind === 'text') m.text = payload.text;
  else {
    m.mediaId = payload.mediaId;
    m.mediaMime = payload.mediaMime;
    m.fileName = payload.fileName;
  }
  state.messages.push(m);
  if (state.messages.length > 300) state.messages = state.messages.slice(-300);
  save();
  renderChat();
}

$('btnSend').addEventListener('click', sendChat);
$('chatInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') sendChat();
});
function sendChat() {
  var t = $('chatInput').value.trim();
  if (!t) return;
  $('chatInput').value = '';
  pushMessage('text', { text: t });
}

$('btnAttach').addEventListener('click', function () { $('fileInput').click(); });
$('fileInput').addEventListener('change', function () {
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
      pushMessage(kind, { mediaId: id, mediaMime: f.type, fileName: f.name });
      toast('Attached ' + f.name);
    });
  }).catch(function () { toast('Could not attach file', true); });
});

/* voice + video recording */
var mediaRec = null;
var recKind = null;
var recStream = null;

$('btnRecAudio').addEventListener('click', function () { toggleRec('audio'); });
$('btnRecVideo').addEventListener('click', function () { toggleRec('video'); });

function toggleRec(kind) {
  if (mediaRec && recKind) { stopRec(); return; }
  var btn = kind === 'audio' ? $('btnRecAudio') : $('btnRecVideo');
  var constraints = kind === 'audio'
    ? { audio: true }
    : { audio: true, video: { width: 640, height: 480, facingMode: 'environment' } };
  navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
    recStream = stream;
    recKind = kind;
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
        pushMessage(kind, { mediaId: id, mediaMime: blob.type, fileName: (kind === 'audio' ? 'voice' : 'video') + '-note.webm' });
        toast((kind === 'audio' ? '🎤 Voice' : '🎥 Video') + ' note sent');
      }).catch(function () { toast('Could not save recording', true); });
    };
    mediaRec.start();
    btn.classList.add('recording');
    var st = $('recStatus');
    st.textContent = kind === 'audio' ? '🎤 Recording voice… tap 🎤 again to stop' : '🎥 Recording video… tap 🎥 again to stop';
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
  $('btnRecAudio').classList.remove('recording');
  $('btnRecVideo').classList.remove('recording');
  $('recStatus').classList.add('hidden');
  if (k) toast('Processing recording…');
}

/* ================= settings ================= */
function renderSettings() {
  var u = currentUser();
  var pb = $('profileBox');
  pb.innerHTML = '';
  var pr = el('div', 'profile-row');
  var av = el('div', 'avatar', (u.name || '?').charAt(0).toUpperCase());
  pr.appendChild(av);
  var nm = el('div', null);
  nm.appendChild(el('div', null, u.name));
  nm.appendChild(el('div', 'small muted', u.email));
  pr.appendChild(nm);
  pb.appendChild(pr);
  [['Role', u.role], ['2FA', 'Email OTP' + (u.bioEnabled ? ' + biometric' : '')], ['Status', u.active === false ? 'Disabled' : 'Active']].forEach(function (kv) {
    var r = el('div', 'kv');
    r.appendChild(el('span', 'k', kv[0]));
    r.appendChild(el('span', null, kv[1]));
    pb.appendChild(r);
  });
  var lbl = el('label', 'lbl', 'Demo: switch role');
  pb.appendChild(lbl);
  var segEl = el('div', 'seg');
  ['guard', 'resident', 'admin'].forEach(function (r) {
    var b = el('button', 'segbtn' + (u.role === r ? ' active' : null), r);
    b.addEventListener('click', function () {
      u.role = r;
      save();
      renderSettings();
      switchTab(currentTab);
      toast('Now viewing as ' + r);
    });
    segEl.appendChild(b);
  });
  pb.appendChild(segEl);

  if (u.role === 'guard') {
    var idBtn = el('button', 'btn ghost', '🪪 My duty ID QR');
    idBtn.addEventListener('click', function () {
      showQrModal(u.name + ' — ID card', 'ESTATE-ID:' + u.email, u.name, 'Personal duty & identity QR');
    });
    pb.appendChild(idBtn);
  }

  var out = el('button', 'btn ghost', '🚪 Sign out');
  out.addEventListener('click', function () {
    stopScan();
    state.session = null;
    save();
    location.reload();
  });
  pb.appendChild(out);

  $('syncInfo').textContent = state.cloudSyncedAt
    ? 'Last sync: ' + fmtDT(state.cloudSyncedAt) + ' · ' + state.scans.length + ' location records stored'
    : 'Not synced yet · ' + state.scans.length + ' location records stored locally';

  var ub = $('userListBox');
  ub.innerHTML = '';
  var u2 = currentUser();
  if (u2.role === 'admin') {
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

$('btnSync').addEventListener('click', function () {
  state.cloudSyncedAt = Date.now();
  save();
  renderSettings();
  toast('☁️ Location logs synced (demo)');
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
  var cp = el('button', 'btn ghost', '📋 Copy to clipboard');
  cp.addEventListener('click', function () {
    ta.select();
    try { document.execCommand('copy'); toast('Copied'); } catch (e) { toast('Select and copy manually', true); }
  });
  box.appendChild(cp);
  showModal('Export data (JSON)', box);
});

$('btnSeed').addEventListener('click', function () {
  loadDemoActivity();
  save();
  switchTab(currentTab);
  toast('🌱 Demo activity loaded');
});

$('btnReset').addEventListener('click', function () {
  var box = el('div');
  box.appendChild(el('p', null, 'This erases all demo data on this device and restores the starter accounts. Continue?'));
  var b = el('button', 'btn danger', 'Yes, reset everything');
  b.addEventListener('click', function () {
    try { localStorage.removeItem(STATE_KEY); } catch (e) {}
    idbClear().catch(function () {}).then(function () { location.reload(); });
  });
  box.appendChild(b);
  showModal('Reset app', box);
});

/* ================= demo activity seeder ================= */
function loadDemoActivity() {
  var now = Date.now();
  var guards = ['james@estate.demo'];
  var gNames = { 'james@estate.demo': 'James Lim' };
  var dayTs = function (hoursAgo) { return now - hoursAgo * 3600 * 1000; };
  for (var d = 3; d >= 1; d--) {
    for (var i = 0; i < CPS().length; i++) {
      var cp = CPS()[i];
      var ts = dayTs(d * 24 - (i * 1.2) - 6);
      state.scans.push({
        id: uid(), cpId: cp.id, cpName: cp.name,
        guardEmail: guards[0], guardName: gNames[guards[0]],
        lat: cp.lat + (Math.random() - 0.5) * 0.0002,
        lng: cp.lng + (Math.random() - 0.5) * 0.0002,
        acc: 8, approx: false, ts: ts, shift: shiftOf(ts), photoId: null
      });
    }
  }
  var mk = function (author, email, role, text, hoursAgo) {
    state.messages.push({ id: uid(), author: email, authorName: author, role: role, kind: 'text', text: text, ts: dayTs(hoursAgo) });
  };
  mk('Priya Nair', 'priya@estate.demo', 'resident', 'Hi all — noticed the carpark B2 light is flickering again. Anyone else?', 26);
  mk('Wei Ming', 'wei@estate.demo', 'resident', 'Yes, reported it last week. @guards can this be escalated?', 25);
  mk('James Lim', 'james@estate.demo', 'guard', 'Noted Priya — logged with management, contractor coming Friday morning.', 24);
  mk('Admin', 'admin@estate.demo', 'admin', 'Reminder: town hall this Saturday 10am at the function room. 🏘️', 8);
  if (!state.alarms.length) {
    state.alarms.push({
      id: uid(), by: 'wei@estate.demo', byName: 'Wei Ming', ts: dayTs(30),
      loc: '1.33390, 103.88860', lat: 1.33390, lng: 103.88860,
      ack: true, ackBy: 'James Lim', ackTs: dayTs(29.9)
    });
  }
  state.areaAlerts.push(
    { id: uid(), ts: dayTs(20), title: 'Police advisory: rise in carpark thefts nearby', body: 'Neighbourhood police report break-ins at carparks along Greenview Ave over the past week. Lock up and report suspicious activity to the guard house.', sev: 'warning', by: 'admin@estate.demo', byName: 'Admin' },
    { id: uid(), ts: dayTs(9), title: 'Roadworks on Greenview Ave (next 3 days)', body: 'LTA roadworks between Blk 12 and Blk 18, 9am–5pm. Expect slight delays at the main gate.', sev: 'info', by: 'admin@estate.demo', byName: 'Admin' },
    { id: uid(), ts: dayTs(2), title: 'Suspicious person spotted near playground (11pm)', body: 'Resident tip: man loitering near the playground around 11pm last night. Night shift guards to pay extra attention to CP5 zone.', sev: 'critical', by: 'admin@estate.demo', byName: 'Admin' }
  );
  state.dutyStatus['james@estate.demo'] = true;
  state.dutyLog.push({ email: 'james@estate.demo', name: 'James Lim', action: 'on', ts: dayTs(6), loc: '1.33460, 103.88740' });
}

/* ================= duty / ID cards ================= */
function toggleDuty(email) {
  var u = currentUser();
  if (u.email !== email) return;
  var on = !isOnDuty(email);
  state.dutyStatus[email] = on;
  state.dutyLog.push({ email: email, name: u.name, action: on ? 'on' : 'off', ts: Date.now(), loc: lastFix ? lastFix.lat.toFixed(5) + ', ' + lastFix.lng.toFixed(5) : null });
  if (state.dutyLog.length > 400) state.dutyLog = state.dutyLog.slice(-400);
  save();
  refreshDutyChip();
  if (currentTab === 'dash') renderDash();
  toast(on ? '🟢 On duty — shift clocked in' : '⚪ Off duty — shift clocked out');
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
  kv.appendChild(el('span', null, on ? '🟢 On duty' : '⚪ Off duty'));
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
  info: { label: 'ℹ️ Info', cls: 'chip info' },
  warning: { label: '⚠️ Warning', cls: 'chip warn' },
  critical: { label: '🚨 Critical', cls: 'chip dang' }
};

function renderAlerts() {
  var u = currentUser();
  var cw = $('alertComposeWrap');
  cw.innerHTML = '';
  if (u.role === 'admin') {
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
    var post = el('button', 'btn primary', '📢 Post to estate');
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
      toast('📢 Area update posted');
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

/* ================= admin: checkpoint QRs + guard IDs ================= */
function renderAdminQr() {
  var u = currentUser();
  var box = $('adminQrBox');
  box.innerHTML = '';
  if (u.role !== 'admin') return;

  var cpCard = el('div', 'card');
  cpCard.appendChild(el('h3', null, '📍 Checkpoint QR codes'));
  cpCard.appendChild(el('p', 'muted small', 'Generate a QR for each patrol point. Guards scan it to check in — geotagged and timestamped.'));

  CPS().forEach(function (cp) {
    var row = el('div', 'user-row');
    var l = el('span', null, (cp.active === false ? '⛔ ' : '') + cp.name + ' · ' + cp.id);
    row.appendChild(l);
    var right = el('span', null);
    var qb = el('button', 'btn small ghost2', 'QR');
    qb.addEventListener('click', function () {
      showQrModal(cp.name, cp.id, cp.name, 'Place this QR at the physical location');
    });
    right.appendChild(qb);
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

  var nameIn = document.createElement('input');
  nameIn.type = 'text';
  nameIn.id = 'newCpName';
  nameIn.placeholder = 'New checkpoint name — e.g. "Clubhouse"';
  nameIn.style.marginTop = '10px';
  cpCard.appendChild(nameIn);
  var add = el('button', 'btn ghost', '➕ Create checkpoint & QR');
  add.addEventListener('click', function () {
    var nm = nameIn.value.trim();
    if (nm.length < 2) { toast('Enter a checkpoint name', true); return; }
    var cp = { id: nextCpId(), name: nm, lat: lastFix ? lastFix.lat : ESTATE.lat, lng: lastFix ? lastFix.lng : ESTATE.lng, active: true };
    state.checkpoints.push(cp);
    save();
    renderAdminQr();
    showQrModal('Checkpoint created', cp.id, cp.name, 'Scan payload: ' + cp.id);
  });
  cpCard.appendChild(add);
  box.appendChild(cpCard);

  var idCard = el('div', 'card');
  idCard.appendChild(el('h3', null, '🪪 Guard ID cards'));
  idCard.appendChild(el('p', 'muted small', 'Each guard gets a personal ID QR. They scan it to clock on/off duty; any guard or admin can scan a card to verify identity.'));
  state.users.forEach(function (x) {
    if (x.role !== 'guard') return;
    var row = el('div', 'idcard');
    row.appendChild(el('div', 'avatar', (x.name || '?').charAt(0).toUpperCase()));
    var m = el('div', 'scan-meta');
    m.appendChild(el('div', 'l1', x.name));
    m.appendChild(el('div', 'l2', x.email + ' · ' + (isOnDuty(x.email) ? '🟢 on duty' : '⚪ off duty')));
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

/* ================= boot ================= */
loadState();
window.addEventListener('error', function (e) {
  toast('Error: ' + (e.message || 'unknown'), true);
});
if (state.session) {
  enterApp();
} else {
  showAuthView('authViewLogin');
}
})();
