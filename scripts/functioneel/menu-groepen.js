// v17.48: vijf tools (Takenbord, Risicomatrix, Betrokkenenradar, Project Radar, Project Realisme Monitor) hebben een element met id="ocMenu";
// het gedeelde bestand sloeg zichzelf daar over. Ze staan nu in de lijst, en het Takenbord mag op een gsm niet breder zijn dan het scherm.
// Het menu achter de drie puntjes (v17.46, /app/oc-menu.js): Download als tegels, Deel of kopieer eronder, en elke knop doet nog wat ze deed.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/menu-groepen.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const fout = []; let n = 0; const ok = (c, m) => { n++; console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout.push(m); };
const MENU = 'header[data-oc-kop] .oc-kop-acties :is([role="menu"], .menu, .ocm)';
async function open(b, u, opt = {}) { const c = await b.newContext({ viewport:opt.vp || { width:390, height:844 }, serviceWorkers:'block', locale:'nl-BE', acceptDownloads:true }); await c.addInitScript(() => { try { localStorage.setItem('oc.welkom', '1'); } catch (e) {} });
  const p = await c.newPage(); p.PE = []; p.on('pageerror', e => p.PE.push(u + ': ' + String(e).slice(0, 120)));
  await p.goto(B + u, { waitUntil:'networkidle' }); await p.waitForTimeout(400);
  if (!opt.leeg) { const vb = p.locator('button:visible:has-text("Voorbeeld bekijken"), #example:visible, .oc-vb:visible').first(); if (await vb.count()) { await vb.click().catch(() => {}); await p.waitForTimeout(900); } }
  return p; }
const menuOpen = async p => { await p.locator('header[data-oc-kop] .oc-kop-acties [aria-haspopup]').first().click(); await p.waitForTimeout(400); };
const beeld = p => p.evaluate(M => { const m = document.querySelector(M), z = e => e.getClientRects().length > 0, zichtTekst = e => [...e.childNodes].filter(c => c.nodeType === 3 || (c.nodeType === 1 && !c.matches('.oc-lang, svg, small'))).map(c => c.textContent).join('').replace(/\s+/g, ' ').trim();
  return { groep:m.hasAttribute('data-oc-m'), rij:[...m.querySelectorAll('button, .oc-m-kop')].filter(z).map(e => e.matches('.oc-m-kop') ? '#' + e.textContent : (e.closest('.oc-m-dl') ? '[' + zichtTekst(e) + ']' : zichtTekst(e))),
    knel:[...m.querySelectorAll('.oc-m-dl > button')].filter(z).filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height < 43).length, uitleg:[...m.querySelectorAll('p')].filter(z).filter(e => /niet terug openen/i.test(e.textContent)).length,
    klad:[...m.querySelectorAll('button')].filter(z).filter(e => /kladblok/i.test(e.textContent)).length, onder:Math.round(m.getBoundingClientRect().bottom), breed:document.documentElement.scrollWidth, groen:[...m.querySelectorAll('.oc-m-dl > button svg')].filter(z).every(s => getComputedStyle(s).color === 'rgb(4, 120, 87)') }; }, MENU);
