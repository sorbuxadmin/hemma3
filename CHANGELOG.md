# v1.3.0 – Anteckningsdialog och flera ansvariga

- Skriv och redigera uppgiftsanteckningar i en egen dialog med större skrivyta. Läs anteckningen direkt på uppgiften.
- Välj flera ansvariga på samma gemensamma uppgift. Den visas hos varje ansvarig och har en gemensam avprickning.

# v1.2.4 – Ansvarig för uppgifter från skolinfo

- Befintliga och nya uppgifter som skapats från en skolpost kan tilldelas en vuxen i hushållet eller lämnas otilldelade. Båda vuxna ser uppgiften och länken till skolposten.

# v1.2.3 – Förslag från underlag

- Importen föreslår separata poster för relevanta händelser och tydliga uppmaningar. Granska och spara en post i taget. Välj ansvarig eller privat i det vanliga uppgiftsformuläret.
- Importen har en knapp för att klistra in en bild och stöd för bildbibliotekets filväljare. Textläsning och förslag körs i webbläsaren.

# v1.2.2 – Skolinformation i sidhuvudet

- Info från skola/förskola är sidans huvudrubrik med Importera till höger. Fliken i bottenmenyn heter Familj.

# v1.2.1 – Skolinformation under Familj

- Avsnittet heter Info från skola/förskola. Importera ligger till höger om rubriken.
- Nya poster registreras som sedda för den inloggade vuxna när markeringen vid posten blir synlig. Familjs räknare fortsätter visa återstående nya poster.

# v1.2.0 – Importera underlag

- Klistra in en skärmdump eller välj en bild eller PDF från Familjeinkorgen. Svensk textläsning sker på enheten.
- Välj skola och eventuellt barn. Granska sammanfattningen och föreslå vid behov en gemensam uppgift.
- Välj Övrigt för att skapa en vanlig gemensam uppgift från ett annat underlag.

# v1.1.1 – Kompakt Idag och inkorgsnotiser

- Snabbregistrering kommer högre upp på Idag. Agenda visas som genväg när det finns schemalagda uppgifter och leder först till förfallna uppgifter när sådana finns.
- Familj visar antalet nya inkorgsposter i bottenmenyn. Nya poster som kommer medan appen är öppen visas också kort som en notis med genväg till inkorgen.

# v1.1.0 – Familjeinkorg

- Vuxna i samma hushåll ser granskade skolposter och kan skapa en gemensam uppgift per anslag.
- En personlig räknare visar nya poster. Läsmarkeringar synkas när Familjeinkorgen hämtas.
- Första versionen använder publicerade, granskade sammanfattningar. Automatisk skolimport hanteras separat.

# v1.0.2 – UX Polish

- Solid safe-area, kompakt sidhuvud och fast navigation kring en avgränsad innehålls-scroll. Stöd för fokuserade formulär, tangentbord och dialoger i stående och liggande läge.

# v1.0.1 – Versionskontroll på hemskärmen

- Kontrollerar ny version vid start och återgång. Uppdateringsknappen bevarar samma adress och session och väntar på att osparat arbete avslutas.

# v1.0.0 – Nordic Family Hub

- Mobil och desktop med fast navigation för Idag, Uppgifter, Familj, Moduler och Mer.
- Personlig översikt, snabbregistrering och separat överblick över familjens gemensamma uppgifter. Privata uppgifter visas i den egna vyn.
- Sammanhåller administrationen och återanvänder befintliga uppgifts-, barn- och EDU-flöden. Syntetisk acceptans i HEMMA LAB.

# v0.8.0 – Anteckningar och Topic per hushåll

- Vuxna kan lägga till, ändra och rensa anteckningar för vanliga och återkommande uppgifter. Barn kan läsa anteckningar på sina tilldelade gemensamma uppgifter.
- Vuxna kan skapa och byta namn på Topic i sitt hushåll. Befintliga ID:n och uppgiftsreferenser bevaras.
- Databasoperatören kan skapa ett isolerat hushåll efter att dess första administratör har ett Supabase Auth-konto. Standarduppsättningen kan ersättas med egna Topic.

# V0.7 – Dubbel barnåtkomst (förslag, 2026-12-03)

