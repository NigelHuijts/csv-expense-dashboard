# MijnBankBalans

Een lokale, privacyvriendelijke app om inkomsten en uitgaven vanuit bankafschriften bij te houden. Een nieuwe sessie start zonder trefwoorden; je kiest zelf welke transacties je wilt herkennen.

## Starten

```sh
npm install
npm run dev
```

Maak een productiebuild met `npm run build`.

## Privacy en gegevens

CSV-bestanden worden in de browser verwerkt. Transacties, herkenningsregels, groepen en budget bestaan alleen in het geheugen van de geopende pagina: de app schrijft ze niet naar `localStorage`, `sessionStorage` of een backend en uploadt ze niet. Herladen wist de sessie. Er zijn geen JSON-imports of -exports, cloudopslag, telemetry of externe API-koppelingen.

Bij het starten verwijdert deze versie de twee opslagsleutels van oudere versies zonder hun inhoud te lezen. Als de browser dat wissen weigert, toont de app een foutmelding. Eerder handmatig geëxporteerde JSON-bestanden blijven op de plek waar je ze zelf hebt opgeslagen; verwijder zulke bestanden zelf als je ze niet meer wilt bewaren. CSV's, JSON-back-ups en `.env*`-bestanden zijn standaard uitgesloten van Git.

CSV-upload ondersteunt komma- en puntkommascheiding, Nederlandse bedragen en automatische herkenning van gangbare bankkolommen. Voor onbekende kolommen verschijnt een mapper.

Een nieuwe sessie start leeg, zonder trefwoorden of maandlimiet. Via **Testdata kiezen** kun je 1.000 fictieve voorbeeldtransacties of een van de meegeleverde test-CSV's laden: een testafschrift met 1.000 transacties, een periode van 10 jaar met 120 maandtotalen, of een periode van 10 jaar met 12.000 transacties. De CSV-testbestanden bevatten uitsluitend fictieve gegevens en worden pas geladen wanneer je ze kiest. Ze worden op dezelfde manier als een eigen CSV lokaal verwerkt; de transacties blijven alleen in het geheugen van de geopende pagina. Het kiezen van testdata vervangt de huidige transacties, na bevestiging.

Persoonlijke CSV-bestanden blijven standaard genegeerd door Git. Alleen de expliciet meegeleverde synthetische CSV's in `src/test-data/` zijn opgenomen in de app.

Als je alle herkenningstrefwoorden verwijdert, worden transacties standaard allemaal meegenomen, behalve transacties die je handmatig hebt uitgesloten.

Trefwoordsuggesties komen lokaal uit transactieomschrijvingen. De transactielijst kan filteren op status, soort en bedrijf/dienst, sorteren op datum, bedrag of omschrijving, en groeperen op herkende aanbieder of eigen groepen. Eigen groepen blijven alleen in het geheugen van de huidige sessie.

Met de periodefilter kun je een datumbereik kiezen en het overzicht per dag, week of maand groeperen. De selectie geldt voor het dashboard en de transactielijst; het maandbudget blijft de huidige maand meten. De grafiek en periodetabel tonen maximaal 14 perioden tegelijk; gebruik de pijlen of het paginanummerveld om door de hele reeks te bladeren.
