# Functionele tests

De gewone sitetest (`scripts/test-tools.py`) kijkt naar fouten, breedte, contrast en tekstgrootte.
Deze scripts kijken naar wat de app doet: blijft je werk staan, volgt een tool het juiste project, komt een bestand terug.

Ze draaien met Node en Playwright tegen een lokale kopie van de hele site (app en alle tools onder één adres):

    BASE=http://127.0.0.1:8000 node scripts/functioneel/proces.js
    BASE=http://127.0.0.1:8000 node scripts/functioneel/projectkeuze.js swot opdracht retro vinkje kanban

| Script | Wat het nagaat |
|---|---|
| `proces.js` | Stroom, Schildpaddiagram en Visgraat volgen het actieve project (het proces van het stappenplan). |
| `projectkeuze.js <tools>` | Een voorbeeld dat je van jou maakt en een bestand dat je opent, blijven open staan; een ander project in de app trekt de tool mee. |
| `bestand-en-veiligheid.js` | (Sinds v17.56 met een foutcode: vroeger kon dit script niet falen.) Per tool: het voorbeeld blijft na herladen, bestand bewaren en openen, en bewaarde tekst met code erin wordt nooit uitgevoerd. |
| `robuust.js` | (Sinds v17.56 met een foutcode.) Kapotte bewaarde gegevens en een volle opslag geven nooit een fout of een lege pagina; zoeken en toetsenbord in de app. |
| `offline.js` | Na één bezoek opent elke tool zonder netwerk. |
| `ideeenkaart.js` | Ideeënkaart: de plusjes aan een gekozen idee, en een idee verslepen (muis en aanraken), met Ongedaan en Esc. |
| `kantelpunt.js` | De tool Kantelpunt: leeg begin, voorbeeld (niet bewaard), zelf invullen, grenzen, uitkomst in woorden zonder procenten, één verloop (ook met minder beweging), wissen en ongedaan, overnemen, downloads, schermbreedtes en de plaats in de app. |
| `kantelpunt-model.js` | Het denkmodel achter Kantelpunt, zonder browser (`node scripts/functioneel/kantelpunt-model.js`): vaste uitkomst bij dezelfde invoer, grenzen, 400 willekeurige verlopen, de kantelzone, het effect van naar wie mensen kijken en van waar de voortrekkers zitten. |
| `blok-verandering.js` | Het tabblad Verandering met zijn drie kopjes, Reset als Even pauze in het Zakmes, elke tool onder minstens één tabblad, en de oude ingangen (Kom even tot rust, `?start=reset`, `?groep=reset`, zoeken, welkomstgids). |
| `vastgelegd-en-gedeeld.js` | Beslissingslog, Vergadernotities en Kennisbank houden wat je vastlegde: één signaal per versie van de bron, Werk bij loopt mee bij het opnieuw openen; een meegelopen item krijgt één ms meer (wint van zijn oude versie in het gedeelde bestand, niet van een latere wijziging van een collega; getest met ocKoppel.samen); een gedeelde tool neemt niets vanzelf over maar stelt het voor. |
| `vanzelf.js` | Vanzelf overnemen op zes vaste paden (Projectopdracht naar Tijdlijn, Risicomatrix, Meetplan en Betrokkenenradar; Retro naar Leerpuntenlog; Retro, Beslissingslog en Vergadernotities naar Takenbord): alleen het eigen project en nooit vanuit een link (?van=), niets dubbel, gewist blijft gewist, eigen werk van vroeger blijft je keuze, uitzetten en weer aanzetten. |
| `plan-logica.js` | Een plan zoals een gebruiker het doorloopt (v17.40): voortgang per project (een tweede project begint bij nul), één plek in het plan (Verder, het stappenplan en de draad wijzen naar dezelfde stap; een stap die je voorbijging, staat bij Nog open), wat vanzelf binnenkwam telt niet als gedaan, de einddatum als mijlpaal in de Tijdlijn die meeschuift, wat je oplevert als eerste takken van de Productboom die meelopen, en de planbalk na herladen. |
| `plan-projecten.js` | Een plan met meer projecten (v17.40, na de onafhankelijke controle): een tik of een ander project kiezen telt niet als werk, Begin of Verder per project (tegel en stappenplan zeggen hetzelfde), hernoemen houdt de voortgang, Project klaar per project in de Tijdlijn, een datum schuift alleen in zijn eigen project mee, en de overgang voor wie al werk had in twee projecten. |
| `doorstroom.js` | Doorstroom tussen de stappen (v17.41): de Productboom geeft door wat uit de opdracht kwam (taak en mijlpaal) zonder dat de opdracht het terugneemt, de opdrachtgever vanzelf in de RACI, een besluit uit de notities vanzelf in de Beslissingslog, en het aanbod: één melding met Bekijk als er iets klaarstaat (één keer, alleen het eigen project, stil als je er al werkte, uit met de schakelaar). v17.43: de clou uit de Verhaalkaart als voorstel voor de kernboodschap, het doel uit de Gap-analyse naar het Meetplan, en wat je oplevert als kostenposten in het Projectbudget (nooit vanzelf). |
| `menu-iconen.js` | Eén pictogram per term (v17.45, /app/oc-menu.js): in het menu achter de drie puntjes en op de losse downloadknoppen draagt elke knop het pictogram van haar term, over alle tools heen één vorm per term en geen twee termen met dezelfde vorm; de downloadknoppen onder je werk staan in één blok met kopje, hooguit twee rijen, 44 px hoog. |
| `menu-groepen.js` | Het menu achter de drie puntjes (v17.46, /app/oc-menu.js): eerst je bestand, dan Download als tegels in vaste volgorde (PDF, Tekst, Afbeelding, CSV, SVG), dan Deel of kopieer; lange namen als regel; elke knop doet nog wat ze deed (bestand, Kladblok); de volgorde met Tab; een menu met minder dan twee downloads blijft zoals het was. |
| `start-iconen.js` | De pictogrammen van de doelen op Start (v17.47): hetzelfde beeld op de tegel en in de tabbalk (kaartenhuis, vlinder, tafel); elk van de zes kan bewegen en staat daarna weer stil; het ritme (eerste keer na 12 tot 20 s, daarna 30 tot 55 s ertussen, nooit twee keer na elkaar hetzelfde); geen beweging voor wie minder beweging vraagt. |
| `kop-titel.js` | De naam van een tool in de kleine kop op een gsm (v17.48): een lange naam staat op twee regels in plaats van afgeknipt, breekt alleen op een woordgrens, de kop wordt niet hoger, en geen pagina is breder dan het scherm (ook het Takenbord); onder 350 px blijft het één regel. |
| `groepen-breed.js` | De groepen met losse tools op een breed scherm (v17.50): de tools in een lijstje (vast raster), de ondertitel op één regel en niet afgeknipt, in één rij begint het lijstje op dezelfde hoogte, drie groepen naast elkaar op Verandering; op een gsm verandert er niets. |
| `terug-logo.js` | De terugknop boven een tool in de app (v17.52): het logo van Onder Constructie in plaats van Tools, op een breed scherm met de naam erbij; een tik brengt je terug naar de pagina waar je vandaan kwam; uit een andere tool blijft het een pijltje met de naam van die tool. |
| `typen-lukt.js` | Typen lukt in elk zichtbaar tekstveld (v17.53), op laptop en gsm, leeg en met een eigen voorbeeld: de focus springt niet meer naar de titel in Stroom en Ideeënkaart (een deel met hidden dat de tool toch toont), en een lege tool toont het blok Download of deel niet (oc-menu dwong een verborgen rij in beeld). |
| `laptop-afwerking.js` | Afwerking op een breed scherm (v17.54): de balk met tabs kleeft tegen de bovenrand en is dekkend, de overneemknop van Retro staat in het midden op het beginscherm, Privacy heeft de inhoudstafel links, Open in Kladblok staat niet in vijf tekentools, Prioriteren legt de assen uit, Visgraat toont de soorten volledig, Weerstand heeft groene tabs. |
| `raci-twee-letters.js` | RACI-matrix (v17.55): een vak mag één letter bevatten of twee. Aan- en uittikken in het keuzevenster, hoogstens twee, vaste volgorde, controles en belasting tellen elke letter, een oud A+R blijft staan, rommel valt weg, het venster verspringt niet. |
| `start-gsm-rijen.js` | Start (v17.59): het project of je lopende plan staat voorop als grote kaart met de draad en één knop; de vijf andere doelen staan samen in één witte kaart, elk met zijn pictogram. Op gsm staat het volledige plan achter "Alle stappen" (keuze blijft bewaard), dezelfde stap staat er geen tweede keer, "Stap X van Y" op één plek. Gsm (vier maten), iPad, laptop en lage laptop. |
| `project-doorloop.js [tools]` | De veertien tools van het stappenplan "Start een project", doorlopen zoals een gebruiker (v17.56), met een foutcode. Werkt het: lege start op laptop en gsm, voorbeeld en eigen maken, typen en bewaren, elke downloadknop, bestand bewaren en openen. Blijft het veilig: aanvalstekst in velden, opslag, adres en bestanden wordt nooit uitgevoerd; CSV zonder formules; tekstdocument en SVG als gewone tekst; acht soorten vijandige bestanden; geen verzoek naar een ander adres; inhoudsbeleid (CSP). Regressie: alle gegevens samen, vergiftigd, elke tool opnieuw open en overnemen. Duurt ongeveer een kwartier. Met `TRAJECT=proces` (of verandering, vergadering, verhaal) doorloopt het script de tools van dat stappenplan (v17.57: proces; v17.58: alle vijf, samen 47 doorlopen, ongeveer een uur). Geen bestand mag als de tool zegt waarom; een knop die niets doet en niets zegt, is een fout. Bij een te brede pagina wijst het script het onderdeel aan. |
| `melding-app.js` | De melding onderaan in de app (v17.56): licht, breed genoeg op een gsm, eerste zin als kop, Ongedaan werkt, code in de tekst wordt niet uitgevoerd. |
| `melding-tools.js` | De melding onderaan in de tools zelf (v17.58, stijl in /app/oc-menu.js): in tien tools op gsm en laptop licht met donkere tekst, binnen het scherm, knop Ongedaan groot genoeg en werkend. Communicatieplan: na het voorbeeld opent Stappen op stap 1 en kun je er typen. |
| `meelopen.js` | Een overgenomen kopie loopt mee met haar bron (/app/oc-share.js): hernoemen en afvinken lopen mee, je eigen wijziging blijft, gewist in de bron geeft één signaal, bij twijfel gebeurt er niets; echte tools: Vinkje naar Takenbord, Retro naar Vinkje, Projectopdracht naar Tijdlijn, prio uit Project Radar. |
| `brug-en-loopt-mee.js` | De vraag na de Projectopdracht (ja, nee, later, terugdraaien, per project), de extra stappen in de korte en de uitgebreide route, en de strook Loopt mee. |
| `kompas.js` | Kompas: nagebootste metingen van de sensor (Android en iPhone), de korte weg over het noorden, de melding zonder sensor, geen verkeer naar buiten. |

