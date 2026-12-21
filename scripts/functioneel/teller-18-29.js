// De bezoekcijfers (v18.29, /app/oc-teller.js en /app/teller.html): wat er naar buiten gaat, is het pad van de tool en de website van herkomst, meer niet.
// - inhoud in het adres (?van=, #...) gaat nooit mee; een vooraf geladen stap telt niet; dezelfde tool telt één keer;
// - niet geteld: een browser die vraagt om niet gevolgd te worden, een test (webdriver), een ander adres, /budget;
// - de tools zelf mogen nog altijd niets naar buiten sturen; de privacytekst klopt ermee.
// Draait op https://onderconstructie.app, maar elk verzoek krijgt zijn antwoord uit deze map: er gaat niets echt naar buiten.
// node scripts/functioneel/teller-18-29.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), H = 'https://onderconstructie.app';
const SOORT = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.json':'application/json', '.css':'text/css', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.woff':'font/woff', '.png':'image/png', '.webmanifest':'application/json' };
let fout = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FOUT ') + m); if (!c) fout++; };
(async () => {
  const bron = fs.readFileSync(path.join(ROOT, 'app/teller.html'), 'utf8');
  const adressen = [...bron.matchAll(/https:\/\/([\w-]+)\.goatcounter\.com\/count/g)].map(m => m[1]);
  ok(adressen.length === 2 && adressen[0] === adressen[1], 'teller.html: hetzelfde adres in de beveiligingsregel en in de code (' + adressen.join(', ') + ')');
  const b = await chromium.launch();
  const nieuw = async (o = {}) => {
    const c = await b.newContext({ viewport:{ width:390, height:844 }, serviceWorkers:'block', locale:'nl-BE' }), uit = [], PE = [];
    await c.addInitScript(o => { try { localStorage.setItem('oc-app.welkom-weg', '1'); } catch (e) {}
      if (!o.test) Object.defineProperty(Navigator.prototype, 'webdriver', { get:() => false });
      if (o.gpc) Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get:() => true, configurable:true });
      if (o.dnt) Object.defineProperty(Navigator.prototype, 'doNotTrack', { get:() => '1' }); }, o);
    await c.route('**/*', r => { const u = new URL(r.request().url());
      if (/\.goatcounter\.com$/.test(u.hostname)) { uit.push({ u, kop:r.request().headers(), body:r.request().postData() }); return r.fulfill({ status:200, contentType:'image/gif', body:'' }); }
      if (u.origin !== H && u.origin !== 'https://kopie.example') { if (u.origin === 'https://www.google.com') return r.fulfill({ contentType:'text/html', body:'<a id="a" href="' + H + (o.naar || '/') + '" referrerpolicy="unsafe-url">x</a>' }); uit.push({ u, vreemd:true }); return r.abort(); }
      let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status:404, contentType:'text/html', body:'niet gevonden' });
      let body = fs.readFileSync(f); if (u.pathname === '/app/teller.html' && !o.ruw) body = String(body).replace(/https:\/\/[\w-]+\.goatcounter/g, 'https://proef.goatcounter');
      return r.fulfill({ contentType:SOORT[path.extname(f)] || 'application/octet-stream', body }); });
    const p = await c.newPage(); p.on('pageerror', e => { if (!/serviceWorker.*sandboxed/.test(String(e))) PE.push(String(e).slice(0, 160)); });   // die ene melding komt van Playwright zelf (serviceWorkers:'block' kijkt in elk kadertje), niet van de site
    return { c, p, uit, PE, paden:() => uit.map(x => x.vreemd ? 'VREEMD ' + x.u.href : x.u.searchParams.get('p')) }; };
  const rust = p => p.waitForTimeout(1500);

  { const { c, p, uit, PE, paden } = await nieuw(); await p.goto(H + '/'); await rust(p);
    ok(paden().join() === '/', 'de app openen telt één keer (' + paden().join(' ') + ')');
    await p.evaluate(() => openTool('swot', false, null, '?van=GEHEIM')); await rust(p); await p.evaluate(() => { showHome(); }); await p.waitForTimeout(400);
    await p.evaluate(() => openTool('raci')); await rust(p); await p.evaluate(() => { showHome(); }); await p.waitForTimeout(400); await p.evaluate(() => openTool('swot')); await rust(p);
    ok(paden().join() === '/,/swot/,/raci/', 'in de app telt elke tool één keer, ook als je terugkomt (' + paden().join(' ') + ')');
    await p.evaluate(() => { showHome(); makeFrame('retro'); }); await rust(p); ok(!paden().includes('/retro/'), 'een tool die de app vooraf laadt, telt niet');
    ok(uit.every(x => [...x.u.searchParams.keys()].every(k => ['p', 'r', 'rnd'].includes(k)) && !x.body && !x.kop.referer && !x.kop.cookie), 'er gaan alleen pad en herkomst mee: geen inhoud, geen cookie, geen adres in de koptekst');
    ok(!/GEHEIM/.test(uit.map(x => x.u.href + JSON.stringify(x.kop)).join()), 'wat in het adres van een tool staat, gaat niet mee');
    const kan = await p.evaluate(() => fetch('https://proef.goatcounter.com/count?p=/x/').then(() => true, () => false)); ok(!kan, 'de app zelf mag nog altijd niets naar buiten sturen');
    const f = await p.evaluate(() => { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.src = '/app/teller.html'; document.body.appendChild(f); return new Promise(r => { f.onload = () => { let d = null; try { d = f.contentDocument; } catch (e) {} r(d === null); }; }); }); ok(f, 'het kadertje is afgesloten van de pagina');
    ok(!PE.length, 'geen paginafouten' + (PE[0] ? ': ' + PE[0] : '')); await c.close(); }
  { const { c, p, uit, paden } = await nieuw({ naar:'/swot/?van=GEHEIM#project=GEHEIM' }); await p.goto('https://www.google.com/search?q=GEHEIM'); await p.click('#a'); await p.waitForURL(H + '/**'); await rust(p);
    ok(paden().join() === '/swot/' && uit[0].u.searchParams.get('r') === 'https://www.google.com' && !/GEHEIM/.test(uit[0].u.href), 'een tool los geopend via Google: alleen het pad en www.google.com, niet de zoekvraag of wat achter ? en # staat'); await c.close(); }
  for (const [o, m] of [[{ gpc:1 }, 'Global Privacy Control'], [{ dnt:1 }, 'Do Not Track'], [{ test:1 }, 'een geautomatiseerde browser']]) { const { c, p, uit } = await nieuw(o); await p.goto(H + '/'); await rust(p); await p.goto(H + '/swot/'); await rust(p); ok(!uit.length, 'niet geteld: ' + m); await c.close(); }
  { const { c, p, uit } = await nieuw(); await p.goto('https://kopie.example/swot/'); await rust(p); ok(!uit.length, 'niet geteld: een kopie op een ander adres');
    await p.goto(H + '/swot/'); await rust(p); const n = uit.length; await p.evaluate(() => { ['/budget/', '/budget/x/', '/swot/?x=GEHEIM', '/Jan Peeters/', '/a/b/c/'].forEach(x => ocTel(x)); }); await rust(p); ok(n === 1 && uit.length === 1, 'niet geteld: /budget en alles wat geen gewoon pad van een tool is'); await c.close(); }
  { const { c, p, uit } = await nieuw({ ruw:1 }); await p.goto(H + '/'); await rust(p); ok(uit.length === 1 && uit[0].u.hostname === adressen[0] + '.goatcounter.com', 'met het echte adres uit teller.html vertrekt het bezoek'); await c.close(); }
  { const { c, p } = await nieuw(); await p.goto(H + '/privacy/'); const t = await p.textContent('main'); ok(!/geen teller/.test(t) && /We tellen bezoeken, niet wie je bent/.test(t) && /GoatCounter/.test(t) && /IP-adres/.test(t), 'de privacypagina zegt dat er geteld wordt, en hoe');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'de privacypagina past op een gsm'); await c.close(); }
  console.log('fouten: ' + fout); await b.close(); process.exit(fout ? 1 : 0); })();
