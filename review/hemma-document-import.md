# HEMMA 1.2.0 – Importera underlag

Öppna Familj och välj **Importera underlag**. Klistra in en skärmdump, använd filväljaren för en bild eller PDF eller klistra in text. Ange källa och barn om underlaget gäller ett visst barn. Redigera rubrik och sammanfattning och ange publiceringsdatum. Ett föreslaget nästa steg kan redigeras och sparas med posten. Därefter kan någon av de vuxna skapa uppgiften från inkorgen. **Övrigt** skapar en vanlig gemensam uppgift direkt. Den privata skrivfunktionen kontrollerar vuxenroll och hushåll och hanterar omförsök utan att bredda uppgiftstabellens databasbehörigheter.

Svensk textigenkänning och PDF-läsning körs i webbläsaren. Publika läsbibliotek hämtas vid behov från versionslåsta adresser på jsDelivr med SHA-384-kontroll. Originalet och den extraherade råtexten skickas inte från enheten. HEMMA lagrar den granskade skolposten eller uppgiften och ett fingeravtryck för att hindra dubbelimport av samma skolunderlag för samma källa och barn. Återpublicerade dokument med olika filinnehåll kräver manuell granskning. Maxgränsen är 12 MB och åtta PDF-sidor. Om textläsningen misslyckas kan uppgifterna fyllas i för hand.

## Driftsättning

1. Efter produktionsgodkännande, verifiera godkänt hushåll och att v1.1.0-migreringarna finns i produktion. Kör `review/hemma-document-import.sql`.
2. Lägg in de beslutade paren källa och barn för pilotens hushåll i `hemma_private.family_inbox_import_subjects`, i den privata driftmiljön. Lägg ingen privat identitet eller produktionsdata i GitHub. Verifiera att båda vuxna får samma alternativ och att barn samt vuxna i annat hushåll spärras vid obehörigt anrop.
3. Merga verifierad PR och verifiera 1.2.0 på GitHub Pages. Kontrollera importdialogen på iPhone och kontrollera att textläsningen hämtar programfilerna med korrekt kontrollsumma. Verifiera läsning från syntetiskt underlag i produktionsklienten utan att skapa skarpa provposter.
4. Vid återställning av webbversionen, återställ föregående release. För att stänga skrivvägen separat, återkalla `EXECUTE` för `authenticated` på de tre nya publika funktionerna och deras motsvarigheter i `hemma_private`. Befintliga inkorgsposter och uppgifter bevaras.
