# Lateres ry:n verkkosivut

Sivusto on tehty [Astrolla](https://astro.build). **Kaikki teksti ja kuvat ovat kansiossa `content/`.**
Koodiin (`src/`) ei tarvitse koskea sisältöä muokatessa.

Muutokset `main`-haaraan julkaistaan automaattisesti osoitteeseen lateres.fi (GitHub Actions).

---

## Muokkaaminen

Kaikki muokkaus tehdään omalla koneella, ja valmiit muutokset pusketaan GitHubiin.

**Ensimmäisellä kerralla:**

```sh
git clone <repositorion osoite>
cd <kansion nimi>
npm install
```

**Joka kerta:**

1. `git pull`: hae muiden tekemät muutokset.
2. `npm run dev`: avaa http://localhost:4321. Sivu päivittyy selaimessa heti, kun tallennat tiedoston.
3. Muokkaa tiedostoja kansiossa `content/` (ks. taulukko alla).
4. Kun kaikki näyttää hyvältä, aja `npm run check`. Se kertoo, jos jokin tiedosto on rikki.
5. Vie muutokset GitHubiin:
   ```sh
   git add .
   git commit -m "Lyhyt kuvaus muutoksesta"
   git push
   ```
   Sivusto päivittyy osoitteeseen lateres.fi parin minuutin kuluttua.

**Uusi blogikirjoitus tai toimintamuoto valmiista pohjasta:**

```sh
npm run new-post        # kysyy otsikon ja luo kansion content/blog/<otsikko>/
npm run new-activity    # sama toimintamuodoille
```

Avaa sen jälkeen luotu `index.md`, täytä kentät ja lisää kuvat samaan kansioon.

---

## Mistä mitäkin löytyy

| Mitä haluat muuttaa | Tiedosto |
| --- | --- |
| Yläpalkin valikko, alatunniste, sähköpostit | `content/settings.yaml` |
| Etusivu (iso kuva, luvut, karuselli, video, tervetuloteksti) | `content/pages/etusivu/index.md` |
| Yhdistys-sivu ja historia | `content/pages/yhdistys/index.md` |
| Toiminta-sivun yläosa ja "Muuta toimintaa" | `content/pages/toiminta/index.md` |
| Yksittäinen toimintamuoto (Ammunta, Airsoft…) | `content/activities/<nimi>/index.md` |
| Liity-sivu ja jäsenmaksu | `content/pages/liity/index.md` |
| Jäsenille-ohjeet | `content/pages/jasenille/index.md` |
| Hallitus ja toimihenkilöt | `content/pages/hallitus/index.md` |
| Blogikirjoitukset | `content/blog/<nimi>/index.md` |
| Tietosuojaseloste | `content/pages/tietosuoja/index.md` |

## Tiedoston rakenne

Jokainen sivu on **kansio**, jossa on `index.md` ja sivun kuvat. Tiedoston alussa `---`-viivojen välissä
ovat asetukset, ja niiden alla on tavallinen teksti:

```md
---
title: Airsoft
image: airsoft.jpg
when: Parin viikon välein
---

Tähän kirjoitetaan normaalia tekstiä.

## Väliotsikko

**Lihavoitu**, [linkki](https://lateres.fi) ja kuva:

![Kuvan kuvaus](kuva2.jpg)
```

- **Kuvat:** laita kuvatiedosto samaan kansioon ja kirjoita pelkkä tiedostonimi (`image: airsoft.jpg`).
  Kuvat pienennetään automaattisesti, joten isojakin kuvia voi käyttää.
- **`## Väliotsikko`** jakaa tekstin lohkoihin. Esimerkiksi Jäsenille-sivulla jokaisesta lohkosta tulee
  oma korttinsa, ja Yhdistys-sivulla lohkot asettuvat vierekkäin.
- Asetusrivien sisennyksellä (välilyönneillä) on merkitystä. Kopioi mallia viereisestä rivistä.

### Kenttien nimet

Kenttien nimet (kaksoispisteen vasemmalla puolella) ovat englanniksi, sisältö kirjoitetaan suomeksi.
Yleisimmät:

| Kenttä | Merkitys |
| --- | --- |
| `title` / `subtitle` | otsikko / alaotsikko |
| `image` | kuva (pelkkä tiedostonimi) |
| `caption` | kuvateksti |
| `summary` | lyhyt kuvaus (korteissa ja listoissa) |
| `date` / `author` / `tags` | blogin päivämäärä / kirjoittaja / aiheet |
| `draft: true` | luonnos, ei näy julkaistulla sivulla |
| `when` / `where` | milloin / missä |
| `order` | järjestys listassa (pienin ensin) |
| `gallery` / `gallery_style` | kuvagalleria / `carousel` (karuselli) tai `patches` (haalarimerkit) |
| `name` / `url` | linkin teksti / osoite |
| `name` / `role` / `leader` | hallituksessa nimi / tehtävä / näytetäänkö isona |

## Yleisimmät tehtävät

**Uusi blogikirjoitus:** `npm run new-post`. Kansion nimestä tulee osoite, esim.
`lateres.fi/blogi/syysleiri-2026`. Keskeneräinen kirjoitus piilotetaan lisäämällä `draft: true`.
Luonnos näkyy omalla koneella (`npm run dev`), mutta ei julkaistulla sivulla.

**Uusi toimintamuoto:** `npm run new-activity`. `order` määrää paikan listassa
(pienin ensin). Galleriaan lisätään kuvia `gallery`-listaan. `gallery_style: patches` näyttää kuvat
liukuvina haalarimerkkeinä.

**Reittikartta (Kerhoillat-sivu):** kartan otsikko muokataan kohdasta `map:` tiedostossa
`content/activities/kerhoilta/index.md`. Itse kartta piirretään OpenStreetMapin aineistosta. Jos reitin
pisteitä pitää muuttaa (esim. Bunun tarkka sijainti), muuta koordinaatteja tiedostossa `scripts/build-map.mjs`
ja aja `npm run map`.

**Uusi hallitus:** muokkaa `content/pages/hallitus/index.md`. `leader: true` näyttää henkilön isona.

## Jos jokin menee rikki

`npm run check` (tai GitHubin Actions-välilehti, jos julkaisu epäonnistui) kertoo, mikä tiedosto ja mikä kenttä on vialla, esim.
`activities → airsoft data does not match collection schema. summary: Required`. Yleisimmät syyt: kuvan nimi kirjoitettu väärin
(isot ja pienet kirjaimet ovat eri asia: `Kuva.JPG` ≠ `kuva.jpg`), tai puuttuva välilyönti sisennyksessä.

Jos muutos ei näy `npm run dev` -esikatselussa, sammuta se (Ctrl+C) ja käynnistä uudelleen.

---

## Kehittäjille

- `src/content.config.ts` – kenttien määrittelyt.
- `src/pages/` – sivupohjat, `src/components/` – komponentit, `src/styles/global.css` – värit ja teema.
- `scripts/new-entry.mjs` – `npm run new-post` / `new-activity` -pohjat.
- `scripts/build-map.mjs` – reittikartan aineisto (`npm run map`) → `src/data/maps/`.
- `src/lib/rehype-sections.mjs` – kääri `##`-otsikot `<section class="md-section">`-lohkoiksi.
- Vaalea/tumma teema: värit ovat `global.css`:n alussa (`:root` ja `[data-theme='dark']`).
