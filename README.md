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

Een nieuwe sessie start leeg, zonder trefwoorden of maandlimiet. Met **Probeer voorbeelddata** laad je 1.000 fictieve transacties in het geheugen; de voorbeelddata bevat salarisinkomsten en een licht positief totaal. De meegeleverde test-CSV blijft lokaal en wordt niet in de app-bundle of Git opgenomen; je kunt die zelf via CSV-import verwerken.

Voor schaaltests zijn ook `test-periode-10-jaar-maandelijks.csv` (120 transacties) en `test-periode-10-jaar-transacties.csv` (12.000 transacties) lokaal gegenereerd. Beide bestanden bevatten uitsluitend fictieve gegevens en worden door Git genegeerd.

Als je alle herkenningstrefwoorden verwijdert, worden transacties standaard allemaal meegenomen, behalve transacties die je handmatig hebt uitgesloten.

Trefwoordsuggesties komen lokaal uit transactieomschrijvingen. De transactielijst kan filteren op status, soort en bedrijf/dienst, sorteren op datum, bedrag of omschrijving, en groeperen op herkende aanbieder of eigen groepen. Eigen groepen blijven alleen in het geheugen van de huidige sessie.

Met de periodefilter kun je een datumbereik kiezen en het overzicht per dag, week of maand groeperen. De selectie geldt voor het dashboard en de transactielijst; het maandbudget blijft de huidige maand meten. De grafiek en periodetabel tonen maximaal 14 perioden tegelijk; gebruik de pijlen of het paginanummerveld om door de hele reeks te bladeren.
