# EDU från Hemma 3.0

**Öppna Min EDU** visas i vuxenvyn och barnvyn. Min EDU använder samma origin, Supabase-projekt och sessionsnyckel `hemma3-auth`. **Min progression** visar den inloggades egen aktivitet per delmoment i matematik och per studieavsnitt i EDU INPUT, med senaste quizresultat, kunskapsmoment och länkar för att fortsätta träna eller repetera.

EDU-only använder ett befintligt Auth-konto. En databasoperatör kan tilldela EDU via `hemma_private.edu_members` med ett verifierat Auth-ID. Efter den vanliga inloggningen skickas kontot till Min EDU. Hemmas tabeller, barn-RPC och retur följer hushållsbehörigheten.

## Global EDU Admin

En databasoperatör tilldelar eller återkallar rollen via `hemma_private.edu_admins` efter verifiering av konto och behörighetsbeslut. Kontot måste också ha aktiv EDU-behörighet. Hushållsroller och EDU-medlemskap ger ingen global adminroll. Tilldelning och återkallande gäller vid nästa RPC-anrop.

Admin ser sidindelade konton från samtliga hushåll samt EDU-only, inklusive konton utan aktivitet. Visningsnamn hämtas från profilen där det finns. Översikten visar endast visningsnamn, konto-ID, antal aktiviteter, senaste aktivitet och aggregerad progression. Kontaktuppgifter, fråge-ID, val, enskilda svar och råa event ingår inte. Kategorierna för INPUT gäller den senaste revision som kontot övat i varje avsnitt. Självskattningar registrerar aktivitet och räknas inte som quizbevis. Datum för upprepade korrekta svar beräknas i UTC, som i ämnesmotorn.

## Release och rollback

1. Kontrollera de aktuella matematikfunktionernas medlemskapsvillkor. Accessmigrationen avbryter transaktionellt vid avvikelse.
2. Efter separat produktionsgodkännande appliceras [EDU INPUT](edu-input.sql), [EDU-access](edu-access.sql) och [EDU-progression](edu-progress.sql) i den ordningen före webbpublicering. Skapa externa EDU-medlemskap och globala EDU-adminroller enbart enligt identifierade tilldelningar.
3. Verifiera med isolerade roller och testresultat för vuxen, barn, hushållsadmin, EDU-only, global EDU-admin, anonym och obehörig. Kontrollera rollseparation och direkta RPC-anrop. Permanent preview visar syntetisk aktivitet och ett syntetiskt adminexempel.
4. Vid rollback återställ webbkoden före [progressionsrollback](edu-progress-rollback.sql) och [accessrollback](edu-access-rollback.sql), i den ordningen. Dokumentera godkända admin­tilldelningar i den behöriga driftkanalen inför rollback eftersom tabellen tas bort. Rollback bevarar aktivitet och återställer de ursprungliga behörighetsvillkoren. Använd därefter INPUT-rollback om hela tillägget dras tillbaka.
