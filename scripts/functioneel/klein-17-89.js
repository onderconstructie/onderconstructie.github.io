// v17.89, kleine bevindingen uit de gebruikerstest van v17.75:
// - Zoeken: "actielijst" vindt tools; "notulen" toont de Vergadernotities eerst.
// - Kantelpunt: meer voortrekkers dan mensen kan niet, het veld toont wat het model gebruikt.
// - Agenda: minuten die niet kunnen (0, 999) springen terug mét een melding.
// - Meetplan: de SMART-letters hebben op een aanraakscherm een tikdoel van 44 px. Rondje: de knop om iemand weg te halen is 44 px.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), PE = [];
  const c = await b.newContext({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, serviceWorkers:'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {} });
  const p = await c.newPage(); p.on('pageerror', e => PE.push(p.url().replace(B, '') + ': ' + String(e).slice(0, 140))); p.on('dialog', d => d.accept());
  const open = async (u, ms) => { await p.goto(B + u, { waitUntil:'networkidle' }); await p.waitForTimeout(ms || 1200); };
  await open('/');
  const z = await p.evaluate(() => ({ a:searchTools('actielijst').map(t => t.id), n:searchTools('notulen').map(t => t.id) }));
  ok(z.a.includes('notities') && z.a.includes('kanban') && z.n[0] === 'notities', 'zoeken: "actielijst" vindt Vergadernotities en Takenbord; "notulen" toont de Vergadernotities eerst (' + z.a.join(',') + ' / ' + z.n.slice(0, 2).join(',') + ')');
  await open('/kantelpunt/'); const vb = p.locator('button:visible').filter({ hasText:/voorbeeld/i }).first(); if (await vb.count()) { await vb.click(); await p.waitForTimeout(700); }
  const kp = p.locator('#groepen .kp-g').first(); if (await kp.count()) { await kp.locator('[data-v="n"]').fill('12'); await kp.locator('[data-v="n"]').blur(); await kp.locator('[data-v="start"]').fill('50'); await kp.locator('[data-v="start"]').blur(); await p.waitForTimeout(500); }
  ok(await kp.count() > 0 && await kp.locator('[data-v="start"]').inputValue() === '12', 'Kantelpunt: 50 voortrekkers in een groep van 12 wordt 12 in het veld (' + (await kp.count() ? await kp.locator('[data-v="start"]').inputValue() : 'geen groep') + ')');
  ok(await p.evaluate(() => !/een paar honderd keer/.test(document.body.textContent)), 'Kantelpunt: de uitleg zegt niet meer "een paar honderd keer" naast "1000 keer"');
  await open('/agenda/'); const vb2 = p.locator('button:visible').filter({ hasText:/voorbeeld/i }).first(); if (await vb2.count()) { await vb2.click(); await p.waitForTimeout(700); }
  const mi = p.locator('#punten [data-f="min"]:visible').first();
  if (await mi.count()) { const was = await mi.inputValue(); await mi.fill('999'); await mi.blur(); await p.waitForTimeout(500);
    const t = await p.evaluate(() => [...document.querySelectorAll('[role="status"], .toast, #toast')].map(e => e.textContent).join(' '));
    ok(await mi.inputValue() === was && /1 tot 480 minuten/.test(t), 'Agenda: 999 minuten springt terug naar ' + was + ', met een melding'); } else ok(false, 'Agenda: geen minutenveld gevonden');
  await open('/meetplan/'); const vb3 = p.locator('button:visible').filter({ hasText:/voorbeeld/i }).first(); if (await vb3.count()) { await vb3.click(); await p.waitForTimeout(800); }
  const sm = await p.evaluate(() => { const l = [...document.querySelectorAll('.oc-sm-l')].find(e => e.getClientRects().length); if (!l) return null; const a = getComputedStyle(l, '::after'), r = l.getBoundingClientRect(); return { doel:r.width + 2 * Math.abs(parseFloat(a.top) || 0), pos:a.position, breed:document.documentElement.scrollWidth <= innerWidth + 1 }; });
  ok(sm && sm.pos === 'absolute' && sm.doel >= 44 && sm.breed, 'Meetplan: het tikdoel van een SMART-letter is ' + (sm ? sm.doel : '?') + ' px, de pagina blijft binnen het scherm');
  await open('/rondje/'); const css = await p.evaluate(() => [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }).filter(r => r.selectorText === '.rd-mens button').map(r => r.style.width + 'x' + r.style.height).join(','));
  ok(/44px x?44px|44pxx44px/.test(css), 'Rondje: de knop om iemand uit het rondje te halen is 44 px (' + css + ')');
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
