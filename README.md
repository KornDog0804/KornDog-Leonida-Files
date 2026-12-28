# KornDog: The Leonida Files
Unofficial GTA VI companion. Plain HTML/CSS/JavaScript, no build step, no dependencies.

## Termux
    pkg install nodejs python git
    cd ~/KornDog-Leonida-Files
    npm run validate   # checks the database
    npm test           # runs the tests
    npm start          # then open http://localhost:8080

## Deploy
GitHub: create an empty repo named KornDog-Leonida-Files, then:

    cd ~/KornDog-Leonida-Files
    git init -b main && git add . && git commit -m "Leonida Files v1"
    git remote add origin https://github.com/YOUR-NAME/KornDog-Leonida-Files.git
    git push -u origin main

Netlify: Add new project > Import from GitHub. Settings come from netlify.toml.

## Updating data
Edit a file in `data/`, change `version` in data/manifest.json AND `VERSION` in sw.js, run both checks, push.
IDs are permanent: never rename one, or saved checkmarks stop matching it.

## Your map
Imported on the Map tab and kept only on the device. Do not commit map images. Pins are in the backup; the image is not.
A source marked `official` is enough on its own for `verified`.

## Record schema
Required: `id`, `name`, `status`, `sources` [{title,url}].
`status`: verified (two or more linked sources agree, `verifiedOn` set), community, unconfirmed, disproven, outdated.
Optional: region (must match data/regions.json), chapter (1-5), type, category, location, directions, code, rewards,
value (number), prerequisite, time, deadline, missable, notes, coordinates ([x,y], none yet), grade, description, tracks, genre.
Leave unknown fields out.

"Verified" means sources agree. It has not been tested in-game.

## Credits
Safe code data: GTA6SafeCode (https://gta6safecode.com/), CC BY 4.0, https://github.com/mossepoch/gta6-safe-codes (summarised and regrouped).
Other facts are written in original words with a source link on each record.

## Follow mode
Chapter-by-chapter next mission, linked missables (`during` / `before` mission ids in `data/collectibles.json`), points of no return, and area markers (poster label positions, not exact spots).

## Studio release 1.1.0
- Responsive desktop workspace and sticky top navigation on phones (Netlify's badge remains visible).
- New original waterfront artwork, mission dashboard, progress summary and source-status cards.
- Open-missables filter stays active through search and record updates.
- Existing database, stable IDs, IndexedDB save schema, map coordinates, and backup format remain unchanged.
- Change the service-worker cache version for every UI release. The data manifest version identifies database content, and is not changed for a UI-only release.
