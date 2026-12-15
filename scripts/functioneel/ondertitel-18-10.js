// v18.11: de ondertitel is "Wat je zelf uitdenkt, doe je beter" (v18.10: "Zelf denken maakt je sterker", daarvoor "Minder gepraat, meer beslist"). Hij staat in de kop en in de tekst bij het deelbeeld.
// De oude ondertitel staat nergens meer in de site. De privacypagina heeft geen film meer (de film ging in v18.09 al weg uit de app).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970); const NIEUW = 'Wat je zelf uitdenkt, doe je beter', OUD = /minder gepraat|meer beslist|zelf denken maakt je sterker/i;
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  // nergens in de bestanden van de site staat de oude ondertitel nog
  const wortel = path.resolve(__dirname, '../..'), raak = [];
  const loop = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (/^(\.git|node_modules|scripts|video)$/.test(f.name)) continue; const p = path.join(d, f.name); if (f.isDirectory()) loop(p); else if (/\.(html|js|json|md|webmanifest|css|svg)$/.test(f.name) && OUD.test(fs.readFileSync(p, 'utf8'))) raak.push(path.relative(wortel, p)); } };
  loop(wortel); ok(!raak.length, 'de oude ondertitel staat nergens meer (' + raak.join(', ') + ')');
  const b = await chromium.launch(); const e = [];
  for (const [naam, vp] of [['gsm 360', { width: 360, height: 640 }], ['gsm 390', { width: 390, height: 844 }], ['iPad', { width: 768, height: 1024 }], ['laptop', { width: 1366, height: 768 }]]) {
    const c = await b.newContext({ viewport: vp, serviceWorkers: 'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch {} });
    const p = await c.newPage(); p.on('pageerror', x => e.push(String(x))); await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { const s = document.querySelector('.site-subtitle'), q = s.getBoundingClientRect(), t = document.querySelector('.site-title').getBoundingClientRect(), lh = parseFloat(getComputedStyle(s).lineHeight) || q.height;
      return { t: s.textContent.trim(), n: document.querySelectorAll('.site-subtitle').length, regels: Math.round(q.height / lh), rechts: q.right, onder: q.top >= t.bottom - 2, afgekapt: s.scrollWidth > s.clientWidth + 1, vw: document.documentElement.clientWidth, breed: document.documentElement.scrollWidth, alt: document.querySelector('meta[property="og:image:alt"]').content, body: document.body.innerText }; });
    ok(r.t === NIEUW && r.n === 1, `${naam}: de kop zegt "${r.t}"`);
    ok(r.onder && r.rechts <= r.vw && r.breed <= r.vw && !r.afgekapt, `${naam}: de ondertitel staat onder de naam, volledig leesbaar en binnen het scherm`);
    ok(r.regels <= (vp.width >= 700 ? 1 : 2), `${naam}: ${r.regels} regel(s)`);
    ok(r.alt.includes(NIEUW) && !OUD.test(r.alt) && !OUD.test(r.body), `${naam}: ook de tekst bij het deelbeeld is mee, en de oude staat niet meer op het scherm`);
    await p.goto(BASE + '/privacy/', { waitUntil: 'load' }); await p.waitForTimeout(600);
    const v = await p.evaluate(() => ({ film: !!document.querySelector('#film, #film-open, .ft-film, video'), oud: /minder gepraat|meer beslist|zelf denken maakt je sterker/i.test(document.documentElement.innerHTML), meta: (document.querySelector('.ft-meta') || {}).innerText || '', breed: document.documentElement.scrollWidth <= document.documentElement.clientWidth }));
    ok(!v.film && !v.oud, `${naam}: de privacypagina heeft geen film en geen oude ondertitel meer`);
    ok(/Bijgewerkt op/.test(v.meta) && v.breed, `${naam}: de datum onderaan de privacypagina staat er nog ("${v.meta.trim()}")`);
    await c.close();
  }
  ok(!e.length, 'geen fouten' + (e[0] ? ' (' + e[0] + ')' : ''));
  await b.close(); console.log(`ondertitel-18-10: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
