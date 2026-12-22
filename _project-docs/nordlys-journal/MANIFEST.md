# Nordlys Journal
Prosjektmanifest · oppdatert 24. september 2026

Dette er det varige overleveringsdokumentet for Nordlys Journal. Det beskriver gjeldende løsning, beslutninger, driftsoppsett og videre arbeid. Det er en faglig oppsummering av prosjektarbeidet, ikke en kopi av chatten eller private brukerdata.

## Prosjekt og adresser
- Formål: eget tilpassbart arbeidsrom for samtaleopptak, transkripsjon og journalutkast, med brukerens egne AI-nøkler og promptmaler.
- Hovedadresse: https://nordlyswebstudio.no/journal/
- Arbeidsrom: https://nordlyswebstudio.no/journal/transcribe.html
- Repo: https://github.com/stavroslitsos/nordlys-webstudio · gren main.
- Appens kjørbare kildekode ligger i journal/ i dette repoet.
- Dokumentasjonen ligger i _project-docs/nordlys-journal/. Underscore-prefikset skiller den fra vanlige GitHub Pages-sider.
- Eldre prototype: https://bikerentaloslo.no/journal/ i stavroslitsos/sykkelutleie. Den er ikke hovedinstallasjonen.
- Utviklingsversjon 0.1. Testene er ikke en klinisk godkjenning.

## Brukerens vedtatte oppsett
- Soniox, region EU, er standard for tale til tekst.
- OpenAI er standard for notater, med GPT-5.6 Sol og streaming. Brukerens aktive arbeidsrom ble satt til reasoning Low; kodefallback er Medium.
- Andre tilgjengelige leverandører beholdes som valg, men AWS Bedrock skal ikke være standard.
- Brukeren kan importere/eksportere både API-nøkler og promptmaler til Google Drive ved behov.
- Google Drive er valgt; OneDrive-valgene er skjult og integrasjonsgrensen avviser dem.
- Norske tekster og kompakt grensesnitt prioriteres.
- Eksisterende nettsteder og deres rotfiler skal bevares ved videre arbeid.

## Funksjoner og layout
- Nøkkeloppsett med skjulte felt, JSON-import og kryptert filbackup.
- 20 promptplasser med navn; den leverte brukerfilen hadde 12 utfylte maler.
- Flere arbeidsrom, historikk, sekundær notatgenerator, supplerende informasjon og redactor/OCR-moduler er videreført.
- Samtaletekst og supplerende informasjon står side om side på brede skjermer og stables på smale.
- Desktop har innebygd tetthet tilsvarende 75 % zoom. Skaleringen brukes bare i ytterdokumentet, ikke på nytt i arbeidsrommenes iframe.
- Workspace-valgene ligger til venstre; opptaks-, leverandør-, modell- og reasoning-innstillinger ligger i samme toppområde til høyre. Under 1200px stables disse.
- Opptaksknappene og status ligger nederst i samtaletekstkortet med kompakt skrift.
- Generer/avbryt notat ligger ved Notatgenerering. Timer, kopier, mini-panel og auto-generering ligger på en kompakt rad under.
- Promptenes import/eksport ligger ved Tilpasset prompt og Bruk prompt.
- De opprinnelige kontrollnodene og ID-ene beholdes når de flyttes, slik at hendelser og arbeidsromsisolasjon bevares.
- WebMCP har valgfrie verktøy for å lese ikke-sensitive oppsettvalg og åpne veiledning; faktisk WebMCP-kjøring er ikke validert.

## Google Drive og sikkerhetskopier
- Eget Google Cloud-prosjekt: nordlys-journal, nummer 36538154531.
- OAuth-app: Nordlys Journal. Nettleserklient: Nordlys Journal nettleser.
- Drive API aktivert. Appen står i ekstern testmodus; brukere må være registrerte testbrukere.
- Offentlig klient-ID finnes i journal/nordlys-google-config.js. Ingen klienthemmelighet kreves i nettleserflyten.
- Godkjente origins: https://nordlyswebstudio.no, http://localhost:8770 og http://127.0.0.1:8770.
- Tilgangsomfang: https://www.googleapis.com/auth/drive.appdata.
- Kopiene ligger i appens skjulte lagringsområde og hentes via Nordlys. De vises ikke som vanlige Drive-filer.
- Kollegaens opprinnelige app har et separat appområde. Samme konto eller passord gjør ikke den kopien tilgjengelig i Nordlys. Førstegangs overføring skjer via JSON.
- Promptkopi: whisper-prompts-backup.enc.json.
- Generelle begreper: whisper-general-terms-backup.enc.json. Tomt felt overskriver ikke en tidligere kopi. Spesifikke begreper tas ikke med.
- Arbeidsoppsett: whisper-workspace-presets-backup.enc.json.
- Nøkkelkopi: nordlys-keys-backup.enc.json.
- Vanlig ny eksport søker etter eksisterende fil og oppdaterer den; uten treff opprettes en fil. Samtidige eksporter fra flere faner er ikke testet for kappløp/duplikater.
- Nøkler krypteres med AES-GCM og PBKDF2/SHA-256, 600000 iterasjoner. Prompt-/arbeidsoppsett følger videreført format med 250000 iterasjoner.
- Nøkkellagring laster automatisk kopien ned igjen, dekrypterer og sammenligner resultatet før suksess vises.
- Passordet sendes ikke til Drive. Det må oppbevares av brukeren; gjenoppretting uten riktig passord er ikke implementert.
- Nøkkelbackup og promptbackup har separate dialoger; brukeren kan velge samme passord, men det forutsettes ikke.