- Samma barnvy via personlig länk eller Auth-session; befintliga roller och UUID behålls.
- Kräver granskad SQL-ändring före publicering. Ej produktionssatt eller browserverifierad.

# V0.6 – EDU för alla (2026-12-01)

- Barnvy: Geometri, Algebra och pedagogguide. Befintlig personlig nyckel överförs till respektive träningsmodul.

# V0.6 – EDU-genvägar (2026-12-01)

- Vuxenvyn samlar Geometri, Algebra och Så fungerar EDU i samma sektion.
- Ingen ändring av barnvy, behörigheter eller databas. Live-test återstår.

# V0.6 – testversion (2026-12-01)

- Separat administration, dagliga och veckovisa uppgifter, avsluta/återaktivera.
- Barnvy via återkallningsbar personlig länk, separat anonym RPC.
- Personliga ikoner, demo utan databas.
- JavaScript syntaxkontroll; fullständig Hemma-acceptans återstår.
- EDU-genvägar för vuxna och barn till Geometri. Se [EDU:s separata ändringslogg](CHANGELOG-EDU.md).
- Inbyggd versionshistorik behöver synkas med denna logg.
- Barnroller i gränssnittet identifieras tillfälligt via befintliga profil-ID:n; servern kontrollerar behörighet.

# Changelog -- Hemma 3.0

Projekt: Sorbux · Familjens externa minne

Alla betydande förändringar dokumenteras här. Senaste versionen först. Versionsnummer avser leveranser inom projektet; en datamigrering behöver inte ändra webbversionen.

## [0.5] -- 2026-12-01

**Levererad för acceptanstest.**

- Lokalt demoläge med tre fiktiva användare och exempeluppgifter.
- Delningslänk med slumpmässig identifierare och 168 timmars lokal giltighetskontroll.
- Sessionslagring per demolänk; omladdning behåller ändringar.
- Användarväxling, återställning och avslut.
- Supabase-klienten laddas inte i demoläget. Inga databasändringar.
- Giltighetstiden är inte serververifierad och kan kringgås.
- JavaScript-syntax kontrollerad; webbläsar- och acceptanstest återstår.

## \[0.4.1\] -- 2026-12-01

**Godkänd -- 5/5 acceptanstester.**

### Tillagt

-   Familjens principer: OLAD (One Load A Day), OHIO (Only Handle It Once) och Don't put it down, put it away!
-   Huvudrubriken HEMMA 3.0 öppnar principerna i en mobilanpassad informationsruta.
-   Dagligen växlande princip i sidfoten, baserad på lokalt datum.

### Verifierat

-   Informationsruta, sidfot, versionshistorik och befintlig uppgiftshantering fungerar.
-   Inga databasändringar.

## \[0.4\] -- 2026-12-01

**Godkänd -- 7/7 acceptanstester.**

### Tillagt

-   Kategorierna Ordning & förvaring samt Säkerhet & beredskap (totalt 13 kategorier).
-   Import av 40 aktuella uppgifter från den tidigare iOS-anteckningen, efter kategorisering och sammanslagning av dubbletter.

### Data

-   Importerade uppgifter är gemensamma, otilldelade, öppna och utan deadline eller PRIO.
-   Importdatum används som skapandedatum; historiska datum saknas.
-   Identiska gemensamma titlar hoppas över vid import. Ingen semantisk dubblettkontroll.
-   Webbversionen förblev 0.3.5 fram till 0.4.1.

## \[0.3.5\]

**Godkänd -- 10/10 acceptanstester och 16/16 säkerhetstester.**

### Tillagt och ändrat

-   Snabbvyer Alla, Mina och Agenda; senast valda vy sparas lokalt.
-   Automatisk sortering, kompakta filter och återställning.
-   Gemensam som standard; Privat som reglage.
-   Tryck på uppgift öppnar redigering.
-   Mobilanpassad redigeringsruta utan automatisk tangentbordsöppning eller oönskad zoom.

### Databas

-   Kontrollerad ändring mellan gemensam och privat via trigger och kolumnbehörighet.
-   Privat uppgift tilldelas den inloggade användaren vid ändring av synlighet.
-   Direkt privatisering av annans tilldelade uppgift nekas. Gemensamma uppgifter kan dock först tilldelas om och därefter göras privata.

