// v18.18: "Hoe werkt dit?" zegt wat je bereikt, niet op welke knop of toets je drukt. Geen losse toetsentips meer op het scherm.
// Leest de pagina van elke tool uit tools.json (zonder browser) en zoekt in het uitlegblok en in de tips naar toetsen en "tik op".
const B = process.env.BASE || 'http://127.0.0.1:8970';
let goed = 0, fout = 0; const ok = (v, t) => { if (v) goed++; else { fout++; console.log('  FOUT ' + t); } };
// Hoofdlettergevoelig: "tab" is ook een gewoon woord (een tab in een tool). "Met het toetsenbord kan het ook" mag: dat is geen toetsentip.
const TOETS = /(^|[^\wé])(Enter|Escape|Esc|Tab|Ctrl|Alt|Option|Backspace|F2|Spatie|spatiebalk|pijltjestoetsen|[Ss]neltoets(en)?)(?![\wé])/;
const KNOP = /(^|[^\wé])((tik|klik|druk)(t)? (je )?(dan |daarna |eerst |er |nog eens |rechts |in het schild )?(op|erop|aan)\b|in het menu|via het menu|de kiezer bovenaan|één tik)/i;
const tekst = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
(async () => {
  const tools = await (await fetch(B + '/tools.json')).json(); const T = Array.isArray(tools) ? tools : tools.tools;
  ok(T.length >= 72, 'alle tools staan in de lijst (' + T.length + ')');
  let metUitleg = 0;
  for (const t of T) {
    const r = await fetch(B + t.path); if (!r.ok) { ok(false, t.id + ': pagina niet bereikt (' + r.status + ')'); continue; }
    const s = (await r.text()).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
    const blokken = [...s.matchAll(/<details class="explain"[\s\S]*?<\/details>/g)].map(m => m[0]);
    if (blokken.length) metUitleg++;
    const los = [...s.matchAll(/<p class="[^"]*\b(toetsenbord|sc-keys|groot-hint)\b[^"]*"[^>]*>[\s\S]*?<\/p>/g)].map(m => m[0]).filter(h => !/\bhidden\b/.test(h.slice(0, h.indexOf('>'))));
    const zinnen = blokken.flatMap(b => [...b.matchAll(/<(li|p)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m => tekst(m[2])));
    const toets = zinnen.filter(z => TOETS.test(z)), knop = zinnen.filter(z => KNOP.test(z) && !/^Klaar in één tik\./.test(z) && !/met één tik uit/.test(z));
    ok(!toets.length, t.id + ': de uitleg noemt geen toetsen (' + toets.map(z => z.slice(0, 70)).join(' // ') + ')');
    ok(!knop.length, t.id + ': de uitleg zegt niet waar je tikt (' + knop.map(z => z.slice(0, 70)).join(' // ') + ')');
    ok(!los.length, t.id + ': geen losse toetsentip op het scherm (' + los.map(h => tekst(h).slice(0, 60)).join(' // ') + ')');
    ok(!/<li\b[^>]*>\s*(<b>[^<]*<\/b>)?\s*<\/li>/.test(blokken.join("")), t.id + ": geen lege stap in de uitleg");
    ok(!/<script|onerror=|javascript:/i.test(blokken.join('')), t.id + ': veiligheid: geen script in de uitleg');
  }
  ok(metUitleg >= 68, 'de uitleg staat er nog in bijna elke tool (' + metUitleg + ')');
  console.log('tips-18-18: ' + goed + '/' + (goed + fout) + ' goed'); process.exit(fout ? 1 : 0);
})();
