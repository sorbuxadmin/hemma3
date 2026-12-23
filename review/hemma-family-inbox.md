# Skarp Familjeinkorg

Hemma 1.1.0 använder det vanliga HEMMA-kontot. Postgres kontrollerar hushåll och vuxenroll. De tre publika funktionerna har explicita körbehörigheter och de privata tabellerna exponeras inte i Data API. En rad låses vid uppgiftsskapande, så två vuxna kan inte skapa varsin uppgift från samma anslag. Källan länkas i uppgiften så länge källposten är aktuell. En personlig läsmarkering omfattar exakt de revisioner som klienten visar.

Första driftsättningen använder manuellt granskade, minimerade sammanfattningar. Ingen råtext, bilaga, extern åtkomstlänk eller automatisk delning skrivs in i HEMMA. Operatören använder den riktiga hushållsidentiteten på servern och publicerar endast relevant, verifierad familjeinformation. Ändringar av innehållet höjer `revision`. Samma hushåll, källa och källnyckel identifierar samma post vid upprepad publicering. Vid rättelse, granska nya uppgifter och bevara eventuell befintlig uppgift. Vid återkallelse, sätt `withdrawn` och hantera eventuell uppgift separat.

## Release

1. Verifiera exakt PR-head och att privata schemat, uppgiftstabellen och godkända hushållsroller matchar den testade modellen. Identifiera rätt hushåll utan att spara dess identitet i Git.
2. Tillämpa `hemma-family-inbox.sql` och `hemma-family-inbox-retention.sql` i den ordningen efter GO. Verifiera granskningsbehörigheter, anonym spärr, att nattjobbet är aktivt och att två vuxenroller ser samma hushåll. Aktivera bara det verifierade hushållet i `hemma_private.family_inbox_households` och publicera godkända sammanfattningar utan privata uppgifter i GitHub eller loggar.
3. Merga verifierad webbversion och kontrollera hash och version på GitHub Pages. Verifiera att HEMMA på hemskärmen upptäcker 1.1.0. Testa synlig post och läsmarkering med båda vuxenrollerna samt barn- och hushållsspärr. Skapa ingen riktig testuppgift utan beslut.
4. Vid rollback, kör `hemma-family-inbox-rollback.sql` och återställ webbmergen om det behövs. Behåll nattlig gallring och befintliga familjeuppgifter. Läsmarkeringar gallras tillsammans med källposten.

Automatisk mottagning från Gmail och den isolerade lagringen av original tillhör en separat Inbox-driftsättning. Hemskärmsmärke är parkerat i issue #74.

## Tilldelning från version 1.2.4

Kör `review/hemma-family-inbox-assignment.sql` före webbpubliceringen. Verifiera att en befintlig länkad uppgift kan tilldelas respektive vuxen och lämnas otilldelad. Kontrollera att båda vuxna ser samma uppgift och att tilldelning till barn eller annan familj avvisas. Vid återställning, publicera föregående webbversion och kör `review/hemma-family-inbox-assignment-rollback.sql`. Redan gjorda tilldelningar bevaras.

## Flera ansvariga från version 1.3.0

Kör `review/hemma-multiple-assignees.sql` före webbpubliceringen. Jämför först de två befintliga barnfunktionerna med utgångsläget i återställningsskriptet. Verifiera att en gemensam uppgift visas hos en vuxen och ett barn som tilldelats samma uppgift och att en avprickning uppdaterar den för båda. Skoluppgifter som är länkade till inkorgen kan tilldelas vuxna i hushållet.

Vid återställning av webben kan föregående release publiceras. Om även barnfunktionerna behöver återställas, kör `review/hemma-multiple-assignees-rollback.sql`. Kolumnen med ytterligare ansvariga och dess tilldelningar bevaras. Kör migreringen igen för att återställa stöd för flera ansvariga i barnvyn.
