// Typen lukt in elk zichtbaar tekstveld (v17.53). Twee fouten die je op een laptop niets lieten typen:
// 1. het gedeelde toegankelijkheidsblok zag een deel met het attribuut hidden als verborgen, ook als de tool het op een breed scherm toont:
//    de focus sprong dan bij elke klik in een veld naar de titel (Stroom, Ideeënkaart);
// 2. /app/oc-menu.js dwong een verborgen rij met downloadknoppen in beeld (het blok "Download of deel" stond in een lege tool).
// BASE=http://127.0.0.1:8975 node scripts/functioneel/typen-lukt.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const VB = 'button:visible:has-text("Voorbeeld bekijken"), #example:visible, .oc-vb:visible', EIG = '#vb-eigen, [data-act="vb-eigen"], #vbEigen, [data-vb="eigen"]';
const VELD = 'main input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]):not([type=range]):not([type=color]):not([type=date]):not([type=time]):not([type=number]), main textarea';
const TOOLS = ['stroom', 'mindmap', 'visgraat', 'schildpad', 'communicatie', 'rondje', 'retro', 'raci'];
(async () => { const b = await chromium.launch();
  for (const w of [1366, 390]) for (const t of TOOLS) for (const stand of ['begin', 'eigen']) { const c = await b.newContext({ viewport:{ width:w, height:800 }, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
    const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e).slice(0, 120))); p.on('dialog', d => d.accept()); await p.goto(B + '/' + t + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(700);
    if (stand === 'eigen') { const v = p.locator(VB).first(); if (await v.count()) { await v.click().catch(() => {}); await p.waitForTimeout(800); } const e = p.locator(EIG).first(); if (await e.count() && await e.isVisible()) { await e.click().catch(() => {}); await p.waitForTimeout(1000); } }
    else { const beg = p.locator('main button:visible').filter({ hasText:/^(Begin|Start|Nieuw)/ }).first(); if (await beg.count()) { await beg.click({ timeout:3000 }).catch(() => {}); await p.waitForTimeout(1000); } }
    const tot = await p.locator(VELD).count(); let getest = 0, goed = 0; const mis = [];
    for (let i = 0; i < tot && getest < 6; i++) { const v = p.locator(VELD).nth(i); if (!(await v.isVisible().catch(() => false)) || !(await v.isEnabled().catch(() => false))) continue; getest++;
      const naam = await v.evaluate(e => (e.getAttribute('aria-label') || e.placeholder || e.dataset.f || e.id || e.tagName).slice(0, 34)).catch(() => '?');
      try { await v.click({ timeout:3000 }); await p.waitForTimeout(200); await p.keyboard.type('qz', { delay:60 }); await p.waitForTimeout(250);
        const a = await p.evaluate(() => { const a = document.activeElement; return { tag:a.tagName, v:'value' in a ? String(a.value) : null }; }); if (a.v != null && a.v.includes('qz')) goed++; else mis.push(naam + ' (focus op ' + a.tag + ')'); } catch (e) { mis.push(naam + ' (klik lukt niet)'); } }
    ok(goed === getest && !PE.length, `${w} px ${t} [${stand}]: typen lukt in ${goed} van ${getest} velden` + (mis.length ? ': ' + mis.join(', ') : '') + (PE.length ? ' PAGEERROR ' + PE[0] : '')); await c.close(); }
  // een lege tool toont het blok "Download of deel" niet; met werk erin wel
  for (const t of ['rondje', 'retro', 'swot', 'vinkje', 'projectbudget', 'leerpunten']) { const c = await b.newContext({ viewport:{ width:1366, height:800 }, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
    const p = await c.newPage(); await p.goto(B + '/' + t + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(900);
    const zicht = () => p.evaluate(() => [...document.querySelectorAll('.oc-exp')].filter(e => e.getClientRects().length).length);
    const leeg = await zicht(); const v = p.locator(VB).first(); let vol = -1; if (await v.count()) { await v.click().catch(() => {}); await p.waitForTimeout(2200); vol = await zicht(); }
    ok(leeg === 0 && vol !== 0, `${t}: leeg geen blok Download of deel (${leeg}), met het voorbeeld wel (${vol})`); await c.close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
