// v18.12: de knop in de voet staat er alleen als een tik echt iets doet.
// Biedt de browser installatie aan, dan heet hij Installeer en opent een tik meteen het installeervenster van de browser. Daarna is de knop weg.
// Op iPhone en iPad heet hij Zet op beginscherm en toont hij twee stappen in een venster. In elk ander geval staat er geen knop, en nooit een bericht dat wegflitst.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await chromium.launch(); const e = [];
  const open = async (vp, opt = {}) => { const c = await b.newContext({ viewport: vp, serviceWorkers: 'block', ...(opt.ua ? { userAgent: opt.ua } : {}) });
    await c.addInitScript(o => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch {} if (o.los) Object.defineProperty(navigator, 'standalone', { get: () => true }); }, { los: !!opt.los });
    const p = await c.newPage(); p.on('pageerror', x => e.push(String(x))); await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1300); return p; };
  const knop = p => p.evaluate(() => { const k = document.getElementById('ft-app'), q = k.getBoundingClientRect(); return { zicht: !k.hidden && q.width > 0, t: k.textContent.trim(), aria: k.getAttribute('aria-label'), h: q.height, rechts: q.right, vw: document.documentElement.clientWidth, breed: document.documentElement.scrollWidth, links: [...document.querySelectorAll('.ft-links .ft-link')].filter(x => x.getClientRects().length).length, toast: document.getElementById('app-toast').classList.contains('show') }; });
  const bied = (p, uit) => p.evaluate(uit => { window.__n = 0; const ev = new Event('beforeinstallprompt', { cancelable: true }); ev.prompt = () => { window.__n++; }; ev.userChoice = Promise.resolve({ outcome: uit }); window.dispatchEvent(ev); return ev.defaultPrevented; }, uit);
  for (const [naam, vp] of [['gsm', { width: 390, height: 844 }], ['iPad-breedte', { width: 820, height: 1180 }], ['laptop', { width: 1366, height: 768 }]]) {
    const p = await open(vp); let k = await knop(p);
    ok(!k.zicht && k.links === 7, `${naam}: biedt de browser niets aan, dan staat er geen knop (${k.links} links in de voet)`);
    ok(await bied(p, 'accepted'), `${naam}: de app houdt het aanbod van de browser zelf bij`); await p.waitForTimeout(150); k = await knop(p);
    ok(k.zicht && k.t === 'Installeer' && k.aria === 'Installeer de app' && k.links === 8, `${naam}: met een aanbod staat Installeer er ("${k.t}")`);
    ok(k.h >= 44 && k.rechts <= k.vw && k.breed <= k.vw, `${naam}: de knop is minstens 44 hoog en blijft binnen het scherm`);
    await p.locator('#ft-app').scrollIntoViewIfNeeded(); await p.locator('#ft-app').click(); await p.waitForTimeout(300); k = await knop(p);
    ok(await p.evaluate(() => window.__n) === 1, `${naam}: één tik opent het installeervenster van de browser`);
    ok(!k.zicht && !k.toast && !(await p.evaluate(() => document.getElementById('zetop').open)), `${naam}: daarna is de knop weg, zonder bericht of extra venster`);
    // weggeklikt in de browser: de knop verdwijnt ook, want een tweede tik zou niets doen
    await bied(p, 'dismissed'); await p.waitForTimeout(100); await p.locator('#ft-app').click(); await p.waitForTimeout(300); k = await knop(p);
    ok(!k.zicht && !k.toast, `${naam}: klik je het venster weg, dan is de knop ook weg`);
    // geïnstalleerd langs een andere weg
    await bied(p, 'accepted'); await p.waitForTimeout(100); await p.evaluate(() => window.dispatchEvent(new Event('appinstalled'))); await p.waitForTimeout(150); k = await knop(p);
    ok(!k.zicht, `${naam}: na het installeren staat er geen knop meer`);
    await p.context().close();
  }
  for (const [naam, vp, ua] of [['iPhone', { width: 390, height: 844 }, IPHONE], ['iPhone klein', { width: 360, height: 640 }, IPHONE], ['iPad', { width: 820, height: 1180 }, IPAD]]) {
    const p = await open(vp, { ua }); let k = await knop(p);
    ok(k.zicht && k.t === 'Zet op beginscherm' && k.aria === 'Zet de app op je beginscherm', `${naam}: de knop heet Zet op beginscherm ("${k.t}")`);
    ok(k.h >= 44 && k.rechts <= k.vw && k.breed <= k.vw, `${naam}: de knop past in de voet`);
    const regels = await p.evaluate(() => { const s = document.querySelector('#ft-app span'), q = s.getBoundingClientRect(); return Math.round(q.height / parseFloat(getComputedStyle(s).lineHeight)); });
    ok(regels === 1, `${naam}: het woord staat op één regel (${regels})`);
    await p.locator('#ft-app').scrollIntoViewIfNeeded(); await p.locator('#ft-app').click(); await p.waitForTimeout(400);
    const d = await p.evaluate(() => { const d = document.getElementById('zetop'), q = d.getBoundingClientRect(), r = [...d.querySelectorAll('.zo-stap')]; return { open: d.open, h: d.querySelector('h2').textContent.trim(), stappen: r.map(x => x.querySelector('b').textContent.trim()), icoon: r.every(x => x.querySelector('.wr-ic svg').getBoundingClientRect().width >= 20), knoppen: d.querySelectorAll('button').length, past: q.top >= 0 && q.bottom <= innerHeight + 1 && q.left >= 0 && q.right <= innerWidth + 1, schuift: d.scrollHeight > d.clientHeight + 1, logo: (d.querySelector('.wr-logo img') || {}).naturalWidth > 0, focus: document.activeElement.id }; });
    ok(d.open && d.h === 'Zet op je beginscherm' && d.stappen.length === 2 && /^1\. Tik op het deelicoon$/.test(d.stappen[0]) && /^2\. Kies Zet op beginscherm$/.test(d.stappen[1]), `${naam}: het venster toont de twee stappen (${d.stappen.join(' | ')})`);
    ok(d.icoon && d.logo && d.knoppen === 1 && d.past && !d.schuift && d.focus === 'zetop-x', `${naam}: met iconen, alleen een sluitkruisje, en het past op het scherm`);
    k = await knop(p); ok(!k.toast, `${naam}: geen bericht dat wegflitst`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => !document.getElementById('zetop').open && document.activeElement.id === 'ft-app'), `${naam}: na het sluiten sta je weer op de knop`);
    await p.context().close();
  }
  { const p = await open({ width: 390, height: 844 }, { ua: IPHONE, los: true }); const k = await knop(p); ok(!k.zicht, 'geïnstalleerd op iPhone: geen knop'); await p.context().close(); }
  ok(!e.length, 'geen fouten' + (e[0] ? ' (' + e[0] + ')' : ''));
  await b.close(); console.log(`installeer-18-12: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
