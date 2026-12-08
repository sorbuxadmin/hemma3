# EDU från Hemma 3.0

**Öppna Min EDU** visas i vuxenvyn och barnvyn. Min EDU använder samma origin, Supabase-projekt och sessionsnyckel `hemma3-auth`. Sidan visar enbart den egna användarens sparade aktivitet och senaste quiz. Ämnessidorna visar fortsatt individuell kunskapsprogression.

EDU-only använder ett befintligt Auth-konto. En databasoperatör kan tilldela EDU via `hemma_private.edu_members` med ett verifierat Auth-ID, utan hushållsmedlemskap. Efter den vanliga inloggningen skickas kontot till Min EDU. Hemmas tabeller, barn-RPC och retur visas eller fungerar enligt hushållsbehörigheten. Utbildningsmedlemskap och hushållsadmin ger ingen global EDU-adminåtkomst.

## Release och rollback

1. Kontrollera de två aktuella matematikfunktionernas medlemskapsvillkor. Migrationen avbryter transaktionellt vid avvikelse.
2. Efter separat produktionsgodkännande appliceras [EDU INPUT](edu-input.sql) och sedan [EDU-access](edu-access.sql) före webbpublicering. Skapa externa EDU-medlemskap enbart enligt en separat identifierad tilldelning.
3. Verifiera med syntetiska roller: vuxen, barn, EDU-only och obehörig. Kontrollera session, direktåtkomst, individuella resultat och retur. Acceptansmiljön använder enbart syntetiskt demoläge.
4. Vid rollback återställ webbkoden före [access-rollback](edu-access-rollback.sql). Den återställer de ursprungliga behörighetsvillkoren och bevarar medlemskap samt alla resultat. Använd därefter INPUT-rollback enbart om hela tillägget dras tillbaka.
