# EDU – releasekontroll PR64

Status: kandidat under verifiering, inte godkänd för merge.

## Automatiska grindar
- CI på exakt slutlig head: SQL och browser PASS.
- 22 geometri + 42 algebra: samtliga steg nåbara, exempel och icke-tom geometri-SVG.
- Befintliga progression-, demo-, retry-, skip- och offlinekontrakt bibehålls.
- Full GUI-harmonisering och pedagogisk visuell kontroll får inte anses verifierade enbart av CI.

## Ägarens korta manuella test (5–10 min)
Kör endast på verifierad separat PR-preview, inte produktion. Använd DEMO.
1. iPhone stående: öppna geometri, lös en uppgift, kontrollera svarsfält, knappar och återkoppling.
2. Formler: rektangel area, kub begränsningsarea och cylinder begränsningsarea. Kontrollera färger, illustration, prickar, swipe, stabil layout och stängning.
3. Algebra: kvadreringsregel och tvåstegsekvation. Kontrollera alla mellanled och att samma operation görs på båda sidor.
4. Rotera till liggande i båda ämnena. Kontrollera att inget klipps och att knappar går att nå.
5. Växla geometri → algebra → geometri mitt i en uppgift. Kontrollera att svar och knappar fungerar, prova fel svar, försök igen och hoppa över.

Rapportera PASS/FAIL per punkt, enhet, webbläsare, version och vid fel skärmbild. Det ursprungliga intermittenta låset kan inte anses eliminerat enbart genom detta korta test. Ingen merge utan ägarbeslut.
