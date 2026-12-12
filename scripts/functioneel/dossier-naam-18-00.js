// v18.00: de tool heet in Alle tools en bij zoeken "Dossier" (één tool voor drie lezers), niet langer "Projectdossier".
// In een plan houdt de stap haar eigen naam (Projectdossier, Procesdossier, Veranderdossier); de kop in de tool volgt de soort.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const T = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'tools.json'), 'utf8')); const L = Array.isArray(T) ? T : T.tools;
  const d = L.find(x => x.id === 'dossier');
  ok(d.title === 'Dossier' && d.sub === 'Eén nota voor je stuurgroep, proceseigenaar of sponsor.' && !/voor één project/.test(d.desc), 'tools.json: Dossier, voor de drie lezers: ' + d.title + ' / ' + d.sub);
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await c.addInitScript(() => { try { if (!localStorage.getItem('oc-app.welkom-weg')) localStorage.setItem('oc-app.welkom-weg', 'true'); } catch {} });
  const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(String(x)));
  for (const [so, kop] of [['project', 'Projectdossier'], ['proces', 'Procesdossier'], ['verandering', 'Veranderdossier']]) {
    await p.goto(BASE + '/dossier/?soort=' + so, { waitUntil: 'load' }); await p.waitForTimeout(800);
    ok(await p.evaluate(k => document.querySelector('h1.title').textContent.replace(/\u00AD/g, '').trim() === k, kop), so + ': de kop in de tool is ' + kop); }
  await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => { document.querySelector('#search-open').click(); await new Promise(r => setTimeout(r, 250)); const i = document.querySelector('#search'); i.value = 'dossier'; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 450));
    return [...document.querySelectorAll('.tool, [class*=tool]')].filter(x => x.offsetParent).map(x => x.innerText.replace(/­/g, '').replace(/\s+/g, ' ')).join(' | '); });
  ok(/(^|[ |])Dossier/.test(r) && !/Projectdossier/.test(r), 'zoeken toont de tool als Dossier: ' + r.slice(0, 160));
  const st = await p.evaluate(() => ['project', 'proces', 'verandering'].map(k => ((STAP_NAAM[k] || {}).dossier || {}).title));
  ok(st.join() === 'Projectdossier,Procesdossier,Veranderdossier', 'in elk plan houdt de stap haar eigen naam: ' + st.join());
  ok(!e.length, 'geen scriptfouten ' + e.join(' | '));
  await b.close(); console.log(`dossier-naam-18-00: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
