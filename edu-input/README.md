# EDU INPUT 0.4.0

Motorn läser avsnitt ur `content/catalog.json`. Piloten om det amerikanska inbördeskriget är granskad som allmänkunskap för åk 8 i innehållsrevision 2. Den separata slutliga produktionspubliceringen följer Core. Vanlig navigation visar godkända avsnitt. Förhandsgranskning av utkast använder `edu-input.html?preview=1` med Hemmas vanliga session.

## Importera och granska ett avsnitt

1. Ge ChatGPT det skolunderlag du har rätt att använda, till exempel instuderingsfrågor, PDF, PPT, foto eller text. Be om JSON motsvarande strukturen i [pilotfilen](content/usa-inbordeskrig.json). Utelämna elevuppgifter och annat innehåll som inte hör hemma i detta publika repo.
2. Ange källor och spårbara käll-ID:n för studietext, tidslinje, flashcards och frågor. Märk respektive studieblock som `source-summary` eller `ai-synthesis` och ange `school-material` enbart när sådant underlag faktiskt använts. Använd stabila avsnitts-, moment-, kort-, fråge- och svars-ID:n. Ändra revision vid rättelser som påverkar bedömningen.
3. Validera kandidatfilen med `node edu-input/validate.mjs kandidat.json`. Spara den som `content/<id>.json` bredvid katalogen och lägg till ID:t i katalogen på en branch. Ange `review: "draft"`. Ingen ändring av ämnesspecifik kod behövs.
4. Granska fakta, källkopplingar, infografik, distraktorer, facit och återkoppling i förhandsgranskningen. Dokumentera godkännandet i review eller issue. Sätt `review: "reviewed"` och `reviewReference` till godkännandet först när innehållet är granskat. Publicering sker via separat godkänd merge och release.

## Resultat och återställning

Hemma-sessionen och EDU:s befintliga synkkö återanvänds. [Migrationen](../review/edu-input.sql) använder en separat privattabell för aktivitet. PostgREST-RPC:n härleder alltid användaren från Auth, kräver medlemskap och deduplicerar på användare och händelse-ID. Servern returnerar högst 200 senaste händelser för aktuell användare. Befintliga resultat för Geometri och Algebra påverkas inte.

Klienten sparar avslutade quiz med val, facitutfall, moment, fråge-ID, avsnitts-ID och innehållsrevision. Flashcards sparar separat självskattning. Det här är övningsresultat för individen. Facit ligger i det publika avsnittet och övningsutfallet rapporteras av klienten, så resultaten kan inte användas som verifierade provbetyg.

Korttestet varierar frågor över moment och prioriterar tidigare missade frågor när det finns historik. Status visas för aktuell innehållsrevision. Självständig kräver tre olika rätt besvarade frågor inom momentet. Befäst kräver dessutom minst två av dem rätt vid senare repetition på annan dag. Trösklarna är ett testbart arbetsantagande och behöver pedagogisk kalibrering. Befintlig matematikprogression visas separat.

Efter ägarens produktionsgodkännande appliceras migrationen före webbpublicering. Kör därefter ett inloggat test med syntetisk användare. Vid rollback återställs webbkoden och [rollback-SQL](../review/edu-input-rollback.sql) stänger resultat-RPC:n med tabellen och sparade händelser bevarade.

## Inventerade studieavsnitt

Hinduismen, USA:s grundande/amerikanska revolutionen och övrigt äldre Studiekompis-innehåll hittades inte i `main` för `sorbux`, `sorbux-core` eller `hemma3`, i de lokalt tillgängliga Hemma3-refarnas filhistorik eller bland uppladdade arbetsfiler. Core #4 nämner tidigare material utan att länka en källa som kunde läsas. Import kräver originalunderlaget. Den här piloten ersätter inget äldre studieavsnitt.

V1 använder ChatGPT separat för att ta fram JSON. Integrerad dokumentuppladdning, AI-generering och publiceringskö i appen återstår. V3 med provdatum och studieplan är parkerat i [Core #27](https://github.com/sorbuxadmin/sorbux-core/issues/27).

## Learning Experience i acceptansmiljön

Startsidan visar aktivitet som faktiskt sparats i demofliken. Matematikens syntetiska startvärden ligger utanför aktivitetsräkningen. Fortsätt länkar till senast öppnade ämne och senast valda del i studieavsnittet. Ett avbrutet quiz i demon kan återupptas efter omladdning med kvarvarande frågor i samma ordning. Tillståndet sparas i samma flik och innehållsrevision; det migreras inte mellan enheter.

Det valfria fältet `visual` anger introduktion, lokal SVG-illustration, orsakskedja och jämförelse med källspårning. SVG-originalen är skapade i repo och hämtas lokalt. Flashcards använder knapptryck, piltangenter, swipe eller pricknavigation. Osäkra begrepp kan repeteras separat. Quiz saknar tidsgräns och visar förklaring direkt.

GitHub-jobbet **EDU preview verification** sparar skärmbilder som artefakten `edu-lx-screenshots`. Matematikvyerna och databasmigrationerna ändras inte av LX-arbetet.

## Fokuserade lärvyer

Avsnittsmenyn öppnar en aktivitet i taget. Berättelsen använder kapitelbläddring med pilar, prickar och svep, plus en separat komplett läsvy. Förstå visar en visualisering i taget med valfri förstoring. Resultat och kunskap per moment har egna vyer. Byte av aktivitet bevarar öppna quiz och flashcards i sida. Demofliken sparar även kapitel, visualisering, vald händelse och quizutkast efter omladdning för samma innehållsrevision.

`navigation.mjs` delar svep, tangentbordssteg och sekvensnavigering mellan kapitel, tidslinje och pedagogiska visualiseringar. Det valfria datafältet `timeline` visas i källans ordning. Ett avsnitt kan använda enbart steg eller jämförelser. Händelsens etikett visas på den horisontella skenan, medan titel, fördjupning och källor ligger i en separat yta. Formatet fungerar för kronologi i exempelvis historia och religion utan ämnesregler i komponenten.

För samhällskunskap fungerar samma stegkomponent redan för linjära processer såsom från förslag till beslut, med etikett, fördjupning och källa per steg. Grenade flöden behöver ett separat kantkontrakt med stabila steg-ID:n och villkor när ett konkret underlag finns. En övning i kronologisk ordning, kartor och övriga visualiseringstyper ligger kvar som idéer. SSR inväntar skolmaterial och ingår ännu inte i katalogen.

## Illustrerad kunskapsöversikt

Avsnitt med `visual.overview` får en separat atlas i Förstå-vyn. Ange lokal SVG-fil i `edu-lx/`, en kort alt-text, bildtext och ett källspårat textalternativ i flera delar. I den förstorade vyn kan läsaren växla mellan helbild och en rullningsbar detaljbild. Den horisontella tidslinjen är fortsatt en separat visualisering. Se [atlasens källor och bildrättigheter](../edu-lx/atlas-kallor.md).
