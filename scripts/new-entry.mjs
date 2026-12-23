// Creates a new blog post or activity folder from a template.
// Usage: npm run new-post   |   npm run new-activity
import { mkdirSync, writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';

const TYPES = { blog: 'blog', activity: 'activities' };
const type = process.argv[2];
if (!TYPES[type]) {
  console.error('Käyttö: npm run new-post  tai  npm run new-activity');
  process.exit(1);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
const title = (await rl.question('Otsikko: ')).trim();
rl.close();
if (!title) {
  console.error('Otsikko puuttuu.');
  process.exit(1);
}

// "Syysleiri 2026!" -> "syysleiri-2026"
const slug = title
  .toLowerCase()
  .replace(/[åä]/g, 'a')
  .replace(/ö/g, 'o')
  .normalize('NFKD')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

const collectionDir = join('content', TYPES[type]);
const folder = join(collectionDir, slug);
if (existsSync(folder)) {
  console.error(`Kansio ${folder} on jo olemassa. Valitse toinen otsikko.`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const quote = (s) => JSON.stringify(s);

let body;
if (type === 'blog') {
  body = `---
title: ${quote(title)}
date: ${today}
author: ""
# Kansikuva: laita kuva tähän kansioon ja kirjoita sen nimi, esim. image: kansikuva.jpg
# image: kansikuva.jpg
tags: []
# Poista risuaita (#) alta, jos kirjoitus on vielä kesken eikä sitä saa vielä julkaista.
# draft: true
---

Kirjoita teksti tähän.

## Väliotsikko

Lisää tekstiä.

<!-- Kuvan saa lisättyä tekstiin näin (laita kuva samaan kansioon ja poista nämä merkit ympäriltä):
![Kuvan kuvaus](kuva.jpg)
-->
`;
} else {
  const orders = readdirSync(collectionDir)
    .map((k) => readFileSync(join(collectionDir, k, 'index.md'), 'utf8').match(/^order:\s*(\d+)/m))
    .filter(Boolean)
    .map((m) => Number(m[1]));
  const nextOrder = Math.max(0, ...orders) + 1;
  body = `---
title: ${quote(title)}
order: ${nextOrder}
# Pakollinen pääkuva: laita kuva tähän kansioon ja vaihda nimi alle.
image: kuva.jpg
summary: "Yhden tai kahden lauseen kuvaus, joka näkyy korteissa."
when: ""
where: ""
# carousel = kuvakaruselli, patches = liukuvat haalarimerkit
gallery_style: carousel
gallery: []
# Kun lisäät kuvia, poista yltä [] ja alta risuaidat (#).
#  - image: kuva1.jpg
#  - image: kuva2.jpg
# Punaisen liittymislaatikon omat tekstit. Ilman tätä käytetään toimintasivun tekstejä.
# Laatikon saa pois kirjoittamalla cta: false
#cta:
#  title: Kiinnostuitko?
#  text: Liity mukaan!
---

Kirjoita teksti tähän.
`;
}

mkdirSync(folder, { recursive: true });
writeFileSync(join(folder, 'index.md'), body);
const urlBase = type === 'blog' ? 'blogi' : 'toiminta';
console.log(`\nLuotu: ${join(folder, 'index.md')}`);
console.log(`Osoite: /${urlBase}/${slug}`);
if (type === 'activity') console.log('Muista lisätä pääkuva kansioon ja vaihtaa sen nimi kohtaan "image:".');
