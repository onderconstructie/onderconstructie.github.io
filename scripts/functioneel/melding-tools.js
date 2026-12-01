// De melding onderaan in de tools zelf (v17.58), bv. "Voorbeeld geladen" met Ongedaan.
// Eén stijl voor alle tools, gezet in /app/oc-menu.js: licht, binnen het scherm, de knop Ongedaan groot genoeg, en Ongedaan werkt nog.
// Ook: Communicatieplan opent na het voorbeeld onder Stappen op stap 1, waar je kunt typen (vroeger op de laatste stap zonder velden).
// BASE=http://127.0.0.1:8975 node scripts/functioneel/melding-tools.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const TOOLS = ['raci', 'communicatie', 'retro', 'opdracht', 'vinkje', 'kanban', 'stakeholders', 'risico', 'project-radar', 'project-realisme'];
(async () => { const b = await chromium.launch();
  for (const w of [390, 1366]) { const c = await b.newContext({ viewport:{ width:w, height:800 }, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
    const p = await c.newPage(); const PE = []; p.on('pageerror', e => PE.push(String(e).slice(0, 120)));
    for (const id of TOOLS) { await p.goto(B + '/' + id + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(300);
      await p.locator('button:visible', { hasText:/^voorbeeld( bekijken| laden)?$|bekijk (eerst )?een voorbeeld/i }).first().click(); await p.waitForTimeout(600);
      const m = await p.evaluate(() => { const e = [...document.querySelectorAll('.toast, .oc-toast')].find(x => x.classList.contains('show')); if (!e) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e), bg = s.backgroundColor.match(/\d+/g).map(Number), k = [...e.querySelectorAll('button')].find(x => x.getClientRects().length), kr = k && k.getBoundingClientRect(), tx = getComputedStyle(e.querySelector('span') || e).color.match(/\d+/g).map(Number);
        return { licht:bg.every(x => x > 235), donkereTekst:tx.every(x => x < 110), w:Math.round(r.width), h:Math.round(r.height), binnen:r.left >= 8 && r.right <= innerWidth - 8 && r.bottom <= innerHeight, knop:k ? Math.round(kr.height) : null, knopIn:k ? kr.right <= r.right + 1 : true, breed:document.documentElement.scrollWidth <= innerWidth }; });
      ok(!!m, `${w} px, ${id}: na het voorbeeld komt er een melding`); if (!m) continue;
      ok(m.licht && m.donkereTekst, `${w} px, ${id}: licht met donkere tekst`);
      ok(m.binnen && m.breed && m.h <= 110 && (w > 500 || m.w >= w - 40), `${w} px, ${id}: binnen het scherm en ruim (${m.w} x ${m.h} px)`);
      ok(m.knop === null || (m.knop >= 44 && m.knopIn), `${w} px, ${id}: de knop Ongedaan is groot genoeg en staat in de melding` + (m.knop === null ? ' (geen knop bij deze melding)' : ` (${m.knop} px)`)); }
    // Ongedaan werkt nog (met een schone opslag voor deze tool: in de ronde hierboven is het voorbeeld al geladen)
    await p.evaluate(() => { Object.keys(localStorage).filter(k => /^communicatie/.test(k)).forEach(k => localStorage.removeItem(k)); });
    await p.goto(B + '/communicatie/', { waitUntil:'networkidle' }); await p.locator('button:visible', { hasText:/voorbeeld bekijken/i }).first().click(); await p.waitForTimeout(600);
    const kn = p.locator('.toast.show button:visible').first();
    if (await kn.count()) { await kn.click(); await p.waitForTimeout(700); ok(await p.locator('button:visible', { hasText:/voorbeeld bekijken/i }).count() > 0, `${w} px: Ongedaan in de melding zet het voorbeeld weer weg`); }
    else ok(false, `${w} px: geen knop Ongedaan in de melding van Communicatieplan`);
    // Communicatieplan: Stappen opent op stap 1 met velden
    await p.locator('button:visible', { hasText:/voorbeeld bekijken/i }).first().click(); await p.waitForTimeout(700); await p.locator('button:visible', { hasText:/^Stappen$/ }).first().click(); await p.waitForTimeout(600);
    const st = await p.evaluate(() => ({ velden:[...document.querySelectorAll('main textarea, main input[type=text], main input:not([type])')].filter(e => e.getClientRects().length).length, kop:([...document.querySelectorAll('main h2')].find(e => e.getClientRects().length) || {}).innerText }));
    ok(st.velden > 0, `${w} px: Communicatieplan, na het voorbeeld onder Stappen staan er velden om in te typen (${st.velden}, kop "${st.kop}")`);
    const v = p.locator('main textarea:visible, main input[type=text]:visible, main input:not([type]):visible').first(); await v.click(); await v.fill(''); await p.keyboard.type('Proef 7391'); ok((await v.inputValue()) === 'Proef 7391', `${w} px: Communicatieplan, typen in dat veld lukt`);
    ok(!PE.length, `${w} px: geen paginafouten` + (PE.length ? ': ' + PE[0] : '')); await c.close(); }
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
