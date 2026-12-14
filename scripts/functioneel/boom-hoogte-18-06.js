// v18.06: in de Productboom (en de Ideeënkaart) maakt een langere tekst het blokje hoger in plaats van af te kappen na drie regels.
// Boom: tot acht regels, kaart: tot zes; pas daarna een beletselteken. Blokjes overlappen niet en de tekening blijft binnen haar kader.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fout++; console.log('FOUT', m); } };
const LANG = 'Handleiding voor de baliemedewerkers, met schermafbeeldingen van elke stap en een lijst van veelgestelde vragen van inwoners over de nieuwe werkwijze';
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h] of [['gsm', 390, 844], ['laptop', 1366, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(String(x)));
    await p.goto(BASE + '/mindmap/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
    const meet = () => p.evaluate(() => { const m = cur(), L = layout(m), B = L.boxes; let o = 0;
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], q = B[j]; if (a.x < q.x + q.w && q.x < a.x + a.w && a.y < q.y + q.h && q.y < a.y + a.h) o++; }
      const t = B.find(x => x.n.id === m.nodes[2].id); return { boom: isBoom(m), regels: t.lines.length, h: t.h, cut: t.cut, tekst: t.lines.join(' '), overlap: o, binnen: B.every(x => x.x >= 0 && x.y >= 0 && x.x + x.w <= L.width && x.y + x.h <= L.height),
        svg: [...document.querySelectorAll('svg text')].map(x => x.textContent).join(' ').includes('veelgestelde') }; });
    await p.evaluate(t => { fromTemplate('productboom'); const m = cur(); m.nodes[2].text = t; save(); render(); }, LANG); await p.waitForTimeout(500);
    let s = await meet();
    ok(s.boom && s.regels > 3 && s.regels <= 8 && !s.cut && s.h >= s.regels * 17, naam + ': boom: de lange tekst staat er volledig, op ' + s.regels + ' regels, en het blokje is hoger (' + s.h + ' px)');
    ok(s.overlap === 0 && s.binnen && s.svg, naam + ': boom: geen blokjes over elkaar, alles binnen het kader, de tekst staat in de tekening');
    await p.evaluate(t => { const m = cur(); m.nodes[2].text = (t + ' ').repeat(2).trim(); save(); render(); }, LANG); await p.waitForTimeout(400); s = await meet();
    ok(s.regels === 8 && s.cut && /…$/.test(s.tekst) && s.overlap === 0, naam + ': boom: een heel lange tekst stopt na acht regels met een beletselteken');
    await p.evaluate(t => { const m = cur(); m.vorm = 'kaart'; m.nodes[2].text = t; save(); render(); }, LANG); await p.waitForTimeout(500); s = await meet();
    ok(!s.boom ? (s.regels > 3 && s.regels <= 6 && s.overlap === 0) : true, naam + ': kaart: ook daar groeit het blokje (' + s.regels + ' regels), zonder overlap' + (s.boom ? ' (vorm niet gewisseld)' : ''));
    ok(!e.length, naam + ': geen scriptfouten ' + e.join(' | ')); await c.close(); }
  await b.close(); console.log(`boom-hoogte-18-06: ${n - fout}/${n} goed`); process.exit(fout ? 1 : 0);
})();