(async () => { const b = await chromium.launch(); const PE = [];
  // 1. de vaste vorm
  let p = await open(b, '/projectbudget/'); await menuOpen(p); let s = await beeld(p);
  ok(s.groep && s.rij.join(' | ').includes('#Download | [PDF] | [Tekst] | [Afbeelding] | [CSV] | #Deel of kopieer | Open in Kladblok | Kopieer als tekst'), 'Projectbudget: Download met vier tegels in vaste volgorde, daaronder Deel of kopieer (' + s.rij.slice(2).join(' | ') + ')');
  ok(!s.knel && s.groen, 'de tegels zijn 44 px hoog, geen woord is afgeknipt, de pictogrammen zijn groen');
  ok(s.uitleg === 0, 'de uitleg "kan je niet terug openen" staat niet meer in het menu');
  ok(s.klad === 1, 'Open in Kladblok staat er één keer');
  ok(await p.getByRole('menuitem', { name:'Download als PDF' }).count() === 1 && await p.getByRole('menuitem', { name:'Download als tekstdocument' }).count() === 1, 'voor een schermlezer heten de tegels nog Download als PDF en Download als tekstdocument');
  // 2. elke knop doet wat ze deed
  const haal = async (naam, re) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout:15000 }).catch(() => null), p.locator(MENU + ' button:visible', { hasText:naam }).first().click()]); const f = d ? d.suggestedFilename() : ''; ok(re.test(f), `${naam}: geeft een bestand (${f || 'niets'})`); await p.waitForTimeout(300); if (!(await p.locator(MENU + ' button:visible').count())) await menuOpen(p); };
  await haal('Tekst', /\.odt$/); await haal('Afbeelding', /\.png$/); await haal('CSV', /\.csv$/);
  await p.locator(MENU + ' button:visible', { hasText:'Open in Kladblok' }).first().click(); await p.waitForURL(/\/zakmes\/kladblok\//, { timeout:15000 }).catch(() => {});
  ok(/\/zakmes\/kladblok\//.test(p.url()), 'Open in Kladblok: opent Kladblok (' + p.url().replace(B, '') + ')'); await p.waitForTimeout(600);
  ok(/budget|Digitaal|kost/i.test(await p.evaluate(() => document.body.innerText)), 'en de tekst van het budget staat er als notitie');
  PE.push(...p.PE); await p.context().close();
  // 3. met het toetsenbord: Tab loopt de knoppen af in de volgorde waarin je ze ziet, de onzichtbare knop doet niet mee
  p = await open(b, '/projectbudget/'); await p.locator('header[data-oc-kop] .oc-kop-acties [aria-haspopup]').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const gezien = []; for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(40); const t = await p.evaluate(M => { const a = document.activeElement; return a && a.closest(M) ? (a.getClientRects().length ? (a.querySelector('.oc-kort') || a).textContent.replace(/\s+/g, ' ').trim().slice(0, 24) : 'ONZICHTBAAR') : ''; }, MENU); if (t) gezien.push(t); }
  ok(!gezien.includes('ONZICHTBAAR') && gezien.join(' > ').includes('PDF > Tekst > Afbeelding > CSV > Open in Kladblok > Kopieer als tekst'), 'Tab loopt de knoppen af zoals je ze ziet (' + gezien.join(' > ') + ')');
  PE.push(...p.PE); await p.context().close();
  // 4. een leeg begin: Open in Kladblok volgt de knop van de tool
  p = await open(b, '/projectbudget/', { leeg:true }); await menuOpen(p);
  const st = await p.evaluate(M => { const m = document.querySelector(M), e = m.querySelector('[data-oc-klad]'), x = m.querySelector('[data-oc-proxy]'); return e && x ? [e.disabled, x.disabled, e.hidden, x.hidden] : null; }, MENU);
  ok(st && st[0] === st[1] && st[2] === st[3], 'leeg begin: de knop Open in Kladblok is even bruikbaar als die van de tool (' + JSON.stringify(st) + ')');
  PE.push(...p.PE); await p.context().close();
  // 5. andere tools: lange namen als regel, menu's met één download blijven zoals ze waren
  for (const [u, moet] of [['/mindmap/', '[SVG]'], ['/communicatie/', 'Momenten als CSV'], ['/stroom/', 'Bewaar als BPMN'], ['/retro/', 'Tekstbestand (.md)'], ['/zakmes/woordwolk/', 'Download de telling (CSV)'], ['/beslissingen/', 'Bewaar in Kennisbank'], ['/kanban/', '[CSV]'], ['/risico/', 'Bewaar in Kennisbank'], ['/stakeholders/', '[Tekst]'], ['/project-radar/', '[CSV]'], ['/project-realisme/', '[Afbeelding]']]) {
    p = await open(b, u); const geladen = await p.evaluate(() => window.__ocMenuGeladen === true); await menuOpen(p); s = await beeld(p); if (!geladen) s.groep = false; const r = s.rij.join(' | '), iD = s.rij.indexOf('#Download'), iS = s.rij.indexOf('#Deel of kopieer'), iM = s.rij.findIndex(x => x.startsWith(moet));
    ok(s.groep && iD > 0 && iS > iD && iM > iD && !s.knel && s.klad <= 1 && s.breed <= 390 && (s.rij.indexOf('Open bestand') < iD), `${u}: bestand, dan Download, dan Deel of kopieer; "${moet}" staat erbij; niets afgeknipt` + (iM < 0 ? ' (' + r + ')' : ''));
    PE.push(...p.PE); await p.context().close(); }
  for (const u of ['/kaartjes/', '/zakmes/kladblok/', '/bingo/']) { p = await open(b, u); const k = p.locator('header[data-oc-kop] .oc-kop-acties [aria-haspopup]').first(); if (await k.count() && await k.isVisible()) { await menuOpen(p); s = await beeld(p); ok(!s.groep && !s.rij.some(x => x[0] === '#'), u + ': een menu met minder dan twee downloads krijgt geen kopjes'); } PE.push(...p.PE); await p.context().close(); }
  // 6. laptop
  p = await open(b, '/projectbudget/', { vp:{ width:1280, height:800 } }); await menuOpen(p); s = await beeld(p);
  ok(s.groep && !s.knel && s.onder <= 800 && s.breed <= 1280, 'laptop: het menu past, geen tegel afgeknipt'); PE.push(...p.PE); await p.context().close();
  ok(!PE.length, 'geen paginafouten' + (PE.length ? ': ' + PE.slice(0, 3).join(' | ') : ''));
  console.log(`\n${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); await b.close(); process.exit(fout.length ? 1 : 0); })();
