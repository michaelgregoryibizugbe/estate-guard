'use strict';
/*
 * EstateGuard screen gallery renderer.
 * Serves assets/www locally (app.js patched in-flight to expose a debug hook,
 * repo file untouched), seeds demo data, drives the UI and captures screens.
 *
 * Requires playwright + Chromium. Env: PLAYWRIGHT_BROWSERS_PATH, and system
 * libs via LD_LIBRARY_PATH / FONTCONFIG_FILE when running without root.
 *   NODE_PATH=<dir-with-playwright> node render-gallery.js
 * Output: gallery-output/shots/*.png + gallery-output/screen-gallery.pdf
 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const WWW = path.join(ROOT, 'assets', 'www');
const OUT = process.env.GALLERY_OUT || path.join(ROOT, 'gallery-output');
const SHOTS = path.join(OUT, 'shots');

const HOOK = `
window.__eg = {
  get state() { return state; },
  save: save, switchTab: switchTab, enterApp: enterApp,
  showAuthView: showAuthView, defaultGroups: defaultGroups,
  pushMessage: pushMessage, nextCpId: nextCpId, shiftOf: shiftOf,
  triggerAlarm: triggerAlarm, renderChat: renderChat, openGroup: openGroup, uid: uid
};`;

function patchedAppJs() {
  const src = fs.readFileSync(path.join(WWW, 'app.js'), 'utf8');
  const idx = src.lastIndexOf('\nloadState();');
  if (idx < 0) throw new Error('bootstrap anchor not found');
  return src.slice(0, idx) + '\n' + HOOK + src.slice(idx);
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' };

function serve(appJs) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(WWW, p));
    if (!file.startsWith(WWW) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); res.end(); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    if (p === '/app.js') res.end(appJs);
    else fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

const SEED = () => {
  const eg = window.__eg;
  const s = eg.state;
  const now = Date.now(), H = 3600000, M = 60000;
  s.users = [
    { id: 'u-admin', name: 'Adaeze Obi', email: 'admin@estate.demo', role: 'admin', bioEnabled: false, active: true, tags: [] },
    { id: 'u-sam', name: 'Sam Okafor', email: 'sam@estate.demo', role: 'guard', bioEnabled: true, active: true, tags: [] },
    { id: 'u-raj', name: 'Raj Nair', email: 'raj@estate.demo', role: 'resident', bioEnabled: false, active: true, tags: [] },
    { id: 'u-sara', name: 'Sara Osei', email: 'sara@estate.demo', role: 'resident', bioEnabled: false, active: true, tags: [] },
    { id: 'u-priya', name: 'Priya Nair', email: 'priya@estate.demo', role: 'resident', bioEnabled: false, active: true, tags: [] }
  ];
  s.rootAdmins = ['admin@estate.demo'];
  s.groups = eg.defaultGroups();
  s.guardCode = 'HH-GUARD-26';
  s.disclosureSeen = true;
  s.checkpoints = [
    { id: 'cp-001', name: 'Main Gate', lat: 6.44590, lng: 3.54700, active: true },
    { id: 'cp-002', name: 'Clubhouse', lat: 6.44612, lng: 3.54498, active: true },
    { id: 'cp-003', name: 'Swimming Pool', lat: 6.44571, lng: 3.54742, active: true },
    { id: 'cp-004', name: 'Tennis Court', lat: 6.44625, lng: 3.54555, active: true }
  ];
  s.scans = [];
  s.checkpoints.forEach((cp, i) => {
    for (let d = 2; d >= 0; d--) {
      const ts = now - d * 24 * H - (i + 1) * 41 * M;
      s.scans.push({ id: eg.uid(), cpId: cp.id, cpName: cp.name,
        guardEmail: 'sam@estate.demo', guardName: 'Sam Okafor',
        lat: cp.lat, lng: cp.lng, acc: 12, approx: false, ts, shift: eg.shiftOf(ts), photoId: null });
    }
  });
  s.alarms = [
    { id: eg.uid(), by: 'raj@estate.demo', byName: 'Raj Nair', ts: now - 42 * M,
      loc: '6.44590, 3.54700', lat: 6.44590, lng: 3.54700, ack: false },
    { id: eg.uid(), by: 'sara@estate.demo', byName: 'Sara Osei', ts: now - 26 * H,
      loc: '6.44612, 3.54498', lat: 6.44612, lng: 3.54498, ack: true }
  ];
  s.reports = [
    { id: eg.uid(), by: 'raj@estate.demo', byName: 'Raj Nair', cat: 'Suspicious',
      text: 'Unfamiliar vehicle circling the estate since evening.', lat: 6.44590, lng: 3.54700,
      ts: now - 5 * H, up: [], down: [], photoId: null },
    { id: eg.uid(), by: 'sara@estate.demo', byName: 'Sara Osei', cat: 'Noise',
      text: 'Loud music near the clubhouse after 10 PM.', lat: 6.44612, lng: 3.54498,
      ts: now - 29 * H, up: [], down: [], photoId: null },
    { id: eg.uid(), by: 'priya@estate.demo', byName: 'Priya Nair', cat: 'Infrastructure',
      text: 'Street light not working along the Orchid Road stretch.', lat: 6.44571, lng: 3.54742,
      ts: now - 50 * H, up: [], down: [], photoId: null }
  ];
  s.notices = [
    { id: eg.uid(), ts: now - 3 * H, by: 'admin@estate.demo', byName: 'Estate Security', active: true,
      to: 'All Residents', subject: 'Water maintenance on Saturday',
      start: 'Immediately', window: '8:00 AM - 12:00 PM',
      body: 'Planned maintenance will interrupt water supply on Saturday between 8 AM and noon.' },
    { id: eg.uid(), ts: now - 30 * H, by: 'admin@estate.demo', byName: 'Estate Security', active: true,
      to: 'All Residents', subject: 'Night patrol increased',
      start: 'Immediately', window: '10 PM - 6 AM',
      body: 'Extra patrols along Orchid Road this week. Report suspicious activity via the app.' }
  ];
  s.rules = [
    'Every resident and visitor must present a valid estate ID at the gate.',
    'All vehicles are subject to inspection at the estate gate.',
    'Patrol guards must scan every checkpoint QR along their route per shift.',
    'Solicitation and unauthorised hawking are not permitted within the estate.',
    'Noise nuisances are prohibited between 10:00 PM and 6:00 AM.',
    'Speed limit within the estate is 20 km/h.',
    'Construction work is permitted only between 8:00 AM and 6:00 PM on weekdays.'
  ].map((t) => ({ id: eg.uid(), text: t, hi: [] }));
  s.dutyStatus = { 'sam@estate.demo': true };
  s.dutyLog = [{ id: eg.uid(), email: 'sam@estate.demo', name: 'Sam Okafor', action: 'on',
    ts: now - 6 * H, loc: '6.44590, 3.54700' }];
  s.areaAlerts = [{ id: eg.uid(), ts: now - 2 * H, title: 'Night patrol increased',
    body: 'Extra guards on Orchid Road between 10 PM and 6 AM.', sev: 'info',
    by: 'admin@estate.demo', byName: 'Adaeze Obi' }];
  eg.save();
};

const SHOT_LIST = [
  { name: 'guard-dash', tab: 'dash' },
  { name: 'guard-patrol', tab: 'patrol' },
  { name: 'guard-map', tab: 'history' },
  { name: 'guard-map-3d', tab: 'history', clicks: ['#estateMap3dBtn'] },
  { name: 'guard-reports', tab: 'reports' },
  { name: 'guard-alerts', tab: 'alerts' },
  { name: 'guard-settings', tab: 'settings' },
  { name: 'resident-dash', role: 'raj@estate.demo', tab: 'dash' },
  { name: 'resident-map', role: 'raj@estate.demo', tab: 'history' },
  { name: 'resident-reports', role: 'raj@estate.demo', tab: 'reports' },
  { name: 'resident-network', role: 'raj@estate.demo', tab: 'network' },
  { name: 'resident-alerts', role: 'raj@estate.demo', tab: 'alerts' },
  { name: 'resident-settings', role: 'raj@estate.demo', tab: 'settings' },
  { name: 'resident-sos', role: 'raj@estate.demo', tab: 'dash', eval: 'window.__eg.triggerAlarm()' },
  { name: 'admin-dash', role: 'admin@estate.demo', tab: 'dash' },
  { name: 'admin-patrol', role: 'admin@estate.demo', tab: 'patrol' },
  { name: 'admin-settings', role: 'admin@estate.demo', tab: 'settings' },
  { name: 'admin-alerts', role: 'admin@estate.demo', tab: 'alerts' }
];

async function cleanup(page, keepModal) {
  await page.evaluate((keepModal) => {
    const modal = document.getElementById('modal');
    if (!keepModal && modal && !modal.classList.contains('hidden')) {
      const c = document.getElementById('modalClose');
      if (c) c.click();
    }
    const toast = document.getElementById('toast');
    if (toast) toast.style.display = 'none';
    const banner = document.getElementById('alarmBanner');
    if (banner) banner.style.display = 'none';
  }, keepModal);
}

async function setRole(page, email) {
  await page.evaluate((email) => {
    const eg = window.__eg;
    eg.state.session = eg.state.users.find((u) => u.email === email);
    eg.save();
    eg.enterApp();
  }, email);
  await page.waitForTimeout(1600);
  await cleanup(page, false);
}

async function main() {
  fs.rmSync(SHOTS, { recursive: true, force: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = await serve(patchedAppJs());
  const port = server.address().port;
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    geolocation: { latitude: 6.4459, longitude: 3.547, accuracy: 15 },
    permissions: ['geolocation']
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
  const shot = async (name) => {
    await page.waitForTimeout(700);
    await cleanup(page, false);
    await page.screenshot({ path: path.join(SHOTS, name + '.png') });
    console.log('captured', name);
  };

  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.waitForTimeout(1200);
  await shot('01-login');

  await page.click('#linkRegister');
  await shot('02-register');

  await page.evaluate(SEED);
  await page.click('#linkLogin');
  await page.fill('#loginEmail', 'sam@estate.demo');
  await page.click('#btnLogin');
  await shot('03-otp');

  await page.evaluate(() => window.__eg.showAuthView('authViewBio'));
  await shot('04-biometric');

  await page.evaluate(() => window.__eg.showAuthView('authViewLogin'));
  await page.fill('#loginEmail', 'sam@estate.demo');
  await page.click('#btnLogin');
  const code = await page.textContent('#otpDemoCode');
  await page.fill('#otpInput', code.trim());
  await page.click('#btnOtpVerify');
  await page.waitForTimeout(1500);

  let currentRole = 'sam@estate.demo';
  for (const s of SHOT_LIST) {
    if (s.role && s.role !== currentRole) {
      await setRole(page, s.role);
      currentRole = s.role;
    }
    if (s.tab) await page.evaluate((t) => window.__eg.switchTab(t), s.tab);
    await cleanup(page, false);
    if (s.eval) await page.evaluate(s.eval);
    for (const c of s.clicks || []) {
      try { await page.click(c, { timeout: 1500 }); } catch (e) { console.log('click skipped', c); }
    }
    await page.waitForTimeout(700);
    await cleanup(page, s.keepModal);
    await page.screenshot({ path: path.join(SHOTS, s.name + '.png') });
    console.log('captured', s.name);
  }

  await setRole(page, 'raj@estate.demo');
  await page.evaluate(() => window.__eg.openGroup('g-estate'));
  await page.waitForTimeout(600);
  await cleanup(page, false);
  await page.fill('#chatInput', 'Good evening everyone - gate scan done for my shift.');
  await page.click('#btnSend');
  await page.waitForTimeout(1000);
  await shot('resident-chat');
  await page.evaluate(() => window.__eg.openGroup('g-nair'));
  await page.waitForTimeout(600);
  await cleanup(page, false);
  for (const t of ['Anyone up for badminton at the clubhouse tomorrow?', 'Confirmed. See you at 6 AM.']) {
    await page.fill('#chatInput', t);
    await page.click('#btnSend');
    await page.waitForTimeout(600);
  }
  await shot('resident-chat-circle');

  const files = fs.readdirSync(SHOTS).filter((f) => f.endsWith('.png')).sort();
  const titles = { '01-login': 'Sign in', '02-register': 'Create account', '03-otp': 'Two-factor OTP',
    '04-biometric': 'Biometric sign-in' };
  const pages = files.map((f) => {
    const name = f.replace('.png', '');
    const title = titles[name] || name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    return `<section class="page"><h1>EstateGuard · ${title}</h1><img src="shots/${f}"></section>`;
  }).join('\n');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 12mm; }
    body { font-family: sans-serif; margin: 0; }
    .page { page-break-after: always; text-align: center; }
    h1 { font-size: 16pt; color: #333; margin: 4mm 0; }
    img { max-width: 100%; max-height: 245mm; border: 1px solid #ccc; border-radius: 4mm; }
  </style></head><body>${pages}</body></html>`;
  const htmlPath = path.join(OUT, 'gallery.html');
  fs.writeFileSync(htmlPath, html);
  const pdfPage = await context.newPage();
  await pdfPage.goto('file://' + htmlPath);
  const pdfPath = path.join(OUT, 'screen-gallery.pdf');
  await pdfPage.pdf({ path: pdfPath, format: 'A4', printBackground: true });
  console.log('PDF:', pdfPath, `(${files.length} screens)`);

  await browser.close();
  server.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
