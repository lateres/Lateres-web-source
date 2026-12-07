# Lateres website source

This repo is the source for the Lateres static website. It uses Astro.
Full Astro [documentation](https://docs.astro.build).

## Updating

The automation for updating the website is done as github actions. Any commits to the main branch are automatically built and deployed to the live website on Cloudflare Workers.
Commits to any other branch are deployed as a preview instead. The preview link can be found in the summary of the github actions run.

### Starting instructions

NOTE: This repo requires Node.js v22.23.4 or newer.
After cloning remember to run the following command to install the dependencies: `npm install`

### Local preview

The command `npm run dev` can be issued in the root folder to start the Astro preview server at the [http://localhost:4321](http://localhost:4321) address on the same machine. The page updates automatically when a file is saved.
Before committing it is recommended to run `npm run check`, which builds the site and reports any content file that has a missing or wrong field.

### Editing content

All of the text and images are in the `content/` folder, so the code in `src/` does not need to be touched when editing content. Each page is a folder containing an `index.md` file and the images used on that page.
A new blog post or activity can be created from a template with the commands `npm run new-post` and `npm run new-activity`.

---

_Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, licensed under the ODbL._  
_Illustrations, trademarks and third-party resources are owned by their respective party and are subject to different licensing._

---
