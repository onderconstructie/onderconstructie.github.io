// De opmaak breekt niet (v17.71): op veel schermbreedtes, leeg en met werk, in alle tabbladen, bij elke keuze in de zones, in de vensters, en met grotere letters.
// Zoekt: pagina breder dan het scherm, iets buiten beeld, afgekapte tekst zonder puntjes, knoppen die over elkaar liggen,
// het vak met de stappen dat niet gelijk staat, "Wat wil je doen?" dat van grootte verspringt, een gat links bij een lang plan, de naam in de kop onder de knoppen.
// BASE=http://127.0.0.1:8975 node scripts/functioneel/opmaak-breekt-niet.js
const { chromium } = require('playwright'); const B = process.env.BASE || 'http://127.0.0.1:8970';
const VP = [[320,640],[390,844],[768,1024],[900,800],[1024,768],[1366,768],[1920,1080]];
const PROBE = () => { const W = innerWidth, uit = []; const zie = e => { if (!e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.opacity !== '0'; };
  const naam = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  if (document.documentElement.scrollWidth > W + 1) uit.push('OVERLOOP pagina ' + document.documentElement.scrollWidth + '>' + W);
  const alle = [...document.querySelectorAll('body *')].filter(e => !e.closest('svg') && !e.closest('[hidden]') && !e.closest('dialog:not([open])') && zie(e));
  for (const e of alle) { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const s = getComputedStyle(e);
    if (s.position === 'fixed' && r.width >= W - 2) continue;
    // buiten beeld rechts of links (niet in een zijwaarts schuivende container)
    let sc = e.parentElement, schuift = false; while (sc && sc !== document.body) { const cs = getComputedStyle(sc); if (/(auto|scroll|hidden|clip)/.test(cs.overflowX)) { schuift = true; break; } sc = sc.parentElement; }
    if (!schuift && (r.right > W + 1 || r.left < -1)) uit.push('BUITEN ' + naam(e) + ' [' + Math.round(r.left) + ',' + Math.round(r.right) + ']');
    // afgekapte tekst zonder puntjes
    if (e.children.length === 0 && e.textContent.trim().length > 1 && /(hidden|clip)/.test(s.overflow + s.overflowX) && s.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 2) uit.push('KAPT ' + naam(e) + ' "' + e.textContent.trim().slice(0, 30) + '"');
    // tekst breder dan zijn ouder (lange woorden)
    if (e.children.length === 0 && e.textContent.trim() && e.parentElement) { const p = e.parentElement.getBoundingClientRect(); if (r.right > p.right + 3 && !schuift && getComputedStyle(e.parentElement).overflow === 'visible' && s.position === 'static') uit.push('STEEKT UIT ' + naam(e) + ' "' + e.textContent.trim().slice(0, 30) + '" ' + Math.round(r.right - p.right) + 'px'); } }
  // overlappende klikbare elementen
  const modaal = document.querySelector('dialog[open]');
  const vast = e => { let x = e; while (x && x !== document.body) { const p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return true; x = x.parentElement; } return false; };
  const klik = alle.filter(e => e.matches('button, a[href], input, select, [role="button"]') && !e.closest('.sr-only, .rk-sr, #app-toast') && (!modaal || modaal.contains(e)) && !vast(e) && !e.matches('.luik-x.mw-x, #sh-alle'));   // het kruisje op de kaart en "Alle stappen" liggen bewust bovenop hun kaart
  for (let i = 0; i < klik.length; i++) for (let j = i + 1; j < klik.length; j++) { const a = klik[i], b = klik[j]; if (a.contains(b) || b.contains(a)) continue; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left), oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (ox > 4 && oy > 4) uit.push('OVERLAP ' + naam(a) + ' x ' + naam(b) + ' (' + Math.round(ox) + 'x' + Math.round(oy) + ')'); }
  // uitlijning op Start (breed): vak met stappen gelijk met de grote kaart
  const rk = document.querySelector('#rk'), h = document.querySelector('#stiles .stile.sh');
  if (rk && h && zie(rk) && zie(h) && W >= 900) { const d = Math.round(rk.getBoundingClientRect().top - h.getBoundingClientRect().top); if (Math.abs(d) > 1) uit.push('UITLIJN start rk ' + d + 'px'); const sl = document.querySelector('#stiles').getBoundingClientRect(), rr = rk.getBoundingClientRect(); if (rr.bottom < sl.bottom - 2) uit.push('UITLIJN start rk eindigt ' + Math.round(sl.bottom - rr.bottom) + 'px hoger dan links'); }
  const tz = document.querySelector('#tz'); if (tz && zie(tz)) { const r0 = tz.querySelector('.tz-r').getBoundingClientRect(), P = tz.querySelector('.tz-p').getBoundingClientRect(), L = tz.querySelector('.tz-links').getBoundingClientRect(); if (Math.abs(P.top - r0.top) > 1) uit.push('UITLIJN tz top ' + Math.round(P.top - r0.top)); if (P.bottom < L.bottom - 2) uit.push('UITLIJN tz eindigt ' + Math.round(L.bottom - P.bottom) + 'px hoger'); if (P.left < L.right) uit.push('UITLIJN tz overlapt lijst'); }
  // header en tabbalk: overlap met inhoud onderaan
  const tb = document.querySelector('#tabbar'); if (tb && zie(tb) && getComputedStyle(tb).position === 'fixed') { const t = tb.getBoundingClientRect(); const laatste = [...document.querySelectorAll('footer, .ft-meta')].filter(zie).pop(); if (laatste) { document.documentElement.scrollTop = 1e6; const l = laatste.getBoundingClientRect(); if (l.bottom > t.top + 1) uit.push('ONDER TABBALK ' + naam(laatste) + ' ' + Math.round(l.bottom - t.top) + 'px'); document.documentElement.scrollTop = 0; } }
  // de knop op de grote kaart en "Alle stappen" mogen elkaar niet raken
  const cta = document.querySelector('#stiles .sh-knop'), sa = document.querySelector('#sh-alle'); if (cta && sa && zie(cta) && zie(sa)) { const c = cta.getBoundingClientRect(), a = sa.getBoundingClientRect(); if (c.right > a.left - 4 && c.bottom > a.top && c.top < a.bottom) uit.push('OVERLAP Ga verder x Alle stappen'); }
  // v17.71: vaste maten
  const kop = document.querySelector('#start-h'); if (W >= 900 && kop && zie(kop) && getComputedStyle(kop).fontSize !== '34px' && !document.documentElement.style.fontSize && getComputedStyle(document.documentElement).fontSize === '16px') uit.push('KOP Wat wil je doen? ' + getComputedStyle(kop).fontSize);
  const stl = document.querySelector('#stiles'); if (W >= 900 && stl && zie(stl)) { const l = parseFloat(getComputedStyle(stl).getPropertyValue('--sh-lucht')) || 0; if (l > 40.5) uit.push('GAT boven Of kies iets anders ' + Math.round(l) + 'px'); }
  const t = document.querySelector('.site-title .hd-home'), f = document.querySelector('#fase-open'); if (t && f && zie(f)) { const a = t.getBoundingClientRect(), c = f.getBoundingClientRect(); if (a.right > c.left - 2 && a.bottom > c.top && a.top < c.bottom) uit.push('KOP naam schuift onder de knoppen'); }
  return [...new Set(uit)].filter(x => !/iframe/.test(x)); };