## Personvern og kildeopprinnelse
- Ingen API-nøkler, passord, OAuth-tokens, private prompttekster, pasienttekster eller skjermbilder av slike data skal i Git.
- Nøkler lagres i faneøktens sessionStorage; promptbibliotek lagres i nettleseren. Det er ingen full sentral journaldatabase.
- OpenAI Responses-forespørsler bruker store:false. Dette er ikke alene en garanti for alle leverandørers lagringsvilkår.
- Besøksanalyse fra originalen er fjernet.
- Grunnlaget var offentlig tilgjengelige frontendfiler fra https://tn-beta.netlify.app/transcribe.html.
- Offentlig tilgjengelighet etablerer ikke en lisens til videre distribusjon. Se journal/PROVENANCE.txt; lisens-/rettighetsavklaring står fortsatt åpen.
- Originalsidens private historikk, sikkerhetskopier og nøkler skal ikke endres som del av videre utvikling.

## Drift og publisering
- GitHub Pages publiserer main. Domenet administreres i Domeneshop.
- DNS ved kontroll: A 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; www peker til stavroslitsos.github.io.
- HTTPS-vertsnavnfeil ble løst ved å fjerne og legge tilbake samme domenenavn i Pages. Enforce HTTPS ble bekreftet; ingen sertifikatvarsel ble omgått.
- Oppsett og arbeidsrom er kontrollert over gyldig HTTPS.
- Repoets eksisterende forside, en/, script.js, style.css og CNAME skal ikke erstattes av journalprosjektet.
- Oppdater bare journal/ og prosjektets dokumentasjonsområde ved ordinære endringer.
- Lokalt har appen ligget i nordlys-journal/public/. Repoets journal/ tilsvarer denne mappen.
- Ingen npm-installasjon eller bygging kreves for den statiske appen.
- Lokal visning fra repo-roten: python3 -m http.server 8770 --bind 127.0.0.1, deretter http://127.0.0.1:8770/journal/.
- Ved mange samtidige arbeidsrom anbefales ThreadingHTTPServer med større request-kø; enkel lokal server ga tidligere forbindelsesfeil.
- Ved gammel layout etter publisering: kontroller fullført Pages-bygg, deretter hard oppdatering i Chrome.
- Oppdater dette manifestet og teststatus ved senere endringer. Git-historikken er sporingen av tidligere versjoner.

## Dokumentasjon og videre arbeid
- [TESTSTATUS.md](TESTSTATUS.md): hva som faktisk er kontrollert, og kjente begrensninger.
- [ENDRINGSLOGG.md](ENDRINGSLOGG.md): viktige beslutninger og endringer.
- [manifest.json](manifest.json): maskinlesbar prosjektidentitet og filplasseringer.
- Ikke anta at historiske feil fortsatt gjelder når nyere bekreftet teststatus erstatter dem.
- Ikke slett andre Cloud-prosjekter på grunnlag av navn alene. Brukeren ba om å undersøke et eksisterende prosjekt kalt barumscanner; bruken er ikke avklart og prosjektet er ikke slettet.

## 25. september 2026 — tydelig Drive-import ved ny økt
Nøklene lagres fortsatt bare i faneøkten; ny økt krever gjenoppretting fra Drive. Oppsettsiden prioriterer nå Importer/Eksporter nøkler via Google Drive over manuelle felt. Lokal filimport er merket som alternativ under en sammenleggbar seksjon. Arbeidsrom uten Soniox-/OpenAI-nøkkel viser direkte lenke til Drive-import. Ingen automatisk opplasting eller varig lagring av dekrypterte nøkler er innført.

