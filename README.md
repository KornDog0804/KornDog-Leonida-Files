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

## Google Play (Trusted Web Activity)
1. Deploy this branch to Netlify and confirm https://korndog-leonida-files.netlify.app/manifest.webmanifest loads.
2. Package it at https://www.pwabuilder.com (enter the site URL, choose Android, Google Play). Keep the signing key it gives you; every update needs it.
3. In Play Console, copy the app signing SHA-256 (Setup > App signing). Create `.well-known/assetlinks.json` with your package name and that fingerprint. netlify.toml already serves it as JSON.
4. Privacy policy URL for the store listing: https://korndog-leonida-files.netlify.app/privacy.html
5. Data safety form: no data collected, no data shared.
