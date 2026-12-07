# Anteckningar, Topic och hushåll

`tasks.description` lagrar anteckningen. Vuxna använder befintlig uppgifts-RLS och en skrivbehörighet för den kolumnen. Barn läser anteckningen via sin befintliga RPC för tilldelade gemensamma uppgifter. Topic ligger i `categories`. En vuxen eller administratör kan skapa och byta namn inom det egna hushållet. Samma namn kan användas i olika hushåll. Topic behåller sitt ID vid namnbyte.

## Releaseordning

1. Kontrollera PR:ens CI och kör REST- och RPC-kontroller med två syntetiska hushåll. Kontrollera även att migrationen och SQL-återställningen lyckas på en isolerad databas.
2. Jämför produktionskatalogens grants, kategoripolicyer och barn-RPC med den testade baslinjen. Applicera [migrationen](household-topics.sql) före publicering av webbversionen.
3. Verifiera liveversionen och kontrollera att anonym åtkomst fortfarande nekas.

## Provisionering

Skapa eller bjud in hushållets första administratör i Supabase Auth via den avsedda privata kanalen. Koppla sedan det verifierade Auth-ID:t med funktionen nedan från databaskonsolen som databasoperatör. Funktionsanropet skapar hushåll, medlemskap och Topic i samma transaktion. Ett konto med befintligt medlemskap avvisas. Funktionen bevarar en eventuell befintlig profil utan medlemskap.

```sql
SELECT hemma_private.provision_household(
    '<verifierat auth-id>'::uuid,
    '<hushållets namn>',
    '<visningsnamn>'
);
```

Standarden är Hem, Inköp, Underhåll, Ekonomi, Administration och Övrigt. Ge en fjärde parameter av typen `text[]` för en egen uppsättning. Verifiera det nya medlemskapet och dess Topic i databasen. Låt mottagaren slutföra sin Auth-inbjudan och logga in via appen.

## Återställning

Återpublicera föregående webbversion via en revert av releaseändringen. Applicera sedan [SQL-återställningen](household-topics-rollback.sql) för att återställa barn-RPC:n, ta bort de nya skrivbehörigheterna och stänga provisioneringsfunktionen. Befintliga och nyskapade hushåll, profiler, uppgifter, Topic och anteckningar bevaras.
