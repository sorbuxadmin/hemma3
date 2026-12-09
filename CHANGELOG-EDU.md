## EDU INPUT – innehållsrevision 2, 2026-12-09

- Förtydligar unionens krigsmål och att segrarna vid Vicksburg och Port Hudson tillsammans gav unionen full kontroll över Mississippifloden.
- Byter kunskapsmomentets visningsnamn till Frigörelse. Stabilt avsnitts-ID och stabila moment-, kort-, fråge- och svars-ID:n behålls.
- Märker pilotavsnittet som granskad allmänkunskap enligt [ämnesgranskningen](https://github.com/sorbuxadmin/sorbux-core/issues/27#issuecomment-7560076524).

## EDU INPUT v0.4.0 – 2026-12-07

- Källmärkt atlasöversikt med karta, gränsstater, historiska porträtt, symbolisk havsörn och frigörelsedokument.
- Zoom med utökad detaljvy och textalternativ. Den fristående tidslinjen finns kvar.
- Min EDU från Hemmas vuxen- och barnvy med gemensam session, egen aktivitet och separat EDU-only-behörighet.

## EDU INPUT v0.3.0 – 2026-12-07

- Fokuserade aktivitetsvyer med en kompakt avsnittsmeny, kapitelbläddring och separat A4-läge.
- Horisontell interaktiv tidslinje och gemensam komponent för visualiseringar med stegvis fördjupning och förstoring.
- Bevarar aktivitetsläge vid navigation och demoflikens kapitel, tidslinjesteg och quizutkast efter omladdning.

## EDU INPUT v0.2.0 – 2026-12-07

- Illustrerad acceptansstart med återupptagning och faktisk demoaktivitet.
- Pilotens berättelse, källmärkta tidslinje, orsakskedja och jämförelse har en gemensam responsiv layout.
- Vänd- och svepbara flashcards med repetition och quiz med tydlig progression, direkt återkoppling och återupptagning i demofliken.

## EDU INPUT v0.1.0 – 2026-12-07

- Gemensamt importformat, studietext, källmärkt infografik, flashcards och quiz med 10 eller 30 frågor från samma bank.
- Pilot för åk 8 om det amerikanska inbördeskriget, märkt allmänkunskap och tillgänglig för förhandsgranskning.
- Individuell SQL-lagring för studieaktivitet, separat från befintlig matematikprogression. Aktivering kräver separat produktionsgodkännande.

# Geometri v0.21 / Algebra v0.17 – förslag 2026-12-03

- Geometri läser progression från serverns händelser; gammal lokal progression ignoreras. Befintliga kunskapshändelser bevaras. Nya blandade självständiga svar märks med nivå.
- Algebra behåller befintlig klientlogik; versionsmarkör för behörighetsleverans. SQL-förslag krävs. Ej integrationstestat.

# Hotfix – Algebra v0.16 / Geometri v0.20 – 2026-12-02

- Återställer HTML från merge #32 med nya versionsnummer efter regression i #33. Gemensamma experimentfiler ligger kvar men laddas inte. Ingen databasändring. Live-test krävs; #33 underkänd.

# Algebra v0.15 / Geometri v0.19 – 2026-12-02

- Första gemensamma pedagogiska renderaren och visualiseringsbiblioteket. Formelbanker med klickbara regler, O/A och A/V, variabelmarkeringar, exempel på vanliga misstag. Gemensam kortlayout i stegvis stöd. Grundläggande övergångar; fullständiga figurutvikningar, algebraiska termanimationer, matematisk typografi och browseracceptans återstår. Ingen databasändring.

# Algebra v0.14 / Geometri v0.18 – 2026-12-01

- Gemensam edu-shared.css för header, vänsterställd progression, träningsområdets baslinje, formelbankens dialog och områdesknappar. Separat Visa formel döljs i Geometri; stegvis stöd och formelbank kvar. Äldre modulspecifik CSS kvar för kompatibilitet. Visuell acceptans återstår.

# Algebra v0.13 / Geometri v0.17 – 2026-12-01

- Kompakta lösningskort max 380 px, swipe, klickbara stegpunkter och namngivna stegknappar. Varumärket återgår till HEMMA med befintlig barnnyckel i URL-fragment eller vuxensession. PC Svara-bredd korrigerad. Ingen databasändring. Visuell och behörighetsacceptans återstår.

# Algebra v0.12 – 2026-12-01

- Tar bort separat Visa metod. Stegvis stöd med versal fet metodrubrik, stegräknare, instruktion och separata matematiska mellanled för alla fem moment. Ingen databasändring. Visuell acceptans återstår.

# Geometri v0.16 / Algebra v0.11 – 2026-12-01

- Gemensamt sidhuvud med versal ämnesrubrik i nivå med varumärket. Gemensam responsiv tvåkolumnslayout i liggande läge, formelbank i eget gridområde. iOS statusfält: theme-color, viewport-fit och safe area. Visuell acceptans på iOS återstår; systemets toning kan kvarstå.

# Algebra v0.10 / Geometri v0.15 – 2026-12-01

- Gemensam knappsats: centrerad maxbredd 360 px, 48 px knapphöjd, 6 px mellanrum. Hoppa över 1/3 och Svara ✓ 2/3; nästa uppgift efter rätt svar. Geometri behåller kompakt liggande mobilvy. Ingen databasändring. Visuell acceptans återstår.

# Algebra v0.9 – 2026-12-01

- Kompakt sidhuvud: SORBUX EDU SCHOOL till höger ovanför minnesstatus och version. Ämne och resultat till vänster. Ingen ändring av träningslogik eller databas. Visuell acceptans återstår.

# Geometri v0.14 / Algebra v0.8 / Pedagogguide v0.3 – 2026-12-01

- Diskreta funktionslänkar utan understrykning, formel/metod till vänster och nästa steg till höger. Algebra får metodtips och navigerbara mellanled. Geometrins variabelförklaring flyttad till formelstödet. Befintlig resultatlagring oförändrad. Live-test återstår.

# Geometri v0.13 / Algebra v0.7 – 2026-12-01

- Geometri: direktrotation av 3D-figurer med horisontellt drag eller piltangenter. Reglage och förklaring av streckade linjer borttagna; vertikal scroll och pinch-zoom bevaras.
- Kunskapsminne bredvid version, kort status på mobil. Passräknare separerade från historik; Nytt träningspass nollställer endast passets räknare. Ny sidladdning startar nytt pass.
- Formelbank högerställd inne i uppgiftsrutan. Algebra: fem progressionsstreck baserade på sparade självständiga lösningar; blandat visar fem områden med mål fem per område, fokuserat visar fem lösningar i valt område. Ingen nivåspärr.
- Lättare formelbank: en rubrik, ljus yta, diskret stängkryss, stängning utanför dialogen och Escape. Dold scrollist med bibehållen scrollning. Live-test återstår.

## Pedagogguide v0.2 – 2026-12-01

- Förklarar träningsområde, svårighetsgrad och stöd samt skiljer befintlig funktion från planerad gemensam stödmodell.

# Geometri v0.12 / Algebra v0.6 – 2026-12-01

- Algebra: direktval av träningsområde med markerade valknappar, utan synlig dropdown. Positiv formulering i formelbanken.
- Geometri: direktval av blandat eller figur, momentval endast när flera finns, stöd separat och kompakt.
- Kompakt header med resultat och kunskapsminne. Träna borttagen, Formelbank som modal med Stäng och bibehållen uppgift. Formelbank räknas som stöd. Algebra instruktioner i träningsinställningar. Ingen databasändring. Live-test återstår.

# Geometri v0.11 / Algebra v0.5 – 2026-12-01

- Svara inaktiv utan giltigt numeriskt svar, även vid Enter. PC: centrerad 65% bredd (max 360 px), minst 58 px hög. Mobil behåller full bredd. Algebra får Hoppa över. Ingen databasändring. Live-test återstår.

# Algebra v0.4 – 2026-12-01

- Geometri som visuell referens: header, navigation, resultat överst, träningsinställningar, svarsfält, knappsats och grön återkoppling. Versionskontroll och uppdateringsknapp. Ingen ändring av databas eller övningsmotor. Live-test återstår.

# Algebra v0.3 – 2026-12-01

- Formelbank med grundregler, tecken, parenteser, kvadreringsregler, konjugatregeln, faktorisering, potenser och ekvationer. Mellanled och utskrift. Ingen ändring av resultatlagring. Webbläsartest återstår.

# Algebra v0.2 – 2026-12-01

- Personligt kunskapsminne i Supabase via edu_algebra. Felaktiga och korrekta svar lagras separat med tid, moment, uppgift och stödstatus.
- Gästläge sparar inte. Ingen ändring av geometrins data. Webbläsartest återstår.

# EDU – 2026-12-01

## Algebra v0.1 och pedagogguide v0.1
- Fristående pedagogguide med interaktiv stöddemonstration och illustrativ kunskapskarta utan elevdata.
- Algebra: fem övningstyper, blandat läge, egen knappsats, stegvis stöd och återkoppling. Sessionsräknare; ingen central lagring ännu.
- Ingen databasändring. Webbläsaracceptans återstår.
- Geometri v0.10: användaren rapporterar godkänd svarsruta, dubbeltryckszoom och Chromebook via inklistrad länk. Outlook visar säkerhetsvarning; orsak ej verifierad.

# Changelog – EDU Geometri

Separat versionsserie från Hemma 3.0. Samtliga nedanstående PR är mergade. Datum: 2026-12-01.

## 0.9 – Huvudräkning (PR #16)
- En decimal vid behov; mer precisa korrekta svar accepteras.
- π ≈ 3, 3,14 eller exakt π tillåts.
- Orange återkoppling inom 5 % av godkänt beräkningsvärde för icke-heltal eller π-uppgifter. Exakta heltal utan π har ingen orange marginal.
- Orange ger inte nivåavancemang. Svarsförsök sparas vid slutförd uppgift.
- Acceptanstest återstår.

## 0.8 – Återuppta nivå (PR #15)
- Lokal personlig nivåprogression, initial uppskattning från kunskapsminnet.
- Kompakt liggande mobilvy. Ingen databasändring i denna PR.
- Separat acceptanstest ej dokumenterat.

## 0.7 – Versionskontroll (PR #14)
- Versionsmarkör i headern, kontroll vid start, återaktivering och svar (högst en gång/minut automatiskt).
- Manuell omladdning efter sparningskö; tvåkolumnslayout i liggande format.
- Godkänd 7/7 enligt användarens acceptanstest: version, iPad liggande och stående, iPhone, formel/steg, kunskapsminne och tryck på versionsnummer.
- Upptäckt av ny release återstår att verifiera separat. Sparningskö garanterar inte lyckad databassparning.

## 0.6 – Kompakt mobilvy (PR #13)
- Kompakt header, navigation, status, figur och svarsyta; 44 px knappar.
- Fysisk iPhone-layout verifierad av användaren.

## Tidigare leveranser (PR #3–12)
- #3, #7, #8: genvägar från Hemma för vuxna och barn.
- #4: 3D-rotation och dolda kanter.
- #5: egen numerisk knappsats och mobilvy.
- #6: åtta nivåer, fem självständiga rätt per nivå och repetition.
- #9–11: måttetiketter, formelstöd, visuella lösningssteg, renare gränssnitt.
- #12: individuellt kunskapsminne med befintlig åtkomst, sparning av lösta uppgifter och svarsförsök; separat databasmigration. Gästläge sparar inte.
- Historiska versionsetiketter är inte entydiga (PR #12 benämndes V0.8 före senare V0.6–0.8). Därför används PR-nummer för dessa leveranser.

## Kvarstående begränsningar
- Fullständiga visuella mått och lösningssteg för 3D återstår.
- Avbrutna och överhoppade uppgifter sparas inte som slutförda kunskapshändelser.
- Orange är visuell återkoppling, inte separat statistisk kategori.

## Releaseprincip
Funktions-PR uppdaterar versionsmarkör och relevant changelog. Dokumentera utförda tester, kvarstående begränsningar och acceptans när den rapporterats. Dokumentationsändringar kräver inte nytt webbversionsnummer.