Elk script eindigt met een telling. `proces.js`, `projectkeuze.js`, `ideeenkaart.js`, `brug-en-loopt-mee.js`, `blok-verandering.js`, `kantelpunt.js` en `kantelpunt-model.js` moeten op `fouten: 0` uitkomen.
Ze draaien nog niet mee in de automatische test: daarvoor moeten alle tools onder één lokaal adres staan.

## De hele reeks draaien (november 2026)

- De tests laden alle tools uit `tools.json`. Staan de aparte repo's (zakmes, kanban, risico, stakeholders, project-radar, project-realisme, mixer, fortuna, check-in, qr, focus, paradox, hier, adem, hart) niet naast deze repo op de testserver, dan falen `bestandsnaam-logica`, `sterretje-los-logica` en de tests hieronder zonder dat er iets stuk is.
- Vijf tests lopen alle tools af en duren 5 tot 13 minuten elk: `robuust`, `bestand-en-veiligheid`, `delen-kladblok-logica`, `voorbeeld-eigen-logica`, `voorbeeld-herladen-logica`. Geef ze geen korte tijdslimiet; `robuust` schrijft pas op het einde iets uit.
- De testbrowser weigert de bewegingssensor zonder te vragen; `kompas` zet daarom zelf de toestemming op toegestaan.

## De korte reeks in één keer

`sh scripts/functioneel/draai.sh` draait alles behalve de zes lange tests en kijkt per test naar de exitcode én naar wat ze meldt.
Dat tweede is nodig: een deel van de oudere tests meldt een fout alleen in tekst ("FOUT", "fouten: 2") en stopt toch met 0.
Wie alleen op exitcodes let, ziet zo'n test als geslaagd.
