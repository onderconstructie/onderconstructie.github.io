// v18.14: in Alle tools is Zakmes geen knop en geen woord meer. In de plaats staan Even pauze (zoals de link in de voet) en Fun.
// Even pauze = Adem, Hier & Nu, Hartmeditatie, Relaxroulette, Looplicht en Kompas (een wandeling is ook een pauze). Fun = wat bij Vergaderen onder "Met een knipoog" staat.
// De tellers kloppen met de lijst, elke tool heeft minstens één onderdeel, en oude links naar het Zakmes openen Even pauze.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
(async () => {
  const b = await chromium.launch(); const e = [];
  const open = async (vp, pad = '/') => { const c = await b.newContext({ viewport: vp, serviceWorkers: 'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch {} }); const p = await c.newPage(); p.on('pageerror', x => e.push(String(x))); await p.goto(BASE + pad, { waitUntil: 'load' }); await p.waitForTimeout(1400); return p; };
  const rijen = p => p.evaluate(() => [...document.querySelectorAll('#at-lijst .at-row')].map(x => ({ id: x.dataset.id, m: (x.querySelector('.at-m') || {}).textContent || '' })));
  const pil = (p, cat) => p.evaluate(cat => { const x = document.querySelector(`#at-pillen .at-pil[data-cat="${cat}"]`); return x ? { n: +x.querySelector('.at-pil-n').textContent, t: x.childNodes[0].textContent.trim(), aan: x.getAttribute('aria-pressed') === 'true', h: x.getBoundingClientRect().height } : null; }, cat);
  for (const [naam, vp] of [['gsm', { width: 390, height: 844 }], ['iPad', { width: 820, height: 1180 }], ['laptop', { width: 1366, height: 768 }]]) {
    const p = await open(vp); await p.evaluate(() => openAlle()); await p.waitForTimeout(500);
    const namen = await p.evaluate(() => [...document.querySelectorAll('#at-pillen .at-pil')].map(x => x.childNodes[0].textContent.trim()));
    ok(namen.join('|') === 'Alle|Projecten|Veranderen|Vergaderen|Even pauze|Fun', `${naam}: de knoppen zijn ${namen.join(', ')}`);
    const alle = await rijen(p), totaal = await p.evaluate(() => TOOLS.length);
    ok(alle.length === totaal && alle.every(r => !/zakmes/i.test(r.m)) && alle.every(r => /Projecten|Veranderen|Vergaderen|Even pauze|Fun/.test(r.m)), `${naam}: elke tool heeft een onderdeel, en Zakmes staat bij geen enkele (${alle.length})`);
    ok(await p.evaluate(() => { const w = document.createTreeWalker(document.getElementById('at'), NodeFilter.SHOW_TEXT); let x; while ((x = w.nextNode())) if (/zakmes/i.test(x.nodeValue)) return false; return true; }), `${naam}: het woord Zakmes staat nergens in Alle tools`);
    for (const [cat, label, ids] of [['pauze', 'Even pauze', 'adem,hart,hier,kompas,looplicht,relaxroulette'], ['fun', 'Fun', 'bingo,klankkast,pluim']]) {
      await p.locator(`#at-pillen .at-pil[data-cat="${cat}"]`).click(); await p.waitForTimeout(350);
      const r = await rijen(p), k = await pil(p, cat);
      ok(r.map(x => x.id).sort().join() === ids && k.aan && k.n === r.length && k.t === label && k.h >= 40, `${naam}: ${label} toont ${r.length} tools en de teller zegt ${k.n} (${r.map(x => x.id).join(', ')})`);
      ok(r.every(x => x.m.includes(label)), `${naam}: elke tool onder ${label} draagt dat woord`);
      ok(/tools? · /.test(await p.locator('#at-n').innerText()) && (await p.locator('#at-n').innerText()).includes(label), `${naam}: de kop zegt welke keuze aanstaat`);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${naam}: ${label} past op het scherm`);
    }
    const kn = await rijen(p);
    ok(kn.length === 3 && kn.every(x => /Vergaderen, Fun/.test(x.m)), `${naam}: Pluim, Buzzwordbingo en Klankkast blijven ook bij Vergaderen, en Looplicht en Kompas staan niet bij Fun`);
    await p.locator('#at-pillen .at-pil[data-cat="vergaderen"]').click(); await p.waitForTimeout(350);
    const vg = await rijen(p); ok(['bingo', 'klankkast', 'pluim'].every(id => vg.some(x => x.id === id)) && (await pil(p, 'vergaderen')).n === vg.length, `${naam}: onder Vergaderen staan ze er nog, en de teller klopt (${vg.length})`);
    await p.locator('#at-pillen .at-pil[data-cat="pauze"]').click(); await p.waitForTimeout(300); await p.locator('#at-lijst .at-row[data-id="looplicht"]').click(); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => current) === 'looplicht', `${naam}: Looplicht opent vanuit Even pauze`);
    await p.context().close();
  }
  for (const pad of ['/?start=reset', '/?groep=reset', '/?groep=zakmes']) {
    const p = await open({ width: 390, height: 844 }, pad); await p.waitForTimeout(400);
    const st = await p.evaluate(() => ({ at: document.getElementById('at').open, pil: ((document.querySelector('#at .at-pil[aria-pressed="true"]') || {}).dataset || {}).cat, n: document.querySelectorAll('#at-lijst .at-row').length }));
    ok(st.at && st.pil === 'pauze' && st.n === 6, `oude link ${pad}: opent Alle tools met Even pauze (${JSON.stringify(st)})`); await p.context().close();
  }
  ok(!e.length, 'geen fouten in de app' + (e[0] ? ' (' + e[0] + ')' : ''));
  await b.close(); console.log(`alle-tools-18-14: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
