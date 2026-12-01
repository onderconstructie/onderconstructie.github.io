// De pictogrammen van de doelen op Start (v17.47): hetzelfde beeld op de tegel en in de tabbalk, en af en toe beweegt er één.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/start-iconen.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const K = ['project', 'proces', 'verandering', 'vergadering'];   // v17.64: vier doelen op Start
async function open(b, opt = {}) { const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block', locale:'nl-BE', reducedMotion:opt.rustig ? 'reduce' : 'no-preference' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
  const p = await c.newPage(); p.PE = []; p.on('pageerror', e => p.PE.push(String(e).slice(0, 120))); if (opt.klok) await p.clock.install();
  await p.goto(B + '/', { waitUntil:'networkidle' }); await p.waitForTimeout(opt.klok ? 0 : 500); return p; }
(async () => { const b = await chromium.launch(); const PE = [];
  // 1. hetzelfde beeld op de tegel en in de tabbalk
  let p = await open(b);
  const beeld = await p.evaluate(() => { const d = sel => [...document.querySelectorAll(sel)].map(e => e.getAttribute('d')).join('|'), vorm = s => s.replace(/[0-9.\s-]+/g, '#');
    return { tegelVl:d('.stile[data-start="verandering"] .icon svg path'), tabVl:d('.tab[data-tab="verandering"] svg path'), tegelHuis:vorm(d('.stile[data-start="project"] .icon svg path')), tabHuis:vorm(d('.tab[data-tab="projecten"] svg path')),
      tegelTafel:document.querySelectorAll('.stile[data-start="vergadering"] .icon svg circle').length, tabTafel:document.querySelectorAll('.tab[data-tab="vergaderen"] svg circle').length, paginaHuis:d('#proj-top .th-ico svg path'), tegelHuisD:d('.stile[data-start="project"] .icon svg path'), plank:!!document.querySelector('.tab[data-tab="projecten"] svg rect') }; });
  ok(beeld.tegelVl && beeld.tegelVl === beeld.tabVl, 'Begeleid een verandering toont de vlinder van het tabblad Verandering');
  ok(beeld.tegelHuis && beeld.tegelHuis === beeld.tabHuis && beeld.plank, 'het tabblad Projecten toont het kaartenhuis van Start een project');
  ok(beeld.paginaHuis && beeld.paginaHuis === beeld.tegelHuisD, 'de kop van de pagina Projecten toont hetzelfde kaartenhuis (v17.48)');
  ok(beeld.tegelTafel === 5 && beeld.tabTafel === 5, 'Leid een vergadering en het tabblad Vergaderen tonen dezelfde tafel');
  // 2. elk van de zes kan bewegen, en de beweging stopt vanzelf
  for (const k of K) { const r = await p.evaluate(async k => { const s = document.querySelector(`.stile[data-start="${k}"]`); if (!s) return null; s.scrollIntoView({ block:'center' }); const wat = window.ocSpeelIcoon(k); await new Promise(r => setTimeout(r, 120));
      const svg = s.querySelector('.icon svg'), loopt = svg.getAnimations({ subtree:true }).length; const voor = svg.getBoundingClientRect(); await new Promise(r => setTimeout(r, 3400));
      return { wat, loopt, klaar:!s.classList.contains('oc-speel') && svg.getAnimations({ subtree:true }).length === 0, breed:Math.round(voor.width), verborgen:[...svg.querySelectorAll('[opacity="0"]')].filter(e => getComputedStyle(e).opacity !== '0').length }; }, k);
    ok(r && r.wat === k && r.loopt > 0 && r.klaar && !r.verborgen, `${k}: het pictogram beweegt (${r && r.loopt} bewegingen) en staat daarna weer stil, zoals het was`); }
  PE.push(...p.PE); await p.context().close();
  // 3. het ritme: de eerste keer na 12 tot 20 seconden, daarna minstens 30 seconden ertussen, nooit twee keer na elkaar hetzelfde
  p = await open(b, { klok:true }); await p.evaluate(() => { window.__sp = []; new MutationObserver(L => L.forEach(m => { if (m.target.classList.contains('oc-speel') && !m.oldValue.includes('oc-speel')) window.__sp.push([Date.now(), m.target.dataset.start]); })).observe(document.body, { subtree:true, attributes:true, attributeFilter:['class'], attributeOldValue:true }); });
  await p.clock.runFor(11000); const a0 = await p.evaluate(() => window.__sp.length); await p.clock.runFor(10000); const a1 = await p.evaluate(() => window.__sp.length);
  ok(a0 === 0 && a1 === 1, `de eerste beweging komt tussen 12 en 20 seconden (na 11 s: ${a0}, na 21 s: ${a1})`);
  await p.clock.runFor(300000); const sp = await p.evaluate(() => window.__sp); const tussen = sp.slice(1).map((x, i) => Math.round((x[0] - sp[i][0]) / 1000));
  ok(sp.length >= 6 && tussen.every(t => t >= 30 && t <= 56), `daarna 30 tot 55 seconden ertussen (${tussen.join(', ')} s)`);
  ok(sp.slice(1).every((x, i) => x[1] !== sp[i][1]) && new Set(sp.map(x => x[1])).size >= 3, 'willekeurig, en nooit twee keer na elkaar hetzelfde (' + sp.map(x => x[1]).join(', ') + ')');
  PE.push(...p.PE); await p.context().close();
  // 4. wie minder beweging vraagt, krijgt er geen
  p = await open(b, { rustig:true }); const rr = await p.evaluate(() => [window.ocSpeelIcoon('project'), document.querySelectorAll('.oc-speel').length]);
  ok(rr[0] === '' && rr[1] === 0, 'minder beweging gevraagd: geen enkel pictogram beweegt'); PE.push(...p.PE); await p.context().close();
  ok(!PE.length, 'geen paginafouten' + (PE.length ? ': ' + PE.slice(0, 3).join(' | ') : ''));
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
