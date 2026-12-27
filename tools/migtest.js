'use strict';
const fs = require('fs');
const src = fs.readFileSync(require('path').resolve(__dirname, '..', 'assets', 'www', 'app.js'), 'utf8');

function fakeEl(tag) {
  const e = {
    tagName: (tag || 'div').toUpperCase(), children: [], style: {}, dataset: {}, _cls: new Set(),
    classList: { add(...c){c.forEach(x=>e._cls.add(x));}, remove(...c){c.forEach(x=>e._cls.delete(x));}, toggle(){}, contains(c){return e._cls.has(c);} },
    appendChild(c){ e.children.push(c); e.firstChild=e.children[0]; e.lastChild=c; return c; },
    insertBefore(c){ e.children.unshift(c); e.firstChild=e.children[0]; return c; },
    removeChild(c){ e.children = e.children.filter(x=>x!==c); return c; },
    remove(){}, addEventListener(){}, removeEventListener(){},
    setAttribute(k,v){ e['_a_'+k]=v; }, getAttribute(k){ return e['_a_'+k]||null; },
    querySelector(){ return null; }, querySelectorAll(){ return []; },
    focus(){}, blur(){}, click(){}, select(){}, scrollIntoView(){}, closest(){ return null; }, contains(){ return false; },
    getBoundingClientRect(){ return {top:0,left:0,right:0,bottom:0,width:0,height:0}; },
    files: [], value: '', textContent: '', innerHTML: '', src: '', disabled: false,
    firstChild: null, lastChild: null
  };
  return e;
}
const registry = {};
global.document = {
  createElement: t => fakeEl(t),
  createTextNode: t => ({ nodeType: 3, textContent: t }),
  getElementById(id){ if(!registry[id]) registry[id]=fakeEl('div'); return registry[id]; },
  querySelector: () => fakeEl('div'), querySelectorAll: () => [],
  body: fakeEl('body'), documentElement: fakeEl('html'), head: fakeEl('head'), addEventListener(){}
};
const store = new Map();
global.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k,v) => store.set(k,String(v)),
  removeItem: k => store.delete(k), clear: () => store.clear()
};
global.indexedDB = { open(){ return { addEventListener(){}, set onsuccess(f){}, set onerror(f){}, set onupgradeneeded(f){} }; } };
Object.defineProperty(global, 'navigator', { configurable: true, value: {
  geolocation: { watchPosition(ok){ ok({coords:{latitude:6.4541,longitude:3.3947,accuracy:10},timestamp:Date.now()}); return 1; }, clearWatch(){}, getCurrentPosition(ok){ ok({coords:{latitude:6.4541,longitude:3.3947,accuracy:10},timestamp:Date.now()}); } },
  mediaDevices: { getUserMedia: () => Promise.reject(new Error('no cam')) },
  vibrate(){}, clipboard: {}, userAgent: 'migtest'
} });
const chain = new Proxy(function(){}, { get(t,p){ if(p==='then') return undefined; return chain; }, apply(){ return chain; } });
global.L = new Proxy({}, { get: () => (...a) => chain });
global.window = global;
global.alert=()=>{}; global.confirm=()=>true; global.prompt=()=>null;
global.Notification={permission:'denied',requestPermission:()=>Promise.resolve('denied')};
global.URL={createObjectURL:()=>'blob:x',revokeObjectURL(){}};
global.Blob = class {};
global.FileReader = class { readAsDataURL(){ if(this.onload) this.onload({target:{result:'data:x'}}); } };
global.Audio = class {}; global.MediaRecorder = class {};
global.window.addEventListener = function(ev, fn){ if(ev==='error') global.__errHandler = fn; };

