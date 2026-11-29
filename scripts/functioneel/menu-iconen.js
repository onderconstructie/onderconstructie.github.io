// Eén pictogram per term en de downloadknoppen gebundeld (v17.45, /app/oc-menu.js).
// BASE=http://127.0.0.1:8975 node scripts/functioneel/menu-iconen.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const TOOLS = ['/projectbudget/', '/agenda/', '/raci/', '/retro/', '/tijdlijn/', '/swot/', '/beslissingen/', '/communicatie/', '/gap/', '/kanban/', '/zakmes/werkdagen/'];
(async () => { const b = await chromium.launch(); const PE = [], vorm = {}; let blokken = 0;
  for (const u of TOOLS) { const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => PE.push(u + ': ' + String(e).slice(0, 120)));
    await p.goto(B + u, { waitUntil:'networkidle' }); await p.waitForTimeout(400);
    const vb = p.locator('button:visible:has-text("Voorbeeld bekijken"), #example:visible, .oc-vb:visible').first(); if (await vb.count()) { await vb.click().catch(() => {}); await p.waitForTimeout(900); }
    const mk = p.locator('header[data-oc-kop] .oc-kop-acties [aria-haspopup]').first(); if (await mk.count() && await mk.isVisible()) { await mk.click(); await p.waitForTimeout(350); await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
    const r = await p.evaluate(() => { const T = {}; document.querySelectorAll('[data-oc-term]').forEach(k => { const s = k.querySelector('svg[data-oc-ic]'); (T[k.getAttribute('data-oc-term')] = T[k.getAttribute('data-oc-term')] || new Set()).add(s ? s.innerHTML : 'GEEN'); });
      const fouteTerm = [...document.querySelectorAll('[data-oc-term]')].filter(k => { const t = k.textContent; const verwacht = /tekstdocument/i.test(t) ? 'odt' : /kladblok/i.test(t) ? 'klad' : /\bcsv\b/i.test(t) ? 'csv' : /afbeelding/i.test(t) ? 'png' : /\bpdf\b/i.test(t) ? 'pdf' : null; return verwacht && verwacht !== k.getAttribute('data-oc-term'); }).map(k => k.textContent.trim().slice(0, 30));
      const exp = [...document.querySelectorAll('.oc-exp')].filter(e => e.getClientRects().length).map(e => { const kn = [...e.querySelectorAll(':scope > button, :scope > a')].filter(k => k.getClientRects().length), r = e.getBoundingClientRect();
        return { kop:!!e.querySelector(':scope > .oc-exp-kop svg'), n:kn.length, laag:kn.filter(k => k.getBoundingClientRect().height < 43).length, uit:kn.filter(k => k.getBoundingClientRect().right > r.right + 1).length, zonder:kn.filter(k => { const s = k.querySelector('svg'); return !s || getComputedStyle(s).display === 'none'; }).length,
          kort:kn.filter(k => k.querySelector('.oc-kort')).map(k => k.querySelector('.oc-kort').textContent + '=' + k.querySelector('.oc-lang').textContent.replace(/\s+/g, ' ').trim()).join(', '), klein:kn.filter(k => parseFloat(getComputedStyle(k).fontSize) < 12).length, dubbel:kn.filter(k => k.querySelectorAll('.oc-kort').length > 1 || k.querySelectorAll('svg').length > 1).length, rijen:new Set(kn.map(k => Math.round(k.getBoundingClientRect().top))).size }; });
      return { T:Object.fromEntries(Object.entries(T).map(([k, s]) => [k, [...s]])), fouteTerm, exp }; });
    Object.entries(r.T).forEach(([k, a]) => a.forEach(x => (vorm[k] = vorm[k] || new Set()).add(x)));
    ok(!r.fouteTerm.length, u + ': elke knop draagt het pictogram van haar term' + (r.fouteTerm.length ? ' (' + r.fouteTerm.join(', ') + ')' : ''));
    r.exp.forEach(e => { blokken++; ok(e.kop && !e.laag && !e.uit && !e.zonder && !e.klein && !e.dubbel && e.rijen <= 2, `${u}: downloadblok met kopje, ${e.n} knoppen op ${e.rijen} rij(en), elk 44 px hoog en met pictogram` + (e.kort ? ' (' + e.kort + ')' : '')); });
    await c.close(); }
  ok(Object.keys(vorm).length >= 6 && Object.values(vorm).every(s => s.size === 1 && ![...s].includes('GEEN')), 'over alle tools heen: één vorm per term (' + Object.entries(vorm).map(([k, s]) => k + ':' + s.size).join(' ') + ')');
  ok(new Set(Object.values(vorm).map(s => [...s][0])).size === Object.keys(vorm).length, 'elke term heeft een eigen vorm: geen twee termen met hetzelfde pictogram');
  ok(blokken >= 5, blokken + ' downloadblokken nagekeken');
  ok(!PE.length, 'geen paginafouten' + (PE.length ? ': ' + PE.slice(0, 3).join(' | ') : ''));
  console.log(`\n${n} controles, fouten: ${fout.length}`); await b.close(); process.exit(fout.length ? 1 : 0);
})();
