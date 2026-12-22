# Endringslogg — Nordlys Journal
## 14. oktober 2026 — mer plass i arbeidsromlinjen
- Forkortet de norske knappene «Importer» og «Eksporter» til «Import» og
  «Eksport», og stablet dem vertikalt.
- Arbeidsrommene vises som nummererte knapper (1, 2, 3 …) i stedet for lange
  promptnavn. Det fulle arbeidsromnavnet og aktiv status beholdes som
  hjelpetekst og tilgjengelig navn.

## 14. oktober 2026 — direktevalg for kliniske prompter
- La inn åtte kompakte valg rett under «Tilpasset prompt»: `us`, `Beh`,
  `Epikrise`, `Henvis Spes`, `Henvis MR`, `Tverrfaglig`, `Forsikring` og
  `Generell Attest`.
- Valgene åpner promptplass 1–6, 8 og 9 direkte. Den komplette nedtrekkslisten er
  beholdt for de øvrige promptene og for omorganisering.

## 24. september 2026
1. Kartla offentlig frontend, veiledning, oppsett og arbeidsrom i kollegaens løsning. Offentlig kildearkiv ble beholdt lokalt.
2. Bygde norsk Nordlys-oppsett med egne nøkler, Soniox EU og OpenAI, fjernet analyse og tredjeparts OAuth-klienter.
3. La til import av eksisterende nøkkel- og promptformater samt lokal kryptert nøkkelbackup.
4. Publiserte første prototype under bikerentaloslo.no/journal/ uten å erstatte eksisterende nettsted.
5. Gjennomførte syntetiske Soniox/OpenAI-tester og nettlesertest av notatgenerering.
6. Flyttet hovedinstallasjonen til nordlyswebstudio.no/journal/ i stavroslitsos/nordlys-webstudio. Beholdt rotforsiden.
7. Rettet GitHub Pages HTTPS-oppsett ved å registrere samme domene på nytt.
8. Opprettet eget Google Cloud-prosjekt, aktiverte Drive API og konfigurerte OAuth-klient med produksjons- og lokale origins.
9. Rettet 403 ved å lagre og kontrollere testbrukertilgang. Forklarte at originalappens Drive-område er separat.
10. La til kryptert API-nøkkelbackup/henting i Drive. Flyttet promptbekreftelse inn i modal for å unngå tap av brukerklikk før Google-popup.
11. Bekreftet faktisk lagring og gjenoppretting av både nøkler og prompter på hoveddomenet.
12. Endret standard notatleverandør fra AWS Bedrock til OpenAI.
13. Gjorde arbeidsrommet mer kompakt: 75 % desktoptetthet, to kildefelt ved siden av hverandre og mindre knapper.
14. Flyttet opptaks-/modellinnstillinger ved siden av Workspace-valgene.
15. Flyttet opptaksknapper inn i samtalekortet og samlet notat-/promptknapper ved overskriftene.
16. Opprettet dette varige prosjektmanifestet i samme Git-repo som hoveddomenet.

Detaljert filhistorikk, endringsdatoer og commit-ID-er finnes i Git. Dokumentasjonen inneholder ikke private prompttekster, API-nøkler, passord eller pasientdata.

## 25. september 2026 — tydelig Drive-import ved ny økt
Nøklene lagres fortsatt bare i faneøkten; ny økt krever gjenoppretting fra Drive. Oppsettsiden prioriterer nå Importer/Eksporter nøkler via Google Drive over manuelle felt. Lokal filimport er merket som alternativ under en sammenleggbar seksjon. Arbeidsrom uten Soniox-/OpenAI-nøkkel viser direkte lenke til Drive-import. Ingen automatisk opplasting eller varig lagring av dekrypterte nøkler er innført.

