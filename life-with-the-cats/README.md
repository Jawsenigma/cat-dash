# Life with the Cats

The second game for Bethany's Cat Army: a walk-around life game for Bethany and Tanmay.
It is plain files, so GitHub Pages serves this folder as it is.

Play: `https://jawsenigma.github.io/cat-dash/life-with-the-cats/`

Best on a laptop. Each computer keeps its own saves in the browser.

## Sharing between the two computers (optional)

Without this the game still plays; each computer just keeps to itself.

1. Make a **new** Google Sheet. Do not use the Dash for the Door sheet.
2. In the sheet: Extensions > Apps Script. Delete what is there and paste in `apps-script/Code.gs`.
3. Optional lock: Project Settings > Script properties > add `HOUSE_CODE` with a word only the two of you know.
4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the web app address (it ends in `/exec`).
5. Open `config.js` in this folder on GitHub, paste the address between the quotes after `shareUrl`, and commit.
6. If you set a house code: each of you types it once on the game's main menu. It is kept on that computer and is never in these files.

What is shared: the one-line code for each finished day, the week reports, and what each of you is wearing.
When both of you have the game open at the same time, you also see each other move, and texts arrive at once.

## Updating

Upload the changed files over the old ones. Never upload `config.js` again: the copy on GitHub holds your sheet address.
