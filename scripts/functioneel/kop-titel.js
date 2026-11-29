// De naam van een tool in de kleine kop op een gsm (v17.48, gedeeld blok oc-kop): een lange naam staat op twee regels in plaats van afgeknipt,
// breekt alleen op een woordgrens, en de kop wordt er niet hoger van. Onder 350 px blijft het één regel met puntjes.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/kop-titel.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const TOOLS = ['/communicatie/', '/gedrag/', '/projectbudget/', '/kennisbank/', '/stakeholders/', '/opdracht/', '/beslissingen/', '/zakmes/werkdagen/', '/visgraat/', '/retro/', '/kanban/'];
async function meet(b, u, w) { const c = await b.newContext({ viewport:{ width:w, height:844 }, serviceWorkers:'block', locale:'nl-BE' }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
  const p = await c.newPage(); await p.goto(B + u, { waitUntil:'networkidle' }); await p.waitForTimeout(300);
  const vb = p.locator('button:visible:has-text("Voorbeeld bekijken"), #example:visible, .oc-vb:visible').first(); if (await vb.count()) { await vb.click().catch(() => {}); await p.waitForTimeout(900); }
  const r = await p.evaluate(() => { const k = document.querySelector('header[data-oc-kop]'), h = k && k.querySelector('h1'); if (!h) return null; const tn = [...h.childNodes].filter(x => x.nodeType === 3 && x.nodeValue.trim())[0]; if (!tn) return null;
    const s = tn.nodeValue, rg = document.createRange(); let y = null, lijnen = 1; const midden = [];
    for (let i = 0; i < s.length; i++) { if (s[i] === '­' || s[i] === ' ') continue; rg.setStart(tn, i); rg.setEnd(tn, i + 1); const q = rg.getClientRects()[0]; if (!q) continue;
      if (y !== null && q.top > y + 4) { lijnen++; if (!/[­ \-]/.test(s.slice(Math.max(0, i - 2), i))) midden.push(s.slice(Math.max(0, i - 4), i + 2)); } y = q.top; }
    return { stand:k.dataset.stand, t:s.replace(/­/g, ''), lijnen, midden, knip:h.scrollWidth > h.clientWidth + 1 || h.scrollHeight > h.clientHeight + 2, kop:Math.round(k.getBoundingClientRect().height), rij:Math.round(h.getBoundingClientRect().height), breed:document.documentElement.scrollWidth }; });
  await c.close(); return r; }
(async () => { const b = await chromium.launch();
  for (const w of [390, 360]) { let twee = 0; for (const u of TOOLS) { const r = await meet(b, u, w); if (!r || r.stand !== 'compact') { ok(false, `${u} op ${w} px: kleine kop niet gevonden`); continue; } if (r.lijnen === 2) twee++;
      ok(!r.knip && r.lijnen <= 2 && !r.midden.length && r.rij <= 44 && r.breed <= w, `${w} px ${u}: "${r.t}" staat er volledig, op ${r.lijnen} regel(s), gebroken op een woordgrens, binnen de 44 px van de kop` + (r.midden.length ? ' (midden in: ' + r.midden.join(', ') + ')' : '') + (r.breed > w ? ' (pagina ' + r.breed + ' px breed)' : '')); }
    ok(twee >= 4, `${w} px: ${twee} lange namen staan op twee regels`); }
  // drie woorden passen niet op twee regels: dan puntjes op de tweede regel, nooit een derde regel
  const pr = await meet(b, '/project-realisme/', 390); ok(pr && pr.lijnen <= 3 && pr.rij <= 44, 'Project Realisme Monitor: hoogstens twee regels zichtbaar (de rest met puntjes)');
  // onder 350 px: één regel
  const sm = await meet(b, '/communicatie/', 320); ok(sm && sm.lijnen === 1, 'op 320 px blijft de naam op één regel');
  // de kop is niet hoger dan bij een korte naam
  const kort = await meet(b, '/retro/', 360), lang = await meet(b, '/communicatie/', 360); ok(kort && lang && lang.kop <= kort.kop, `de kop met een lange naam is niet hoger dan met een korte (${lang && lang.kop} en ${kort && kort.kop} px)`);
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
