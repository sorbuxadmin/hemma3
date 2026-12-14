# HEMMA LAB

[Permanent acceptansmiljö](https://edu-preview.sorbux-admin.workers.dev/hemma-lab/) och [revisionsmanifest](https://edu-preview.sorbux-admin.workers.dev/hemma-lab/revision.json). Sökvägen använder befintlig acceptans-Worker. Den befintliga EDU-startsidan ligger kvar på tjänstens root.

LAB startar i en syntetisk familj med Alex (admin), Robin (vuxen) och Charlie (barn). Byt person via profilknappen. Från barnvyn finns **Byt till vuxenvy** under **Mer**. Uppgifter och demoövningar sparas i den aktuella webbläsarfliken. EDU använder separat syntetiskt övningsminne per person och leder tillbaka till samma Hemma-demo. Upplägget lämpar sig för test av gränssnitt och lokala flöden. Befintliga autentiserade sessions- och behörighetsflöden täcks av regressionssviten med isolerade fixtures.

**Familjeinkorg** öppnas från Idag och ligger under Familj. Alex och Robin ser samma syntetiska anslag för fyra barn. Åtgärder från ett anslag går att bekräfta som en gemensam uppgift. Endera vuxen kan markera uppgiften som klar och öppna anslaget via Visa underlag. Samma anslag kan bara skapa en uppgift i LAB. Barnvyn saknar inkorgen. Alla anslag är syntetiska och uppgifter stannar i demofliken. Produktionsintegration kräver en serverkontrollerad koppling mellan HEMMA-sessionens hushåll och Inbox samt ett transaktionellt skydd mot dubbletter i den skarpa uppgiftslagringen.

## Publicering och verifiering

Bygg med `node review/build-edu-preview.cjs`. Exporten till `edu-preview-dist/hemma-lab/` har inga produktionsanslutningar, produktions-ID:n eller externa inloggningskrav. Workers CSP begränsar nätverket till samma origin. EDU-ämnena återanvänds från den isolerade EDU-exporten. Sökvägen har ingen egen tjänst, DNS-ändring eller databas.

Deploymentsnapshoten utgår från den tidigare verifierade `edu-preview`-revisionen. För in HEMMA LAB-byggstegen och Hemma-källfilerna från PR-kandidaten och spara dess fulla SHA i `review/hemma-lab-source.txt`. Behåll EDU:s tidigare källstämpel. Verifiera att HEMMA LAB-manifestet visar rätt källa och snapshot och att EDU:s tidigare rootinnehåll fortfarande kan nås. Acceptanstest körs mot permanent adress med `HEMMA_LAB_URL=https://edu-preview.sorbux-admin.workers.dev` och `HEMMA_LAB_SOURCE` satt till kandidatens fulla SHA. GitHub Actions sparar skärmbilder för mobil stående och liggande samt desktop.

## Återställning

Om LAB måste återställas, skapa en ny commit på acceptansbranchen med den senast verifierade snapshotens träd. Kontrollera båda sökvägarna efter publicering. Första återställningen tar bort HEMMA LAB-sökvägen och återgår till föregående EDU-bygg. Produktionswebb och databas ligger utanför denna acceptansrelease.