### Kompakt innstillingsmeny og notatrad · 25. september 2026
Arbeidsrom-/opptaks-/modellraden foldes nå under «Innstillinger», lukket som standard. Originale kontroller beholdes i riktig arbeidsrom. Notatraden samler overskrift, tid, kopier, panel, auto-generering og generer/abort. Korte etiketter: Notat, Tid, Panel, Generer, Abort og Samtale. På smale skjermer kan raden brytes.

## Passordbehandler (25. september 2026)
Sikkerhetskopiskjemaene for nøkler, maler og arbeidsrom har stabile feltnavn, brukernavn og autocomplete. Nøkkelimport bruker current-password; eksport bruker new-password. Etter vellykket behandling kan nettleseren tilbys passordet gjennom PasswordCredential/store når avkryssingen er på. Avslag eller manglende nettleserstøtte påvirker ikke sikkerhetskopien. Ingen ny varig passordlagring i appen. API-nøkler og maler har separate navn i passordbehandleren. Lagring og autofyll av brukerens faktiske passord må bekreftes i nettleseren; dette er ikke bekreftet av kodetester.



## 1. oktober 2026 — pålitelig status for OpenAI-notater
Strømmeparseren behandler nå response.failed, response.incomplete og error som feil. Den støtter LF/CRLF, oppdelte UTF-8-data og siste hendelse ved EOF. Bare response.completed kan fullføre strømmen; et tomt notat kan ikke markeres som vellykket. Fulltekst i sluttsvaret tas i bruk dersom tekst-deltaer mangler. Avbrutt deltekst vises tydelig som ufullstendig. Modellvalg, store:false, layout og backup er uendret.
Samlet Drive-backup ble ifølge den overførte samtalen kontrollert 30. september med 13 utfylte promptplasser; eldre beskrivelser over av separate kopier gjelder legacy-fallback. Ingen ny Drive-test er utført 1. oktober.


## 1. oktober 2026 — kredittlenker i Priser
Hver leverandørgruppe i prisoversikten har en blå «Fyll på kreditt»-lenke. Soniox og OpenAI bruker adressene brukeren oppga. Mistral går til Billing, Bedrock til AWS Billing and Cost Management, og Requesty til kontosiden med beskjed om å velge Billing. Lenker åpnes i ny fane med noopener/noreferrer. Prisdata og modellvalg er uendret.

## 1. oktober 2026 — primærleverandører øverst
OpenAI-notatmodeller vises først i Priser, deretter Soniox tale til tekst. Øvrige prisgrupper står nedenfor under Reserve. Kredittlenker og modell-/prisdata er beholdt.


## 16. oktober 2026 — Priser og Regler i venstre knappgruppe
Priser er flyttet til venstre ved Nøkler og oppsett, før Guide. Ny knapp Regler åpner et eget panel med tomstatus; regelinnhold er ikke spesifisert eller koblet til notatgenereringen.


## 16. oktober 2026 — Felles masterstandard for journalføring
Regler er nå et redigerbart, felles regelsett for alle arbeidsrom i samme nettleser/origin (localStorage nordlys_master_rules_v1). Lagre regler aktiverer endringene fra neste primære notatforespørsel. OpenAI, Mistral, Requesty og Bedrock bruker felles inputfunksjon. Reglene gjelder også når Bruk prompt er av. Masterstandarden prioriteres for dokumentasjonskrav; valgt prompt styrer struktur, språk og presentasjon. Det kreves dekning i kildene, og manglende fakta skal ikke oppfinnes. Dette er modellinstruksjoner, ikke automatisk juridisk validering. Lenker hentes ikke automatisk; brukeren legger inn regelteksten selv.
Reglene inngår som valgfritt masterRules-felt i samlet kryptert oppsett (nordlys.setup v1). Eldre sikkerhetskopier uten feltet bevarer gjeldende regler ved import. Vanlig prompt-eksport og arbeidsromeksport inkluderer ikke dette globale regelsettet. Regeltekst lagres aldri i Git eller notathistorikk. Ingen reelle regler er lagt inn av utvikleren.
Auto clear for Supplerende er på ved åpning og gjenoppretting/import av alle arbeidsrom; eldre av-verdier overstyrer ikke standarden. Manuelt avvalg gjelder det åpne arbeidsrommet. Tømming skjer ved Start opptak, med eksisterende datohåndtering.


## 16. oktober 2026 — Helfo-grunnstandard
Grunnstandard for Helfo og journalføring er nå innebygd i journal/js/core/journal-standard.js og aktiv i alle primære notatforespørsler, også uten valgt prompt eller egne tillegg. Regler viser fem faglig organiserte seksjoner og offentlige kilder med dato. Egne lokale regler er bevart som tillegg. Den medleverte standarden versjoneres i Git; bare egne tillegg inngår i masterRules-feltet i kryptert backup. Import av tomt/eldre oppsett slår ikke av grunnstandarden. Tidligere opplysning om at ingen regeltekst ligger i Git gjelder private tillegg, ikke denne offentlige grunnstandarden. Se REGELGRUNNLAG.md.


