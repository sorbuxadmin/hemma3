# EDU acceptansmiljö

Cloudflare Worker `edu-preview` publicerar till <https://edu-preview.sorbux-admin.workers.dev/> från deploymentbranchen `edu-preview`. Förbered och verifiera ändringar på PR-branchen först. Deploymentsnapshoten använder PR:ens träd plus `review/edu-preview-source.txt` med exakt käll-SHA. Spara deploymentcommit och PR-källan i Core #27.

Wrangler kör `node review/build-edu-preview.cjs` via sin konfiguration. Bygget exporterar till `edu-preview-dist`, som endast innehåller demoassets. Produktionsendpoint, Supabase-klient och autentiseringskonfiguration tas bort. Alla tre ämnen använder syntetiska resultat och en strikt Content Security Policy för anslutningar.

`review/edu-preview/live.json` sparar datum och revision för livekontrollen. Vid uppdatering, jämför GitHub Pages senaste byggda revision med faktisk HTTP-respons och kontrollera versionsmetadata. LIVE betyder att ämnet är verifierat publicerat på produktionsadressen vid kontrollen. PRE-PROD betyder att ämnet ännu inte var publicerat. Båda korttyperna öppnar den aktuella acceptansmiljöns demo.

Efter deploy, kontrollera `/revision.json` mot den godkända PR-headen och kör:

```sh
EDU_PREVIEW_URL=https://edu-preview.sorbux-admin.workers.dev \
  EDU_PREVIEW_SOURCE=<pr-head> npx playwright test review/test/edu-preview.spec.cjs
```

Vid återställning publicerar man en ny acceptanscommit med den senast verifierade previewversionens träd. Kontrollera permanent URL, säkerhetsheaders och rätt källrevision. Ändringar i produktionsbranch, databas och DNS hör till ett separat mandat.
