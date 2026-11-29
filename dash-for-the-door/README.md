# Dash for the Door

A Bethany's Cat Army game. Bethany runs from the bedroom to the front door; the cats try to stop her. One tap (or the space bar) jumps. Winning a day gives Bethany +1 on the season score, getting caught gives the cats +1. The score starts where the episodes left it: Cats 1, Bethany 1, Wednesday.

## What is in this folder

| Folder / file | What it is |
|---|---|
| `site/` | The finished game. These are the files that go online. About 330 KB in total. |
| `apps-script/Code.gs` | The scoreboard. It goes into a Google Sheet. |
| `src/`, `build.js`, `fonts.py`, `icons.js`, `preview.js` | The source, only needed to change the game. |
| `test/` | The automated tests. |

## 1. Put the game online (GitHub Pages)

1. On github.com, create a new **public** repository, for example `cat-dash`.
2. Upload everything **inside** `site/` to the repository (so `index.html` sits at the top level, next to `game.js`, `config.js`, `fonts/` and `icons/`).
3. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`, **Save**.
4. After a minute or two the game is at `https://YOUR-NAME.github.io/cat-dash/`.

At this point the game is fully playable. Scores are kept on each device until step 2 is done.

## 2. Add the shared scoreboard (Google Sheet)

1. Create a new Google Sheet. Name it anything.
2. **Extensions → Apps Script**. Delete what is in the editor and paste in all of `apps-script/Code.gs`. Save.
3. **Deploy → New deployment**, choose type **Web app**, set **Execute as: Me** and **Who has access: Anyone**, then **Deploy**.
4. Google asks you to authorize the script. Because it is your own unpublished script, it shows a "Google hasn't verified this app" screen: choose **Advanced**, then continue to the project, then **Allow**.
5. Copy the **Web app URL**. It ends in `/exec`.
6. Check it: open that URL in a browser. It should show `{"ok":true,"cats":1,"bethany":1,"day":3,"best":0,"treats":0,"runs":0}` and the sheet gets a `Season` tab.
7. In the repository, edit `config.js` and paste the URL between the quotes of `scoreUrl`. Commit.

From then on the title screen says "Scores are saved online", every finished run is added to the `Runs` tab, and the `Season` tab holds the running score. Phone and computer show the same score.

Good to know:

- If there is no connection, the run is kept on the device and sent the next time the game opens. A run is never counted twice.
- Runs played before the sheet was connected are carried over the first time the game reaches a brand-new sheet.
- You can correct the score by hand: change the numbers on the `Season` tab.
- If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → Version: New version** so the address stays the same.
- The address is not a secret (it sits in `config.js` in a public repository), and anyone who has it can add runs. That is fine for a private gift, but it is not a tamper-proof leaderboard.

## 3. Full screen on the iPhone

iPhone browsers have no full-screen button for web pages, so the game uses the Home Screen instead:

1. Open the game's address in Safari.
2. **Share → Add to Home Screen**.
3. Start it from the new **Cat Dash** icon. It opens without the Safari bars.

The game is played sideways. It does not need the phone's rotation lock to be off: if the phone stays in portrait, the game draws itself sideways, and Bethany just turns the phone with its top to the left.

Sound starts with the first tap. The iPhone's silent switch also silences the game.

## How to play

| Cat | What they do | What Bethany does | Gear that cancels it |
|---|---|---|---|
| Simba | Plays dead on the floor | Jump over him | Treat bag |
| Saki | Pounces out of a dark doorway | Jump when she comes | Rain boots |
| Floppy | Floats down from above | Stay on the ground | Empty box |
| Macy | Yowls, the sound rolls along the floor | Jump each wave | Headphones |
| Cali | Steals the keys in the hallway | Jump to catch them when she fumbles | Decoy keys |
| All five | Pleading eyes at the front door | Jump for the sunglasses first | Sunglasses |

Gear floats at head height and is picked up by running into it (only the sunglasses need a jump). At each doorway a 3-second mini-game gives one more piece of gear. Three hearts per run, in both modes, and they never refill.

### Endless run

**Endless run** goes round the four rooms again and again for distance. Every room is 4% faster than the one before. The speed only stops rising at about five times the starting speed, which is far too fast to react to, so sooner or later the cats win. Each lap also puts the cats a little closer together, leaves a little less gear lying around and shortens the doorway games a little. The three hearts are for the whole run: nothing gives one back.

Each new lap gives one cat a new power, announced on the banner. The new move is mixed in with the cat's ordinary one.

| Lap | New power | What Bethany does |
|---|---|---|
| 2 | Simba rolls toward her | Jump sooner |
| 3 | Saki fakes: darts out, freezes, then lunges | Wait for the freeze, then jump |
| 4 | Macy's high notes (gold, at head height) | Jump the pink waves, stay down for the gold ones |
| 5 | Floppy lands on the floor | Jump him when he is down, stay down when he floats |
| 6 | Team-ups: Floppy floats in between Macy's waves | Jump, land, stay down, jump |
| 7 and up | Nothing new yet, only faster | |

The daily run to the front door has none of this; it stays as simple as it was.

To tune it: `GROWTH` (speed per room) and the `POWERS` list are at the top of `src/g_world.js`.

On a computer: space bar, up arrow, W or a click to jump; Esc or P to pause.

## Changing the game

```
npm install          # once
node build.js        # src/*.js  ->  site/game.js
python3 fonts.py     # only after adding new Japanese text
node test/t.js seeds # bot playthroughs; also: taps, sync, screens, perf, preview
node test/gs_mock.js # scoreboard logic against an in-memory sheet
```

Speeds, room lengths and how forgiving the hit boxes are all live in `src/g_world.js`. The tests drive Chrome and expect it at `/usr/bin/google-chrome` (change the path in `test/t.js`). The starting score is in `site/config.js` and at the top of `Code.gs`.

Fonts: Anton, Poppins and Noto Sans JP, all under the SIL Open Font License.
