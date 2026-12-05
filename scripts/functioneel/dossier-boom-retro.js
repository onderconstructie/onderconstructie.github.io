// v17.82, uit de gebruikerstest van v17.75 (I9): het Projectdossier miste de Productboom en de Retro, twee stappen van het projectplan.
// - De Productboom van het project staat in het dossier en in de nota ("Wat leveren we op"); vragen uit het sjabloon tellen niet mee.
// - De Retro staat klaar als "Terugblik van het team", maar gaat pas in de nota als je de schakelaar aanzet (ze is van het team zelf).
// - De nieuwste retro van het project wint; een productboom of retro van een ander project komt er niet in.
// - Zonder die twee staan ze bij "Nog niet ingevuld"; het voorbeeld toont ze allebei; code in een kaartje blijft tekst.
const { chromium } = require('playwright');
(async () => {
  const BASE = process.env.BASE || 'http://127.0.0.1:8970', b = await chromium.launch(); let fout = 0; const ok = (v, t) => { console.log((v ? 'ok   ' : 'FOUT ') + t); if (!v) fout++; };
  const P = 'Digitaal premieloket', dag = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const zaad = (met) => ({ 'oc.project': JSON.stringify({ name: P, since: 1 }),
    'opdracht.v1': JSON.stringify({ opdrachten: [{ id: 'o1', name: P, waarom: 'Aanvragen duren te lang', opleveren: 'Een online loket', doelen: ['Sneller beslissen'] }], current: 'o1' }),
    ...(met ? { 'mindmap.v1': JSON.stringify({ maps: [
        { id: 'm1', name: 'Productboom', proj: P, sjabloon: 'productboom', vorm: 'boom', nodes: [{ text: 'Premieloket', level: 0 }, { text: 'Aanvraagloket', level: 1 }, { text: 'Formulier <img src=x onerror=window.__xss=1>', level: 2 }, { text: 'Wat krijg je van buiten?', level: 1, hint: true }, { text: 'Behandelscherm', level: 1 }] },
        { id: 'm2', name: 'Productboom', proj: 'Ander project', sjabloon: 'productboom', vorm: 'boom', nodes: [{ text: 'Iets anders', level: 0 }, { text: 'Vreemd deel', level: 1 }] },
        { id: 'm3', name: 'Losse ideeën', proj: P, nodes: [{ text: 'Kern', level: 0 }, { text: 'Geen productboom', level: 1 }] }], current: 'm1' }),
      'retro.v1': JSON.stringify({ retros: [
        { id: 'r1', name: P + ' oud', project: P, date: dag(-40), format: 'hrp', cards: [{ id: 'c0', col: 0, text: 'Oude retro', votes: 0 }], actions: [], carried: [] },
        { id: 'r2', name: P + ' nieuw', project: P, date: dag(-3), format: 'gba', cards: [{ id: 'c1', col: 0, text: 'Vroeg getest', votes: 1 }, { id: 'c2', col: 0, text: 'Meeste stemmen', votes: 5 }, { id: 'c3', col: 1, text: 'Te veel mail', votes: 2 }], actions: [{ id: 'a1', text: 'Vaste plek voor beslissingen', who: 'Sara', when: dag(7), done: false }], carried: [] },
        { id: 'r3', name: 'Ander', project: 'Ander project', date: dag(-1), format: 'hrp', cards: [{ id: 'c9', col: 0, text: 'Vreemde retro', votes: 9 }], actions: [], carried: [] }], current: 'r2' }) } : {}) });
  const open = async (z, vp) => { const c = await b.newContext({ viewport: vp || { width: 390, height: 844 }, isMobile: !vp, hasTouch: !vp }); await c.addInitScript(o => { if (sessionStorage.getItem('z')) return; sessionStorage.setItem('z', '1'); for (const k in o) localStorage.setItem(k, o[k]); }, z); const p = await c.newPage(); p.F = []; p.on('pageerror', e => p.F.push(e.message)); await p.goto(BASE + '/dossier/'); await p.waitForTimeout(1500); return p; };
  const tekst = p => p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' '));
  const nota = p => p.evaluate(() => { const n = buildExport.length ? buildExport(true) : buildExport(); const e = n.node || n; return (e.innerText || e.textContent).replace(/\s+/g, ' '); });
  for (const [w, vp] of [['gsm', null], ['laptop', { width: 1366, height: 800 }]]) {
    const p = await open(zaad(true), vp); let t = await tekst(p), n = await nota(p);
    ok(/Wat leveren we op/i.test(t) && /Aanvraagloket/.test(t) && /Behandelscherm/.test(t) && /Formulier/.test(t), w + ': de Productboom van het project staat in het dossier');
    ok(!/Wat krijg je van buiten/.test(t) && !/Vreemd deel/.test(t) && !/Geen productboom/.test(t), w + ': geen sjabloonvraag, geen andere kaart, geen ander project');
    ok(/Wat leveren we op/.test(n) && /Aanvraagloket/.test(n), w + ': de Productboom staat in de nota');
    ok(/Terugblik van het team/i.test(t) && !/Meeste stemmen/.test(n) && !/Terugblik van het team/.test(n), w + ': de Retro staat klaar, maar nog niet in de nota');
    await p.locator('[data-aan="retro"]').click(); await p.waitForTimeout(500); t = await tekst(p); n = await nota(p);
    ok(/Goed/.test(t) && /Beter/.test(t) && /Meeste stemmen/.test(n) && /Te veel mail/.test(n) && /Vaste plek voor beslissingen/.test(n) && /Sara/.test(n), w + ': schakelaar aan: kolommen, kaartjes en acties van de nieuwste retro staan in de nota');
    ok(n.indexOf('Meeste stemmen') < n.indexOf('Vroeg getest') && !/Oude retro/.test(n) && !/Vreemde retro/.test(n), w + ': meeste stemmen eerst; geen oudere retro, geen ander project');
    await p.reload(); await p.waitForTimeout(1200); ok(/Meeste stemmen/.test(await nota(p)), w + ': na herladen staat de Retro nog in de nota');
    { const o = await p.evaluate(() => [...document.querySelectorAll('select[data-keuze="retro"] option')].map(x => x.textContent.trim()).filter(x => x && !/Niet opnemen/.test(x))); ok(o.length >= 2 && new Set(o).size === o.length && o.every(x => / · \d/.test(x)), w + ': twee retro\'s van hetzelfde project staan met hun datum in de keuzelijst (' + o.join(' | ') + ')'); }
    ok(await p.evaluate(() => !window.__xss && !document.querySelector('main img[src="x"]')), w + ': code in een deel blijft tekst');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': de pagina wordt niet breder dan het scherm');
    ok(!p.F.length, w + ': geen fouten' + (p.F[0] ? ' (' + p.F[0] + ')' : '')); await p.context().close();
  }
  let p = await open(zaad(false)); let mis = await p.evaluate(() => [...document.querySelectorAll('.mis-a')].map(a => a.innerText.trim() + '>' + a.getAttribute('href')).join(' | '));
  ok(/Productboom>\.\.\/mindmap\/\?sjabloon=productboom/.test(mis) && /Retro>\.\.\/retro\//.test(mis), 'zonder: Productboom en Retro staan bij "Nog niet ingevuld", met de juiste link');
  ok(!/Wat leveren we op/i.test(await tekst(p)) && !p.F.length, 'zonder: geen leeg blok, geen fouten'); await p.context().close();
  p = await open({}); const vb = p.locator('button:visible, a:visible').filter({ hasText: /voorbeeld/i }).first(); await vb.click(); await p.waitForTimeout(1200);
  const tv = await tekst(p); ok(/Wat leveren we op/i.test(tv) && /Aanvraagloket voor burgers/.test(tv) && /Terugblik van het team/i.test(tv) && /In het voorbeeld ontbreekt niets|Alle tools hebben iets/.test(tv), 'het voorbeeld toont de Productboom en de Retro, en mist niets');
  ok(!p.F.length, 'voorbeeld: geen fouten' + (p.F[0] ? ' (' + p.F[0] + ')' : ''));
  await b.close(); console.log('fouten: ' + fout); process.exit(fout ? 1 : 0);
})();