## 16. oktober 2026 — Aktiv bruk av alle tilgjengelige kilder
Grunnstandardens første seksjon krever nå aktiv sammenstilling av hele transkripsjonen og alle henvisninger, epikriser, bildesvar, tidligere notater og øvrige opplysninger som faktisk inngår i forespørselen. Relevante detaljer skal brukes selv om de er spredt. Kilde, tidspunkt og motstrid bevares. Indikasjon/begrunnelse skal beskrives med tilgjengelig grunnlag, eller konkret mangel markeres før signering. Ingen ny automatisk dokumentinnhenting er innført.


## 9. desember 2026 — kompakt arbeidsrom og sentral publisering
Opptaks- og modellinnstillingene ligger under «Må avklares før signering», også når avklaringsfeltet er skjult. Kontrollene beholder sine ID-er og arbeidsrom. Import og Eksport står ved siden av hverandre sammen med Workspace set øverst.

Fast arbeidsregel: Endringer i Nordlys skal kontrolleres og publiseres sentralt til main/den aktive nettsiden, med cacheversjon oppdatert ved behov, slik at alle maskiner får samme programversjon. Endringer i private brukerinnstillinger skal også tas med i samlet kryptert Google Drive-oppsett når slike innstillinger endres. Pasientinnhold og nøkler skal aldri i Git. En ren layoutendring krever ikke overskriving av privat Drive-backup.


## 11. desember 2026 — visuell promptformatering
Små B- og _-knapper ved Bruk prompt formaterer markert tekst visuelt. Promptens modelltekst er fortsatt ren tekst. Formatering lagres separat per prompt og følger prompt-eksport, Workspace set og samlet kryptert Google Drive-oppsett. Overføring mellom maskiner skjer gjennom eksisterende lagre/hent oppsett, ikke automatisk sanntidssynkronisering.


## 16. desember 2026 — Google Drive
Google-tilgang til Drive gjenbrukes i samme fane og tilknyttede oppsettsvinduer. Gyldighet begrenses av Google, med ett minutts sikkerhetsmargin. Bytt Google-konto nullstiller tilgangen. Krypteringspassordet er separat.



## 22. desember 2026 — AB/N-promptgrupper
En myntknapp rett ved Tilpasset prompt veksler mellom AB (Aker Brygge) og N (Nesbru). Hver gruppe har egne 20 prompttekster, navn, formatering og valgt plass. Hurtigknappene beholder korte etiketter på én rad: us, Beh, SMS, Epikrise, Henvis Spes, Henvis MR, Tverrfaglig, Forsikring og Generell Attest. Fullt navn fra aktiv gruppe vises ved peking og i navnefeltet. Valget huskes per arbeidsrom og følger Workspace set og samlet oppsett. Sekundærgeneratoren og mini-panelet bruker aktiv gruppes bibliotek.

Ved første åpning bevares eksisterende profil som AB, og en engangskopi opprettes for N. Kopieringen skjer først lokalt; eksisterende private prompter inngår aldri i Git. Deretter er gruppene uavhengige. En feil under kopiering/import rulles tilbake og fullføringsmerket skrives ikke før alle data er lagret.

Promptformatet whisper.prompts v3 inkluderer groups.AB, groups.N og activeGroup, samt aktiv gruppes slots for eldre lesere. Ny import gjenoppretter begge grupper; eldre filer uten grupper erstatter bare den aktive gruppen. JSON, Workspace set og samlet kryptert Google Drive-oppsett tar med begge grupper. Ved videre arbeid må validering bevare begge, og Drive-kontroll må også oppdage bortfall av prompter i inaktiv gruppe. Bruk oppdatert Nordlys på alle maskiner før eksport fra en maskin med eldre programversjon.

Programkode og manifest publiseres via Git. Private promptendringer overføres mellom maskiner gjennom eksisterende Eksporter/Importer alt til Drive; ingen automatisk sanntidssynkronisering er innført. Denne endringen overskriver ikke brukerens eksisterende Drive-kopi. Globale Regler gjelder fortsatt begge grupper.


### Korrigering 22. desember — korte hurtigknapper
Brukeren ønsker originalens korte knappetekster og én rad. AB og N skal starte som duplikater som brukeren selv kan tilpasse; eksisterende engangskopiering beholdes. Senere redigering i én gruppe skal ikke overskrive den andre. På smale skjermer kan knapperaden rulles sidelengs.
