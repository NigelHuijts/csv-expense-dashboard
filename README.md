# BankBalance

Een lokale, privacy-first React-app om stortingen en uitbetalingen bij Nederlandse bookmakers vanuit bankafschriften bij te houden.

## Starten

```sh
npm install
npm run dev
```

Maak een productiebuild met `npm run build`.

## Privacy en gegevens

CSV-bestanden worden alleen in de browser verwerkt. Transacties, herkenningsregels en het budget worden lokaal in `localStorage` bewaard; er is geen backend, cloudopslag, telemetry of externe API-koppeling. Gebruik de JSON-back-up om gegevens veilig te stellen of over te zetten. CSV's, JSON-back-ups en `.env*`-bestanden zijn standaard uitgesloten van Git.

CSV-upload ondersteunt komma- en puntkommascheiding, Nederlandse bedragen en automatische herkenning van gangbare bankkolommen. Voor onbekende kolommen verschijnt een mapper.

Bij een nieuwe installatie genereert de app 1.000 fictieve voorbeeldtransacties in de browser. De meegeleverde test-CSV blijft lokaal en wordt niet in de app-bundle of Git opgenomen; je kunt die zelf via CSV-import verwerken.

Als je alle herkenningstrefwoorden verwijdert, worden transacties standaard allemaal meegenomen, behalve transacties die je handmatig hebt uitgesloten.

Trefwoordsuggesties komen lokaal uit transactieomschrijvingen. De transactielijst kan filteren op status, soort en bedrijf/dienst, sorteren op datum, bedrag of omschrijving, en groeperen op herkende aanbieder of eigen groepen. Eigen groepen worden lokaal opgeslagen en meegenomen in JSON-back-ups.