const TOESTAND = {
  leeg: () => {},
  vol: () => { const L = TOOLS.filter(t => hasData(t, lsKeys()) === null).map(t => t.id); const u = store.get('usage', {}); L.slice(0, 6).forEach((id, i) => { u[id] = { t:Date.now() - 9000 + i * 1000, n:1 }; }); store.set('usage', u); ['agenda', 'tijdlijn', 'swot', 'raci', 'rondje', 'retro', 'kladblok'].forEach(id => toggleFav(id)); renderRecent(); },
};
(async () => { const b = await chromium.launch(); const fout = []; let n = 0; const ok = (v, t, x) => { n++; console.log((v ? '  ok   ' : '  FOUT ') + t + (v ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); if (!v) fout.push(t); };
  const ronde = async (tn, w, h, zoom) => { const c = await b.newContext({ viewport:{ width:w, height:h }, serviceWorkers:'block', isMobile:w < 800, hasTouch:w < 1100 }); const p = await c.newPage(); const js = []; p.on('pageerror', e => js.push(e.message));
    await p.addInitScript(v => { localStorage.setItem('oc-app.welkom-weg', '1'); if (v) localStorage.setItem('oc-app.paths-started', JSON.stringify(['project'])); }, tn === 'vol');
    await p.goto(B + '/', { waitUntil:'networkidle' }); if (zoom) await p.addStyleTag({ content:'html{font-size:' + zoom + '% !important}' }); await p.waitForTimeout(400); await p.evaluate('(' + TOESTAND[tn].toString() + ')()'); await p.waitForTimeout(400);
    const bev = {}; for (const t of ['start', 'projecten', 'verandering', 'vergaderen']) { await p.evaluate(x => setTab(x), t); await p.waitForTimeout(400); let r = await p.evaluate(PROBE); if (r.length) bev[t] = r;
      if (t !== 'start' && w >= 900) for (const id of await p.$$eval('.tz-r', l => l.map(e => e.dataset.tz))) { await p.click(`.tz-r[data-tz="${id}"]`); await p.waitForTimeout(120); r = await p.evaluate(PROBE); if (r.length) bev[t + ' ' + id] = r; } }
    if (!zoom) for (const [v, open] of [['Alle tools', () => openAlle()], ['Waarom', () => document.querySelector('#waarom-open').click()]]) { await p.evaluate(() => setTab('start')); await p.evaluate('(' + open.toString() + ')()'); await p.waitForTimeout(450); const r = await p.evaluate(PROBE); if (r.length) bev[v] = r; await p.keyboard.press('Escape'); await p.waitForTimeout(250); }
    ok(!Object.keys(bev).length && !js.length, `${tn}, ${w}x${h}${zoom ? ', letters ' + zoom + '%' : ''}: niets breekt`, Object.keys(bev).length ? bev : js); await c.close(); };
  for (const tn of ['leeg', 'vol']) for (const [w, h] of VP) await ronde(tn, w, h);
  for (const [w, h] of [[320, 640], [390, 844], [900, 800], [1366, 768]]) await ronde('vol', w, h, 125);
  console.log(`\n${n} controles, fouten: ${fout.length}`); await b.close(); process.exit(fout.length ? 1 : 0); })();
