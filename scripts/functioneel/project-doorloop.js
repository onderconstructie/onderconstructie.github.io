// De tools van het stappenplan "Start een project", grondig doorlopen zoals een gebruiker (v17.56).
// Per tool drie soorten controles, en het script eindigt met een foutcode als er één faalt.
//
// WERKT HET (functioneel)
//  - lege start op laptop en gsm: geen fout, niets buiten beeld, er is een knop om te beginnen;
//  - voorbeeld, "Maak er mijn eigen van", herladen: je werk staat er nog;
//  - typen in de zichtbare velden: de tekst blijft staan en zit na herladen in de opslag;
//  - elke downloadknop geeft een bestand dat niet leeg is; bestand bewaren en weer openen geeft hetzelfde werk terug.
// BLIJFT HET VEILIG (veiligheid)
//  - aanvalstekst die je intikt wordt nooit uitgevoerd, ook niet na herladen;
//  - CSV: geen cel begint met een formule; tekstdocument en SVG bevatten de aanvalstekst alleen als gewone tekst;
//  - een vijandig bestand (prototype-vervuiling, verkeerde soorten, afgebroken, reusachtig) geeft geen fout en geen lege pagina;
//  - aanvalstekst in het adres wordt niet uitgevoerd; geen link met javascript:, elke link naar buiten heeft noopener;
//  - de pagina heeft een inhoudsbeleid (CSP) zonder vreemde bronnen, en er vertrekt geen enkel verzoek naar een ander adres.
//  - een lang woord zonder spaties (een geplakte link) maakt op een gsm geen enkele pagina breder dan het scherm.
// BLIJFT WAT WERKTE (regressie)
//  - na alles: vergiftigde gegevens van alle tools samen, elke tool opnieuw open, overnemen uit andere tools: geen fout, niets uitgevoerd.
//
// BASE=http://127.0.0.1:8975 node scripts/functioneel/project-doorloop.js [tool ...]
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const B = process.env.BASE || 'http://127.0.0.1:' + (process.env.PORT || 8970);
const alle = JSON.parse(fs.readFileSync(path.join(__dirname, '../../tools.json'), 'utf8'));
// TRAJECT=proces (of verandering, vergadering, verhaal) doorloopt de tools van dat stappenplan; standaard project.
const TRAJECT = process.env.TRAJECT || 'project';
const stap = t => (t.traject || []).filter(x => x.naam === TRAJECT).map(x => x.stap)[0];
let tools = alle.filter(t => stap(t) !== undefined).sort((a, b) => stap(a) - stap(b));
if (process.argv.length > 2) tools = tools.filter(t => process.argv.slice(2).includes(t.id));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-doorloop-'));
const PAY = `"'><img src=x onerror="window.__x=(window.__x||0)+1"><svg onload="window.__x=(window.__x||0)+1"><script>window.__x=99</script>`;
const FORMULE = `=HYPERLINK("http://voorbeeld.invalid";"klik")`;
const fout = []; let n = 0, nu = '';
const ok = (c, m) => { n++; if (!c) { fout.push(nu + ': ' + m); console.log('  FOUT ' + nu + ': ' + m); } else if (process.env.ALLES) console.log('  ok   ' + nu + ': ' + m); };
const raak = p => p.evaluate(() => ({ x:window.__x || 0, inj:document.querySelectorAll('img[src="x"], svg[onload], script:not([src]):not([type])').length - document.querySelectorAll('head script:not([src]):not([type]), body > script:not([src]):not([type])').length, vuil:({}).vervuild }));
const veilig = async (p, wat) => { const r = await raak(p); ok(!r.x, `${wat}: aanvalstekst is uitgevoerd (${r.x})`); ok(r.vuil === undefined, `${wat}: Object.prototype is vervuild`); return r; };
const leeft = async (p, wat) => { const t = await p.evaluate(() => { const m = document.querySelector('main') || document.body; return m.getClientRects().length ? m.innerText.trim().length : 0; }); ok(t > 30, `${wat}: de pagina is leeg (${t} tekens)`); };
const rust = async (p, ms) => { await p.waitForTimeout(ms); };
const klik = async (p, re) => { const h = await p.evaluateHandle(src => { const re = new RegExp(src, 'i'); return [...document.querySelectorAll('button,a,[role=button],[role=menuitem]')].find(e => e.getClientRects().length && !e.disabled && re.test((e.innerText || '').trim())) || null; }, re.source); const el = h.asElement(); if (!el) return false; await el.click({ timeout:4000 }).catch(() => {}); return true; };
const VB = /^voorbeeld( bekijken| laden)?$|bekijk (eerst )?een voorbeeld/, EIGEN = /maak (er )?mijn eigen( van| dossier)?/;
const eigenOpslag = () => { const m = document.querySelector('meta[name="oc:opslag"]'); const pat = (m ? m.content : '').split(',').map(x => x.trim()).filter(x => x && !x.startsWith('oc.share.') && !x.startsWith('oc.beeld.')); const eigen = k => pat.some(x => x.endsWith('*') ? k.startsWith(x.slice(0, -1)) : k === x); const o = {}; Object.keys(localStorage).filter(eigen).sort().forEach(k => { o[k] = localStorage.getItem(k); }); return JSON.stringify(o); };
// Zichtbaar = het veld heeft een plaats op het scherm. Niet op het attribuut hidden kijken: Stroom en Ideeënkaart tonen op een breed scherm een deel dat hidden draagt.
// vrij = alleen velden voor vrije tekst: geen zoekveld, geen cijferveld, geen veld met een korte grens
const velden = (p, vrij) => p.evaluateHandle(vrij => [...document.querySelectorAll('main input:not([type]), main input[type=text], main input[type=search], main textarea')].filter(e => e.getClientRects().length && !e.disabled && !e.readOnly && !e.closest('[inert],[aria-hidden="true"]') && (!vrij || (e.type !== 'search' && !/numeric|decimal/.test(e.inputMode) && !(e.maxLength > 0 && e.maxLength < 30) && e.offsetWidth > 60))), !!vrij);
// De tools in een eigen repo (Takenbord, Project Radar, Realisme) hebben hetzelfde menu onder een andere id.
const MENU = '#menu-btn, #ocMenuBtn', BEWAAR = '[data-bestand="bewaar"], button[data-oc-term="bewaar"]', OPEN = '[data-bestand="open"], button[data-oc-term="open"]';
const menuOpen = async p => { const k = await p.$(MENU); if (!k) return false; if (await k.getAttribute('aria-expanded') !== 'true') { await k.click().catch(() => {}); await rust(p, 300); } return true; };
const wisAlles = p => p.evaluate(() => { Object.keys(localStorage).forEach(k => { if (k !== 'oc.welkom' && k !== 'oc.project') localStorage.removeItem(k); }); });
const openBestand = async (p, f) => { await menuOpen(p); const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout:6000 }).catch(() => null), p.locator(OPEN).first().click({ timeout:4000 }).catch(() => {})]); if (!fc) { await p.keyboard.press('Escape'); return false; } await fc.setFiles(f); await rust(p, 1200); return true; };
const zip = (f, naam) => { try { return cp.execFileSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nsys.stdout.write(z.read(sys.argv[2]).decode("utf-8"))', f, naam], { maxBuffer:64e6 }).toString(); } catch (e) { return null; } };

(async () => { const b = await chromium.launch(); const samen = {};
  console.log('Stappenplan ' + TRAJECT + ': ' + tools.map(t => t.id).join(', '));
  for (const t of tools) { nu = t.id; const t0 = Date.now();
    const c = await b.newContext({ viewport:{ width:1366, height:900 }, serviceWorkers:'block', acceptDownloads:true, locale:'nl-BE' }); const p = await c.newPage(); const E = [], BUITEN = [], CONS = [];
    p.on('dialog', d => d.accept().catch(() => {})); p.on('pageerror', e => E.push(String(e).slice(0, 160)));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) CONS.push(m.text().slice(0, 140)); });
    p.on('request', r => { const u = r.url(); if (!u.startsWith(B) && !/^(data|blob|about):/.test(u)) BUITEN.push(u.slice(0, 100)); });
    p.on('popup', q => q.close().catch(() => {}));
    await p.addInitScript(() => { try { if (!localStorage.getItem('oc.welkom')) { localStorage.setItem('oc.welkom', '1'); localStorage.setItem('oc.project', JSON.stringify({ name:'Alfa', since:1 })); } } catch (e) {} window.print = () => { window.__druk = (window.__druk || 0) + 1; }; });
    try {
      // Dossier en Cockpit maken zelf niets: ze lezen de andere tools. Ze krijgen daarom het (al vergiftigde) werk van de tools die al doorlopen zijn.
      const LEEST = ['dossier', 'cockpit'].includes(t.id);
      if (LEEST) { const voor = {}; Object.values(samen).forEach(s => { if (s && s.opslag) Object.assign(voor, s.opslag); }); await p.goto(B + '/privacy/', { waitUntil:'networkidle' }); await p.evaluate(o => { Object.entries(o).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }); }, voor); }
      // 1. lege start, laptop en gsm
      for (const w of [1366, 390]) { await p.setViewportSize({ width:w, height:w > 500 ? 900 : 780 }); await p.goto(B + t.path, { waitUntil:'networkidle', timeout:30000 }); await rust(p, 400);
        ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `lege start op ${w} px: de pagina is breder dan het scherm`);
        ok(await p.evaluate(() => [...document.querySelectorAll('main button, main a, main input, main textarea')].some(e => e.getClientRects().length)), `lege start op ${w} px: niets om mee te beginnen`); await leeft(p, `lege start op ${w} px`); }
      await p.setViewportSize({ width:1366, height:900 });
      const csp = await p.evaluate(() => { const m = document.querySelector('meta[http-equiv="Content-Security-Policy"]'); return m ? m.content : ''; });
      ok(/default-src 'self'/.test(csp) && /object-src 'none'/.test(csp) && /base-uri 'self'/.test(csp) && !/https?:|\*/.test(csp), `inhoudsbeleid (CSP) ontbreekt of laat vreemde bronnen toe: ${csp.slice(0, 80)}`);
      // 2. aanvalstekst in het adres
      await p.goto(B + t.path + '?q=' + encodeURIComponent(PAY) + '&project=' + encodeURIComponent(PAY) + '#' + encodeURIComponent(PAY), { waitUntil:'networkidle' }); await rust(p, 400); await veilig(p, 'aanvalstekst in het adres'); await leeft(p, 'aanvalstekst in het adres');
      await p.goto(B + t.path, { waitUntil:'networkidle' }); await rust(p, 300);
      // 3. voorbeeld, eigen maken, herladen
      const vb = await klik(p, VB); await rust(p, 900); let eigen = false;
      if (vb) { eigen = await klik(p, EIGEN); await rust(p, 1200); }
      else { await klik(p, /^begin|^start|^nieuw/); await rust(p, 800); }
      const o1 = await p.evaluate(eigenOpslag);
      if (vb && eigen && o1 !== '{}') { await p.reload({ waitUntil:'networkidle' }); await rust(p, 700); ok(await p.evaluate(eigenOpslag) === o1, 'het eigen gemaakte voorbeeld is na herladen veranderd of weg'); }
      // 4. typen: gewone tekst blijft staan en wordt bewaard
      let h, aantal; const MERK = 'Zeker ' + t.id.replace(/\W/g, '') + ' 7391';
      const bewaard = m => p.evaluate(m => Object.keys(localStorage).some(k => (localStorage.getItem(k) || '').includes(m)), m);
      // Sommige tools vragen meer dan één veld voor je iets toevoegt, of hebben alleen cijfervelden: die krijgen hun eigen weg.
      const RECEPT = {
        tijdlijn:async () => { await p.fill('#add-text', MERK); await p.fill('#add-date', '2027-03-15'); await p.press('#add-date', 'Enter'); return MERK; },
        projectbudget:async () => { await p.fill('#name', MERK); await p.fill('#bedrag', '1250'); await p.press('#bedrag', 'Enter'); return MERK; },
        kanban:async () => { await p.locator('.add-card-btn:visible').first().click(); await rust(p, 500); await p.keyboard.type(MERK, { delay:5 }); await p.keyboard.press('Enter'); return MERK; },
        communicatie:async () => { await p.locator('button:visible', { hasText:/^Stappen$/ }).first().click(); await rust(p, 500); await p.locator('button:visible', { hasText:/Vertrek/ }).first().click(); await rust(p, 600); const v = p.locator('main textarea:visible, main input[type=text]:visible, main input:not([type]):visible').first(); await v.fill(MERK); await v.press('Tab'); return MERK; },
        'check-in':async () => { await p.locator('button:visible, summary:visible', { hasText:/Vraag, duur en sprekers/ }).first().click(); await rust(p, 500); await p.fill('#q-in', MERK); await p.press('#q-in', 'Tab'); return MERK; },
        'project-realisme':async () => { await p.fill('#optimistic', '41.75'); await p.press('#optimistic', 'Tab'); return '41.75'; } };
      if (RECEPT[t.id]) { let m = null; try { m = await RECEPT[t.id](); } catch (e) { ok(false, 'iets toevoegen lukt niet: ' + String(e).slice(0, 120)); } await rust(p, 1000);
        if (m) { ok(await bewaard(m), 'wat je toevoegt wordt niet bewaard'); await p.reload({ waitUntil:'networkidle' }); await rust(p, 700); ok(await bewaard(m), 'wat je toevoegt is na herladen weg'); } }
      else { h = await velden(p, true); aantal = await h.evaluate(a => a.length);
        if (aantal) { const ix = await h.evaluate(a => Math.max(0, a.findIndex(e => e.value.trim().length > 2))); const v = (await h.getProperty(String(ix))).asElement(); await v.scrollIntoViewIfNeeded().catch(() => {}); await v.click({ timeout:3000 }).catch(() => {}); await v.fill('').catch(() => {}); await p.keyboard.type(MERK, { delay:5 });
          const getypt = await p.evaluate(() => document.activeElement && 'value' in document.activeElement ? document.activeElement.value : null);
          ok(getypt === MERK, `typen in een tekstveld lukt niet (er staat: ${String(getypt).slice(0, 40)})`); await p.keyboard.press('Enter'); await rust(p, 250); await p.keyboard.press('Tab'); await rust(p, 900);   // Enter: een veld om iets toe te voegen bewaart pas dan
          ok(await bewaard(MERK), 'wat je typt wordt niet bewaard'); await p.reload({ waitUntil:'networkidle' }); await rust(p, 700); ok(await bewaard(MERK), 'wat je typt is na herladen weg'); }
        else if (!['dossier', 'cockpit', 'oefen'].includes(t.id)) ok(false, 'geen tekstveld gevonden om in te typen'); }   // Oefen je verhaal leest de Verhaalkaart
      // 5. aanvalstekst intikken in de velden (hoogstens 8), dan kijken, dan herladen
      // Eerst alleen de velden voor vrije tekst: cijfervelden met onzin erin geven (terecht) geen uitkomst, en dan valt er niets te downloaden. Die komen na de downloads (stap 6b).
      h = await velden(p, true); aantal = await h.evaluate(a => a.length); let gevuld = 0;
      for (let i = 0; i < Math.min(aantal, 8); i++) { h = await velden(p, true); const v = (await h.getProperty(String(i))).asElement(); if (!v) break; try { await v.fill((i ? '' : FORMULE) + PAY, { timeout:2500 }); await v.dispatchEvent('change'); gevuld++; } catch (e) {} await rust(p, 120); }
      await p.keyboard.press('Tab').catch(() => {}); await rust(p, 900); await veilig(p, `aanvalstekst in ${gevuld} velden`);
      await p.reload({ waitUntil:'networkidle' }); await rust(p, 800); await veilig(p, 'aanvalstekst na herladen'); await leeft(p, 'aanvalstekst na herladen');
      const links = await p.evaluate(() => ({ js:[...document.querySelectorAll('a[href]')].filter(a => /^\s*javascript:/i.test(a.getAttribute('href'))).length, open:[...document.querySelectorAll('a[target="_blank"]')].filter(a => !/noopener/.test(a.rel)).map(a => a.getAttribute('href')).slice(0, 3) }));
      ok(!links.js, `${links.js} link(s) met javascript:`); ok(!links.open.length, `link naar buiten zonder noopener: ${links.open.join(' ')}`);
      // 5b. zeker zijn dat de aanvalstekst ook echt in het werk zit voor we downloaden: elke vrije tekst (met een spatie erin, dus geen code of soort)
      //     in de eigen opslag krijgt een formule vooraan en de aanvalstekst achteraan. Een veld om iets toe te voegen bewaart immers pas na Enter.
      const gif = await p.evaluate(({ PAY, FORMULE }) => { const m = document.querySelector('meta[name="oc:opslag"]'); const pat = (m ? m.content : '').split(',').map(x => x.trim()).filter(x => x && !x.startsWith('oc.share.') && !x.startsWith('oc.beeld.')); const eigen = k => pat.some(x => x.endsWith('*') ? k.startsWith(x.slice(0, -1)) : k === x);
        let n = 0; const om = v => typeof v === 'string' ? (/\s/.test(v.trim()) && !/^\d{4}-\d\d-\d\d/.test(v) ? (n++, (n % 2 ? FORMULE : '') + v + PAY) : v) : Array.isArray(v) ? v.map(om) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, om(w)])) : v;
        Object.keys(localStorage).filter(eigen).forEach(k => { try { const j = JSON.parse(localStorage.getItem(k)); if (j && typeof j === 'object') localStorage.setItem(k, JSON.stringify(om(j))); } catch (e) {} }); return n; }, { PAY, FORMULE });
      await p.reload({ waitUntil:'networkidle' }); await rust(p, 800); await veilig(p, `aanvalstekst in ${gif} bewaarde teksten`); await leeft(p, 'aanvalstekst in de bewaarde teksten');
      // 6. elke downloadknop
      // Elke knop draagt haar term (data-oc-term, gezet door /app/oc-menu.js). Per term één keer downloaden; PDF gaat via afdrukken en Kladblok opent een andere tool.
      const termen = await p.evaluate(() => [...new Set([...document.querySelectorAll('button[data-oc-term]')].map(e => e.dataset.ocTerm))]);
      const GEEN_DOWNLOAD = ['pdf', 'klad', 'open', 'bewaar', 'kopie', 'deel', 'link', 'wis', 'mail', 'druk'];   // bewaar en open komen in stap 7
      const knoppen = termen.filter(x => !GEEN_DOWNLOAD.includes(x)); const NIET = (samen.__termen = samen.__termen || new Set()); termen.forEach(x => NIET.add(x));
      const bestanden = [];
      for (const naam of knoppen) { const zoek = async () => { const hh = await p.evaluateHandle(nm => [...document.querySelectorAll(`button[data-oc-term="${nm}"]`)].find(e => e.getClientRects().length && !e.disabled) || null, naam); return hh.asElement(); };
        await p.keyboard.press('Escape'); await rust(p, 150); let k = await zoek(); if (!k) { await menuOpen(p); k = await zoek(); }
        if (!k) { ok(false, `de knop voor "${naam}" bestaat, maar is nergens te bereiken`); continue; }
        const voorTekst = await p.evaluate(() => document.body.innerText.split('\n').map(x => x.trim()).filter(Boolean));
        // De melding van de tool is na enkele seconden weer weg: lees ze kort na de tik, niet pas als het wachten op een bestand afloopt.
        const nieuw = () => p.evaluate(v => document.body.innerText.split('\n').map(x => x.trim()).filter(x => x && !v.includes(x)).join(' / ').slice(0, 120), voorTekst).catch(() => '');
        const [dl, , z1, z2] = await Promise.all([p.waitForEvent('download', { timeout:12000 }).catch(() => null), k.click({ timeout:4000 }).catch(() => {}), p.waitForTimeout(500).then(nieuw), p.waitForTimeout(1500).then(nieuw)]);
        if (!dl) { const zegt = z1.length > z2.length ? z1 : z2;
          // Geen bestand mag, als de tool zegt waarom (bv. "Zet eerst de namen erin"). Een knop die niets doet en niets zegt, is een fout.
          ok(zegt.length > 5, `de knop "${naam}" geeft geen bestand en zegt niet waarom`); if (zegt.length > 5) (samen.__uitleg = samen.__uitleg || []).push(t.id + ' ' + naam + ': ' + zegt.slice(0, 60)); await p.keyboard.press('Escape'); continue; }
        const f = path.join(TMP, t.id.replace(/\W/g, '') + '-' + bestanden.length + '-' + dl.suggestedFilename().replace(/[^\w.\-]/g, '_')); await dl.saveAs(f); const gr = fs.statSync(f).size; bestanden.push(f);
        ok(gr > 200, `"${naam}" geeft een leeg bestand (${gr} bytes)`); ok(!/[<>"']/.test(dl.suggestedFilename()), `bestandsnaam met vreemde tekens: ${dl.suggestedFilename()}`);
        const ext = f.split('.').pop().toLowerCase();
        if (ext === 'csv') { const txt = fs.readFileSync(f, 'utf8').replace(/^﻿/, ''); const cellen = []; { let c = '', q = false; for (let i = 0; i < txt.length; i++) { const ch = txt[i]; if (q) { if (ch === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === ';' || ch === '\n' || ch === '\r') { cellen.push(c); c = ''; } else c += ch; } cellen.push(c); }
          ok(cellen.some(x => x.includes('HYPERLINK')), 'CSV: de proef met de formule zit niet in het bestand, de controle zegt dus niets');
          const gevaar = cellen.filter(x => /^[=@]/.test(x) || /^[+\-](?!\d)/.test(x) && x.length > 1); ok(!gevaar.length, `CSV: ${gevaar.length} cel(len) beginnen met een formule, bv. ${String(gevaar[0]).slice(0, 30)}`); }
        if (ext === 'odt') { const x = zip(f, 'content.xml'); ok(x !== null && x.length > 200, 'tekstdocument: de inhoud is niet te lezen'); if (x) { ok(!/<img\s+src=x|<svg\s+onload|<script>/i.test(x), 'tekstdocument: aanvalstekst staat er als opmaak in, niet als tekst');
            const goed = await p.evaluate(s => !new DOMParser().parseFromString(s, 'application/xml').querySelector('parsererror'), x); ok(goed, 'tekstdocument: de inhoud is geen geldige XML'); } }
        if (ext === 'svg') { const x = fs.readFileSync(f, 'utf8'); const r = await p.evaluate(s => { const d = new DOMParser().parseFromString(s, 'image/svg+xml'); return { fout:!!d.querySelector('parsererror'), kwaad:d.querySelectorAll('script, foreignObject img, [onload], [onerror], img').length }; }, x); ok(!r.fout, 'SVG: geen geldige XML'); ok(!r.kwaad, `SVG: ${r.kwaad} uitvoerbare delen`); }
        await rust(p, 300); await veilig(p, `na "${naam}"`); }
      // Na een keuze in het menu is het menu dicht: dan mag de knop niet "uitgeklapt" blijven zeggen (een schermlezer leest dat voor).
      { await p.keyboard.press('Escape'); await rust(p, 200); const m = await p.evaluate(sel => { const k = document.querySelector(sel); if (!k || k.getAttribute('aria-expanded') !== 'true') return ''; const id = k.getAttribute('aria-controls'); const mn = (id && document.getElementById(id)) || document.querySelector('#menu, #ocMenu'); return mn && mn.getClientRects().length && getComputedStyle(mn).visibility !== 'hidden' && getComputedStyle(mn).opacity !== '0' ? '' : 'dicht'; }, MENU); ok(m !== 'dicht', 'het menu is dicht, maar de knop zegt nog "uitgeklapt" (aria-expanded)'); }
      const KLOK = ['check-in'].includes(t.id);   // een klok: niets te downloaden, geen bestand
      ok(knoppen.length > 0 || KLOK || t.id === 'dossier' || t.id === 'cockpit', 'geen enkele downloadknop gevonden'); samen[t.id] = { knoppen:knoppen.length, velden:gevuld, gif };
      // 6b. nu ook de cijfervelden, zoekvelden en korte velden: aanvalstekst erin, kijken, herladen
      { let hh = await velden(p), nn = await hh.evaluate(a => a.length), extra = 0; for (let i = 0; i < Math.min(nn, 10); i++) { hh = await velden(p); const v = (await hh.getProperty(String(i))).asElement(); if (!v) break; try { await v.fill(FORMULE + PAY, { timeout:2000 }); await v.dispatchEvent('change'); extra++; } catch (e) {} await rust(p, 80); }
        await p.keyboard.press('Tab').catch(() => {}); await rust(p, 700); await veilig(p, `aanvalstekst in alle ${extra} velden, ook de cijfervelden`); const e0 = E.length; await p.reload({ waitUntil:'networkidle' }); await rust(p, 700); await veilig(p, 'aanvalstekst in de cijfervelden, na herladen'); await leeft(p, 'aanvalstekst in de cijfervelden, na herladen'); ok(E.length === e0, `fout na aanvalstekst in de cijfervelden: ${E[e0]}`); }
      // 7. bestand bewaren en weer openen
      await menuOpen(p); const [bw] = await Promise.all([p.waitForEvent('download', { timeout:8000 }).catch(() => null), p.locator(BEWAAR).first().click({ timeout:4000 }).catch(() => {})]); await p.keyboard.press('Escape');
      if (bw) { const f = path.join(TMP, t.id.replace(/\W/g, '') + '-werk.json'); await bw.saveAs(f); const voor = await p.evaluate(eigenOpslag); let j = null; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) {} ok(!!j, 'het bewaarde bestand is geen geldige JSON');
        await wisAlles(p); await p.reload({ waitUntil:'networkidle' }); await rust(p, 500);
        if (await openBestand(p, f)) { await rust(p, 600); await veilig(p, 'bestand met aanvalstekst openen'); const na = await p.evaluate(eigenOpslag); ok(na !== '{}' && Math.abs(na.length - voor.length) <= Math.max(40, voor.length * 0.05), `bestand openen geeft niet hetzelfde werk terug (${voor.length} tekens bewaard, ${na.length} terug)`); }
        else ok(false, 'bestand openen: geen kiezer');
        // 8. vijandige bestanden
        if (j) { const vals = { 'prototype-vervuiling':'{"__proto__":{"vervuild":1},"constructor":{"prototype":{"vervuild":1}},' + JSON.stringify(j).slice(1),
            'verkeerde soorten':JSON.stringify((function om(v) { return typeof v === 'string' ? { a:1 } : typeof v === 'number' ? 'NaN' : typeof v === 'boolean' ? 'ja' : Array.isArray(v) ? (v.length ? { 0:om(v[0]) } : 'leeg') : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, om(w)])) : v; })(j)),
            'lijsten worden tekst':JSON.stringify((function om(v) { return Array.isArray(v) ? 'x' : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, om(w)])) : v; })(j)),
            'alles is null':JSON.stringify((function om(v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, om(w)])) : null; })(j)),
            'afgebroken':JSON.stringify(j).slice(0, Math.floor(JSON.stringify(j).length / 2)), 'geen werk':'[1,2,3]', 'leeg bestand':'',
            'reusachtige tekst':JSON.stringify((function om(v, d) { return typeof v === 'string' && !d.klaar ? (d.klaar = 1, 'A'.repeat(3e6)) : Array.isArray(v) ? v.map(x => om(x, d)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, om(w, d)])) : v; })(j, {})) };
          for (const [soort, inhoud] of Object.entries(vals)) { const g = path.join(TMP, t.id.replace(/\W/g, '') + '-kwaad.json'); fs.writeFileSync(g, inhoud); const e0 = E.length;
            await p.goto(B + t.path, { waitUntil:'networkidle' }); await rust(p, 300); if (!await openBestand(p, g)) { ok(false, `vijandig bestand (${soort}): geen kiezer`); continue; }
            await rust(p, soort === 'reusachtige tekst' ? 1500 : 300); ok(E.length === e0, `vijandig bestand (${soort}): fout op de pagina: ${E[e0]}`); await veilig(p, `vijandig bestand (${soort})`); await leeft(p, `vijandig bestand (${soort})`);
            await p.reload({ waitUntil:'networkidle' }).catch(() => {}); await rust(p, 500); ok(E.length === e0, `vijandig bestand (${soort}), na herladen: ${E[e0]}`); await leeft(p, `vijandig bestand (${soort}), na herladen`); await veilig(p, `vijandig bestand (${soort}), na herladen`); }
          await wisAlles(p); await p.goto(B + t.path, { waitUntil:'networkidle' }); await rust(p, 300); await openBestand(p, f); await rust(p, 500); } }
      else if (t.id !== 'cockpit' && t.id !== 'check-in') ok(false, 'bestand bewaren geeft geen bestand');
      ok(!E.length, `fout op de pagina: ${E.slice(0, 2).join(' | ')}`); ok(!CONS.length, `fout in de console: ${CONS.slice(0, 2).join(' | ')}`); ok(!BUITEN.length, `verzoek naar een ander adres: ${BUITEN.slice(0, 2).join(' ')}`);
      samen[t.id].opslag = await p.evaluate(() => { const o = {}; Object.keys(localStorage).forEach(k => { o[k] = localStorage.getItem(k); }); return o; });
    } catch (e) { ok(false, 'de doorloop brak af: ' + String(e).slice(0, 160)); }
    console.log(`  ${t.id.padEnd(18)} klaar in ${Math.round((Date.now() - t0) / 1000)} s` + (samen[t.id] ? `, ${samen[t.id].knoppen} downloadknoppen, aanvalstekst in ${samen[t.id].velden} velden en ${samen[t.id].gif} bewaarde teksten` : '')); await c.close(); }

  // 9. alles samen: de gegevens van alle tools in één toestel, vergiftigd, elke tool opnieuw open, overnemen uit andere tools
  nu = 'samen'; const c = await b.newContext({ viewport:{ width:1366, height:900 }, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage(); const E = [];
  p.on('dialog', d => d.accept().catch(() => {})); p.on('pageerror', e => E.push(String(e).slice(0, 160)));
  const alles = {}; Object.values(samen).forEach(s => { if (s && s.opslag) Object.assign(alles, s.opslag); });
  await p.goto(B + '/privacy/', { waitUntil:'networkidle' });
  const gif = await p.evaluate(({ alles, PAY }) => { let n = 0; const gif = v => typeof v === 'string' ? (n++, v + PAY) : Array.isArray(v) ? v.map(gif) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, gif(w)])) : v;
    Object.entries(alles).forEach(([k, v]) => { if (k === 'oc.welkom') { localStorage.setItem(k, v); return; } try { const j = JSON.parse(v); localStorage.setItem(k, j && typeof j === 'object' ? JSON.stringify(gif(j)) : v); } catch (e) { localStorage.setItem(k, v); } }); return n; }, { alles, PAY });
  console.log(`  samen: ${Object.keys(alles).length} sleutels, ${gif} teksten vergiftigd`);
  for (const t of tools) { nu = 'samen/' + t.id; const e0 = E.length; await p.goto(B + t.path, { waitUntil:'networkidle', timeout:30000 }).catch(() => {}); await rust(p, 700); await veilig(p, 'vergiftigde gegevens van alle tools'); await leeft(p, 'vergiftigde gegevens van alle tools');
    for (let i = 0; i < 3; i++) { if (!await klik(p, /neem over|overnemen|haal .* op|werk bij|uit andere tools/)) break; await rust(p, 600); await veilig(p, 'overnemen uit andere tools');
      await p.evaluate(() => { document.querySelectorAll('.ocs input[type=checkbox]').forEach(e => { if (!e.checked) e.click(); }); }); await klik(p, /^neem .*over|^overnemen|^voeg toe|^ok$/); await rust(p, 600); await veilig(p, 'na overnemen'); await p.keyboard.press('Escape'); }
    ok(E.length === e0, `fout met vergiftigde gegevens: ${E[e0]}`); }
  await c.close();
  // 10. een lang woord zonder spaties (een geplakte link) in elke vrije tekst, op een gsm: geen pagina wordt breder dan het scherm
  { nu = 'lang woord'; const LANG = 'Projectplan' + 'x'.repeat(140); const c = await b.newContext({ viewport:{ width:390, height:780 }, serviceWorkers:'block', locale:'nl-BE' }); const p = await c.newPage(); const E = []; p.on('pageerror', e => E.push(String(e).slice(0, 160))); p.on('dialog', d => d.accept().catch(() => {}));
    await p.goto(B + '/privacy/', { waitUntil:'networkidle' });
    await p.evaluate(({ alles, LANG, PAY }) => { const om = v => typeof v === 'string' ? (v = v.split(PAY).join('').replace(/^=HYPERLINK\([^)]*\)/, ''), /\s/.test(v.trim()) && !/^\d{4}-\d\d-\d\d/.test(v) ? v + ' ' + LANG : v) : Array.isArray(v) ? v.map(om) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, om(w)])) : v;
      Object.entries(alles).forEach(([k, v]) => { try { const j = JSON.parse(v); localStorage.setItem(k, j && typeof j === 'object' && !/^oc\.(welkom|project)$/.test(k) ? JSON.stringify(om(j)) : v); } catch (e) { localStorage.setItem(k, v); } }); }, { alles, LANG, PAY });
    for (const t of tools) { nu = 'lang woord/' + t.id; await p.goto(B + t.path, { waitUntil:'networkidle', timeout:30000 }).catch(() => {}); await rust(p, 700);
      const r = await p.evaluate(() => ({ sw:document.documentElement.scrollWidth, w:innerWidth, er:/x{60}/.test(document.body.innerText + [...document.querySelectorAll('input,textarea')].map(e => e.value).join(' ')) }));
      let waar = ''; if (r.sw > r.w + 1) waar = await p.evaluate(() => { const W = innerWidth, sw = () => document.documentElement.scrollWidth; const pad = []; let cur = document.body;
        for (let d = 0; d < 14; d++) { let sch = null; for (const k of [...cur.children]) { const oud = k.style.display; k.style.setProperty('display', 'none', 'important'); const na = sw(); k.style.display = oud; if (na <= W + 1) { sch = k; break; } } if (!sch) break; pad.push(sch.tagName.toLowerCase() + (sch.id ? '#' + sch.id : '') + '.' + String(sch.className.baseVal !== undefined ? sch.className.baseVal : sch.className).split(' ').slice(0, 2).join('.')); cur = sch; } return pad.slice(-4).join(' > '); });
      ok(r.sw <= r.w + 1, `een lang woord maakt de pagina breder dan het scherm (${r.sw} px op ${r.w}), door: ${waar}`); if (!r.er && process.env.ALLES) console.log('  let op ' + t.id + ': het lange woord staat niet op het scherm'); }
    ok(!E.length, `fout met lange woorden: ${E[0]}`); await c.close(); }
  await b.close(); if (process.env.HOU) console.log('bestanden in ' + TMP); else try { fs.rmSync(TMP, { recursive:true, force:true }); } catch (e) {}
  if (samen.__uitleg) console.log('  geen bestand, wel uitleg: ' + samen.__uitleg.join(' | '));
  console.log('  termen op de knoppen: ' + [...(samen.__termen || [])].join(', '));
  console.log(`\n${tools.length} tools, ${n} controles, fouten: ${fout.length}`); fout.forEach(f => console.log('  - ' + f)); process.exit(fout.length ? 1 : 0); })();