### Kompakt innstillingsmeny og notatrad · 25. september 2026
Arbeidsrom-/opptaks-/modellraden foldes nå under «Innstillinger», lukket som standard. Originale kontroller beholdes i riktig arbeidsrom. Notatraden samler overskrift, tid, kopier, panel, auto-generering og generer/abort. Korte etiketter: Notat, Tid, Panel, Generer, Abort og Samtale. På smale skjermer kan raden brytes.

## 2026-09-25 – Autofyll av sikkerhetskopipassord
- Rettet nøkkelimport som feilaktig var merket new-password.
- Gjenkjennelige passordskjemaer for nøkler, maler og arbeidsrom.
- Valgfritt tilbud om lagring i nettleserens passordbehandler etter vellykket operasjon; ingen passord i kildekode eller varig app-lagring.

## 2026-09-25 – Lesbar feil ved nøkkelimport
Fang opp dekrypteringsfeil som nettleseren kan returnere uten forklarende melding. Forklar at nøkkelkopiens opprinnelige sikkerhetskopipassord kreves, og at feil passord og skadet kopi ikke kan skilles kryptografisk. Ingen sikkerhetskopier endres av denne rettingen.

## 2026-09-25 – Kompakt oppsettsside
Introduksjonen er én liten linje over nøkkeloppsettet. Panelet bruker tilgjengelig bredde, med Drive-handlinger på samme rad og Soniox/OpenAI ved siden av hverandre. Mindre typografi og kontroller; én kolonne på smale skjermer. Kontrollert visuelt i Chrome og med eksisterende ressurs-/krypteringstester.

## 2026-09-30 – Samlet oppsett
- Grønn Kopier-knapp ved notatet; sekundær notatgenerator skjult.
- Én kryptert nordlys-setup-backup.enc.json i Drive med godkjente nøkkelfelt, Soniox-region og promptbibliotek (schema nordlys.setup v1). Ingen samtaler, historikk eller notater inkluderes.
- Startskjermen importerer promptfil og henter/lagrer begge deler med én Google-innlogging.
- Ved manglende samlet kopi hentes gamle separate kopier med samme tilgangstoken; valgfritt eget gammelt promptpassord. Begge valideres før lokale felt erstattes. Brukeren eksporterer deretter samlet kopi én gang. Gamle kopier slettes ikke.
- Syntetisk kryptert rundtur, promptgjenoppretting, region, nøkkelfiltrering og ugyldig format/passord kontrollert. Ny samlet Drive-kopi med brukerens data gjenstår å opprette og teste.


## 2026-09-30 – Bevar knappfarger etter samlet import
Gjenopprettet blå verktøyknapper og røde opptaks-/genereringsknapper som ble overskrevet ved oppdateringen av samlet sikkerhetskopi. Notatets Kopier-knapp er fortsatt grønn. Samlet import/eksport av nøkler og prompter er beholdt.



## 2026-10-01 — ikke meld tomme eller mislykkede OpenAI-svar som fullført
Rettet eksisterende Responses-strømmeparser som overså response.failed, response.incomplete og error. Fulltekst fra response.completed brukes som reserve når deltaer mangler. EOF, ugyldige data og tom notattekst gir feil. Deltekst etter feil merkes som ufullstendig. 20 syntetiske regresjonstester bestått. Ingen endring av modell, layout eller backup; brukerens lokale økt er ikke tilgjengelig for ende-til-ende-verifisering.


## 2026-10-01 — Fyll på kreditt under Priser
Lagt til kreditt-/faktureringslenke ved Requesty, AWS Bedrock, OpenAI, Mistral og Soniox, i både tekst- og taleoversikten der leverandøren finnes. Syv kompakte knapper åpner ny fane. Betaling skjer hos leverandøren.

## 1. oktober 2026 — primærleverandører øverst
Flyttet OpenAI-notatmodeller og Soniox til toppen av prisoversikten etter brukerens prioritering. Øvrige tekst- og talemodeller vises under Reserve.


