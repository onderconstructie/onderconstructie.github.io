// "Waarom zo?" onderaan in Hoe werkt dit? (v17.73): één lijst voor alle tools (/app/oc-waarom.js, geladen door /app/oc-menu.js).
// Per tool met "Hoe werkt dit?": precies één kaartje, het juiste aantal knopen en het woord erbij, wat de tool niet doet, hoogstens één regel achtergrond,
// links alleen naar eigen tools. Op 320, 390, 820 en 1366 px niets buiten het scherm. Veiligheid: geen inline handlers, niets uit de lijst als HTML.
// Draait tegen een lokale kopie van de hele site (app en alle tools onder één adres).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const BASE = process.env.BASE || 'http://127.0.0.1:8970', b = await chromium.launch(); let fout = 0;
  const ok = (v, t) => { if (!v || process.env.VERBOSE) console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
  const src = fs.readFileSync(path.join(__dirname, '../../app/oc-waarom.js'), 'utf8');
  const W = JSON.parse(src.match(/var W = (\{.*?\});\n/s)[1]);
  const LABEL = { 3: 'Stevig onderbouwd', 2: 'Deels onderbouwd', 1: 'Eigen keuze' };
  const tools = JSON.parse(await (await fetch(BASE + '/tools.json')).text());
  ok(tools.every(t => W[t.path]), 'elke tool uit tools.json staat in de lijst (' + Object.keys(W).length + ')');
  ok(Object.values(W).every(w => !/[—–]/.test(w.i + w.g + w.b) && (w.i + ' ' + w.g).split(' ').length <= 46 && /^[A-Z]/.test(w.g)), 'geen gedachtenstreepjes, hoogstens 46 woorden, grens met hoofdletter');
  ok(Object.values(W).every(w => w.n === 1 || (w.b && /^https:\/\//.test(w.u || ''))), 'niveau 2 en 3 hebben altijd een bron met een link');
  let zonder = [], met = 0;
  for (const t of tools) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const fouten = [];
    p.on('pageerror', e => fouten.push(e.message));
    await p.goto(BASE + t.path + '#hoe-werkt-dit', { waitUntil: 'load' }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const d = document.querySelector('details.explain'); if (!d) return { geen: true };
      const k = d.querySelectorAll('.oc-w'), w = k[0];
      return { aantal: k.length, aan: w && w.querySelectorAll('.oc-w-draad i.aan').length, label: w && w.querySelector('.oc-w-stevig').textContent.trim(),
        tekst: w && w.textContent, links: w ? [...w.querySelectorAll('a')].map(a => a.getAttribute('href')) : [], bron: w ? w.querySelectorAll('.oc-w-bron').length : 0,
        handlers: w ? [...w.querySelectorAll('*')].some(e => [...e.attributes].some(a => /^on/i.test(a.name))) : false, breed: document.documentElement.scrollWidth > innerWidth };
    });
    await p.close();
    if (r.geen) { zonder.push(t.title); continue; }
    met++; const w = W[t.path], tag = t.title + ': ';
    ok(r.aantal === 1 && r.aan === w.n && r.label === LABEL[w.n], tag + 'één kaartje, ' + w.n + ' knopen aan, "' + LABEL[w.n] + '"');
    ok(r.tekst.includes(w.i) && r.tekst.includes(w.g) && r.bron === (w.b ? 1 : 0), tag + 'kerninzicht, grens en bron zoals in de lijst');
    ok(r.links.every(h => /^\/[a-z0-9\-\/]+\/$/.test(h) || /^https:\/\/(doi\.org|[a-z0-9.-]+)\//.test(h)) && r.links.length === (w.l || []).length + (w.u ? 1 : 0), tag + 'links alleen naar eigen tools en naar de bron');
    ok(!r.handlers && !r.breed && !fouten.length, tag + 'veilig, niet te breed, geen fouten' + (fouten[0] ? ' (' + fouten[0] + ')' : ''));
  }
  console.log('tools met kaartje: ' + met + '; zonder "Hoe werkt dit?": ' + zonder.join(', '));
  // Eerst alleen: de tekst na het panel, op vier breedtes
  for (const [w, h] of [[320, 640], [390, 844], [820, 1180], [1366, 900]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(BASE + '/eerst-alleen/#hoe-werkt-dit'); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const k = document.querySelector('.oc-w'), q = k.getBoundingClientRect();
      return { t: k.textContent, binnen: !!k.closest('.oc-u-doe'), in: q.left >= 0 && q.right <= innerWidth + 0.5, breed: document.documentElement.scrollWidth > innerWidth }; });
    ok(r.binnen && /evenveel mensen die meteen samen brainstormen/.test(r.t) && /Achtergrond: een meta-analyse van studies naar brainstormen in groep \(Mullen e\.a\., 1991\)/.test(r.t) && !/dezelfde mensen/.test(r.t), w + ' px: Eerst alleen toont de tekst van het panel, in Hoe werkt dit?');
    ok(r.in && !r.breed, w + ' px: niets buiten het scherm');
    if (process.env.SHOTS) await (await p.$('details.explain')).screenshot({ path: process.env.SHOTS + '/waarom-' + w + '.png' });
    await p.close();
  }
  // een gesmokkelde lijst voert niets uit
  const p = await b.newPage(); let alarm = false; p.on('dialog', async d => { alarm = true; await d.dismiss(); });
  await p.route('**/app/oc-waarom.js', r => r.fulfill({ contentType: 'application/javascript', body: src.replace(/("\/eerst-alleen\/":\{"n":3,"i":")/, '$1<img src=x onerror=alert(1)>') }));
  await p.goto(BASE + '/eerst-alleen/#hoe-werkt-dit'); await p.waitForTimeout(700);
  ok(!alarm && !(await p.$('.oc-w img')), 'tekst met code erin wordt als tekst getoond, nooit uitgevoerd');
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0);
})();
