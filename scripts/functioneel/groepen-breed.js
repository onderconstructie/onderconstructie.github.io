// v17.51: een groep neemt nooit de volle breedte: drie naast elkaar, vier als twee op twee, vijf als twee bovenaan en drie eronder.
// De groepen met losse tools op een breed scherm (v17.50): de tools staan in een lijstje (vast raster), de ondertitel staat op één regel en is niet afgeknipt,
// en in één rij begint het lijstje in elke kaart op dezelfde hoogte. Drie groepen staan naast elkaar. Op een gsm verandert er niets.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/groepen-breed.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const TABS = ['projecten', 'verandering', 'vergaderen'];   // v17.70: het Zakmes is geen tabblad meer
async function meet(b, w) { const c = await b.newContext({ viewport:{ width:w, height:900 }, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} });
  const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e).slice(0, 120))); await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(400); const uit = {};
  for (const t of TABS) { await p.click(`.tab[data-tab="${t}"]`); await p.waitForTimeout(500);
    uit[t] = await p.evaluate(() => [...document.querySelectorAll('.group.collapsed')].filter(e => e.getClientRects().length).map(g => { const r = e => e.getBoundingClientRect(), nt = g.querySelector('.group-note'), l = g.querySelector('.gh-namen'), ts = [...l.querySelectorAll('.gh-t')];
      return { id:g.dataset.group, top:Math.round(r(g).top), links:Math.round(r(g).left), deel:Math.round(100 * r(g).width / r(g.parentElement).width), lijst:Math.round(r(l).top), noteH:Math.round(r(nt).height), knip:nt.scrollWidth > nt.clientWidth, raster:getComputedStyle(l).display, kolommen:new Set(ts.map(x => Math.round(r(x).left))).size, rijen:new Set(ts.map(x => Math.round(r(x).top))).size, tools:ts.length, naamKnip:ts.filter(x => { const nm = x.querySelector('.gh-nm'); return nm && nm.getClientRects().length && nm.scrollWidth > nm.clientWidth + 1; }).length, breed:document.documentElement.scrollWidth }; })); }
  await c.close(); return { uit, PE }; }
(async () => { const b = await chromium.launch();
  for (const w of [1366, 1024, 1600]) { const { uit, PE } = await meet(b, w);
    // v17.68: op een breed scherm staan Projecten, Veranderen en Vergaderen in twee zones (zie tabs-twee-zones.js); alleen het Zakmes houdt zijn groepen als kaarten
    ok(w < 900 || ['projecten', 'verandering', 'vergaderen'].every(t => uit[t].length === 0), `${w} px: Projecten, Veranderen en Vergaderen tonen geen losse groepskaarten meer`);
    ok(!PE.length, w + ' px: geen paginafouten' + (PE.length ? ': ' + PE[0] : '')); }
  // gsm: zoals het was (alleen de pictogrammen op een rij, de ondertitel mag op twee regels)
  const { uit } = await meet(b, 390); ok(uit.verandering.every(x => x.raster === 'flex' && x.breed <= 390), 'gsm: de dichte groep is niet veranderd');
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