## \[0.3.4\]

### Ändrat

-   Enhetliga marginaler, tätare layout och borttagen synktext.
-   Profilknapp med användarens initial och färg.

## \[0.3.3\]

### Ändrat

-   Förfinad rubrik, versionsplacering och profilmeny.
-   Kompakta kategori- och ägarknappar; filter kan visas och döljas.
-   Upptagna användarfärger markeras och spärras i gränssnittet (inte på databasnivå).

## \[0.3.2\]

### Ändrat

-   Manuell uppdateringsknapp borttagen; automatisk synkning kvarstår.
-   Klickbar versionshistorik och profilmeny med färgval, e-post och utloggning.
-   Deadline via datumväljare och PRIO som reglage.

## \[0.3.1\]

### Tillagt

-   Sorbux-favicon.

## \[0.3\]

### Tillagt

-   Valbara pastellfärger per användare, sparade i profilen.
-   PRIO (Gör direkt) och valfri deadline.
-   Prioriterade uppgifter och deadlines lyfts fram; förfallna uppgifter markeras.

### Databas

-   Profilfärg med tillåtna färgvärden och behörighet att ändra egen färg.
-   Kolumnbehörigheter för prioritet och deadline.
-   26/26 säkerhetstester godkända.

## \[0.2.2\]

### Ändrat

-   Större uppgiftstitlar och ansvarig i fetstil.
-   Kategorin upprepas inte i kategorigrupperade kort.
-   Diskreta tidsstämplar via interaktion och återställning av filter.

## \[0.2.1\]

### Tillagt

-   Räknare per kategori och ansvarig för öppna uppgifter.
-   Tidsstämplar för skapad, ändrad och klarmarkerad.

### Databas

-   Trigger för automatiska tidsstämplar; återöppning nollställer klardatum.
-   8/8 tidsstämpeltester godkända.
-   Historiska klardatum kan saknas för äldre uppgifter.

## \[0.2\]

**Funktionellt godkänd -- 15/16 acceptanstester; visuell mobilkontroll kvarstod då.**

### Tillagt

-   Elva grundkategorier, ansvarig eller otilldelad, filtrering och kategorigrupper.
-   Redigeringsruta samt separata privata och klarmarkerade uppgifter.
-   Automatisk synkning vid aktiv sida och återgång till sidan.

### Databas

-   Utökade kolumnbehörigheter för kategori och ansvarig.
-   Läsbehörighet för de två befintliga användarnas profilnamn.
-   19/19 säkerhetstester godkända.
-   Profilernas gemensamma läsbehörighet är tillfälligt begränsad till två fasta användaridentiteter.

## \[0.1.1\]

### Åtgärdat

-   JavaScript-konstant som skuggade webbläsarens URL-konstruktor döptes om; inloggningen kunde därefter verifieras.

## \[0.1\] -- 2026-11-30

**Godkänd -- 9/9 acceptanstester.**

### Tillagt

-   Webbgränssnitt via GitHub Pages och central databas via Supabase.
-   Två individuella användarkonton, gemensamma och privata uppgifter.
-   Skapa, redigera, klarmarkera och återöppna uppgifter.
-   Inloggning och beständig session.

### Databas och säkerhet

-   Hushåll, profiler, medlemskap, kategorier och uppgifter.
-   Row Level Security (RLS) på samtliga fem tabeller.
-   Privata uppgifter begränsade till ägaren; gemensamma uppgifter delas inom hushållet.
-   Ingen permanent radering via klienten; publik registrering avstängd.
-   Behörighetstester och praktiska tester med båda kontona godkända.

------------------------------------------------------------------------

## Dokumentationsprinciper

-   Lägg nya versioner överst.
-   Dokumentera faktiska förändringar och verifierade tester, inte planerade funktioner.
-   Ange datum när det är känt. Äldre versioner utan separat verifierat datum lämnas odaterade.
-   Dokumentera säkerhetsbegränsningar utan att publicera användar-ID, lösenord, nycklar eller privata uppgifter.
-   Backlog hanteras separat.

*Inte mer att administrera -- mindre att glömma.*