## 16. oktober 2026 — Priser og Regler i venstre knappgruppe
Priser er flyttet til venstre ved Nøkler og oppsett, før Guide. Ny knapp Regler åpner et eget panel med tomstatus; regelinnhold er ikke spesifisert eller koblet til notatgenereringen.


## 16. oktober 2026 — Felles masterstandard for journalføring
- Utvidet Regler-panelet med tekstfelt, eksplisitt lagring, lagringsstatus og vern mot overskriving fra en annen fane. Knappgruppen er Nøkler og oppsett, Priser, Regler, før Guide.
- Knyttet felles masterstandard til alle fire primære notatleverandører. Valgt prompt bestemmer struktur og presentasjon innenfor dokumentasjonskravene.
- Lagt reglene til i samlet kryptert oppsettseksport, med bakoverkompatibel import.
- Publiseringsklar Auto clear-standard for Supplerende, tidligere forberedt 15. oktober, er gjenopprettet etter opprydding av midlertidig arbeidsområde.
- Brukeren bekreftet publisering 16. oktober; den tidligere ventestatusen er opphevet.


## 16. oktober 2026 — Helfo-grunnstandard
Lagt inn aktiv, kildebelagt grunnstandard fra gjennomgått Helfo-materiale og journalføringsregler. Skiller dokumenterte krav, praktisk PRP-kontrolliste og uavklarte refusjons-/betalingsforhold. Prompten styrer fortsatt struktur. Ingen privat korrespondanse eller pasientdata publisert. Egne lokale tillegg og backupformat bevart. Versjonerte moduler og arbeidsromrammer oppdatert.


## 16. oktober 2026 — Aktiv bruk av alle tilgjengelige kilder
Presisert Regler etter brukerens ønske: bruk alle tilgjengelige muntlige/skriftlige kilder og alle relevante detaljer aktivt for å belyse dokumentasjonspunktene. Kontroller hele grunnlaget før noe merkes manglende. Unngå at krav om korthet fjerner relevant indikasjon eller begrunnelse. Motstrid og mangler synliggjøres; ingen oppdiktet klinisk vurdering. Cacheversjoner oppdatert.


## 9. desember 2026 — kompakt arbeidsrom
Flyttet eksisterende opptaks- og modellkontroller under avklaringsfeltet. Import/Eksport står horisontalt, og arbeidsromsvelgeren bruker hele bredden. Oppdatert cacheversjoner for layout og arbeidsromrammer. Sentral publisering etter kontroll er dokumentert som fast arbeidsregel.


## 11. desember 2026 — visuell promptformatering
Lagt til kompakt fet/understrek-toolbar og tilgjengelig teksteditor. Beholdt opprinnelig tekstfelt som integrasjon mot generering, inkludering/utelating og ordtelling. Formateringsområder valideres og følger eksport/import, omrekkefølge og samlet oppsett; eldre sikkerhetskopier støttes. HTML fra innliming/import kjøres ikke.


## 16. desember 2026 — Google Drive
Samlet innlogging for import og eksport, inkludert snarveier fra arbeidsrommet. Nytt kontobytte under Nøkler og oppsett.



## 22. desember 2026
- AB/N-mynt ved Tilpasset prompt med uavhengige biblioteker for Aker Brygge og Nesbru.
- Bevarende engangskopi av eksisterende prompter til begge grupper, inkludert navn og formatering.
- Gruppevalg per arbeidsrom, oppdaterte hurtigknapper, sekundærgenerator og mini-panel.
- Begge grupper i prompt-JSON, Workspace set og samlet kryptert Drive-oppsett. Eldre promptfiler påvirker bare aktiv gruppe.
- Cacheversjon 20261222-prompt-groups. Ingen pasientdata, nøkler eller private prompttekster lagt i Git.

- Korrigering samme dag: gjenopprettet korte hurtigknappetekster på én rad. Fullstendige promptnavn beholdes i verktøytips/navnefelt. AB/N starter fortsatt som selvstendige duplikater.
