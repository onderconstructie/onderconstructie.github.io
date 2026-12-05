// v17.88, kleine bevindingen uit de gebruikerstest van v17.75:
// - Sprintplanning: sprint korter en weer langer maken wist het verlof van het team niet meer (8, 10 en 6 dagen komen terug); zelf een dag aanpassen blijft gelden.
//   Zonder één schatting zegt de tool "Nog niets geschat", niet "Alles past".
// - Tijdlijn: een mijlpaal in een ander jaar toont het jaar; de kiezer belooft geen datum die er niet is.
// - Informatietabel: de titel van Controle noemt ook wat nog aan te vullen is, zodat de som met de groepen klopt.
// - Vergadernotities: een agendapunt verwijderen zegt hoeveel regels meegaan.
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
let fout = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FOUT ') + m); if (!c) fout++; };
(async () => { const b = await chromium.launch(), PE = [];
  const c = await b.newContext({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, serviceWorkers:'block' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
  const p = await c.newPage(); p.on('pageerror', e => PE.push(p.url().replace(B, '') + ': ' + String(e).slice(0, 140))); p.on('dialog', d => d.accept());
  const open = async (u, ms) => { await p.goto(B + u, { waitUntil:'networkidle' }); await p.waitForTimeout(ms || 1200); };
  // Sprintplanning
  await open('/sprint/');
  await p.evaluate(() => { const s = cur(); s.days = 10; s.team = [{ id:'a', name:'An', days:8, pct:100 }, { id:'b', name:'Bert', days:10, pct:50 }, { id:'c', name:'Cas', days:6, pct:75 }]; s.stories = [{ id:'s1', title:'Story zonder schatting', note:'', est:null, rounds:0 }, { id:'s2', title:'Nog een', note:'', est:null, rounds:0 }]; save(); render(); }); await p.waitForTimeout(500);
  const dagen = () => p.evaluate(() => cur().team.map(m => m.days).join(','));
  const zet = async v => { const f = p.locator('#sp-days'); await f.click(); await f.fill(String(v)); await f.blur(); await p.waitForTimeout(400); };
  const st = await p.evaluate(() => document.getElementById('stories').innerText.replace(/\s+/g, ' '));
  ok(/Nog niets geschat/.test(st) && !/Alles past/.test(st), 'Sprintplanning: zonder schatting staat er "Nog niets geschat", niet "Alles past" (' + st.slice(-90) + ')');
  await p.evaluate(() => { cur().stories[0].est = 2; save(); render(); }); await p.waitForTimeout(400);
  const st2 = await p.evaluate(() => document.getElementById('stories').innerText.replace(/\s+/g, ' '));
  ok(/Wat geschat is, past/.test(st2) && /1 story is nog niet geschat/.test(st2) && !/Alles past/.test(st2), 'Sprintplanning: is een deel geschat, dan zegt de tool wat past en wat nog niet geschat is (' + st2.slice(-140) + ')');
  await p.evaluate(() => { cur().stories[1].est = 3; save(); render(); }); await p.waitForTimeout(400); ok(/Alles past/.test(await p.evaluate(() => document.getElementById('stories').innerText)), 'Sprintplanning: alles geschat en het past: "Alles past"');
  await zet(5); const kort = await dagen(); await zet(10); const terug = await dagen();
  ok(kort === '5,5,5' && terug === '8,10,6', 'Sprintplanning: 10 naar 5 en terug naar 10 geeft het verlof terug (' + kort + ' en dan ' + terug + ')');
  await zet(0); await zet(10); ok(await dagen() === '8,10,6', 'Sprintplanning: ook via 0 komt het verlof terug (' + await dagen() + ')');
  await zet(7); await p.evaluate(() => { const e = document.querySelector('.tm[data-id="a"] .tm-days'); e.value = '4'; e.dispatchEvent(new Event('input', { bubbles:true })); e.dispatchEvent(new Event('change', { bubbles:true })); }); await p.waitForTimeout(300); await zet(10);
  ok(await dagen() === '4,10,6', 'Sprintplanning: wat je zelf aanpaste in de kortere sprint, blijft gelden (' + await dagen() + ')');
  await p.reload({ waitUntil:'networkidle' }); await p.waitForTimeout(800); ok(await dagen() === '4,10,6', 'Sprintplanning: na herladen staat het er nog');
  // Tijdlijn
  await open('/tijdlijn/'); const jr = new Date().getFullYear();
  const fj = await p.evaluate(jr => [fmtDagJ(jr + '-12-20'), fmtDagJ((jr + 5) + '-12-31')], jr);
  ok(!/\d{4}/.test(fj[0]) && new RegExp(String(jr + 5)).test(fj[1]), 'Tijdlijn: dit jaar zonder jaartal, een ander jaar met (' + fj.join(' | ') + ')');
  const src = await p.evaluate(() => document.documentElement.innerHTML.includes('Heeft een mijlpaal al een datum, dan komt die mee') && !document.documentElement.innerHTML.includes('Ze komen op deze tijdlijn, met hun datum.'));
  ok(src, 'Tijdlijn: de kiezer belooft alleen een datum als er een is');
  // Informatietabel
  await open('/informatie/'); const vb = p.locator('button:visible, a:visible').filter({ hasText:/voorbeeld/i }).first(); if (await vb.count()) { await vb.click(); await p.waitForTimeout(900); }
  const ct = p.locator('[data-view="controle"]:visible').first(); if (await ct.count()) { await ct.click(); await p.waitForTimeout(600); }
  const it = await p.evaluate(() => { const h = document.getElementById('h-ctl'); if (!h) return null; const kop = h.innerText.replace(/\s+/g, ' '), g = [...document.querySelectorAll('.grp h3 .n')].map(x => +x.textContent || 0).reduce((a, b) => a + b, 0), n = (kop.match(/\d+/g) || []).map(Number).reduce((a, b) => a + b, 0); return { kop, g, n }; });
  ok(it && it.g === it.n, 'Informatietabel: de titel van Controle telt samen wat de groepen tonen (' + (it ? it.kop + ' = ' + it.g : 'geen Controle') + ')');
  // Vergadernotities
  await open('/notities/'); const lk = p.evaluate(() => typeof verwijderRegel === 'function' && document.documentElement.innerHTML.includes(', met ${mee} ${mee === 1 ?'));
  ok(await lk, 'Vergadernotities: de melding bij een verwijderd agendapunt noemt de regels die meegaan');
  ok(!PE.length, 'geen paginafouten' + (PE[0] ? ' (' + PE[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0); })();