// realistic v3 state: what a user of the previous APK (v1.2-demo) has stored
const v3 = {
  version: 3,
  users: [
    { id:'u-admin', name:'Admin', email:'admin@estate.demo', role:'admin', bioEnabled:true, active:true },
    { id:'u-james', name:'James Lim', email:'james@estate.demo', role:'guard', bioEnabled:true, active:true },
    { id:'u-priya', name:'Priya Nair', email:'priya@haven.ng', role:'resident', bioEnabled:false, active:true }
  ],
  session: null,
  checkpoints: [{ id:'cp-1', name:'Gate A', lat:6.4541, lng:3.3947, active:true }],
  scans: [{ id:'s-1', cp:'cp-1', by:'james@estate.demo', ts: Date.now()-3600000, lat:6.4541, lng:3.3947 }],
  alarms: [], messages: [],
  groups: [{ id:'g-estate', name:'Greenview Estate', kind:'estate', code:'GV-EST1', members:['priya@haven.ng','james@estate.demo'] }],
  reports: [{ id:'r-1', by:'priya@estate.demo', byName:'Priya', cat:'Noise', text:'loud party', lat:6.45, lng:3.39, ts:Date.now(), up:[], down:[], dist:'50m', photoId:null }],
  liveShares: [], checkins: [], checkinBlocks: [],
  sosContacts: { 'priya@haven.ng': ['james@estate.demo'] },
  areaAlerts: [], alertsSeen: {}, dutyStatus: {}, dutyLog: [], mapNews: [],
  cloudSyncedAt: null, registeredBio: [],
  demoSeeded: true
};
global.localStorage.setItem('eg_state_v1', JSON.stringify(v3));

const expose = src.replace('})();',
  'window.__mig = { getState: function(){ return state; }, version: function(){ return state.version; }, streak: function(){ return state.streak; }, ambassador: function(){ return state.ambassador; }, backup: function(){ return localStorage.getItem("eg_state_v1.backup.3") !== null ? ["eg_state_v1.backup.3"] : []; } };})();');
new Function(expose)();
const t = global.window.__mig;
const errs = [];
if (t.version() !== 15) errs.push('version is ' + t.version() + ', expected 15');
var mn = t.getState().mapNews;
if (mn.length && (mn[0].lat === undefined || mn[0].lat === null)) errs.push('mapNews not geolocated');
if (mn.some(function (n) { return String(n.title).indexOf('Greenview') >= 0; })) errs.push('mapNews copy not Lekki-ized');
var cps = t.getState().checkpoints;
if (cps.some(function (c) { return Math.abs(c.lat - 1.3343) < 0.05; })) errs.push('checkpoints not re-centred to Lekki');
if (!Array.isArray(t.getState().rules)) errs.push('rules not array');
if (t.getState().prefs.tapMapReport !== true) errs.push('prefs.tapMapReport not defaulted');
if (t.getState().prefs.autoSosNear !== false) errs.push('prefs.autoSosNear not defaulted');
if (!t.getState().rtAlerts || typeof t.getState().rtAlerts !== 'object') errs.push('rtAlerts not defaulted');
const st = t.streak();
if (!st || typeof st !== 'object' || st.count !== 0 || st.lastDay !== null) errs.push('streak not defaulted: ' + JSON.stringify(st));
if (t.ambassador() !== false) errs.push('ambassador not defaulted');
if (!Array.isArray(t.getState().drafts)) errs.push('drafts not defaulted');
if (!Array.isArray(t.getState().followTags)) errs.push('followTags not defaulted');
const bks = t.backup();
if (!bks.some(k => k.indexOf('backup.3') >= 0)) errs.push('no v3 backup created: ' + bks.join(','));
const s = t.getState();
['users','groups','reports','scans','messages','sosContacts','liveShares','checkins','areaAlerts','mapNews'].forEach(k => { if (!s[k]) errs.push('missing array ' + k); });
if (s.reports.length !== 1) errs.push('reports lost in migration');
if (s.users.length !== 3) errs.push('users lost in migration');
if (!Array.isArray(s.tombstones)) errs.push('tombstones not defaulted');
if (!Array.isArray(s.auditLog)) errs.push('auditLog not defaulted');
if (s.guardCode === undefined) errs.push('guardCode not defaulted');
if (!Array.isArray(s.errors)) errs.push('errors not defaulted');
if (!s.cloudFingerprints || typeof s.cloudFingerprints !== 'object' || Array.isArray(s.cloudFingerprints)) errs.push('cloudFingerprints not defaulted');
var eg = s.groups.filter(function (g) { return g.kind === 'estate' && g.members.indexOf('priya@haven.ng') >= 0; })[0];
if (!eg) errs.push('estate group lost or real member removed');
if (errs.length) { console.log('MIGRATION FAIL:\n' + errs.join('\n')); process.exit(1); }
console.log('MIGRATION_OK: v3 -> v15, backup kept, mixed real data preserved, demo content no longer seeded');
process.exit(0);
