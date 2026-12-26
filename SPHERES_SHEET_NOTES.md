# Spheres Character Sheet: project notes

Hand this file to a new chat together with the latest `Spheres_Character_Sheet.html` (the
same file as `public/index.html` on the site). For rules questions, also attach the wiki
bundle (`SoP-Claude-Bundles` zip, the offline Spheres of Power wiki), or at least the parts
you need.

Game: **Pathfinder 1e with Spheres of Power, Might and Guile** (Drop Dead Studios).

---

## Where things live

| What | Where |
|---|---|
| Live site | https://spheres-character-sheet.web.app |
| Firebase project | `spheres-character-sheet` (console.firebase.google.com, owner's Google account) |
| Hosting folder | Google Cloud Shell, `~/spheres-site` (shell.cloud.google.com) |
| The sheet | `~/spheres-site/public/index.html` (HTML and CSS) and its code in `~/spheres-site/public/js/` (since 2026-12-02; before, one file, `Spheres_Character_Sheet.html`) |
| Database rules | `~/spheres-site/firestore.rules` |
| Firebase settings | `~/spheres-site/firebase.json`, `~/spheres-site/.firebaserc` |
| Rules libraries (2026-12-01) | `~/spheres-site/public/lib/libs.js`: base sphere abilities, classes, Alteration traits, Workshop items, persona tropes (deployed with the site; a saved sheet carries a copy) |
| Talent and drawback descriptions | `~/spheres-site/public/talents/` (built from the wiki bundle; deployed with the site) |
| Build script | `~/spheres-site/tools/build-talents.py` (not deployed) |
| Tests | `~/spheres-site/tests/` (not deployed) |
| Licence (2026-11-08) | `LICENSE.md`: the sheet's own code and notes under CC BY 4.0 (credit "Spheres Character Sheet by mrpilotgamer"); the wiki rules text (`public/talents/`, `public/lib/libs.js`, formerly the `#…Lib` data blocks) under the OGL 1.0a, text and section 15 notices in `OGL.md` (copied from the wiki's Legal & OGL page, with this site's notice added). Keep both files if the repository goes public |
| GitHub (set up 2026-11-08) | a private repository holding the whole `spheres-site` folder; `.github/workflows/deploy.yml` tests and deploys every push to `main` |

Cloud Shell keeps the folder between visits, but Google deletes it after about 4 months of not
opening Cloud Shell. If it's gone, re-upload the site zip (or rebuild it from the "Hosting
files" section below), then unzip it and run `firebase login --no-localhost`.

## Updating the site

**Once the GitHub repository is set up (see "GitHub and automatic deploys" below), this is the normal way:** on
github.com, open the repository, go into the folder of the file that changed (`public/js/` for the code since 2026-12-02,
`public/` for `index.html`, `public/lib/` for the rules libraries), choose **Add file → Upload files**, drop in the changed
file(s) with the same name(s), and click **Commit changes**. The **Actions** tab then runs the checks (about 3 minutes) and, if they all
pass, puts it live. A red ✗ means a check failed and nothing changed on the site; click it to see which. The Cloud Shell
steps below still work as a fallback.

**Quick check before every deploy (2026-11-06):** `firebase.json` has `"predeploy": ["node \"$PROJECT_DIR/tests/talents-check.js\""]`,
so every `firebase deploy` (Cloud Shell or GitHub) first checks the description files and stops if one is broken.

1. Open shell.cloud.google.com. Click **⋮ → Upload** and choose the new sheet file.
2. Run:
   ```
   mv ~/Spheres_Character_Sheet.html ~/spheres-site/public/index.html
   cd ~/spheres-site && firebase deploy
   ```
   If `firebase` isn't found, use `npx firebase-tools deploy`.

   **If the upload stalls with `ConnectTimeoutError … upload-firebasehosting.googleapis.com`** (happened 2026-11-06 with
   the 75-file talents deploy): Node in Cloud Shell can't open its connections, even though the server is reachable
   (`curl https://upload-firebasehosting.googleapis.com/` answers 405 at once). Force IPv4, then deploy again; finished
   uploads are kept, and the live site doesn't change until every file is up:
   ```
   export NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"
   cd ~/spheres-site && firebase deploy --only hosting
   ```
   Still failing: restart Cloud Shell (⋮ → Restart), or deploy in two parts (move `public/talents` out, deploy,
   move it back, deploy again; the second deploy is needed or talent rows can't load their text).
3. Players get the new version when they reload. Saved characters aren't touched.

**When the wiki bundle changes** (a new `SoP-Claude-Bundles` zip), rebuild the description files too:
1. Upload the bundle zip to Cloud Shell, then:
   ```
   cd ~ && rm -rf SoP-Claude-Bundles && unzip -q SoP-Claude-Bundles-*.zip
   cd ~/spheres-site && python3 tools/build-talents.py ~/SoP-Claude-Bundles
   node tests/talents-check.js
   firebase deploy
   ```
2. The script prints how many spheres, talents and drawbacks it found and anything odd ("check: ..."). If
   `talents-check.js` fails, the wiki layout probably changed: fix the script before deploying. The old files stay
   live until you deploy.
3. Browsers keep the files for up to an hour (`Cache-Control` in `firebase.json`), so new text can take that long to show.
Normal sheet updates don't need this step; the `talents/` folder stays as it is.

**Checks before deploying (optional):** `tests/check.js` opens the sheet in a headless browser, loads
both example characters and runs 592 checks (about 95 seconds) against values worked out by hand (HP, AC, saves,
DCs, spell points, talents, skill ranks, attacks, toggles, the theme, free sphere ranks, blast augments, Roll20 macros,
raised undead, temporary talents, cohorts, Workshop, wiki descriptions, adding talents from the wiki and more). It sits outside `public/`, so it is never deployed. Run it with:
```
cd ~/spheres-site && npm i playwright && npx playwright install chromium && node tests/check.js
```
When you change an example on purpose, update its expected numbers in the script.

`tests/talents-check.js` (31 checks, no browser, a second) checks the description files in `public/talents/`:
`node tests/talents-check.js`. The wiki-description part of `check.js` reads those files too, so build them first.

The other three tests (`rules-check.js` 90 checks, `party-check.js` 38, `save-check.js` 12) test the database rules and
cloud saving. They need the Firebase emulator, which needs Java (Claude's cloud sessions have it). Install the tools once
with `npm i --no-save firebase-tools@13 firebase@10.12.2 @firebase/rules-unit-testing@3` (not Playwright: a second copy
won't match the installed browser), then:
`npx firebase emulators:exec --only firestore --project demo-spheres "node tests/rules-check.js"` and, for the two that
also need the sign-in emulator, `npx firebase emulators:exec --config firebase.emulators.json --only firestore,auth
--project demo-spheres "node tests/party-check.js"` (same for `save-check.js`). `firebase.emulators.json` is
`firebase.json` plus the auth and emulator settings; it's only for tests. `tests/config-check.js` (12 checks, no installs)
fails if the two configs' hosting settings drift apart, or if `.github/workflows/deploy.yml` has a tab, an unquoted `name:`/`run:` value with `: ` in it (the mistake that GitHub rejected on 2026-11-11), or lost the `test` and `deploy` jobs or the deploy condition. `tests/csp-check.js` (6 checks; needs Playwright and the `firebase`
package) checks the script policy against the page. `tests/fuzz-check.js` (27 checks, about a minute; needs Playwright only)
loads both examples with script payloads injected into their data (four ways: free text, map keys, every string, every number),
opens every tab, details, "why" dialog and the print view, and fails if any injected markup or script shows up or a page error
is thrown (2026-11-11; it was run against a deliberately unescaped character name and caught it). `tests/engine-check.js`
(329 checks, about 2 seconds, Playwright only, no clicking and no sleeps) tests the numbers directly through `window.SheetEngine`:
both examples (the numbers `check.js` reads off the screen), rule tables typed from the wiki and Core Rulebook, old saves,
and that the handle leaves no trace (2026-11-12). GitHub runs all nine (the seven since 2026-11-09, `fuzz-check.js` since
2026-11-11, `engine-check.js` since 2026-11-12, in front of `check.js` so the fast one fails first).
Last full run: 2026-11-12, `engine-check.js` 325, `check.js` 447 (about 95 seconds, 10 of 10 runs passed), `fuzz-check.js` 27, `talents-check.js` 31, `config-check.js` 12, `csp-check.js` 6,
`rules-check.js` 90 (not rerun since 2026-11-10; the rules are unchanged), `party-check.js` 38, `save-check.js` 12: all passed.
After the level-up feat and feature rows (2026-11-12, later): `engine-check.js` 329, `check.js` 459, `fuzz-check.js` 27, `talents-check.js` 31,
`config-check.js` 12 passed; `csp-check.js` and the emulator checks were not run in that session (the database code is unchanged).
After class features from the wiki (2026-11-12, latest): `engine-check.js` 336, `check.js` 520 (with the Feats tab text, archetypes, mass level-up, retraining, class numbers, presets, paths and the card deck), `fuzz-check.js` 27, `talents-check.js` 66
(with the class files, archetypes and paths), `config-check.js` 12 passed; `csp-check.js` and the emulator checks were not run in that session.
After deck feats (2026-11-14): `engine-check.js` 337, `check.js` 526, `fuzz-check.js` 27, `talents-check.js` 66, `config-check.js` 12
passed; `csp-check.js` needs the firebase package (CI only) and the emulator checks were not run in that session.
After companions that don't count (2026-11-14, later): `engine-check.js` 337, `check.js` 530, `fuzz-check.js` 27, `talents-check.js` 66 passed.
After companion organizing (2026-11-19): `engine-check.js` 337, `check.js` 554 (24 new: "Organizing companions"), `fuzz-check.js` 27
(with hostile group names, the copy and rename dialogs, folded cards and the search), `talents-check.js` 66, `config-check.js` 12 passed;
`csp-check.js` and the emulator checks were not run in this session (the database code is unchanged).
After smaller database copies (2026-11-22): `engine-check.js` 348 (11 new), `check.js` 628, `fuzz-check.js` 29, `talents-check.js` 66,
`config-check.js` 14, `csp-check.js` 6, `rules-check.js` 113 (16 new), `party-check.js` 38, `save-check.js` 21 (9 new): all passed.
After the index fix (2026-11-24): `save-check.js` 24 (3 new: an unchanged save leaves the index alone, a rename updates it, a stale
entry is removed), `engine-check.js` 348, `csp-check.js` 6, `party-check.js` 38 passed; `check.js` 628, `fuzz-check.js` 29 passed.
After companion files (2026-11-19, later): `engine-check.js` 337, `check.js` 573 (19 new: "Companion files"), `fuzz-check.js` 29 (a hostile
companion file imported into both examples), `talents-check.js` 66, `config-check.js` 12, `csp-check.js` 6 passed; the emulator checks
were not run (the database code is unchanged).

**Rollback:** Firebase console → Hosting → release history → roll back. With GitHub: also revert the commit (the
commit's page → "Revert"), or the next push puts the broken version back.

### GitHub and automatic deploys (set up 2026-11-06)

**Pinned deploy action (2026-11-19):** the Firebase Hosting step (`FirebaseExtended/action-hosting-deploy`) gets the deploy key,
so it is pinned to one commit SHA (v0.11.0), not the moving `v0` tag. To update it: look up the new release's commit
(`git ls-remote --tags https://github.com/FirebaseExtended/action-hosting-deploy`), change the SHA and its comment, and let the
checks run. `tests/config-check.js` fails if an action from outside GitHub isn't pinned to a full SHA.
- **Files:** `.gitignore` (leaves out `node_modules/`, `release/`, `.firebase/`, debug logs) and
  `.github/workflows/deploy.yml` (reworked 2026-11-09): on every push to `main` and every pull request (or "Run workflow")
  the `test` job runs `talents-check.js`, `config-check.js`, `check.js` and, in the emulators, `rules-check.js`,
  `party-check.js` and `save-check.js` (tool versions pinned in the workflow; raise them on purpose). Only on `main`, and
  only if every check passed, the `deploy` job deploys hosting with `FirebaseExtended/action-hosting-deploy@v0`
  (`channelId: live`). The workflow token is read-only except in the deploy job; deploys never overlap.
- **Secret:** `FIREBASE_SERVICE_ACCOUNT_SPHERES_CHARACTER_SHEET` (repository → Settings → Secrets and variables → Actions),
  made by `firebase init hosting:github`. If that command named it differently, change the name in `deploy.yml` to match.
- **Database rules (from 2026-11-12):** on `main`, after every check passed, the `deploy` job also publishes
  `firestore.rules` (`firebase deploy --only firestore:rules`), *before* the site goes live. It runs every time and changes
  nothing if the rules are already the same. It needs a one-time permission, see "One-time setup" below. Until that is
  done, the rules step fails and the site is **not** updated either (the checks stay green, the deploy job goes red).
  By hand, as before: `firebase deploy --only firestore` from Cloud Shell (or a computer with the Firebase CLI).
- **One-time setup (the deploy account needs the "Firebase Rules Admin" role):**
  1. Open console.cloud.google.com and pick the project **spheres-character-sheet** (top bar).
  2. Menu → **IAM & Admin → IAM**.
  3. Find the row whose principal looks like `github-action-123456789@spheres-character-sheet.iam.gserviceaccount.com`
     (the number differs). To be sure it is the right one: it is the `client_email` line inside the JSON stored in the
     GitHub secret above, and it is also listed in the Firebase console → Project settings → **Service accounts** →
     "Manage service account permissions". If the list is long, use the filter box and type `github-action`.
  4. Click the pencil (**Edit principal**) at the end of that row → **Add another role** → type `Firebase Rules Admin`
     and pick it → **Save**.
  5. On github.com → Actions, open the latest run of "Test and deploy" and press **Re-run all jobs** (or push any change).
  - **If it worked:** in the `deploy` job the steps "Publish the database rules" and "Deploy to Firebase Hosting" both
    have green ticks, and the log of the rules step ends with `released rules firestore.rules to cloud.firestore`.
  - **If it didn't:** the "Publish the database rules" step is red and the site was not updated. Read its last lines.
    "Permission denied" / 403 mentioning `firebaserules` means the role is missing or was added to the wrong account
    (check step 3). If the message names another permission, add the role it names: `serviceusage.services.get` or
    `serviceusage.services.use` → **Service Usage Consumer**; `datastore.…` → **Cloud Datastore Viewer**.
    (The deploy account normally already has Service Usage Consumer, from `firebase init hosting:github`.)
  - **To undo:** IAM → pencil on the same row → the trash icon next to Firebase Rules Admin → Save, and delete the three
    rules steps (from "Save the deploy key" to "Delete the deploy key file") in `.github/workflows/deploy.yml`; the
    deploy goes back to site-only and the rules are by hand again.
- **Working with Claude:** attach the repository to a Claude Code session instead of uploading zips; it can change the
  files and push, and the push deploys.


**One rule when changing the code:** if you rename or restructure fields that are *saved* on
a character, also convert old saves in `sanitizeChar()`. Old saves are converted there when
they load (for example the old talent settings `'0'`, `'1.5'`, `'2'` via `TALP_OLD`). Adding
fields, layout changes and rules maths don't need this.

**A second one (2026-12-26):** the database refuses a saved character with a field it doesn't know. A new field *inside* the
character (the JSON) is fine, but a new field *beside* it (`cloudRec` in core.js, `put` in cloud.js) must also go in the list in
`firestore.rules`, or no save reaches the account. Never take a field out of that list: tabs left open still write it.

---

## How the sheet is built

**One HTML file plus its rules libraries (2026-12-01).** `public/index.html` holds the styles and all the code; the rules
libraries are in `public/lib/libs.js`, loaded by a plain `<script src>` just before the main script (see "Rules libraries" in the
Changelog). There is no build step and no external code, except Google Fonts and (on the website only) the Firebase SDK from
gstatic. A sheet saved with **Save file** is still one self-contained file: it carries the libraries inside.

**A read-only handle for tests (2026-11-12).** The rules engine lives inside the page's private script, so tests used to have to
click through the page. `window.SheetEngine` (a frozen object just before the BOOT section) offers calculations only:
`derive(character)` (JSON copy of the full result for ANY character object, working the way the Level plan does: it swaps in the given
character, derives, and puts the open one back, on a copy and without `save()` or `paint()`), `sphereStats(c, sphere)`,
`compStats(companion, vars, c)`, `blankComp`, `sanitize`, `examples()`, `blank()`, the pure helpers (`evalF`, `fParse`, `scaleDice`,
`stackLines`, `drawbackSP`, `tierSplit`, `classTalentSplit`, `babFor`, `clFor`, `heavyLoad`, `loadFor`, `amod`, `advCap`), the help's
`FEXAMPLES`, and JSON copies of the tables (`SIZES`, `XPT`, `CARRY`, `ARMORS`, `WEAPONS`, `SSK`, `CONDS`). It never exposes the open
character or the cloud object and cannot write anything, so it isn't hidden behind a flag. `tests/engine-check.js` uses it.
Stage 2 (2026-11-12) is done, and it did not trim any checks: `check.js` still has all 442, including the number checks that
`engine-check.js` now repeats, because those also prove the numbers are drawn correctly on screen. What changed is how `check.js`
waits: it no longer sleeps for fixed times (284 `waitForTimeout` lines, about 190 s of sleeping, plus five 30 s Playwright timeouts
on buttons and boxes that were absent on purpose). Helpers at the top of the file: `settle()` (two animation frames and a timer tick:
the sheet has repainted), `idle()` (settled and no wiki "Loading…" note), `until(what, fn, arg, page, ms)` / `untilText` / `untilDialog` /
`untilResponse` (wait for a thing; a timeout prints a FAIL line instead of hanging), `cancelOrEsc()` (no waiting for a Cancel button that
isn't there); every automatic wait times out after 15 s (`TIMEOUT`). Three fixed waits are kept, each where the check is that something does
NOT happen: 300 ms after opening Talents ("nothing is fetched until a row opens"), 4.8 s for the share-link edit ("isn't saved into your
characters": the page's own 1.2 s cloud and 4 s history timers must have run), and 300 ms for "a saved file that matches this browser's copy
opens without asking". `SHEET_FILE=/path/to/page.html node tests/check.js` runs the checks against another copy of the page (a copy with
`amod` off by one made 93 checks fail; put `js`, `talents` and `lib` links beside the copy). Run time went from about 7 minutes (15 on a slow day) to about
95 seconds; 6 runs in a row, 2 pairs at the same time and 3 copies squeezed onto one CPU core all passed.

Scripts, in order (since 2026-12-02 the code is in `public/js/`; before that the Firebase module and the main script were inline,
and the main script was one IIFE):
1. `#savedState`: a JSON slot. **Save file** writes the character in here, so a downloaded file
   reopens with that character.
2. **Firebase, `js/cloud.js`** (until 2026-12-02 an inline module; now a plain script wrapped in a function, loaded last with
   `defer`, so it still runs after the other scripts). It only runs on http(s), and it defines `window.SheetCloud`
   (`signIn`, `signOut`, `onUser`, `list`, `get`, `put`, `del`). The config is here; it isn't a secret.
   The SDK is version 10.12.2 from `https://www.gstatic.com/firebasejs/10.12.2/`.
3. **Rules libraries** (2026-12-01: moved out of the page into `public/lib/libs.js`, `window.SHEET_LIBS = {traitLib, classLib,
   wsLib, persLib, baseLib}`, one library per line, plain JSON after each name). The page has an empty `#sheetLibs` slot
   (`type="application/json"`, `null`) and then `<script src="lib/libs.js">`. The main script starts with `LIBS`: the slot's
   content if it holds the libraries (a saved file), else `window.SHEET_LIBS`; `LIBS_JSON` keeps them as loaded, for Save file.
   Without `baseLib` and `classLib` the main script stops at once with a message in `#main` and saves nothing (loading a
   character fills base sphere ability text from `baseLib`, `abilRefill`; with no library the next save would keep it blank).
   Each library is read once with `libData(name, default)`:
   - `#traitLib` (about 65 KB): 160 Alteration traits (see the `#traitLib` entry in the Changelog).
   - `#classLib` (about 76 KB): 344 classes (see "Class list").
   - `#wsLib` (about 26 KB): Workshop formulae, toxins, mutagens and herbs.
   - `#persLib` (about 23 KB): persona tropes and quirks.
   - `#baseLib` (about 293 KB): base sphere abilities pulled from the wiki for 70 spheres (OGL text),
     keyed by lowercase sphere name: `{n:name, k:'magic'|'combat'|'skill', a:[[ability, markdown], …]}`.
4. **The main scripts, `js/engine.js` … `js/boot.js`** (plain scripts sharing one scope; the README has the file list), in sections:
   - **Rules engine (no DOM):** `derive(ch)` computes every number into `D`, keeps a breakdown per
     stat in `D.bd[key]`, and puts situational bonuses in `D.sit`.
   - **Formula parser:** `fParse` / `evalF` handle plain-language formulas like "hd, minimum 3" and
     "1 per 2 levels". The variables formulas can use are in `V` (lvl, hd, bab, cl, msb, castmod, pm,
     str…cha, dc, mdc, spmax, close/medium/long, durcl).
   - **Example characters (2026-11-01):** `exampleIncanter()` (Ilyra Voss, Incanter 12) and
     `exampleStriker()` (Tova Rask, Striker 12), built from the wiki to show the sheet's features. They
     replaced the old Bren and Collective examples. Loading one runs it through `sanitizeChar`. Details in
     "Example characters" below.
   - **Dialog** (`modal`), state and storage, then a render function per tab: `rSheet`, `rBuild`,
     `rTrad`, `rSkills`, `rTalents`, `rPicks`, `rMods`, `rActs`, `rGear`, `rRules`, `rSave`, plus
     `homeHTML` for the character list.
   - **Actions:** the `A` object; buttons use `data-a="name"`. They go through `runAction`, which
     records undo and saves.
   - **Field binding:** inputs use `data-f="path.to.field"` and edit the character directly.
   - **Repaint:** `paint()` keeps open sections, scroll positions, half-typed text and focus.
   - **Level-up dialog:** `levelUpFlow`, in 5 steps.
   - **Cloud sync** (`CL`, `cloudSoon`, `cloudPush`, `syncOpen`, `refreshList`).
   - **Tabs (2026-10-26 QOL pass):**
     - `TGROUPS` sorts the tabs into Play, Character and Advanced.
     - `goTab(tab)` switches tab and remembers it in `UI.lastIn`.
     - The sticky `#tabbar` sits outside the header, which scrolls away.
     - Gear and Notes are separate tabs (`rGear`, `rNotes`). Movement and damage reduction moved to Build.
   - **One-line rows:**
     - `itemD(key, summary, form)` wraps a row in `<details class="item" data-keep=…>`.
     - `UI.openNew` opens a row that was just added.
     - Used for talents and feats (`pickRow` = `pickSum` + `pickForm`), tradition grants, weapons and actions.
   - **Toasts:** `say(text)` logs the text and shows a toast with Undo after the action runs (`showToast`).
   - **Dialogs:** `modal({check})` can return an error message, which shows inside the dialog and keeps it open.
   - **Modifiers:** the Affects box is a search input (`data-tgt`, datalist `tgtList`). Formula results (`.fres`) update as you type.
   - **Gear tab (2026-10-27).** Built from the Google AutoSheet Equipment page.
     - **Slots:**
       - `SLOTDEF` lists the 12 slots. `BODIES` lists which slots each body type gets (Ultimate Wilderness, Magic Item Slots).
       - `slotsFor(body, extra)` gives the slot counts. `ch.bodyType` and `ch.slotExtra` hold your setup; companions have their own, with `compBody(c)` as the default.
     - **Items:**
       - Gear items gain these optional fields: `cat` (worn, magic, consumable, alch, gear), `price`, `where`, `uses`, `usesMax` and `dc`.
       - `where` is `''` (on you), `c:<companion id>`, `k:<container id>` or `stored`.
       - `gCat(g)` works out the category for old items from their slot.
     - **Containers** live in `ch.containers` and start from `KPRESETS`. The contents of an extradimensional container don't count toward anyone's load.
     - **Load:** `gearWeight(ch, carrier)` gives the weight. `ch.carry` holds an extra carrying Str and a multiplier; a masterwork backpack adds +1 Str through `strBonus`. Companions get their own load from their Str, size and body type.
     - **Wealth** = coins + price × quantity for items and containers.
     - **Sheet tab:** a "Potions, scrolls & wands" card with Use buttons.

**Wiki descriptions (2026-11-06).** Talent, drawback and boon text from the wiki, loaded on demand.
- **Talent kinds** (2026-11-08): the build script tags each talent by its section: `advanced`, `legendary` or `exceptional`
  (the skill spheres' "Exceptional Talents"; 196 of them), else `''`. Rows show them as gold tags (`wkKindName`).
- **Files** (`public/talents/`, made by `tools/build-talents.py`; 4.1 MB, 1.1 MB gzipped):
  - `<sphere>.json` (72 files, 10–290 KB): `{v, n, k, url, cols, t:[[name, heading, section, kind, md, page], …]}`.
    `kind` is `''`, `'advanced'` or `'legendary'`; `md` is the wiki text; `page` is the wiki page slug.
  - `drawbacks.json`: `{d:[[name, heading, group, md, page, sphere], …]}` (517 rows; `sphere` is set for sphere-specific ones).
  - `index.json` (147 KB, 34 KB gzipped): `{spheres:{slug:{n, k, c, p}}, names:[[name, slug, kind], …]}`.
  - Sphere file names come from `wkSlug()` (the script's `slug()`): lower case, `[…]`/`(…)` and the word "sphere"
    removed, other characters to `-`. "Nature 2" merges into Nature; Origins splits into Aptitude, Essence and Form.
- **What the script keeps:** sphere pages from bundles 02/03/04 plus `equipment-sphere` from 09; drawbacks and boons
  from 08. Only the first `**Tab:**` part of a page (Ultimate). Pages repeat an old copy further down without a tab
  marker; the script stops when a section that already held entries comes again at the same or a higher heading level,
  and skips headings starting with "Old". A talent is any leaf heading (level ≤ 4) under a heading containing
  "Talents" (not "Talent Types", not "Feats"). Talents only in the old copy (War's Greater Rally, Light's Illuminate…)
  are left out on purpose.
- **Loading:** nothing loads until a row opens. `wkBox` draws a placeholder with `data-wkneed`; `wkScan()` (after each
  `paint()` and on every `toggle` of a `<details>`) fetches what open rows need with `wkGet(file)`, once per visit
  (`WK.f[file]` = `'loading'` | `'err'` | data). When a file arrives, `paintSoon()` redraws. From `file://` (a
  downloaded sheet) it fetches from `https://spheres-character-sheet.web.app/talents/`, which works because
  `firebase.json` sends `Access-Control-Allow-Origin: *` for `/talents/**`; offline it says so, with Try again and a wiki link.
- **Matching** (`wkTalent`, `wkDrawback`): names compared by `wkNorm()` (lower case, `[…]` and `(…)` dropped,
  letters and digits only). Order: the pick's `ref` → same name in the pick's sphere → the same name in exactly one
  other sphere (shown with "Found in the X sphere, not Y") → not found, with up to 4 suggestions (letter-pair
  likeness ≥ 0.55, same sphere preferred) and a search box. Drawbacks prefer the row whose sphere matches, then
  general ones, then boon/drawback kind; a trailing "boon" or "drawback" in the name is ignored if that's needed to match.
- **Saved field:** `ref` on a talent pick, tradition grant, drawback, boon or `sphDrawbacks` row:
  `{s: file, n: normalized name, k: sphere (drawbacks only)}`. Only set when a player links by hand.
  `sanitizeChar` (`refOk`) drops a malformed one.
- **UI:** in a talent's row (not base spheres), above the fields: heading, tags, "Advanced"/"Legendary", sphere ·
  section, "Wiki ↗", the text (over 900 characters starts clipped, "Show all"), "Your notes are the same as this text.
  Clear my notes" when the notes repeat it, and "Not the right text?" (search). Linked rows show "Linked by hand",
  "Rename to <wiki name>" (when different) and "Unlink". Drawbacks and boons get a collapsed "Wiki text" under their
  fields (Traditions tab, and the drawback editor on a sphere card). Read-only views show the text without the controls.
- **Actions:** `wkLink`, `wkUnlink`, `wkRename`, `wkClearNotes` (undoable), `wkPick`, `wkMore`, `wkRetry` (UI only).
  The search box (`data-wkq`, id `wkq-<path>`) fills `.wkres` on input without a repaint.
- `mdLite` now also draws numbered lists.
- **Adding talents from the wiki (phase 2, 2026-11-06).** Only `index.html` changed; the `talents/` files are the same.
  - **Search** (`data-wkpick`): the "Add a talent" name box (`tk`) and each level-up talent row (`lu`). Typing two or more
    letters lists up to 8 wiki talents (`wkFind`: every word in the name; the sphere typed in the Sphere box first, then
    spheres you have, then whole-word and starts-with matches, then shorter names), with sphere, Advanced/Legendary and
    "taken" tags. The index loads on focus. A name that isn't on the wiki says "it will be added as you typed it".
  - **Picking** fills name, sphere (the character's own spelling of it when they have it, `wkOwnSph`), type from the
    sphere (`wkKind`: magic/combat/skill, Origins → other) and, once the sphere file arrives, "Counts as" [Utility] when
    the heading has `[utility]` (`wkRoleOf`; only when "Counts as" was Talent or Utility). Typing over the name drops the pick.
  - **Talents tab preview** (`UI.tkPick`, `tkPickBox` in `#tk-prevbox`): the text, "You already have this talent",
    the GM-permission note for Advanced/Legendary, and "Also add the X base sphere" (`#tk-base`, ticked; `UI.tkBaseOff`)
    when the character has no talent in that sphere (`wkHasSphere`, from `talBySphere`). `addTalent` then adds the base
    sphere pick (like `addBase`: `abilities:[]`) before the talent.
  - **Level-up** (step 4): each row is now `<div class="talrow">` holding the inputs row, `.wkres` and `.lu-note`
    (`wkLuNote`: [utility], Advanced, the start of the text, a wiki link, and for a missing sphere "Add a row for the base
    sphere", which fires `wkaddbase` on `#talRows`). A picked row keeps `data-wkn/tk/role`; `read` saves them in
    `W.talMeta[line]` and `build` applies them through `luMeta` (type and utility role; base sphere rows untouched).
  - **Browse** (`wkBrowse(k)` at the bottom of each sphere card, not "(no sphere)"): "Browse the wiki's X talents"
    (`details.wkbrowse`, kept open across repaints). Talents grouped by wiki section, each a `details.wkbi` whose text is
    drawn only when opened (`wkBrowseFill`); a filter box (`data-wkbq`, DOM-only); "Hide the N I have" (`wkbHide`, UI only);
    "Add at level N" (`wkAddTal`: the wiki name, the card's sphere name, role and type as above, at the current level).
  - `wkGet(file, cb)` now takes a callback (`WK.cb`), used by the pickers, which live outside `paint()` (the level-up dialog).

**Saving:**
- **Browser storage:** `localStorage` keys `spheres-sheet-v1:<characterId>`, plus `:last` for
  the last character opened.
- **Google account:** Firestore `users/{uid}/characters/{characterId}` holding
  `{app, v, z (the character JSON, gzipped, as Bytes), enc:'gzip', img (the portrait, Bytes), name, summary, pic, savedAt, meta, level, parties, updatedAt}`.
  Records saved before 2026-11-01 hold `json` (plain text) instead; they still open, and become `z` on their next save.
  Details in "Compressed account saves and size limits" below.
  - **Smaller database copies (2026-11-22):** the JSON in `z` (and in share links and party sheets) leaves out base-sphere
    ability text that matches the library, and the portrait goes in `img` as bytes. See "Smaller database copies" in the Changelog.
  - **Characters list:** read from one index document, `users/{uid}/index/chars`, instead of every character.
  - **Portraits (2026-11-26):** kept apart from the character, in `pics/<id>-c|-b|-f` (and IndexedDB `spheres-pics` on the device);
    the character holds only the thumbnail and the id. See "Portrait: its own picture store" in the Changelog.
  - Saves are sent about 1.2 seconds after the last change.
  - On sign-in, on opening a character, and when you switch back to the tab, the newer copy
    wins (compared by `savedAt`).
- **Database rules:** a signed-in player can only read and write their own
  `users/{uid}/characters/*`, and the character must be either `z` under 1,000,000 bytes or
  `json` under 900,000 characters. Parties and share links have their own rules (see "Share links and parties").

**File size after the scripts moved out (2026-12-02):** `index.html` 27 KB (7 KB gzipped); `js/*.js` 965 KB together (about
309 KB gzipped, eleven files of 17–200 KB); `lib/libs.js` as below. Each file is cached on its own, so a deploy re-sends only
what changed (with `no-cache`, the browser checks each one; unchanged files answer "not modified").

**File size after the libraries moved out (2026-12-01):** `index.html` 982 KB raw, about 311 KB gzipped (it was 1.47 MB /
435 KB); `lib/libs.js` 488 KB raw, about 126 KB gzipped. The total a first visit downloads is the same; what changes is that a
deploy that doesn't touch the libraries only re-sends the page. `lib/**` has `Cache-Control: no-cache` like the page, so the
browser always checks it with a quick "not modified" and never pairs a new page with an old library. **Save file** downloads
are still about 1.5 MB (the page plus the libraries plus the character).

**File size (measured 2026-11-06, before the wiki descriptions; they added 15 KB, about 5 KB gzipped):** `index.html` is 1.20 MB, about 350 KB gzipped. Firebase Hosting
compresses it automatically, so players download about 350 KB (less with Brotli). With `Cache-Control: no-cache`,
a reload re-downloads it only after a deploy; otherwise the browser gets a quick "not modified".

| Part | Raw | Gzipped |
|---|---|---|
| Main script | 657 KB | 207 KB |
| `#baseLib` | 293 KB | 86 KB |
| `#classLib` | 76 KB | 6 KB |
| `#traitLib` | 65 KB | 18 KB |
| `#wsLib` + `#persLib` | 49 KB | 14 KB |
| Styles, Firebase module, rest | about 60 KB | about 17 KB |

Downloading isn't a problem at this size. If it grows, the first things to split off are the large text libraries
(`baseLib` is next), fetched on demand like the talent descriptions. Note: **Save file** writes the whole 1.2 MB page
plus the character, so each downloaded character file is about 1.2 MB or more.

---

## Rules it implements (checked against the wiki)

**Spheres of Power:**
- **Caster level:** high = level, mid = ¾, low = ½ (each rounded down), added across classes.
  CL 0 counts as 1 for capabilities.
- **MSB** = levels in casting classes. **MSD** = 11 + MSB.
- **Concentration** = MSB + casting ability modifier.
- **Spell points** = casting class levels + casting ability modifier, minimum 1, plus tradition
  drawback points.
- **Magic DC** = 10 + ½ CL + casting ability modifier.
- **Ranges:** close 25 + 5 per 2 CL, medium 100 + 10/CL, long 400 + 40/CL.

**Spheres of Might:**
- **Martial DC** = 10 + ½ BAB + practitioner modifier (Wisdom if no practitioner class).
  The Martial DC tile shows for anyone with combat talents.
- **Combat talents:** expert 1/level, adept ¾, proficient ½.

**Free skill ranks from spheres (2026-11-01).** Wiki core rules, "Associated Skill":
- A sphere gives 5 ranks in its associated skill, +5 per further talent in it (so 5 × talents in the
  sphere, base included, tradition grants and bonus talents included), capped at Hit Dice. No skill points.
- Applies to the 17 skill spheres and the combat spheres Alchemy, Athletics, Beastmastery, Fencing,
  Gladiator, Leadership, Pilot, Scoundrel, Scout, Tech, Tinker and Trap. `SSK` (next to `SKILLS`) lists each one's
  allowed skills (`s`), the wiki wording (`w`), talents that add a fixed extra skill (`x`: Read Foe →
  Sense Motive, Great Senses → Perception, Skilled Sneak → Stealth, Experienced Navigator → Knowledge
  (geography), Innate Spellhacking → Spellcraft, Military Training and Ace Pilot → Profession) and talents
  that add one of your choice (`c`).
- **2026-11-11:** added Pilot (packages: Naval = Profession (sailor), Stellar = Fly, Terrestrial = Ride; the wiki also
  allows "Piloting", which the sheet has no skill for). Pilot talents add no fixed or chosen extra skill. Ace Pilot is an
  Athletics talent (Profession (pilot)), so it stays in Athletics' `x`. check.js: 5 Pilot checks.
- **2026-11-11:** three small fixes. (1) `deriveCore`: with "Track encumbrance" a load's check penalty is now compared with
  armor + shield together (`Math.min(acpOf(ar,MA)+acpOf(sh,MS),loadAcp)`), the worse one counts, not the worse of armor or
  load plus the shield; off, nothing changes. (2) `runAction`: if an action throws, `actionFailed()` puts back the snapshot taken
  before it (same way Undo restores: share link and parties kept), skips history, repaints and shows the "That didn't work ...
  Nothing was saved" message, like the promise branch. (3) Leather Lamellar is medium armor (Ultimate Combat), moved after
  Armored Coat in `ARMORS`; characters already wearing it keep their saved armor type (no conversion). check.js: 7 checks.
- **2026-11-11:** weapon presets: `WEAPONS` (next to `ARMORS`/`SHIELDS`), 77 rows: the 76 Core Rulebook weapons and shields-as-weapons
  from Archives of Nethys (aonprd.com, Open Game Content) plus the unarmed strike (AoN: Damage 1d2 (small), 1d3 (medium); Critical
  x2; Range -; Type B; Special nonlethal; simple; always a light weapon). Rows are `[name, prof, group, Medium dice, crit, range
  ft, weight lb, type, special]`, generated by a script (not retyped); crit is the page's text with x → ×, hyphen → en dash
  (`19–20/×2`). Gear tab, Weapons card: a list ("Add from the list...", grouped by proficiency and group) adds a new row; each
  row's editor has "Fill from the list" for an existing one. `weaponPreset()` fills name, kind (ranged group = ranged, Dex to hit;
  everything else melee, thrown daggers and axes stay melee with their range), damage dice (the table's Medium dice converted
  with `scaleDice` to the character's base size, since a row holds dice for the character's own size and the sheet only scales for
  changes from it), crit, damage type (words), range (increment, e.g. `100 ft.`), Str ×1½ for two-handed weapons (not double
  weapons), the light flag (light group and unarmed), damage ability (Str, or none for bows and crossbows; thrown weapons and
  slings keep Str), and notes. Not touched: enhancement, masterwork, special abilities, misc bonuses, hand, base, count, size
  options. Notes get the special qualities (reach, trip, brace, double, monk, nonlethal), the other head of a double weapon and the
  weight; they are only replaced if empty or still a preset's own text, never the player's writing. Left out: ammunition,
  non-Core weapons, weight on the row (rows have no weight field), reach as a number. Data check: `scaleDice` Medium→Small
  matches AoN's Small damage for 74 of 76 weapons; Blowgun and Shuriken show 1d1 where AoN prints 1 (same thing). check.js: 11 checks.
- **2026-11-11:** `gunz` (Firebase module: unpacks a stored character for `get` and `readCopy`, so also share links and party
  sheets, which anyone can open) now reads the stream in chunks and stops with `code: "sheet/too-big"` once it has produced more than
  32 MB (`GUNZ_MAX`, same as `IMPORT_MAX`), cancelling the stream; before, a crafted 1 MB record could unpack to gigabytes and freeze
  the tab. `syncOpen`'s error line says "too big to open here" for that code instead of "couldn't reach your account"; the other
  callers already show the error code. party-check.js: 2 new checks (a crafted 40 MB-of-spaces record in `shares/` shows the error dialog).
- **2026-11-11:** phone-layout and accessibility fixes. (1) `paint()`: `<main id="main">` no longer gets `role="tabpanel"` (it
  removed the page's main landmark); it keeps `aria-labelledby="tab-<tab>"`, and the tabs' `aria-controls="main"` still points at it.
  (2) `modRows()`: the two empty `<th>` cells now hold `<span class="sr-only">Move</span>` / `Actions` (new `.sr-only` class).
  (3) A data-URI SVG `<link rel="icon">` in the head (gold ring on the dark ground); `tools/csp.js` already allows `data:` in
  `img-src`, so it is unchanged. (4) `levelUpFlow`: a character with no classes and no levels opens step 1 on "From the class list…"
  (`W.cls` defaults to `'__lib'`, not `'__new'`); hand-described is still in the select; characters with a class are unchanged.
  (5) Phone CSS for `table.stick` (the 560px block): 2px cell padding, smaller header letter-spacing and size, 2.9rem number
  inputs, 5rem text inputs, so the Ability column on the Skills tab is readable at 360-390px; the pinned first and last columns
  and the sideways scroll are unchanged (the Mods column still sits under Total until you scroll). Left alone: the ↑ ↓ buttons
  inside `<summary>` of `itemD()` rows (axe nested-interactive): the summary is the only part of a closed `<details>` that shows,
  so moving them out would mean a wrapper element around each row plus absolute positioning, which touches repaint (`data-keep`),
  drag and drop (`data-drop`) and the row CSS.
- **2026-11-12:** polish. (1) `rTalents`: the per-type tiles (Magic talents, Combat talents…) now carry the note "every pick of this
  type, free ones too". Talents used counts only picks that cost a talent from the budget (`D.talentsHave`: class, bonus magic and
  drawback talents; not free base spheres, temporary or bonus-role picks), so for Ilyra Talents used is 21 (17 talents + 2 spheres + 1 tradition
  sphere + 1 tradition talent, all paid) and Magic talents is 22 (those 21 plus her free base sphere); no number changed. (2) The Build
  tab's ability table has the extra class `abil` (`table.abil`): in the phone block the pinned Mod column has a left border and padding and
  its number boxes are narrower, so the Modifiers column no longer touches it; the Skills table (`table.stick` alone) is unchanged, pixel
  for pixel. (3) Weapon picker: `weaponOpts(sz)` labels show the dice converted by `weaponDice` for the character's size; `rGear` offers
  "Fill from the list" only on melee/ranged rows (not nat1, nat2, cmb, flurry) and its label says it replaces name, kind, dice, critical,
  type and range; the fill is one change-handler edit and Undo restores it (checked). `check.js` +5 checks; the Small-character check
  now picks "Longsword (1d6, …)". (4) `README.md` at the repository root (not in `public/`, so not deployed).
- **Data:** `ch.sphSkills = {"<sphere name>": [skill ids]}` (extra Craft/Perform/... entries use their own
  ids). Unset = the default: the single allowed skill, if there is only one. `x` talents are always added.
  Renaming a sphere moves its entry.
- **Engine:** `sphRanks(c)` → skill id → [{sphere, v}]. In `deriveCore`, `skR()` combines bought and sphere
  ranks: sphere ranks first (capped at HD), bought ranks fill what's left, and the rest are `retrain`.
  **Two spheres (or packages) on one skill (changed 2026-11-08, owner's reading):** only the highest one's ranks count
  (Tinker: a competence bonus "instead of gaining additional ranks"; core rule: "do not gain more ranks than their usual
  maximum"; nothing online settles it), plus a competence bonus of ½ character level (min +1), passed to `tot()` as an
  `extra` line so it stacks properly. Before, the ranks were added up to the Hit Dice cap. `D.skills[id]` = {ranks (effective), bought, sph, retrain, ...};
  `D.skRetrain` lists the ones to retrain.
- **UI:** an "Associated skill" row on each such sphere card (`assocRow`, `data-assoc` selects, ×
  `assocDel`); "+N sphere" and "must retrain N" under the Ranks input on the Skills tab (`skSph`), and
  a "Must retrain" warning at the top (`retrainNote`). No retrain button: players lower the bought ranks
  themselves (user's choice). The level-up skill step caps each skill at the new level minus its sphere ranks; since
  2026-11-08 it comes after the talents step and counts the spheres picked there (`SPN = sphRanks(build().c2)`).
- The Beastmastery tamed-animal cap now uses effective Handle Animal ranks.

**Spheres of Guile (skill expertise):** each tier gives "Any" and [utility] talents.
- **Virtuoso:** Any = n − ⌊n/4⌋, Utility = ⌊n/2⌋.
- **Journeyman:** Any = ⌊n/2⌋, Utility = ⌈n/2⌉.
- **Trained:** Any = ⌊n/4⌋, Utility = ⌈n/2⌉.
- These match all 60 rows of the wiki table.
- [utility] picks fill utility slots first; any extras count against Any.
- The **Utilitarian Talent Progression** variant is a per-class checkbox. It splits a magic or
  combat progression the same way: full rate uses the Virtuoso numbers, ¾ Journeyman, ½ Trained.
- The **Bravo** is exactly Virtuoso (blended training).

**Talents:**
- **Guide:** "From casting & martial progressions" adds the casting, martial and skill expertise
  progressions, plus each class's bonus talents.
- **+2 bonus magic talents** are added automatically when the character has a casting tradition
  or casting class, except under a unified tradition (which lists them itself).
- **"Counts as" (`role` on a talent pick):**
  - `sphere`: base sphere, costs 1. Base abilities are stored on it, free, with descriptions.
  - `basefree`: a base sphere given by a class feature.
  - `talent`: costs 1.
  - `utility`: a [utility] talent.
  - `bonus`: free.
- **Auto-detected roles:** names like "X sphere" become base spheres, and names containing
  "[utility]" become utility talents.
- Talents and feats a tradition gives are always free.

**Traditions (Traditions tab):**
- **Casting:** each boon costs 2 general drawbacks. Drawbacks left over give bonus spell points:
  - 1 drawback: +1, +1 per 6 casting levels.
  - 2: +1, +1 per 3.
  - 3: +1 per odd casting level.
  - 4: +1, +1 per 1.5 casting levels.
  - 5 or more: +1 per casting level.
- Some general drawbacks count as 2. Each sphere-specific drawback adds 1 magic talent.
- **Martial:** records what the tradition gives; the practitioner ability is set here too.
- **Trade:** rank is competent or adroit; some grants count only at adroit. The tradition replaces
  class skills with Craft, Perception, Perform and Profession plus the skills its trade talents
  give (this can be switched off).
- **Unified:** casting + martial under one name.
- Each tradition can be exported to a file and imported by anyone at the table.

**Class feature choices (Feats & features tab):**
- A class feature pick can hold the choices made under it (knacks, arsenal tricks, haunts…) in
  `p.subs = [{name, lvl, notes}]`.
- A separate feature can be moved in with "Put this under another feature".
- In the level-up dialog, a line "Feature: Choice" files the choice under that feature, and
  creates the feature if it doesn't exist yet.

**Companions tab** (`ch.companions`, functions `compStats` and `compCard`):
- **Kinds:** conjuration, undead, tamed, animal, cohort, other.
- **Conjuration companion** (Table: Companion), worked out from your caster level:
  - Hit Dice = CL − ⌊CL/4⌋. BAB = Hit Dice. d10 Hit Die.
  - Good saves 2 + ⌊HD/2⌋, bad saves ⌊HD/3⌋.
  - Natural armor = the form's base + ⌊HD/2⌋.
  - Feats 1 + ⌊(HD−1)/2⌋, and +1 ability increase per 4 HD.
  - Evasion at 2 HD, Devotion at 5, Multiattack at 7, Improved evasion at 11.
  - The seven base forms (avian, biped, ooze, orb, quadruped, serpentine, vermin) set the
    starting stats. Small: +2 Dex, −2 Str.
- **Other kinds** take HD, Hit die, BAB rate, good saves and abilities. HP is the average per
  Hit Die + Con (or Cha for undead) × HD; a formula can override it.
- **Attacks:** primary natural gets 1½ × Str if it's the only natural attack; secondary is −5
  with ½ Str; melee weapons get iterative attacks.
- **Caps shown:** Death sphere undead (active Hit Dice ≤ 2 × CL), and Beastmastery tamed
  animals (Hit Dice ≤ Handle Animal ranks).
- **Formulas** see your stats plus `chd`, the companion's Hit Dice.
- **Long rest:** conjuration companions heal fully; others heal 1 hp per Hit Die.
- **Sheet tab:** a Companions card shows the ones marked present.

**Added from the Google Sheet checklist** (`SHEET_PARITY_CHECKLIST.md` has the item-by-item record):
- **Class list.** `#classLib` holds 344 classes:
  - from the Google Sheet: Paizo base, hybrid, occult, prestige and NPC classes, creature types, psionics and Path of War (Eberron prestige classes removed 2026-10-26: no source to verify them), with HD, BAB, saves, skills and class skills;
  - from the wiki: Spheres classes with their casting, martial and skill progressions.

  "Add from the class list" on the Build tab, or "From the class list…" in level-up. Archetypes are manual edits afterwards.
- **Class options:**
  - "Prestige class saves" (good ⌊(n+1)/2⌋, poor ⌊(n+1)/3⌋);
  - "Extra [utility] talents" at even or odd levels;
  - Talents "Skill expertise only (blended operative)".
- **Hit points:** a "Hit points & Fortitude use" setting (Con, Cha for undead, none for constructs). Picking Undead or Construct sets it.
- **Attacks:**
  - weapon kinds: melee, ranged, primary or secondary natural, combat maneuver, and core monk flurry;
  - per weapon: hand, light, caster level instead of BAB, any ability including the casting modifier, a custom multiplier and damage type;
  - Combat options: two-weapon fighting level, Double Slice and Multiattack;
  - modifier targets `extra.melee`, `extra.ranged`, `atk.first`, `dmg.first` and `size` (steps). Size changes step weapon dice (`scaleDice`).
- **Conditions:** 26 now. Conditions can halve speed or set it to 0 (`CONDS[i][3].speed`), and set abilities to 0 (`zero`).
- **Movement:** climb, swim, fly and burrow speeds; fly maneuverability feeds the Fly skill; run and charge; and an armor-slowdown override.
- **DR and resistances:** DR entries with a bypass (and optionally a toggle), plus energy resistance targets. Resistances never stack: the best counts.
- **Armor:**
  - armor and shield presets (`ARMORS`, `SHIELDS`) and special materials (`MATS`);
  - weapon presets (`WEAPONS`) on the Weapons card (Gear tab);
  - materials and tower shields feed modifiers through `gearMods()`;
  - item slots on gear rows, with a duplicate warning.
- **Load:** always shown; penalties only with the "Track encumbrance" house rule.
- **Spheres:**
  - per-sphere targets `dc.sphere.<slug>` and `cl.sphere.<slug>`, shown on each sphere card;
  - actions can name a sphere and get a "How often" tag.
- **Skills:**
  - Artistry and Lore;
  - extra Craft, Perform, Profession, Artistry and Lore entries and custom skills (`ch.extraSkills`; ranks in `skillRanks[id]`);
  - "Minimum 4 + Int" house rule.
- **HP method:** `rules.hpMethod`, on the House rules tab.
- **"Add common toggles…"** (`COMMON`).
- **Optional XP** (`rules.xp`, `XPT`), age category, racial traits, proficiencies, notes on the main sheet cards, and background questions.
- **Print view:** `#printView` and `printHTML()`, filled on `beforeprint`. Main sheet first, then spheres and features.

**Pathfinder core:**
- **Stacking:** same-type bonuses don't stack; untyped, dodge, circumstance and penalties add up.
  The same source never counts twice; a modifier row still called "New modifier" (or unnamed) is its own source (`l.sk`).
  Lines that don't count say why in the breakdown (`l.why`). Size changes don't stack: the biggest increase and the biggest
  decrease count (`sizeSteps`), and only the biggest size-typed penalty counts. Spell resistance and DR/— modifiers take the
  best one (`bestOf`), like resistances. Hardness modifiers still add (2026-11-09: left as is, talents say "+N hardness").
- **AC:** touch and flat-footed computed; armor max Dex applies; masterwork reduces the armor
  check penalty by 1.
- **Size:** Fine to Colossal, affecting AC, attack, CMB/CMD, Stealth and Fly. Tiny or smaller
  use Dex for CMB.
- **CMB** picks up attack-roll bonuses and penalties (Power Attack, Heroism, shaken…).
- **CMD** = 10 + BAB + Str + Dex + size + the AC bonuses of the types that apply (circumstance, deflection, dodge, insight, luck, morale, profane, sacred; untyped, armor, shield, natural and the like don't) + AC penalties of any type (2026-11-11); flat-footed loses Dex. Features that say "AC and CMD" (Striker and monk AC bonus) need their own CMD modifier; the Tova example has one (2026-11-11)
  and dodge.
- **Conditions** apply their penalties (shaken also hits initiative; blinded −4 on Str/Dex
  skills; and so on). Negative levels apply once per total.
- **HP:** at least 1 per Hit Die. **Skill budget:** permanent Int only. Iterative attacks.
  Half speed in medium or heavy armor.

**House rules (per character, can be exported for the whole table):**
- **Divided casting scores** (`rules.divCast`; one switch since 2026-11-08, owner's request): spell points = casting class
  levels + Int; concentration = CL + Wis; Wis added to "per caster level" durations (`durcl`); DCs = 10 + ½ CL + the highest
  mental modifier. It replaced four switches (`intPool`, `wisConc`, `wisDur`, `highDC`): `rulesFix()` (in `sanitizeChar` and
  table-rules import) turns `divCast` on when any of them was on, and removes them.
- **Advanced talents: 1, +1 per 5 levels** (`rules.advLimit`, group "Talents", 2026-11-08): 1 at 1st, 2 at 5th, 3 at 10th…
  (`advCap(lvl)` = 1 + ⌊lvl/5⌋). **Advanced, legendary and exceptional talents are one track** (owner's table; `advKind()`).
  A talent counts when the wiki index lists it as one of those (by `p.ref`, else sphere + name, else a name found in only one
  sphere), or when its editor's "Advanced talent" select
  says so (`p.adv` = `'yes'` / `'no'`; empty = from the wiki). Temporary talents don't count; tradition grants do; "Times
  taken" counts. Talents tab: an "Advanced talents N / M" tile (`advTile`), a warning naming them when over (`advWarn`),
  an "Advanced" tag on their rows; the add-talent preview and level-up rows say how many you'd have (`advNote`). Needs
  `talents/index.json`; until it loads the count shows "…".
- SR reduces magic damage.
- SR helps saves.
- Stances last until ended.
- Average HP when levelling.
- Maximum HP at 1st level.

**Checked against Archives of Nethys (2026-10-26).** d20pfsrd was blocked by the network policy, so AoN was the only source.
- **Matched AoN:**
  - carrying capacity (Table 7-4, plus biped and quadruped size multipliers);
  - XP chart (slow, medium, fast);
  - aging effects (cumulative −1/−3/−6 physical, +1/+2/+3 mental);
  - conditions;
  - dice scaling against Table 6-5;
  - Mystery Cultist and Sentinel HD, BAB and saves.
- **Fixed:**
  - Armor stats and weights now follow AoN's armor tables. Twelve armors were added.
  - "Stone Coat" was renamed Stone Lamellar.
  - Shields are split into wooden and steel. Klar, Madu, the dwarven war-shield and snarlshields were added.
  - Eel hide, fire-forged and frost-forged steel, and horacalcum count as masterwork. Horacalcum gives +1/+2/+3 initiative for light, medium and heavy armor.
  - 2d10 scales to 4d8 Large and 2d6 Tiny.
  - The Haste speed bonus is now `min(30, basespeed)`. `basespeed` is a new formula variable: land speed after armor and load.
  - Class skills added for Mystery Cultist and Sentinel.
- **Removed:** all 46 Eberron prestige classes (Windwright Commodore and others could not be verified). Old characters keep their copies.

---

## Open items and ideas

What is still open, in one place. Finished work, with how each feature was built, is in the **Changelog** at the end of
this file (newest first); an item below names the changelog entry with its details. Split out of one long list on 2026-11-19.

- **Maybe later (pinned 2026-11-09, from the code review's feature list, plus the owner's later additions; not planned yet):**
  - **GM "what changed" highlight:** HP drops and new conditions since the GM last looked, highlighted on party cards.
  - ~~Class presets for granted talents and caster level~~: done 2026-11-13 (class presets and path pickers).
  - **Spirit binding tab (owner, 2026-11-14: maybe later):** the 4 binder prestige classes (Undying Soul, Mascareri, Ravage
    Binder, Greensprout Rapscallion).
  - ~~Veilweaving tab, Eliciter and Legendary Kineticist trackers~~: dropped from the list by the owner on 2026-11-19.
  - **Classes without wiki class data (owner, 2026-11-14: maybe later; none are played at the table):** Cyborg and the racial
    classes with no "Class Features" section (Dahren, Faen, Garuda, Goushen, Hushen, Mandragoran, Nagaraja, Ruishishen,
    Sanesaram, Shenxue, Verrik, Yueren), Divine Exorcist (no features read), Qahngol (no page).
  - ~~Warleader talents (Alternate Justicar)~~ and ~~several practitioner modifiers~~: done 2026-11-19 (see the Changelog).
  - **Joins per invite code:** limit how many characters can join with one code (needs a server function).

- **Smaller open points (gathered 2026-11-19 from the changelog entries named in brackets):**
  - ~~**Script policy:** report-only~~: enforced since 2026-12-02 (see "Scripts in their own files" in the Changelog). Sign-in
    can only be tried on the live site: check it after each policy change.
  - **Roll20 macros:** not yet tested in a real Roll20 game; the Skills macro is the likeliest to need a fix. (Roll20 export.)
  - **Free-plan savers not done:** compressing the copies on the device. (Free-plan savers; Compressed account saves.) The
    per-user index document was done 2026-11-22 (Smaller database copies).
  - **Possession, not built:** Greater Possession (several hosts), casting the host's spells at 18th, the extra spell point
    after a failed attempt, the host's racial skill bonuses, host DR and immunities as numbers. (Possession; Possession gaps closed.)
  - **Shapeshift, not built:** Swarm Shape and other non-transformation forms (use Blank + traits), forms owned by a companion
    (a cohort casting Alteration itself), shapeshifting while possessing. Companions *can* now be the target of a form
    (`c.shape`), so the old "shapeshifting companions: not built" lines in the changelog are out of date. (Shapeshift tab.)
  - **Raised undead, not built:** other creature templates (advanced, giant, celestial). (Raised undead.)
  - **Low priority or not wanted:** feats from the wiki (the table also uses core PF1e feats, which the bundle lacks); a list
    for martial-tradition drawbacks (already in `drawbacks.json`); Mythic (not played); archetypes of Paizo classes other
    than the sphere conversions (not wanted for now); an installable app or offline mode (not wanted). (Feature roadmap;
    Class features from the wiki.)
  - Optional confirmations not added: Enter in the HP box, a cap on the resource "Now" field.

- **To keep an eye on (owner, 2026-11-12): how strict the archetype clash rule should be.** Two open questions, to settle
  against the rules as written before changing anything:
  1. **Same number, same value.** Two archetypes that both set a number now clash even when they agree (both make the hit
     die d10). The alternative: clash only when the values differ. With the October 2026 data it changes nothing: the
     only same-value pairs (Raveler: Casting + Scholastic, Martial + Resolute; trade traditions: Eliciter Bellwether +
     Proclaimer, Prodigy Exploitant + Sync, Symbiat Cerebral Singer + Champion Symbiat) also share a class feature, and the
     one pair the number rule blocks on its own (Hedgewitch Iron Mage + Dragonblooded Mortal) has different saves.
  2. **Identical alterations.** Two archetypes that alter the same feature in exactly the same way (Bellwether and
     Proclaimer both give "Blended Training", altering Magic Talents) clash under the rule as the owner described it; some
     tables allow them. Proclaimer's page only says its trade tradition doesn't conflict with another archetype's.
  Re-check both after a wiki update (a list of the pairs is quick to make from `public/classes/*.json`: `a[3]` for the
  numbers, `a[2][i][3]` for the features each archetype changes). The rule lives in `cwArchClash` in `public/index.html`.

---

## Hosting files (to rebuild the site folder from scratch)

`firebase.json`
```json
{
  "hosting": {
    "public": "public",
    "ignore": [
      "firebase.json",
      "**/.*"
    ],
    "headers": [
      {
        "source": "**/*.html",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache"
          }
        ]
      },
      {
        "source": "/",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache"
          }
        ]
      },
      {
        "source": "/talents/**",
        "headers": [
          {
            "key": "Access-Control-Allow-Origin",
            "value": "*"
          },
          {
            "key": "Cache-Control",
            "value": "public, max-age=3600"
          }
        ]
      }
    ]
  },
  "firestore": {
    "rules": "firestore.rules"
  }
}
```

`.firebaserc`
```json
{ "projects": { "default": "spheres-character-sheet" } }
```

`firestore.rules` (copied from the repository on 2026-12-26; if they ever differ, the repository file wins)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Each player can read and write only their own characters: users/{their uid}/characters/{character id}
    match /users/{uid}/characters/{charId} {
      allow read, delete: if request.auth != null && request.auth.uid == uid;
      // A character is saved either compressed (z: gzip bytes, about 1 MB) or as plain text (json, older versions),
      // with its portrait beside it as picture bytes (img, since 2026-11-22). Only the fields the sheet writes (cloudRec in
      // core.js, put in cloud.js): a new field must be added here too, or every save is refused. The rules go live before
      // the page, and tabs stay open on older versions, so never drop a field that an older version writes.
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['app', 'v', 'z', 'enc', 'json', 'img', 'name', 'summary', 'pic', 'savedAt',
            'meta', 'level', 'parties', 'updatedAt'])
        && ((request.resource.data.z is bytes && request.resource.data.z.size() < 1000000)
            || (request.resource.data.json is string && request.resource.data.json.size() < 900000))
        && imgOk(request.resource.data);
    }
    // The Characters list: one document with a short entry per character (users/{uid}/index/chars). Only its player
    // reads or writes it; the database's own 1 MB limit bounds its size.
    match /users/{uid}/index/{doc} {
      allow read, delete: if request.auth != null && request.auth.uid == uid;
      allow create, update: if request.auth != null && request.auth.uid == uid && doc == 'chars'
        && request.resource.data.keys().hasOnly(['v', 'chars', 'updatedAt']) && request.resource.data.chars is map;
    }

    function signedIn() { return request.auth != null; }
    // A portrait stored beside the character: picture bytes of sensible size, or none.
    function imgOk(d) { return !('img' in d) || (d.img is bytes && d.img.size() < 160000); }
    function sizeOk(d) {
      return (d.z is bytes && d.z.size() < 1000000) || (d.json is string && d.json.size() < 900000);
    }
    // A character copy (share link or a party's full sheet): only these fields, short labels.
    function copyOk(d) {
      return d.keys().hasOnly(['z', 'enc', 'json', 'img', 'owner', 'name', 'summary', 'savedAt', 'updatedAt'])
        && sizeOk(d) && imgOk(d)
        && (!('name' in d) || (d.name is string && d.name.size() <= 200))
        && (!('summary' in d) || (d.summary is string && d.summary.size() <= 400));
    }
    // A party member's summary: only these fields, of the right kind, lists and labels of sensible size.
    function str(d, f, n) { return d.get(f, '') is string && d.get(f, '').size() <= n; }
    function num(d, f) { return !(f in d) || d[f] is number; }
    function memberOk(d, key) {
      return d.keys().hasOnly(['name', 'player', 'cls', 'lvl', 'race', 'hp', 'ac', 'touch', 'ff', 'cmd', 'fort', 'ref', 'will',
          'init', 'perc', 'conds', 'buffs', 'res', 'form', 'host', 'neg', 'accent', 'pic', 'code', 'charId', 'owner', 'updatedAt'])
        && d.charId is string && d.charId.size() <= 100 && key == request.auth.uid + '_' + d.charId
        && str(d, 'name', 200) && str(d, 'player', 100) && str(d, 'cls', 300) && str(d, 'race', 100)
        && str(d, 'form', 200) && str(d, 'host', 200) && str(d, 'accent', 20) && str(d, 'code', 64)
        // the portrait's round thumbnail: empty, or a small base64 picture
        && str(d, 'pic', 8000) && (d.get('pic', '') == '' || d.get('pic', '').matches('data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}'))
        && num(d, 'lvl') && num(d, 'ac') && num(d, 'touch') && num(d, 'ff') && num(d, 'cmd') && num(d, 'fort')
        && num(d, 'ref') && num(d, 'will') && num(d, 'init') && num(d, 'perc') && num(d, 'neg')
        && (!('hp' in d) || (d.hp is map && d.hp.keys().hasOnly(['cur', 'max', 'temp', 'non'])))
        && d.get('conds', []) is list && d.get('conds', []).size() <= 60
        && d.get('buffs', []) is list && d.get('buffs', []).size() <= 60
        && d.get('res', []) is list && d.get('res', []).size() <= 60;
    }

    // Read-only share links: a copy of one character. Anyone with the link (its long random id) can read it;
    // nobody can list them. Only the player who made it can write or delete it.
    match /shares/{shareId} {
      allow get: if true;
      allow list: if false;
      // New links start with the owner's id, so a stopped link can't be taken over by someone else.
      allow create: if signedIn() && shareId.matches(request.auth.uid + '_.+')
        && request.resource.data.owner == request.auth.uid && copyOk(request.resource.data);
      allow update: if signedIn() && resource.data.owner == request.auth.uid
        && request.resource.data.owner == request.auth.uid && copyOk(request.resource.data);
      allow delete: if signedIn() && resource.data.owner == request.auth.uid;
    }

    // Portraits (2026-11-25): one picture per document, pics/<picture id>-<part>: c the card, b the sharp crop, f the whole
    // picture. Anyone with the id can read one (like a share link): the id travels only inside the character, so only people
    // who can see the character have it. Nobody can list them. Only the player who made a picture writes or deletes it, and
    // its card is made first: the other parts can only be added by the card's owner, so nobody else can slip a picture in.
    function picOk(d, id) {
      return d.keys().hasOnly(['owner', 'pic', 'updatedAt']) && d.owner == request.auth.uid && d.pic is bytes
        && ((id.matches('.*-c') && d.pic.size() < 160000)
          || (id.matches('.*-b') && d.pic.size() < 460000)
          || (id.matches('.*-f') && d.pic.size() < 960000));
    }
    match /pics/{id} {
      allow get: if true;
      allow list: if false;
      allow create: if signedIn() && id.matches('[A-Za-z0-9]{16,40}-[cbf]') && picOk(request.resource.data, id)
        && (id.matches('.*-c')
          || get(/databases/$(database)/documents/pics/$(id.split('-')[0] + '-c')).data.owner == request.auth.uid);
      allow update: if signedIn() && resource.data.owner == request.auth.uid && picOk(request.resource.data, id);
      allow delete: if signedIn() && resource.data.owner == request.auth.uid;
    }

    // Parties: only their GMs can read them. Players join a character with the invite code; GMs join with the GM code.
    match /parties/{pid} {
      function party() { return get(/databases/$(database)/documents/parties/$(pid)).data; }
      function isGM() { return signedIn() && request.auth.uid in party().gms; }
      // A party that still exists and isn't being deleted (partyDelete sets "closing" first, so a player's save that lands
      // while it is being deleted can't leave a member or sheet behind).
      function partyOpen() { return exists(/databases/$(database)/documents/parties/$(pid)) && party().get('closing', false) != true; }
      function partyKeys(d) { return d.keys().hasOnly(['name', 'gms', 'owner', 'code', 'gmCode', 'by', 'createdAt', 'gmJoin', 'closing']); }

      allow get, list: if signedIn() && request.auth.uid in resource.data.gms;
      // New parties start with the creator's id (so a deleted party can't be re-created by someone holding its invite),
      // and record the creator as owner.
      allow create: if signedIn() && pid.matches(request.auth.uid + '_.+')
        && request.resource.data.gms == [request.auth.uid] && request.resource.data.owner == request.auth.uid
        && request.resource.data.code is string && request.resource.data.code.size() >= 16
        && request.resource.data.gmCode is string && request.resource.data.gmCode.size() >= 16
        && request.resource.data.name is string && request.resource.data.name.size() <= 120
        && partyKeys(request.resource.data);
      // A GM can rename the party and change its codes. The GM list: anyone may add or remove only themselves;
      // only the creator may change it otherwise. The owner never changes. Anyone else can only join as GM with the GM code.
      function gmsOk() {
        return request.resource.data.gms == resource.data.gms
          || request.resource.data.gms == resource.data.gms.removeAll([request.auth.uid])
          || request.auth.uid == resource.data.get('owner', '');
      }
      allow update: if signedIn() && request.resource.data.gms is list
        && request.resource.data.get('owner', '') == resource.data.get('owner', '') && (
        (request.auth.uid in resource.data.gms && gmsOk() && partyKeys(request.resource.data)
          && request.resource.data.code is string && request.resource.data.code.size() >= 16 && request.resource.data.code.size() <= 64
          && request.resource.data.gmCode is string && request.resource.data.gmCode.size() >= 16 && request.resource.data.gmCode.size() <= 64
          && request.resource.data.name is string && request.resource.data.name.size() <= 120)
        || (request.resource.data.diff(resource.data).affectedKeys().hasOnly(['gms', 'gmJoin'])
          && request.resource.data.gmJoin == resource.data.gmCode
          && request.resource.data.gms == resource.data.gms.concat([request.auth.uid])));
      // Only the creator deletes a party; if the creator stopped being a GM (or an older party has no owner), any GM can.
      allow delete: if signedIn() && (request.auth.uid == resource.data.get('owner', '')
        || (request.auth.uid in resource.data.gms && !(resource.data.get('owner', '') in resource.data.gms)));

      // One summary per character in the party, written by its player, read by the GMs.
      // The document id is "<player uid>_<character id>".
      match /members/{key} {
        allow get, list: if isGM();
        // Only for a character saved in the player's own account, so one invite code can't make endless member records.
        allow create: if signedIn() && key.matches(request.auth.uid + '_.+')
          && request.resource.data.owner == request.auth.uid
          && partyOpen() && request.resource.data.code == party().code
          && memberOk(request.resource.data, key)
          && exists(/databases/$(database)/documents/users/$(request.auth.uid)/characters/$(request.resource.data.charId));
        // The code stays the one it joined with, or becomes the party's current one (opening a newer invite link again).
        allow update: if signedIn() && resource.data.owner == request.auth.uid
          && request.resource.data.owner == request.auth.uid && partyOpen()
          && (request.resource.data.code == resource.data.code || request.resource.data.code == party().code)
          && memberOk(request.resource.data, key);
        allow delete: if signedIn() && (resource.data.owner == request.auth.uid || isGM());
      }
      // The full character, for the GM's read-only view. Only for characters in the party.
      match /sheets/{key} {
        allow get, list: if isGM();
        allow create, update: if signedIn() && key.matches(request.auth.uid + '_.+')
          && request.resource.data.owner == request.auth.uid
          && partyOpen() && exists(/databases/$(database)/documents/parties/$(pid)/members/$(key))
          && copyOk(request.resource.data);
        allow delete: if signedIn() && (key.matches(request.auth.uid + '_.+') || isGM());
      }
    }

    // Everything else is closed.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Then put the sheet at `public/index.html`.

## Firebase web config (already in the sheet)
```js
const firebaseConfig = {
  apiKey: "AIzaSyA9AqUEfkvPWQaXlwgLMgugHC8EAMnbNt8",
  authDomain: "spheres-character-sheet.firebaseapp.com",
  projectId: "spheres-character-sheet",
  storageBucket: "spheres-character-sheet.firebasestorage.app",
  messagingSenderId: "415828278170",
  appId: "1:415828278170:web:c720647aa3e4421b205823"
};
```

---

## Changelog (finished work, newest first)

Moved here from "Open items and ideas" on 2026-11-19, word for word. Entry dates are when the work was done; the order is
roughly newest first, as it was kept. Anything still open from these entries is listed under "Open items and ideas".

- **Four small fixes (2026-12-26, owner's go-ahead).** Nothing on screen changes except where the wiki links point.
  - **Saved characters hold only known fields:** `users/{uid}/characters/{id}` in `firestore.rules` checked sizes only and took any
    extra field. Now `hasOnly` the 14 fields the sheet writes: `app v z enc json img name summary pic savedAt meta level parties
    updatedAt`. The list was checked against every version of `cloudRec` and `put` in the repository's history, since the rules go
    live before the page and old tabs stay open. `rules-check.js` +9 (each form a version has written, and extra fields refused).
  - **`fuzz-check.js` reads the repository's own wiki text:** it opens the page from `file://`, which fetches `talents/` and
    `classes/` from the live site; routes now answer from `public/`, as in `check.js`. +1 check that they were used.
  - **Wiki links are https** (`WK_WIKI` in talents.js). The `url` lines in `public/talents/*.json` still say http; nothing reads them.
  - **Invite codes evenly random:** `rnd()` in cloud.js took `byte % 57`, which made the first 28 characters a little likelier.
    Bytes from 228 up are drawn again. Same length and alphabet, and old codes keep working. `party-check.js` +1.

- **Scripts in their own files, script policy enforced (2026-12-02, owner's request; stage 2 of splitting the page).** Nothing on
  screen changes. `index.html` is now the HTML and the CSS (27 KB); the code moved, byte for byte, into `public/js/`.
  - **Files** (plain scripts, one shared scope, "option A"): `engine core play build companions talents gear actions levelup boot`
    (the old main script cut at ten section boundaries, 30–200 KB each; the README lists what is in each), then `cloud.js`. The
    old IIFE wrapper is gone, so the 924 top-level names are globals; none clashes with a browser global (checked), and nothing
    at the top level used `this`. Only 5 start-up statements used a later name, all within one file, so the order above works.
  - **`cloud.js`** was the inline module: a module can't load from a `file://` page, so it is a plain script inside
    `(function(){ … })()` (its names stay private), with `defer` and placed last, so it runs after the others as the module did.
    It now starts only when `LIBS_OK` is true.
  - **No library, no start:** a plain script can't `return` at the top, so `engine.js` sets `LIBS_OK`; without the libraries the
    scripts load with empty ones, `boot()` returns before opening anything, there is no `SheetEngine`, and `cloud.js` doesn't start.
  - **Save file** (`pageSrc()` in core.js, `saveFileFlow` in actions.js): the page's source can't be copied at start-up any more
    (core.js runs before the later script tags are read), so it is built when saving: a copy of the live page, with the `<html>`
    and `<body>` attributes and the header, tab bar, main, toast and print view put back as they were at load (`PAGE0`, taken in
    core.js), only the sheet's own parts kept, and each `js/*.js` tag replaced by the file's text in a `<script data-sheet="js/…">`
    element. The text comes from `fetch(src, {cache:'force-cache'})`: on the website that is the browser's copy, the same files
    the page is running. A saved file already holds `data-sheet` scripts and keeps them, so saving again gives the same page.
    **Trade-off (agreed):** `index.html` opened straight from the folder (`file://`) can't fetch its own files, so Save file says
    so ("works on the website, or in a sheet that was itself saved with Save file") and takes back its log line. Saved pages are
    still about 1.5 MB. A script file must never contain `</script` (talents-check.js checks).
  - **Script policy enforced:** with no inline scripts left, `script-src` is `'self'` plus gstatic (Firebase) and apis.google.com
    (sign-in), with no hashes, so it doesn't change when the code does. `tools/csp.js` (`MODE = 'enforce'`, `frame-ancestors` now
    part of the policy, `--write` replaces rather than appends) wrote it into `firebase.json` and `firebase.emulators.json`; the
    deploy step that wrote it before each deploy is gone. Rollback: `MODE = 'report-only'`, `--write` both configs, deploy.
    **Check sign-in on the live site after this deploy** (it can't be tested here: it needs Google's servers).
  - Hosting: `/js/**` is `Cache-Control: no-cache`, like the page and `lib/`.
  - Tests: `talents-check.js` +4 (the script tags and their order, `public/js` holds exactly those files, no `</script` in them,
    strict mode); `config-check.js` +5 (enforced, both configs match `tools/csp.js`, script-src, `no-cache` on js/ and lib/; the
    "emulator config never points at the real project" check now skips the headers, which name the live site for sign-in);
    `csp-check.js` expects no inline scripts; `check.js` +7: Save file runs from public/ over http (a small server, `serve()`)
    and its download carries the eleven files in order, each unchanged, no `src=` tag, empty drawing areas; saving again gives
    the same page; Save file from a `file://` page explains and downloads nothing; the hand-made saved pages inline the scripts
    like a real one; `SPH_CAST` and `CW_PZ` are read from the script files.
    Runs: check.js 665, engine-check 357, talents-check 76, config-check 19, csp-check 6, rules-check 132, party-check 47,
    save-check 24, all passed.

- **Rules libraries in their own file (2026-12-01, owner's request; stage 1 of splitting the page).** The five data blocks
  (`#traitLib #classLib #wsLib #persLib #baseLib`, about 490 KB) moved, byte for byte, from `index.html` into
  `public/lib/libs.js` (`window.SHEET_LIBS={...};`, one library per line, the OGL sources in its header comment). Nothing on
  screen changes.
  - Page: an empty `#sheetLibs` slot and `<script src="lib/libs.js">` where the blocks were; the main script starts with
    `LIBS`/`LIBS_JSON`/`libData` (see "How the sheet is built", item 3) and stops with a message, saving nothing, if the library
    didn't load. `CLASSLIB`, the Alteration trait list, `WSLIB`, `PERSLIB` and `BASELIB` now come from `libData`.
  - **Save file stays fully offline:** `PAGE_SRC` already leaves out every body script with `src=`, so the libs.js tag drops out;
    `saveFileFlow` fills `#sheetLibs` with `LIBS_JSON` (`<` escaped as for `#savedState`). A saved file opened again prefers its
    own copy and saves it again the same way.
  - Hosting: `/lib/**` gets `Cache-Control: no-cache` (both Firebase configs) so a new page never runs with an old library.
  - Tools: `build-classes.py` and `verify-classes.py` read the class list from `public/lib/libs.js`. To change a library, edit
    its line in that file (it stays plain JSON after `"name":`).
  - Tests: `talents-check.js` +6 (the file's shape, its five libraries, the slot/tag/main-script order, nothing left inline);
    `check.js` +10 (Save file carries the libraries unchanged and has no libs.js tag; the saved file opens from an empty folder
    with the network blocked and its libraries work; saving again from it keeps them; a page without `lib/` shows the message,
    leaves the stored character alone and has no script errors), and its hand-made saved pages now carry the libraries as a
    real one does. The test servers in `csp-check.js`, `party-check.js` and `save-check.js` send `.js` as JavaScript.
    Runs: check.js 658, engine-check 357, talents-check 72, config-check 14, csp-check 6, rules-check 132, party-check 47,
    save-check 24, all passed.

- **Smaller database copies (2026-11-22, owner's request: keep Firebase use well inside the free plan).** Nothing on screen changes.
  Code: `abilWalk abilTrim abilRefill cloudPack cloudRec` (main script), `packRec imgBytes imgType artInto withImg idxPut idxDel`
  and `list` (the SheetCloud module).
  - **Measured first:** a character is about 5–12 KB gzipped in the database (the examples: Ilyra 11.8 KB, Tova 6.9 KB). The
    1.2 MB figure is a **Save file** download, which holds the whole page. At 6–8 players the free plan's limits are far away;
    writes (20,000 a day) are the closest, about 20–25% on a 4-hour game day.
  - **Library text left out:** a base-sphere ability whose text equals `libText(sphere, name)` is sent as `{name}` alone;
    `sanitizeChar` fills it back in (`abilRefill`, only where `text` is missing, so an ability emptied on purpose stays empty
    and edited text is kept). Ilyra 11.8 → 5.4 KB, Tova 6.9 → 4.8 KB gzipped. If the library text is rebuilt, unedited
    abilities show the new wording. The device copy and Save file still hold the whole text.
  - **Portrait as bytes:** `cloudRec` sends `art.img` as `rec.img`, out of the JSON; SheetCloud stores it as Bytes in `img`
    (under 160 KB, `IMG_MAX`; bigger stays inside the JSON) and puts it back into the JSON when reading (`withImg`, type from
    the picture's first bytes). About a quarter smaller than base64. Account, share link and party sheet copies all do this.
    The thumbnail `th` stays in the JSON. Rules: `imgOk` on characters and copies; `copyOk` allows `img`.
  - **Characters list index:** `users/{uid}/index/chars = {v, chars: {id: {name, summary, pic, savedAt, meta, level, parties}}}`.
    `list()` reads it plus a count of the characters (2 reads instead of one per character, and no character data). If there
    is no index or the count disagrees, it reads every character as before and writes the index again; that is also the backfill
    for existing players. `put` updates the entry only when a shown field changed or its savedAt is 10 minutes old (`IDX_FRESH`),
    so saves aren't doubled; Home takes this device's own last save time (`syncedAt`) when it's newer, so "not yet in your
    account" stays right. `del` removes the entry. Near 1 MB the oldest thumbnails stay out of the index (`fit`).
  - **Fix after the merge (2026-11-24, found in review):** entries were compared as JSON text, but the database returns map keys
    sorted, so they never matched and every save rewrote the index (twice the account-save writes). They now compare by value
    (`canon`). Also, `get` of a character that isn't there removes its index entry, so one stale entry and one missing entry
    can't cancel out in the count check and hide a character.
  - **Older open tabs:** a tab still running the previous version shows ability text blank and no portrait for a character the
    new version saved, until it reloads. The text comes back on the next load either way; the portrait can be lost if that old tab
    saves the character, a narrow window right after the deploy.
  - **Tests:** `engine-check.js` (the pack/open round trip, edited and emptied text, the portrait leaving the JSON),
    `rules-check.js` (portrait size and type, the index: owner only, its fields, the count), `save-check.js` (the stored documents read
    with the emulator's owner token: no library text, portrait bytes and back, the list read from the index, rebuilt when missing,
    and a delete removing the entry).
- **Portrait: its own picture store (2026-11-26, owner: pictures out of the sheet so saves get lighter; "anyone who can see the
  character" sees them; the Play card stays its size).** Code: the block "portrait" before `rNotes` (`pic*` and `art*`), the
  `paint` hook (`artAdopt`, `artTidy`), `picPut/picGet/picDel` in SheetCloud, `firestore.rules` "pics".
  - **The character** keeps only `art = {th, p, old}`: the 96 px thumbnail (Characters list, party cards), the picture's id, and the
    ids it replaced this session (for Undo). A character with a picture is now about 3 KB bigger instead of 20–50 KB, and normal
    saves, share links and party sheets no longer carry the picture: it's written once, when it's made.
  - **The picture** has three parts, made on the device by the placing dialog: `c` the card (360×480: Play page, Notes tab), `b`
    a sharp crop (720×960: the large view) and `f` the whole uncropped picture (up to 1600 px on its longer side: "Whole
    picture" in the large view, which switches to "Portrait crop"). The Play card is the same size as before.
  - **Where it's kept:** memory, then IndexedDB on the device (`spheres-pics`, key = id; signed-out players keep it only there),
    then the account: one document per part, `pics/<id>-c`, `-b`, `-f` (bytes; `picPut`). Uploads and deletes wait in
    localStorage (`spheres-pics-up`, `spheres-pics-del`) until signed in, and go after sign-in and after each account save
    (`picSync`, the card first). Read-only viewers (share links, a GM) read from the account and keep the picture in memory only.
  - **Rules (`pics`):** anyone can `get` a part by id, nobody can list them (like a share link: the id travels only inside the
    character). Create: signed in, id `<16–40 letters/digits>-c|b|f`, fields `owner` (= the writer), `pic` (bytes under 160,000 /
    460,000 / 960,000), `updatedAt`; a `-b` or `-f` only if the same id's `-c` exists and is the writer's, so nobody can slip a part
    into someone else's picture. Update and delete: the owner only. Nothing else changed; no indexes are needed (every read is by id).
  - **Lifecycle:** Replace/Remove put the old id in `art.old` (Undo brings it back); the first time the character is drawn in a later
    session (`artTidy`) those are dropped from the device and the account. Deleting a character drops its picture (read from the
    account first if it's only there). Duplicate and "Save a copy" make their own copy of the picture (`artClone`), so deleting
    either never takes the other's. A new picture gets a new id, so someone who once saw the character can't follow later ones.
  - **Older saves and files:** a character with the card inside (`art.img`, from 2026-11-22, also the account's `img` bytes) or a
    file with the parts inside (`art.pics`) moves them into the store under a new id when opened, stored or imported (`artAdopt`).
    Export, Save file and Back up put the parts back in (`artWithPics`) and leave the id out.
  - **Known leftovers (small):** Undo right after Replace leaves the new picture unused (on the device and in the account); a
    picture replaced on another device stays in this device's IndexedDB. Neither is visible; both are a few hundred KB at most.
  - Tests: `check.js` portrait section rewritten (30 checks: the store's three parts and sizes, reload from the device, sharp crop
    and whole picture, Export, Replace/Remove/Undo, dropped on the next session, Duplicate and delete, older saves and files
    adopted, bad pictures and ids dropped); `rules-check.js` 19 (pics); `party-check.js` 9 (the account parts, the account copy
    holds only the id, the party card thumbnail, the GM's card and large view, a signed-out share viewer, nothing kept by the
    viewer, deletion). After it: `engine-check.js` 348, `check.js` 643, `fuzz-check.js` 29, `talents-check.js` 66,
    `config-check.js` 14, `csp-check.js` 6, `rules-check.js` 132, `party-check.js` 47, `save-check.js` 24 passed.
- **Portrait: a larger view (2026-11-25, owner: "start with 1", then a separate picture record).** The portrait on the Play page
  and the Notes tab is a button (`artZoom`, `.artzoom`): a click or Enter opens it in a dialog titled with the character's name
  (`artView`, `.artbig`: up to 540 px wide and 72% of the window's height), closed with Close or Escape. Nothing is saved or added to
  Undo; read-only viewers can open it (`RO_OK.artView`). It's the same 360×480 picture, so it's a little soft when enlarged; the
  sharper one comes with the picture record below. Tests: 3 in `check.js` (opens with the name, Escape, the keyboard). After it:
  `engine-check.js` 348, `check.js` 631, `fuzz-check.js` 29 (about 5 minutes on the cloud test machine, not 1), `config-check.js`
  14 passed.
  - The picture store followed on 2026-11-26 (see "Portrait: its own picture store").
- **Portrait (2026-11-22, from a player's review; owner chose "inside the character" over separate storage).** Code: the block
  "portrait" before `rNotes` (`artCard`, `artPick`, `artCrop`, `artEncode`, `artOk`, `artThumb`), actions `artSet artDel`,
  `C.art` in `rSheet`, CSS `.artimg .athumb .artcv`.
  - **Saved:** `ch.art = {img, th}` (new, in `blankChar`; old saves get empty strings). `img` is a 3:4 picture at 360×480
    (`ART_W`, `ART_H`), `th` a 96 px square (`ART_T`) cut from its top for the round thumbnails. Both are data URLs made on the
    device: WebP, or JPEG where the browser can't write WebP, stepping the quality down until `img` is under 200,000 characters
    and `th` under 8,000 (`artEncode`). Real photos come out around 20–50 KB. `sanitizeChar` keeps them only if both pass
    `artOk` (PNG, JPEG or WebP base64, under the limits); anything else (an SVG, a link, markup, too big) is dropped.
  - **Adding one:** Notes tab, Portrait card (right column, above Session notes): "Add a picture…" / Replace… / Remove (with
    Undo). The file picker takes PNG, JPG, WebP and GIF (first frame), up to 40 MB; a file that isn't a picture says so. The
    "Place the portrait" dialog shows the 3:4 frame: drag (or arrow keys) to move, a Zoom slider (1–4×). The original file is
    never kept.
  - **Where it shows:** a Portrait card on the Play page (`art`, first in `PLAY_R`, so the top of the right column, beside
    Hit Points and above Buffs; existing custom layouts get it there too), drawn only when there is a picture, with "Change"
    linking to Notes; while arranging it shows as a stub. Round thumbnail in the Characters list (`localChars`, `homeList`,
    the account list via a `pic` field beside the account copy in `cloudRec`) and on party cards (`memberSum` → `pic`).
  - **Database rules:** `memberOk` allows `pic`: empty, or up to 8,000 characters matching a PNG/JPEG/WebP base64 data URL.
    Character documents had no field list, so `pic` there needed no change. The deploy publishes the rules before the site.
  - Tests: 16 in `check.js` ("Portrait": old saves, a non-picture file, Cancel, the saved sizes and type, the crop's middle
    by pixel colour, Notes, Play, Characters list, Remove and Undo, a script link, an SVG and an oversized picture dropped),
    7 in `rules-check.js` (the `pic` field). The arranging checks now expect the Portrait stub. After it: `engine-check.js` 337,
    `check.js` 628, `fuzz-check.js` 29, `talents-check.js` 66, `config-check.js` 14, `csp-check.js` 6, `rules-check.js` 97,
    `party-check.js` 38, `save-check.js` 12 passed.
  - **Not built:** pictures for companions; the portrait on the printed sheet (a bigger view on click: done 2026-11-25). A party card with a
    thumbnail is covered by the rules check and the Characters list check, not by an end-to-end party test.
- **Arranging the Play page (2026-11-21, from a player's review; owner: "like the talents and companions organization").**
  Code: the block "arranging the Play page" before `rSheet`; `rSheet` now builds one function per card (`C.hp`, `C.abil`, …)
  and `playPage` draws them in the player's order. Actions `pArr pFold pMv pSide pHide pShow pReset`, the `play` branch of the
  drop handler, CSS `.phead .pfold .pcard.folded .parr .parrbar .pend`.
  - **Saved:** `ch.play = {L, R, hide}` (new, in `blankChar`): the two columns top to bottom and the hidden cards. Empty L and R =
    the standard layout (`PLAY_L`: hp, abil, def, sph, mount, comp; `PLAY_R`: pers, seq, buffs, atk, res, cons, acts, log), and
    `playSet` stores the standard order as empty again, so old saves need nothing. A card missing from the saved lists (a new
    card in a later version, or one shown again) goes back into its standard column after the card it follows there
    (`playLay`). `sanitizeChar` keeps only known cards, each once across L, R and hide.
  - **Arrange** (button above the right column; `UI.playArr`, never saved): ⠿ drag handle (desktop), ↑/↓ within the column
    (stepping over cards not drawn, `playStep` with `UI.playShown`), →/← to the other column at the same height (counted in
    drawn cards), Hide, a "Hidden cards" row with + Name to bring one back, Reset layout, Done, and a "Drop here" area at the
    bottom of each column (desktop). Cards any character can come to have (Spheres, Mount, Companions, Potions) show as stubs
    while arranging; Persona and Sequence only when drawn. Hiding only takes a card off the page; its modifiers still count.
  - **Pinned:** the Possession and shapeshift-form strips stay at the top of the right column (they change everything else).
  - **Folding:** ▾/▸ on every card at any time (not while arranging); per browser and character like companion cards
    (`spheres-play-fold:<id>`), never in the character, so read-only viewers can fold (`RO_OK.pFold`). A folded Hit Points card
    keeps "cur / max" in its heading. Read-only viewers see the owner's layout and no Arrange button.
  - **Phones:** the columns stack, left first (the existing `.cols` wrap); no handles or drop areas (`pointer:coarse`).
  - Ability Scores and Defense got a `cardhead` like the other cards (needed for the fold button).
  - Tests: 21 in `check.js` ("Arranging the Play page": standard order for old saves, fold kept out of the character, ↑, →,
    Hide/+, drag onto a card and onto "Drop here", reload, Reset, a broken layout, a phone). After it: `engine-check.js` 337,
    `check.js` 613, `fuzz-check.js` 29, `talents-check.js` 66, `config-check.js` 14, `csp-check.js` 6, `rules-check.js` 90,
    `party-check.js` 38, `save-check.js` 12 passed.
  - The portrait followed on 2026-11-22 (see "Portrait").
- **Heading capitals (2026-11-21, from a player's review; owner chose "lists and game terms").** Headings that list
  several things capitalize each one, and Pathfinder game terms are capitalized as in the books; headings that read as a
  sentence, and two-word names that aren't rules terms ("Session notes", "Worn items", "Temporary talents"), stay as they were.
  - Lists: Buffs, Stances & Conditions; Potions, Scrolls & Wands; Deck Feats and Manipulations; Share and Parties; Feats and
    Features (print); Wealth and Load; Movement and Defenses; Talents, Feats and Special Abilities and Bonuses and Penalties
    (companion editor).
  - Game terms: Ability Scores (Sheet and Build), Hit Points (Sheet, House rules, print), Damage Reduction (Build).
  - Tab names (`TABS`) and every mention of them in help text: Sheet & Combat, Feats & Features, Actions & Resources, Save & Print.
  - Not changed: row and option labels (the Gear category "Potions, scrolls and wands", "Hit points (max)" in modifier lists,
    the level-up steps). Nothing saved changes. Tests find tabs and cards with `has-text`, which ignores case, so none needed edits.
  - After it: `engine-check.js` 337, `check.js` 592, `fuzz-check.js` 29, `talents-check.js` 66, `config-check.js` 14,
    `csp-check.js` 6, `rules-check.js` 90, `party-check.js` 38, `save-check.js` 12 passed.
- **Title capitals for short headings (2026-11-27, owner; replaces the rule above for two- and three-word headings).** A heading of
  two or three words is in title case (small words such as a, the, of, and stay lower case inside it); longer headings read as a
  sentence and stay as written. "Headings" means card and section headings, `<summary>` lines that name a section, tab names and
  dialog titles; buttons, row and option labels stay as they were, except the two named features below.
  - "Spheres abilities" (Build) is now **Sphere Abilities**.
  - Named features, everywhere they appear (buttons, dialogs, history, help text): **Level Up** (and "Level Up ×N", "Plan Level N"),
    **Point Buy**.
  - Tabs: House Rules, Card Deck, Level Plan (and "House Rules tab" in help text); the Temporary Talents card and its ⚙ Tabs entry.
  - Headings built from lists go through `hCase()` (2–3 words → title case): the Feats & Features kinds ("Bonus Feats", "Class
    Features"), House Rules groups ("Combat & Advancement"), action frequencies ("At Will", "Other Actions") and Gear categories
    ("Worn Magic Items"). The data itself (and the selects that use it) is unchanged. The tradition cards: Casting Tradition etc.;
    the card deck's "Discard Pile".
  - Tests: `/^Level up$/`, "Plan level 4" and `/Wiki text: …/` matches in `check.js` updated (`has-text` ignores case; regexes don't).
- **Paizo casting classes (2026-11-27, owner).** Wizard, Sorcerer and the other Paizo (and 3PP psionic) classes came from the class
  list as "Not a casting class": only Spheres classes had a casting rate. Each now has the casting its "Sphere X" conversion
  archetype gives ("is considered a High-Caster"; Druid's page lacks the line, owner: High), in the class list and in `SPH_CAST`:
  - High: Arcanist, Cleric, Druid, Oracle, Psion, Shaman, Sorcerer, Wilder, Witch, Wizard. Mid: Alchemist, Bard, Hunter,
    Inquisitor, Investigator, Magus, Mesmerist, Skald, Summoner (and Unchained), Warpriest. Low: Antipaladin, Bloodrager, Medium,
    Paladin, Ranger. The Paizo prestige classes with conversions (Demoniac, Diabolist, Exalted, Mystery Cultist) don't say: unchanged.
  - **Old saves:** `sanitizeChar` gives a class with "Not a casting class" whose name (or wiki file) is one of these its casting once,
    plus a Spell points resource if there is none. Classes then carry `castChk: 1` (new classes from the start), so a class set back
    to "Not a casting class" later stays that way.
  - **Archetypes:** ticking a "Sphere X" archetype on a class with no casting lists "Casting: Not a casting class → High-caster" under
    Class changes and sets it (with Spell points); the class's own value is kept in `archBase.cast`, so unticking puts it back.
  - `tools/verify-classes.py` skips Paizo classes (their casting has no Spheres class table to check against).
  - Tests: `engine-check.js` (old saves: tiers, Spell points, caster level, loaded twice, kept "none", wiki file, Druid),
    `check.js` (class list values and agreement with `SPH_CAST`; ticking and unticking Sphere Wizard). The trade-talent test's
    third class, an old-format "Wizard" used as a non-caster, is now "Expert".
  - After both: `engine-check.js` 357, `check.js` 648, `fuzz-check.js` 29, `talents-check.js` 66, `config-check.js` 14,
    `csp-check.js` 6, `rules-check.js` 132, `party-check.js` 47, `save-check.js` 24 passed.
- **Quick rules fixes (2026-11-19).**
  - **Alternate Justicar, Warleader talents (Righteous Command):** the Warleader sphere and 1 Warleader talent at 1st, then 1
    more at every level. Class list: `bs:'Warleader'` (the sphere goes in the level's talents, like the Commander's), `bt:1`,
    and a new `tx:'all'` ("1 at every level", `talxFor` → n), so its own levels give n + 1 talents. A class note says they are
    Warleader talents (or a feat for using the sphere) and that it gains martial focus but no martial tradition. The sheet
    doesn't stop other talents from using those slots. `tools/verify-classes.py` knows `tx:'all'`, and the class is no longer
    in its list of known differences.
  - **Several practitioner modifiers** (Using Spheres of Might: "If a creature has more than one practitioner modifier, they may
    use the highest"): `ch.pracMore` (new, in `blankChar`; old saves get `[]`) holds abilities from more practitioner classes,
    ticked under "Also from another practitioner class" next to Practitioner ability (Build and the Traditions tab's martial
    card). `D.pm` is the highest of `pracAbil` and those (`D.pmAb`, `D.pmAll`); the Martial DC tile and breakdown say which.
    `sanitizeChar` keeps only abilities, once each, and never the main one.
  - Workshop tab: kept (owner); the "TRIAL" label is gone from its entry.
  - Tests: 10 in `check.js` (the class entry, Justicar totals at 1st and 10th, "Several practitioner modifiers"). After it:
    `engine-check.js` 337, `check.js` 592, `fuzz-check.js` 29, `talents-check.js` 66, `config-check.js` 14, `csp-check.js` 6 passed.
- **Companion cards on phones (2026-11-19, owner: "would desktop stay the same?" Yes).** Below 560 px wide only: the card header
  is one row (fold, name, Present/Active, ⋯) plus the kind (and "Possessed") on a short second row: about 65 px instead of 150.
  ⋯ (`cMore`, `UI.cmpMore`: one card at a time, never saved) shows ↑/↓, Possess, Use as mount, Copy and Remove in place and
  turns into ✕; Copy closes it again. "Your mount" stays visible (it's a status). CSS only (`.cmphead`, `.cmpx`, `.cmpmore`;
  the two header spans become `display:contents` so the buttons can be reordered), so each button exists once and desktop
  is unchanged: the header's element positions at 1280 px were compared with the live page and are identical. Tests: 9 in
  `check.js` ("Companion cards on a phone", a 390 px touch page). After it: `engine-check.js` 337, `check.js` 582,
  `fuzz-check.js` 29, `talents-check.js` 66, `config-check.js` 14, `csp-check.js` 6 passed.
- **Companions tab: organizing and companion files (built 2026-11-19).**
  - **Today:** `ch.companions` is one flat list drawn in two columns (`rComp`, `i%2`); every card is full size. Other code
    points at a companion by `id`: gear `where:'c:<id>'`, `ch.mount.id`, `ch.possess.host`, `c.shape.form` (→ `ch.forms`), `c.pack`.
  - **Organizing (done 2026-11-19).** Code: the block "organizing the Companions tab" before `compCard`, the `cmpcard` header,
    `rComp`, actions `cFold cFoldAll cFilterOff cMove cCopy cGrpRen cGrpOff`, the `cmp` branch of the drop handler.
    - Group: "Group (only for sorting this tab)" at the top of Edit stats (suggests existing groups). Section headers have
      Rename (a name that's already a group joins them; blank = no group) and Ungroup. Without any group there are no sections.
    - ↑/↓ move to the nearest companion in the same group that the filters show (other groups are skipped); dragging onto a
      card puts it before/after that card and into its group. The Sheet's companion list follows the same order.
    - Folded card: header (with Active, Copy, Remove) plus one line: HP, bar, AC, form, reanimation time left. Read-only
      viewers can fold and filter (`RO_OK`). The fold list drops ids of companions that no longer exist when it's next saved.
    - Filters: name search also matches the kind and the group, and works as you type (`cmpFilter`, no redraw); the kind
      list only offers kinds the character has; "Active only" ("Present only" without the house rule). The bar shows from
      2 companions. When nothing matches, "Show them all" clears every filter.
    - Copy (1–20): "Skeleton" → "Skeleton 2"; "Bones 3" → the next number after the highest "Bones n". Copies go right after
      the original, keep its group and pack, start unhurt (no damage, temp HP, stable), not in a shapeshift form; a
      reanimated copy starts not raised (`on:false`, no time left). One Undo takes all the copies back.
    - Loading (`sanitizeChar`): `c.grp` must be text; spaces squeezed, trimmed, cut to 40 characters, empty = removed.
  - **Companion files (done 2026-11-19).** Code: the block "companion files" before `compCard`, actions `cExport` and `cImport`.
    - Export… (Companions card; also "Export" on a group header): all, a group or one companion, "Include what they carry"
      (shown only when they carry something). File `<character>.companions.json`, `<group>.companions.json` or
      `<name>.companion.json`: `{app:'spheres-sheet-companion', v:1, savedAt, from, companions, gear, containers}`. Fresh
      (`cmpFresh`: no damage, temp HP, stable, shapeshift form; a reanimated one not raised), no `pack`; mount and
      possession live on the character, so they never go. Read-only viewers can export (`RO_OK`).
    - Import… takes a companion file, a character file, a saved sheet (.html) or a backup (`pickFile(…,'cmp')`; in that mode
      `parseImport` also accepts a companion file). A dialog lists the companions (all ticked; All / None), "Bring what they
      carry", and an optional group for all of them. Dropping a companion file on the page with a character open does the same.
    - `cmpBring`: new ids for companions, containers and items; carried gear re-tied to them; then everything goes through
      `sanitizeChar` as part of an empty character (so it's cleaned exactly like a save, instead of a separate
      `sanitizeComp`), and items or containers not carried by an imported companion are dropped. Packs are not kept.
      One Undo takes the whole import back. Names aren't changed (two "Alpha"s are fine).
  - **What was planned:**
    - Reorder: drag handle (`dragH('cmp',id)`, a new `cmp` branch in the drop handler) plus ↑/↓ buttons for touch. The order
      is the array order, so old saves need no conversion.
    - Named groups: optional `c.grp` (free text, trimmed, max ~40 chars); collapsible sections with a count, like the
      Characters screen's campaign groups; "Ungrouped" last; rename/ungroup a whole group. Display only, separate from
      `c.pack` (Companion limits).
    - Compact cards: a folded card shows name, kind, HP bar, AC, Active; "Fold all / Unfold all". Fold state is per device
      (`data-keep`/UI), not saved in the character.
    - Filter bar (name search, kind, active only) and a Copy button with a count (for hordes): new ids; no mount,
      possession, pack slot or carried gear.
  - **Export:** one companion, a group, or all → `<name>.companion.json` = `{app:'spheres-sheet-companion', v:1, companions:[…],
    gear:[…]}`. Exported fresh: `dmg`/`temp` 0, reanimation timers cleared; ids, mount, possession, `pack`, `shape` dropped.
    "Include what it carries" checkbox (on by default): items with `where:'c:<id>'` go along and land on the companion.
  - **Import:** file picker (`pickFile`) accepting a companion file, or a character export/backup to choose companions from.
    Files only for now (not straight from another character in the account). Every companion goes through the same cleaning
    as a save: move the companion part of `sanitizeChar` into `sanitizeComp(c)` and use it for both. New ids on import; the
    dialog notes that formulas (cl, lvl…) now use this character's numbers. Respect `IMPORT_MAX`.
  - **Tests:** `check.js` (reorder, groups, fold, filter, copy, export→import round trip, gear option, old saves still load),
    `fuzz-check.js` (hostile companion files and group names), engine-check if any numbers change.

- **Level up: feat and class feature rows (2026-11-12, owner: "just a line to type" felt weak).** The "Feats & talents" step
  (`step4` in `levelUpFlow`) now has rows instead of the two text boxes:
  - **Feats:** name, Feat / Bonus feat (no feat slot; saved as kind `bonus`), notes (saved as the pick's notes). A line says
    how many feat slots this level gives and how many are filled; it never blocks. No feat list or suggestions (owner's
    call: the wiki has only the Spheres feats, see "Feats from the wiki" below).
  - **Class features:** "New feature" or "Choice under X" (`haveFeatures()`: the features the character has, or the planning
    copy has, plus new ones typed in rows above), name, notes. A choice goes into that feature's `subs` with its level and
    notes, and creates the feature if needed. Typing "Feature: Choice" in a new feature's name still files a choice
    (`luUnder`). The class's Build-tab notes (`features`) show folded above the rows for reference.
  - **Notes** on each row are a text box (2026-11-12, owner: one line at a time was too little): Enter starts a new line, blank
    lines make paragraphs, and the box grows with the text up to about 12 lines, then scrolls.
  - **"+ Effect"** on any row: target (the Modifiers tab's list), value (number or formula), bonus type. Saved as an
    Always-on modifier named after the row (`luAddMods`), so the review's numbers include it and the row's "N modifiers
    named after it" link works. Situational and toggled bonuses are still made on the Modifiers tab. The level's history
    line absorbs these modifiers like the level's picks (no separate "added modifier" lines).
  - **Level plan:** entries keep the rows as `fr` (feats) and `xr` (features), cleaned in `sanitizeChar` (`luRowsClean`);
    `feats`/`features` text is still written too. Entries from before have only the text, and `luRowsOf` turns it into rows.
    Planned effects count in the plan page's preview and in later planned levels (`planApply`), and mass level-up adds them.
  - ~~Pinned: each class remembering its features by class level~~: done from the wiki, see the next item.

- **Class features from the wiki (2026-11-12).** `tools/build-classes.py <bundle>` writes `public/classes/<slug>.json` for every
  Spheres class in the class list (117 of 132; Cyborg and the racial classes have no class features section, Qahngol no
  page) plus `index.json`: about 2.5 MB, 760 KB gzipped, one file loads only when that class levels up. Layout:
  `{n, p: wiki page, f: [[feature, text, [[choice, text, group]...]]...], lv: {"2": [[table entry, feature index or -1,
  choice index?]...]}}`. The page is found like `verify-classes.py`; features are the level-2 headings under "Class
  Features"/"Class Abilities" (level 3 when there are none), choices are the level-4 headings under a feature, levels come
  from the table's Special column matched by name (93% of entries match; the script prints the rest as "check:" lines,
  mostly abilities that are part of another feature's text). Hosting: `/classes/**` has the same headers as `/talents/**`
  (CORS for downloaded copies, 1-hour cache). It is a separate folder because `build-talents.py` clears `talents/`.
  - **Which file:** a class's `wiki` field: '' = by its name (`clsWiki`; parenthesised words are ignored, so an archetype
    renamed "Striker (Brawler)" finds Striker), '-' = none, or a file name. Classes added from the class list get it set;
    the Build tab has a "Class features from the wiki" selector under each class.
  - **Level up** (`step4` loads the file first, `cwPrefill`): the table entries at the new class level become rows. A new
    feature: a "New feature" row. A feature with a list (Striker Art, Actor Training, knacks…): the feature row if you don't
    have it, plus a "Choice under" row whose name box suggests the list (a `datalist`). A table entry that names one choice:
    that choice. A feature you already have: listed as "you have it: it improves", no row. Bonus feat: an empty Bonus feat
    row. Bonus talent: listed only (the sheet counts talents). Every feature and choice row shows its wiki text folded
    (`cwFind`, `mdLite`). The line above the rows says what the table gives, with a wiki link. Rows filled in and left
    unchanged (`auto`) are taken out again if you go Back and pick another class. A blank choice row is skipped, not an error.
    A plan entry opened again keeps its own rows (`W.cwSkip`). No file, or offline: a note, and rows are typed as before.
  - **Feats & features tab** (owner asked, 2026-11-12: "only gives the names, no notes"): a class feature pick shows its wiki
    text in the same box as a talent's (`cwBox`: name, "<Class> class feature", how many choices its list has, Wiki ↗, Show
    all). The file is the class of the level it was taken at (`cwClassesFor`), else every class you have; it loads when the
    row opens (`data-cwneed`, picked up by `wkScan`). A choice under a feature shows its wiki text when it has no notes of
    yours ("· wiki text" in its summary), and folded under your notes when it has. Homebrew names: no box.
  - **Archetypes (2026-11-12, owner: Spheres-class archetypes, plus the basic Paizo sphere conversions).** `build-classes.py`
    also reads the archetypes: 414, about 380 for Spheres classes and 33 "Sphere X" conversions of 29 other
    classes (those get a file of their own with no base features, `"pz":1`; the sheet's `CW_PZ` list names them and
    `talents-check.js` keeps it in step). **Where the list comes from (fixed 2026-11-12, owner: Bravo showed 1 of its 9):** each
    class page's own "# Archetypes" section (54 class pages have one), each entry found by its page wherever the bundle keeps
    it: many are in the 14- "other" files, a few (Famine Spirit) in the class files; "-Name" entries are sub-entries, kept;
    "Old …" entries are skipped. Then archetype pages with "(X Archetype)" in the title, then (classes without a list) untitled
    06- pages whose "This replaces …" lines name that class's features. Checked against the live wiki the same day (all 117
    class pages): its lists match the bundle's, except Commander's Administrator, which the October bundle lacks; it is saved in
    `tools/wiki-extra/administrator.md` (the live page in the bundle's format), which the build reads after the bundle. Not
    read as archetypes: Genius (Thaumaturge) and Wunderkind (Fey Adept), which the wiki presents as whole classes; both are in the class list (Genius added 2026-11-12, see below). Its features: the page's headings, or its "**Name (Ex):**" paragraphs on pages without headings; level =
    the first "at Nth level" in the text (else 1). "This ability replaces X, Y and the Z gained at 5th level" → `[[feature,
    level or 0, "r"]]`; "modifies/alters/changes" → `"m"` (the base feature stays). 80% of the features that say they replace
    something are matched to a base feature; the full sentence is kept for the rest.
    - **Choosing:** `k.arch` (names, up to 6) via a folded "Archetypes" list under each class on the Build tab: each with a wiki
      link and "Replaces …; changes …", and a warning when two ticked archetypes replace the same feature.
    - **Level up** (`cwPrefill`): a base feature an archetype replaces at that level is left out ("replaced by X: its
      feature"); a changed one stays with "changed by …"; the archetypes' own features at that class level become rows with
      their wiki text. A Paizo class with no conversion ticked gets a note saying which conversions the wiki has.
    - **Feats & features tab** (`cwBox`): archetype features show their text ("<Archetype> (<Class> archetype)"), and a base
      feature your archetype replaces or changes says so.
    - **Combining archetypes (2026-11-12, owner's rule):** two archetypes of one class can only be taken together if they
      replace or alter different base features. `cwArchClash`: they clash when both touch (replace or change) the same
      feature at overlapping levels (a whole feature overlaps any level; "the striker art at 2nd" and "… at 5th" don't). On the
      Build tab an archetype that clashes with a ticked one can't be ticked ("Can't combine with X: both change Y"); an older
      save with two clashing ones ticked shows a warning to untick one. Only the features matched by name are checked.
  - **Mass level-up** (2026-11-12): fills in each new level's class features from the wiki file (loaded before the review,
    `W.cwMass`), with the ticked archetypes, using `cwPrefill` per level (levels taken from the plan keep the plan's picks):
    plain features become picks, a choice the table names goes under its feature, open choices and bonus feats are added to
    "To choose afterwards" ("2 Striker Art choices"). The review lists the features with their class levels; the history keeps
    one "Reached levels …" line.
  - **Altered features are swapped (2026-11-12, owner's call):** a base feature an archetype alters ("This alters cunning
    celerity") is replaced by the archetype's version at that level, in level up, mass level-up and retraining, like a
    replaced one; if it has a choice list (Striker Art) its choice row stays. When one archetype feature alters two base
    features, the second says "now part of …". On the Feats & features tab an archetype feature lists what it alters or
    replaces, each with the base feature's text folded (the archetype's text often only says what changes).
    `cwPrefill` is now a top-level function (level up, mass level-up and the retrain preview share it).
  - **Archetype feature levels:** a feature whose text has no "at Nth level" takes the first level at which the base feature
    it replaces or alters appears in the class table (Dreadnought's Inexorable: 13, with Capricious), else 1.
  - **"Replaces" lines without a full stop** (fixed 2026-11-12, owner noticed Dreadnought + Allusionist could be combined):
    a line end ends the sentence too, and a feature's sentences are kept one per line so "This modifies X" and a following
    "This ability replaces Y" stay separate. 18 archetypes gained matches.
  - **Retraining an archetype (2026-11-12, owner):** ticking or unticking an archetype on a class that has levels opens
    "Retrain archetype" (`archSwapPlan`, `archSwapFlow`) instead of changing it at once: the class's features under the old
    and new archetypes, level by level (`cwPrefill` per class level), compared with the picks you have. Lists, each with a
    checkbox: features to remove (with where their choices go: to the archetype's version that alters or replaces them, or,
    unticking, back to the base feature), features to add at the character level they come, modifiers named after a removed
    feature, and the new archetype's "replaces" lines that couldn't be matched (check by hand). "Swap features" applies the
    ticked ones; "Only change the archetype" leaves the features. One "Retrained" history line (`HIST_T.retrain`), no
    separate added/removed lines. Resources, toggles and notes made by hand aren't touched (the dialog says so).
  - **Archetypes that change the class's numbers (2026-11-12, owner: saves, class skills, BAB, hit die, skill ranks).**
    `build-classes.py` (`arch_stats`) reads an archetype's features named after the stat ("Saving Throws", "Base Attack
    Bonus", "Hit Die(s)", "Skill Ranks per Level", "Class Skills", "Trade Tradition") and inline "**Class Skills:**"-style
    lines (only for a stat the page's own features don't set: Darkshaper's own list wins over a variant's), into `a[3]`:
    `g` good saves ("good Fortitude and Will saves", "all good saving throws", "save progressions equal to an armorist"),
    `bab` ("equal to their class level" = full, ½, ¾, or "equal to a commander of his class level" from the class list), `hd`,
    `sk` (also "gains 4 + Int modifier skills per level" in another feature), `ca`/`cr` class skills added/removed (gains/adds vs
    loses/removes/does not gain/instead of; skill names → ids as in verify-classes.py), `cs` a whole list, `trade` (a trade
    tradition replaces the class skills), `chk` stat lines not understood. About 90 archetypes have some (class skills 34,
    trade 18, hit die 11, BAB 11, saves 8, ranks 7).
    - **On the sheet:** ticking or unticking an archetype whose numbers differ opens the preview even on a class with no
      levels ("Archetype", button "Apply"); with levels it is a "Class changes" section of the retrain preview. Applying sets
      the class's own fields (Build tab), so every number follows; the values from before are kept in `k.archBase` (cleaned in
      `sanitizeChar`) and put back when no archetype is left (`archBaseOf`, `archEff`, `archStatLines`). Rolled hit points
      stay as rolled when the die changes (the preview says so). `trade`: the preview points to the Traditions tab.
    - Stat-named archetype features whose value was read (`cwStatFeat`) are not feature rows and not "check by hand" lines.
    - **Clashes:** two archetypes that both set saves, BAB, hit die, skill ranks, a whole class-skill list or a trade tradition
      can't be combined (`cwArchClash`); adding or removing different class skills combines.
  - **Genius added to the class list (2026-11-12, owner).** A Thaumaturge archetype the wiki presents as its own class (page
    `genius`): d8, ¾ BAB, good Will, 8 + Int ranks, `skill: 'trained'` (its "Any Talents" + "Utility Talents" columns are
    exactly the trained split: any ⌊n/4⌋, [utility] ⌈n/2⌉), class skills from its trade tradition (the list holds the trade base
    set: Artistry, Craft, Lore, Perception, Perform, Profession), and a class note that it counts as a Thaumaturge for feats and
    options. `build-classes.py` gives it a class file (8 features); `verify-classes.py` has its two expected differences in
    `KNOWN`/`KNOWN2` (the cumulative "Any Talents" column, and "Class Skills: See Trade Tradition") and passes for all 133.
  - **Class presets (2026-11-13, owner).** Class-list entries can carry `scl` (spheres the class uses its class level as caster
    level for: Elementalist Destruction, Eliciter Mind, Mountebank Illusion, Necros Death, Shifter Alteration), `bs` (spheres
    it gets free at 1st level as a base sphere: also Commander Warleader, Conduit Spellhacking, Crimson Dancer Blood, Dragoon
    Berserker, Fey Adept / Wunderkind Illusion, Reaper Duelist, Sentinel / Warden Guardian, Technician Trap, Theorist Study)
    and `rs` (Necros must take Death as its 1st-level talent). `libClass` copies them to the class; classes made before have
    `null` and use the class list's by name (`clsPre`); '' = none. Build tab: three fields under each class.
    - **Caster level:** `presetMods` adds an always-on `cl.sphere.<slug>` modifier: the class level minus the class's usual
      share (`clFor`), so it stacks with other classes' caster levels (Elementalist 4 / Incanter 2: CL 5, Destruction 6). A
      raw caster level of 0 counts as 1 (`clEff`); the class level stacks on the 0, not the 1 (Wraith 1: path sphere CL 1).
      `shapeCL` no longer adds Shifter levels itself (the preset does).
    - **Level up:** at a class's 1st level the free spheres become talent rows saved as "Base sphere (free, from a class
      feature)" (`basefree`), the required one as a normal base sphere; the dialog says so ("From Elementalist at 1st level:
      …"). A sphere you already have isn't added (the note says the class may give a talent from it instead). Mass level-up
      does the same for a class's first level.
  - **Paths (2026-11-13, owner): Hedgewitch (2 of 21 paths) and Wraith (1 of 15 haunt paths).** `build-classes.py`
    (`class_paths`) reads "## List of (Haunt) Paths": each `###` path's text, class skills ("Class Skills:" / "Path Skill:"),
    path sphere options ("Path Sphere: Nature or Weather"), bonus spheres from "Path Benefit: … gains the Light sphere as a
    bonus magic talent", and its secret and grand secret lists; plus the feature they're chosen under and how many ("chooses
    two paths"). Stored as `paths: {f, n, p}` in the class file.
    - **Choosing:** at the path feature's level, level up has one "Choice under" row per path (the paths as suggestions, their
      text shown); the chosen ones apply when the level is built (`applyPaths` in `build()`), filed as choices under the
      feature. Once chosen, later levels only mention them. The Build tab has a picker (up to n; a sphere choice where a path
      offers two) to change them later.
    - **Effects (`applyPaths`, `pathEff`):** the path's class skills are added; Wraith's path sphere becomes a preset
      (`scl` + `bs`: class level as its caster level, free base sphere); Hedgewitch path spheres (Astrology: Light) are free
      base spheres added at the class's first level. `k.pathAdd` remembers what was added (class skills, the preset fields'
      values before, pick ids) so changing paths takes it back. `k.paths`, `k.pathSph` (Anima: Weather) are cleaned in
      `sanitizeChar`.
    - **Secrets:** `cwOpts` is a feature's choice list (the wiki's, plus the paths under the path feature, plus the chosen
      paths' secrets / grand secrets under "Secret" / "Grand Secrets"); level up's suggestions, a row's wiki text and the
      Feats tab's choice text all use it.
    - Not automatic: path benefits and powers other than spheres and class skills (their text is shown); Wraith's path
      possession options.
  - **Card deck tab (2026-11-13, owner: "Card Casting is complicated as heck").** Owner's call: no combat automation, a rules
    explanation plus draw / shuffle / reset tools that work for any variant (also Wildcard, Cartomancer, homebrew decks).
    Optional tab under Play (`deck`, `rDeck`), on automatically with a "Card Casting" general drawback on an active casting
    tradition (`cardCaster`) or any cards in the deck. The hand is NOT hidden in share links or parties (owner: honor system).
    - **Data** `ch.deck` (cleaned by `deckClean`): `cards [{id, name, cost, color, notes, n copies, mana, act}]`, `piles {deck,
      hand, table, discard, stun, wounds, death, <custom>: ["cardid.k"]}`, `custom [{id, name}]`, `opt` (Cooldown, Mana Pool,
      Mana Graveyard, the 10 modifications, Bleeding Hand 0-2, Colored Mana 0/3/5, Loaded Hand count), `draw`. `deckSync`
      keeps every copy in exactly one pile (new copies join the bottom of the deck).
    - **Tools:** Draw N (the box defaults to the starting hand, 1 + casting modifier, minimum 2; Tight Hand stops at its limit;
      with Mana Pool a drawn Mana Point card goes to the table), Draw 1, Shuffle, Reset (everything back, shuffled; mulligan =
      Reset and draw one fewer), per card Play (hand → table), Done (table → discard with Cooldown, else shuffled into the
      deck) and Move to… any pile or the top of the deck, "shuffle this pile into the deck", extra named piles. Shuffles use
      `crypto.getRandomValues`.
    - **Card list:** typed or "From an action…" (its evaluated cost and text). Warnings, never blocks (`deckWarn`): fewer than
      20 cards, copy spread over the casting modifier, Singleton, Colored Mana colors and shares, Mana Point cards without
      Mana Pool, options missing their prerequisite, Stagnant Pool + Mana Graveyard, Tight Hand over the limit.
    - **Rules panel:** the options and modifications as checkboxes; a short summary of the base rules and each one taken
      (`DECK_SUM`), the Lifebound value, and the full wiki text (from `talents/drawbacks.json`). `deckWeight` (1, +1 each,
      Bleeding Hand twice = 2, five colors = 2) is written to the drawback's `weight` (`deckWeightSync`), so boons follow.
    - Not automatic (by design): spending spell points, checking mana before casting, moving cards on damage. The rules
      panel says what applies; Damage and Heal give a reminder (below).
  - **Companions that don't count, housed souls, intelligent undead (2026-11-14, owner).** Spotted with Soul Weaver Shepherd of
    the Lost, whose housed soul couldn't be added without using up undead Hit Dice. Owner's calls: a general option plus a
    housed soul preset; both still count as active companions under the house rule; any templated undead can have an Int.
    - **"Doesn't count against the … Hit Dice cap"** (`c.free`, `c.freeWhy`) on undead, cohorts and tamed animals
      (`CAP_KINDS`, `compFree`): left out of `reanPool`, `leadPool` and the tamed total; the cap lines add "(+N companions,
      X HD, that don't count)" and the card says why. Covers the wiki's other exceptions by hand: Wraith possessed bodies,
      Stitcher yellow musk zombie, Leadership hirelings, Battlemind mind-linked cohorts, Dreadlord undead.
    - **Housed soul** (`c.rean.housed`; offered when `housedSrc` finds the Shepherd of the Lost archetype, using soul weaver
      level, or a "Guide of the Dead" pick, using incanter level): never counts, permanent (ticking it sets the duration; no
      spell points), racial Hit Dice = that level whatever the corpse, Int 6 + ½ level, its rules listed (commands,
      language, possession weakness, of pure body; Shepherd: your positive energy heals it). Warnings: under 3rd level, a
      template (variant) before 8th or more than one after, more than one housed soul up.
    - **Intelligence for templated undead** (`c.rean.int`, a number or formula; blank = mindless, `reanInt`): the template
      keeps the score instead of "—", says "Not mindless", and feats become 1 template feat + 1 + 1 per 2 Hit Dice past the
      first. Undead with Template None already set their own scores.
  - **Deck feats and manipulations (2026-11-14, owner: "All three parts, skip the Ante feats").**
    - **Data:** `build-classes.py` `deck_data` reads the wiki's "Card and Deck Feats" page into `classes/_cards.json`
      (`{feats: [[name, text, prerequisites]], man: [[name, text, requires]]}`): every feat under "Deck Feats" (49, with
      the ones that count as deck feats, such as Spell Kicker) and the 22 deck manipulations (Addendum and Source lines join
      the one above). Ante and Saga feats are left out. Loaded with `cwGet('_cards')`; `talents-check.js` skips it in the
      orphan check, and the `check.js` file route allows the underscore.
    - **Rules panel** (`deckFeatsCard`): the deck feats you have (Feat or Bonus feat rows matched by `wkNorm` name, with
      copies) with their text and what their prerequisites name that you lack (`deckNeed`: Card Casting and its options,
      Bleeding Hand twice, deck feats, manipulations, "X sphere" talents, the Charged Spells drawback; text with "or" skips the
      Card Casting, sphere and Charged Spells checks); the manipulations picked (`ch.deck.man [{n, c 1-10}]`) with their
      text, requirements and a Times box, "N of M" (one per deck feat, plus one per Card Shark; over is warned, never
      blocked), an "Add a manipulation…" list; and all deck feats to browse. The old `opt.handPlus` count moves into Loaded
      Hand when a sheet is cleaned.
    - **Automated:** Loaded Hand (+2 to the starting draw each, +1 to Tight Hand's limit each), Mulligan (the rules line
      says the first redraw draws the same number), Extra Deck and Sideboard piles (`extra`, `side`, shown when taken or not
      empty), a Fresh Hand button (hand shuffled in, draw the starting hand), Read the Cards (Peek at the top: a toast only,
      nothing saved; Top card to the bottom). The rest stay text.
    - **Damage / Heal reminders** (`deckHpNote`, in `hpDo`, with the deck tab's conditions): Lifebound "N damage = k ×
      value: move k cards (Wounds→Death first…)" on the damage past temp hp, and "move k cards back" on the hp actually
      healed; Exposed Grip "if an attack hit you, discard a card"; Strikable Assets "reveal a card at random". Failed-save
      triggers stay in the rules panel.
  - **More of what archetypes replace is matched (2026-11-14, owner).** Of 2,246 replaced names, 758 didn't match; now 227.
    `build-classes.py`: feature names match without a leading "The" (`fnn`: The Pressing Void); `rep_parts` drops a leftover
    verb ("… and alters tailored advice") and parts that are only a level or sentence words ("every 2 levels thereafter",
    "is instantaneous"); proficiency / class skill / saves / BAB / hit die / ranks lines (`STATW`) aren't counted (the class
    numbers handle them). Two new kinds, stored on each archetype feature: `x[5]` one choice from a feature's list
    (`[feature, choice, r/m]`: Soul Weaver Banshee replaces Bound Nexus's Aid the Dead) and `x[7]` a part named inside a
    feature's text (`[feature, words, r/m]`: Strong Style Grappler replaces "critical knuckle" in Tension Techniques); `x[6]`
    is what still didn't match. Bug fixed: a page a class's own list claims can't be handed to another class by the name
    vote (`claimed`), and generic names (bonus feat, casting, proficiencies… `GENERIC`) don't vote (Genius had picked up
    Martial Thaumaturge and Precog; 13 such duplicates gone).
    - **Sheet:** a choice an archetype replaces drops out of that feature's suggestions (`cwOpts`); a part change is shown,
      never swapped: the Build tab summary ("critical knuckle (part of Tension Techniques)"), level up ("part changed by …"),
      the Feats tab box, and the retrain preview; "check by hand" lists only `x[6]`. Clashes: the same choice or the same
      part replaced or changed by two archetypes (`cwArchClash`).
  - **Paths as class features (2026-11-14, owner: "each path its own class feature, with the benefits under it").**
    `class_paths` reads each path's parts (bold-lead "Path Benefit", "Path Power", "Path Mastery", Wraith's "Path Sphere",
    "Path Possession", "Path Skill", "Improved / Greater Path Possession", Lamentation's own) with the level of the class
    table entry naming them (Wraith 1/2/4/8/14; Hedgewitch mastery 20), as `parts [[label, text, level]]`. `applyPaths` makes
    each chosen path a class feature at the class's first level with its parts up to the class's level as choices under it
    (`pathAdd.fk` remembers them; changing paths swaps them); level up and mass level-up add the later parts under the path
    (`cwPrefill`); table entries for path parts ("path benefit", "path secrets") are a note, not their own rows; the rows
    that pick paths are no longer filed under Paths / Haunt Path. Wiki text for path features and parts (`cwPathText`) in
    the dialog and on the Feats tab.
  - **Archetype clash rule:** two open questions, moved to "Open items" at the top of this section (2026-11-19).
  - **Not yet:** archetypes of Paizo classes other than the sphere conversions (owner's call: not wanted for now).

- **Any talent can be taken more than once (2026-11-10, owner's call: "just to simplify").** Talents from a tradition
  (casting, martial, trade) now have "Times taken" too, on the Talents tab and the Traditions tab (its row shows ×N);
  `sanitizeChar` cleans their `n` like level picks'. The wiki preview no longer suggests a talent can't be repeated.
- **Mass level-up (2026-11-10).** Level up → "Levels to gain" (1-20, from any level: past 20th is fine). More than 1 opens a
  quick form (`stepMass`): the favored class bonus for all of them and each 4th-level ability increase; hit points follow
  the table's method (rolled tables: the sheet rolls each level, shown on the review with "Reroll hit points").
  Feats, talents and skill ranks are left to place afterwards: the review and the toast say how many ("To choose
  afterwards"). Each level is its own entry (picks empty); the history gets one "Reached levels X–Y at once" line.
  Planned levels (below) fill these levels in.
- **Level plan (2026-11-10).** Advanced → Level plan (`rPlan`, tab `plan`). `ch.plan` = the next levels in order; each entry
  `{cls, newClass?, fcb, inc, hp (rolled tables only), ranks, feats, talents, features (the dialog's text, to fill it again),
  picks (the finished picks)}`; a class planned as new gets its id at planning time, so later entries and the real level
  share it. **Planning** runs `levelUpFlow({plan:true})` on a future copy (`planBase`: the character plus the earlier planned
  levels); while it's open `ch`/`D` are that copy and `UI.planning` pauses saving, history, cloud sync and drawing (`save`,
  `histNow`, `cloudSoon`, `cloudPush`, `syncOpen`, `paint`); `planLevelFlow` puts the real character back whatever happens.
  Its review says "Save to plan". The page lists each planned level with its choices and a preview (HP, BAB, saves, CL,
  talents; changes in gold), Edit / Remove, "Plan level N", "Clear the plan".
  **Levelling up** with a plan: the dialog opens with "Your plan for level N" (`step0`): Apply as planned (hit points, then the
  review with "You're getting"), Step through (the usual steps, filled in), or Ignore the plan (kept for later). Taking a
  different class than planned asks: keep the plan for later levels, or drop it. A level taken from the plan removes it from
  the plan. Mass level-up uses the planned levels in order while their class matches ("Using your level plan for …").
- **Tests:** the talent-description sections of `check.js` serve the wiki files locally (`page.route(SITE…)`), so no check
  depends on reaching the live site.

- **House rule: Companion limits (2026-11-10, from the owner's "Variant Rule: Companion Limits" document).**
  - **Switches** (House rules → Companions): `rules.compLimit` and `rules.packBonus`; both go out with "Export table rules".
  - **Limits** (`compLimits`): active companions 2 + 1 per 3 character levels; of those, ones that gain talents 1 + 1 per 4;
    packs 1, 2 from 10th level. Matches the document's table at every listed level. "Active" is the existing Present button
    (it reads Active / Not active under the rule). Host creatures and a possessed creature don't count. A ridden mount
    counts only if it gains talents (owner's call). **Warns, never blocks** (owner's call): the counts go red, and making a
    companion or pack active over a limit says so (`compLimitWarn`).
  - **Gains talents** (`c.talents`: auto / yes / no; `compTalented`): auto = yes for Conjuration companions and cohorts, no
    for everything else, including animal companions and familiars (owner's call). Followers: made as "Other" (no
    talents); the Leadership sphere treats them as 1st-level commoners who don't go into danger.
  - **Packs** (`c.pack`: 'p1', 'p2'…; only companions that don't gain talents): count as one, switch Active together, and
    warn if more than 4, a member gains talents, or members aren't identical (`compSig`: everything that makes the numbers,
    not name, damage, notes). On the Sheet a pack is one block (`packBlock`): each member's hit points and Damage/Heal, the
    shared defenses, each attack once "× N", the one-roll rule, and with `packBonus` the +2 figures.
- **Mounts (2026-11-10).** "Use as mount" on a companion card sets `ch.mount = {id, on, frenzy}` (one at a time; removing
  the companion clears it). The Sheet shows a Mount card (`mountCard`): Mounted / Not mounted (mounting makes it present),
  its numbers, "you move at its speed", the Ride check DCs and mounted-combat rules, and the Ride talents you have. Ride
  ranks come from `rideRanksOf` (bought + sphere ranks, as the Skills tab counts them). Talents with numbers:
  **Armored Mount** (while mounted: +½ Ride ranks, min 1, competence to its AC and CMD; its temporary hp pool as a note) and
  **Frenzy Rider** (a switch while mounted: you −N on attacks, which carries into CMB; the mount +N on natural attacks;
  N = 1 + 1 per 4 Ride ranks). Dismounting turns Frenzy Rider off.

- **Class talent check against the wiki (2026-11-09, owner noticed Conscript).** `tools/verify-classes.py <bundle folder>`
  compares every Spheres class in the class list with its wiki table, levels 1-20: talent columns plus the levels whose
  Special column says "Bonus talent". 125 of 132 match; the 7 others are listed in its `KNOWN` (text-only grants, the
  Warleader track, a variant race) and it exits 1 only for a new, unexplained difference. Run it after a wiki update.
  - **2026-11-11:** the tool now also checks hit die, BAB, the three saves (every level row of the class table), skill ranks
    per level and class skills for every Spheres class (expected wiki quirks in `KNOWN2`). It currently reports data errors
    in the class list that are still to be fixed (e.g. Black Templar saves, Agent / Professional Perform, Advisor class
    skills, prestige flags, missing skill ranks), so it exits 1 until they are.
  - **Class list fixed from the verifier (2026-11-11):** Black Templar, Realmwalker, Speaker Of The Word, Trueshaper (prestige saves, good Fort and Will),
    Polycosmic Theurge (prestige, good Will), Waking Sleeper (prestige, good Ref and Will), Fluid Soul (normal saves, 4 ranks). Skill ranks filled in for
    the eight classes that had none (Agent Of Accrual, Chosen Of The Bloody Crown, Fleshwarper, Master Of Vagueries, Sanguine Sorcerer, Trinity Angel,
    Trinity Knight, Truenamer). Savant gets the Knowledge skills (all except arcana). Characters made from the old entries keep their old class settings
    (edit the class on the Build tab). The verifier now reports 0 unexplained.
  - **Fixed in the class list:** Conscript (+1 at every odd level, like Incanter), Raveler (+1 at every even level),
    Professional (+1 at 1st, 5th, 9th, 13th, 17th), Advisor and Scholar (2 bonus talents at 1st: Leader's Communication
    sphere + (assist) talent, Problem Solver's Alchemy and Scout spheres). Cyborg's note says to add its 3rd-level Tinker talent.
  - **New "More talents from class features" choices:** `even` (every even level) and `f4` (1st and every 4 levels after),
    next to `odd` and `m5`.
  - Characters already made from these classes keep their old class settings: set "More talents from class features" (or
    Bonus talents) on the Build tab.

- **Feature batch 3 (2026-11-09): trade traditions and multiclassing; the script policy.**
  - **Trade traditions across classes** (Trade Traditions page, "Multiclassing Trade Talent" and "Increasing Trade Rank"):
    `tradeMulti` finds your first class (the class of level 1) and each later class. Each later class adds one (trade)
    talent from the Vocation sphere to the talent count ("Trade talents for new classes"). The suggested trade rank is adroit
    when the first class has 5 + Int skill ranks or more, or a later class has more skill ranks per level than the first;
    if the chosen rank differs, the trade card says why and offers "Set it to …". Only while the tradition replaces class
    skills. Characters that raised "Bonus talents" by hand for this should lower it again.
  - **Script policy** (`tools/csp.js`): a Content-Security-Policy listing the sheet's two inline scripts by hash, Firebase
    (gstatic), Google sign-in (apis.google.com, accounts.google.com, the firebaseapp.com helper), the database and token
    hosts, Google Fonts and account pictures. The hashes change with every edit, so the policy isn't in `firebase.json`: the
    deploy job adds it (`node tools/csp.js --write firebase.json`) just before deploying. Cloud Shell deploys don't get it
    (harmless). **Report-only for now:** browsers block nothing and list what they would have blocked in the console (F12).
    Use the site for a while, sign-in included; if no "Content-Security-Policy" messages show up, set `MODE='enforce'` in
    `tools/csp.js`. `tests/csp-check.js` serves the page with the policy *enforced* and checks the sheet's scripts and
    Firebase run, every tab and print work with nothing blocked, and an injected script is blocked (sign-in itself can't be
    tested offline). The share-link box's `onclick="this.select()"` became a listener (`data-selall`), since a script
    policy blocks onclick attributes; don't add new `on…=` attributes.
  - **Fixed:** the talent breakdown listed every class, even with +0 talents (a missing `{}` from batch "class data").
  - **Test without a reload:** the dashboard "remembered" check used to reload the page, and failed about 1 run in 5:
    headless Chromium doesn't reliably keep a file:// page's localStorage across a reload (the storage came back empty,
    the test's own setup marker included). It now checks the saved value, edits it, and reopens the dashboard instead.
    The real https site keeps storage normally. Avoid reloads in `check.js` when a check depends on localStorage.

- **Feature batch 2 (2026-11-09): copies, unsent changes, the party dashboard.**
  - **Save a copy to my characters** (read-only viewer, share links and party sheets; `roCopy`): a new character with a new id,
    " (copy)" after the name, no share link, parties or history; the original isn't touched. Works signed out too.
  - **Not yet in your account:** `homeList` keeps each copy's save time (`locAt`, `cloudAt`); `charUnsent` marks a character
    whose device copy is newer ("Saving…" while a save for it is on its way). "Send now" (`uploadChar`) sends the open
    character's latest state and records it as in step (`CL.sent`, `setSynced`). A failed save shows Retry next to the status
    line (`cloudRetry`, shown by `setStat` when the status is bad). The Characters screen redraws after each save.
  - **Party dashboard:** sort by name, most hurt (lowest HP share), initiative or recently updated (`memberSort`); a compact
    view (name, HP bar, AC, Init, Perception, conditions); both kept per browser (`spheres-party-view`). A card with no update
    for 10 minutes (`STALE_MS`) is dimmed and tagged "not live"; the dashboard redraws once a minute so times stay right.

- **Feature batch 1 (2026-11-09): undo, redo, importing.**
  - **Redo:** `redoH` holds undone steps (whole-character JSON, like `hist`); `histStep` moves one between the two stacks, always
    keeping the current share link and party list. A new edit (`remember`) clears redo; every `hist=[]` also clears `redoH`.
    Undo shows its step count; a Redo button appears while there is something to redo. Keys: Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y
    (not while typing in a field, where the browser's own undo works).
  - **Comparing copies:** `copyCompare([[label, character], …])` draws name, saved, level and class, hit points and the last log
    entry side by side, differences in bold. Used by "Two saves found", "Changed in two places" and "Already in your characters".
  - **Importing:** `parseImport(text, isChar)` takes a .json export, a backup, or (characters only) a sheet saved as a file
    (.html: reads its `savedState`), and says what's wrong otherwise (where JSON breaks, by line; a file from something else;
    an empty saved sheet). `importChar` reports what loading repaired (`importRepairs`: rows left out, parts reset) and, when
    the id is already in the list, shows both and asks: Replace (keeps the list copy's share link and parties) or Keep both
    (a copy named "… (imported)"); Replace is suggested when the file's is newer, with a warning when it's older.
  - **Drag and drop:** dropping a file anywhere imports it (`body.dropping` shows the drop area); with an import box open, the
    file fills the box instead. Nothing happens in the read-only viewer.

- **Review fixes, 2026-11-09.** From a code review; each has a check under "Review fixes" or "Damaged saves" in `check.js`.
  - DR "bypassed by" and source text are escaped on the Sheet tab and in print; they reach other people through share links and parties.
  - The 4-second history timer works on the character that was edited and does nothing while a shared or party sheet is open, and
    `openChar`/`roOpen` flush it first. Before, opening a share link just after an edit saved the other player's character as yours.
  - Cloud pushes asked for while one is running wait in `pushQ`, one per character, so switching characters mid-save still sends the edited one.
  - Closing "Two saves found" without choosing keeps the newer copy (it used to take the file's and overwrite the browser's).
  - `sanitizeChar` cleans level rows (`picks`, `ranks`), DR row fields, top-level fields of the wrong kind and invalid ids. Data from
    outside (boot, import, backup restore, share and party views, opening a character) goes through `safeChar`, which returns null
    instead of throwing, so the sheet says the character is damaged instead of showing a blank page. Restore compares ids with
    `Object.create(null)`, so ids like `toString` aren't skipped. A failing import or other promise action now shows a message.
  - **Class data (checked against the wiki class tables):** Braggart and Etherslinger aren't spherecasters; Thaumaturge ½
    talent per level, Magemage 1; Troubadour ½ (combat) plus magic talents at 5th and every 4 levels; Incanter +1 at odd levels;
    Mageknight 1 bonus talent; Hive ½ rounded up (`'0.5up'`); Cyborg prestige saves. New class setting `talx` ("More talents from
    class features": `odd`, `m5`, see `TALX`/`talxFor`); class-list entries can carry `bt` (bonus talents), `tx` (`talx`) and
    `nt` (a note). Characters made from the old entries keep their old class settings: edit the class on the Build tab.
  - **Build script:** "Talents Types" headings aren't talent sections (removed the fake Death talent "Dominion"; 4217 talents).
  - **Cloud and parties:** deleting a character also deletes its share link and its party summary and sheet (`unlinkChar`,
    and anything still waiting to be sent for it). A character already in a party can open a newer invite link again (the
    rules accept the party's current code on update). Deleting a party sets `closing` first; members and sheets can't be
    written while it closes or after it's gone (`partyOpen()` in the rules), and a failed delete clears `closing` again.
    Only the party's creator can delete it (any GM once the creator has left, or for a party with no owner); others see
    "Only the GM who made it can delete it". Party documents take only known fields (`partyKeys`), codes must be text.
    Member summaries: every field type-checked and size-limited (`memberOk`), and the sheet cuts its strings to fit
    (`partySummary`). A failed join fixes the character that joined, even after switching. "Couldn't load your parties"
    clears on the next good load; opening a party twice quickly keeps one live listener (`partyReq`).
  - **Changed in two places:** `spheres-sheet-sync` (localStorage) remembers, per account and character, the save time this
    device and the account last agreed on. If both changed since, the sheet asks: this device's / keep both (this
    device's copy becomes "… (this device)") / the account's. Closing the question keeps both. `sanitizeChar` now keeps
    `savedAt` (it used to drop it, so after a reload any account copy looked newer and replaced unsent edits).
  - **Smaller:** Undo appears only on the message an edit made (`toast(t,true)`), not on "Signed in" or errors. Imports
    over 32 MB are refused (`IMPORT_MAX`); the log is capped at 200 and history at 20,000 on load. A saved file that
    differs from this browser's copy only in its save time opens without asking. Print shows a message instead of the
    previous character if a part can't be laid out. "Save as file" leaves out anything a browser extension added to the
    page. Class ids that aren't plain letters, digits, `-` or `_` get a new id on load (levels follow).
    Trade traditions add Artistry and Lore automatically (the sheet always has background skills).
  - **Hosting headers (`firebase.json`, copied to `firebase.emulators.json`):** `X-Content-Type-Options: nosniff` and
    `Referrer-Policy` everywhere; on pages, a Content-Security-Policy with `frame-ancestors 'self'; object-src 'none';
    base-uri 'none'; form-action 'none'`. Not yet: a `script-src` list. The inline scripts would need hashes that change
    with every edit of the page, and Google sign-in loads scripts and frames that must be allowed exactly; a wrong list
    breaks sign-in on the live site. If wanted, try it first as `Content-Security-Policy-Report-Only` and watch the console.
  - **Build script:** refuses to clear a folder that has `.json` files but no talents `index.json`; exits 1 when it reports
    a problem (a sphere with no talents, empty text, or two spheres that would share a file name); closes its files.
  - **Not changed:** anyone holding an invite code can still make many characters and join each (accepted: limiting it
    needs a server). GitHub actions are pinned by version tag, not commit.
  - **Stacking and formulas:** see "Stacking" above. Temporary-talent pausing (`tempPaused`) needs a word break after the name
    and skips sources that start with a longer pick you have that is on (`TON`): "Power Attack" isn't paused by a temporary
    talent "Power" when you have the Power Attack feat. Shapeshift DCs use this derive's numbers, not the last drawn. Nauseated
    no longer hides Sickened. Formulas read leading decimals (`.5*lvl`) and `half of ranks.diplomacy`.

- **Raised undead (Death sphere Reanimate), 2026-11-05.** Undead companions can be worked out from a corpse.
  - **Data (2026-11-05, v3):** `c.rean = {tmpl:'skeleton'|'zombie'|'none', vars:[ids], what, flysrc:'wings'|'magic', hands, ex,
    dur:'timed'|'conc'|'perm', left, total (rounds), v2, v3}`. **The base creature is the companion's own stat block:** `c.hd`
    (racial Hit Dice), all six `c.abil` scores, `c.size`, `c.speed` (read with `parseSpeeds`) and `c.attacks`. The template is
    applied on top (Str +2 / Dex −2 or +2, no Con or Int, Wis and Cha 10 or the variant's); `c.inc`, `c.mods`, `c.traits` add
    after it. Template None shows the same stat block untouched, so a GM's custom creature can be typed in fully and a
    template applied (or removed) afterwards, and the base scores stay editable either way. Presets fill the whole stat line
    (Bestiary scores on Archives of Nethys). The first versions kept a separate corpse in `rean.hd/str/dex/spd/fly/other`;
    `sanitizeChar` moves it into the stat block once (`rean.v3`) unless the template was None. New undead companions start with `reanBlank()` (Human commoner zombie, not present).
    Old hand-entered undead have no `rean` and work as before ("Build it from a corpse" converts).
  - **Template: Zombie / Skeleton / None (2026-11-05, replaces "Stop using the template").** `rean.tmpl:'none'` = a creature typed
    in by hand (a GM's custom undead): the plain fields count, and the corpse data stays in `rean` so picking a template again
    restores it. A GM's custom creature *with* a template goes in the corpse fields. Switching never copies rows, so nothing is
    counted twice. The template's own claws or slam replace a kept attack of the same name.
  - **Cleanup of old copies:** the first version's `reanFreeze` copied template rows into `c.mods`/`c.traits`/`c.attacks`, and
    rebuilding then doubled them. `reanClean` removes them once (on load, or when rebuilding): modifiers from Empowered
    Reanimate, Superior Reanimation, Improved Initiative, Toughness or Revenant Militia on Str/Dex/init/hp/attack, traits that
    match the template's special-ability lines (`RN_TRAIT`), and slams or claws with "plus" extra damage. `rean.v2` marks it done.
    Rows players added themselves are kept unless they match those exact patterns.
  - **Engine:** `compStats` runs `reanView(c)` first (then a shapeshift form, if any), and `reanInfo` after: CR, casting check,
    specials. Tables `RN_NA`, `RN_ZHD`, `RN_CLAW`, `RN_SLAM`, `RN_CR`, variants `RN_VARS`, corpses `RN_PRESETS`.
  - **Rules checked:** skeleton and zombie templates, variants and Table 3-1 natural attacks on Archives of Nethys (2026-11-05);
    brutal undead in the bestiary bundle; the Death sphere talents in the wiki. Skeletons get one claw per *hand*
    (`rean.hands`); a zombie's slam is one size larger; Toughness = max(3, HD); winged skeletons can't fly, winged zombies fly
    clumsy. Expanded Necromancy: ×(1 + variants) Hit Dice when casting, normal once controlled. Single-creature cap 2 × Death
    CL; pool 2×/4×/5× (Greater Reanimate). Sustained undead (`dur:'conc'`) counts half, costs 0 spell points, only one at a time
    (raising another collapses the first). Permanent +2 spell points. Revenant Militia counts *racial* HD. Fortified
    Corpsecraft: +2 natural armor and DR ½ CL/good; if the template's DR 5 is at least as good, it can become DR 5/good instead.
    Reanimated undead don't heal on a long rest ("It does not regain hit points between reanimations"); destroyed at 0 hp
    (bloody: deathless) and then can't be raised again.
  - **Death sphere options** (`ch.deathOpt = {tal:{key:bool}, greater, ranged, warriors, sup, wtxt, cl}`): talents are read from
    your picks by name (`deathAuto`, `DEATH_NAMES`, old names included); a tick or untick that differs from the automatic value
    is stored. `deathCL()` = CL + `cl.sphere.death` modifiers, or the `cl` formula.
  - **UI:** a strip on each undead card (title, CR, time left, Reanimate / Raise again (spends spell points), −1 rd/min/h,
    Collapse, the casting check and warnings); the corpse editor with presets; a "Death sphere" panel on Companions; the cap
    line now uses Greater Reanimate and half counts. The Sheet's companion list shows time left.
  - **Corrections to the mockup (Reanimate_Workbench.html):** horse 2 HD with hooves only, owlbear Str 19, griffon 5 HD,
    skeleton claws only with hands, Revenant Militia on racial HD, Fortified DR replaces rather than adds.
  - **Not built:** other creature templates (advanced, giant, celestial). (Raising several at once and the Faces of Death
    variants were built later: see "Mass Death Magic" and "Faces of Death undead variants".)
- **Temporary talents, 2026-11-05.** Core rules "Temporary Talents".
  - **Data:** `ch.tempSrc = [{id, name, slots (formula), on, excl, rest:'keep'|'off', notes}]`; a pick with `p.temp = <source id>`
    is temporary. `sanitizeChar` drops `p.temp` that points to a missing source.
  - **Effects:** `talentCosts` skips them (no budget); `talBySphere` skips them (no free skill ranks, and they don't make you
    "have" a sphere, so they can't gain or buy off sphere drawbacks); `allPicks` leaves out ones whose source is off (Death
    and Alteration auto-detection too); modifiers whose source starts with an inactive temporary talent's name pause
    (`TOFF`, set at the start of `derive`, checked in `activeMod`).
  - **UI:** a "Temporary talents" card at the top of Talents (presets in `TEMP_PRESETS`: Quick Study, Spiritualism, Flexible
    Stance, Armiger weapon set, Spontaneous Talent; add talents inline; slots used / allowed; edit; remove with its talents),
    a "Temporary" select in each talent's editor (base spheres too), tags on the rows, dimmed when off, and on/off chips on the
    Sheet (Buffs card). Sources sharing an `excl` word are one-at-a-time (Armiger sets). `rest:'off'` switches off on a long rest.
  - **Armiger:** the author's note says customized-weapon talents aren't truly temporary (lingering benefits stay when you
    switch). The sheet treats them the same way for counting, which matches: no budget, no retrained ranks, active set only.
    The preset's slot formula uses character level; change `lvl` to the Armiger level if multiclassed.
  - **Actions named after a temporary talent that's off:** greyed out on the Sheet with Use disabled (`tempPaused({src:a.name})`),
    and tagged "temporary talent off" on the Actions tab (2026-11-08).
- **Talents and feats taken more than once (2026-11-05).** A pick's `p.n` (whole number, 2–50; missing = 1) is set with "Times
  taken" in its editor (not on base spheres) and shows as "Name ×N". `pN(p)` / `pSum(list)` count it everywhere picks are
  counted: talent budget and [utility] slots (`deriveCore`), feats had, per-sphere costs and the type tiles on Talents, free
  skill ranks (`talBySphere` lists the pick N times), and Death talent detection (Greater Reanimate ×2 → 5 × CL pool).
- **Temporary talents are an optional section (2026-11-05).** Switched in ⚙ Tabs under "Optional sections" (key `temp` in
  `ch.tabsOff`, `TAB_DEFAULT.temp`: on when the character has a source, or an Armiger or Mastermind class). When off, the
  Talents card, the Sheet chips and the "Temporary" select are hidden; existing sources and their rules still apply.
- **Forbidden Lore (Thaumaturge), 2026-11-05.** `loreBonus()`: +2, +1 at 5th and every 4 levels after (max +6 at 17th), from
  Thaumaturge levels (`classLvl(/thaumaturge/i)`), or the formula in `ch.loreOpt.bonus`. An action's `a.lore` (chip "Forbidden lore
  +N CL" beside its augments, only on magic-sphere or magic-DC actions) adds the bonus in `actVars` for that action only (damage,
  range, duration), never the sphere's own caster level. **The sheet never rolls the backlash (owner's choice: rolls are public in
  Roll20).** The action's Roll20 macro, with lore on, gets "(forbidden lore)" in its name and `{{Forbidden lore=+N caster level ·
  backlash on [[1d100]] if 15 or less}}` (`loreOpt.chance`, default 15). Players add the −1 penalty themselves as a modifier.
  (The first version rolled in the sheet and tracked `ch.loreN`; removed the same day.) Invocations per day: use a resource.
- **Leadership (cohort package), 2026-11-05.** With the Leadership sphere:
  - **Cap:** "Recruited cohorts" on Companions: cohort Hit Dice (an advanced cohort counts CR × 2 + `c.advHd`) vs Diplomacy ranks ×
    (1 + Greater Recruitment, max 3). Diplomacy ranks include the sphere's free ranks (5 per Leadership talent, up to Hit Dice).
  - **Panel** (`leadCard`, like the Death sphere one; `ch.leadOpt = {tal, greater, talented}`, read from Leadership picks by name,
    `leadAuto`): the Table: Cohort row for your ranks (`COHORT_T`: max HD, BAB, feats, saves, combat talents, special), the cap
    rule, recruit DC (10 + HD + settlement), and Advanced Cohorts, Drill Sergeant, Squad, Master of the Dead, Constructor, Magic
    Cohort, Brainwash, Greater Recruitment and Talented.
  - **Each cohort's card** (`cohortStrip`): what it counts, the table's maximum, its recruit DC, a warning over the maximum, and
    with Advanced Cohorts an "Advanced cohort" tick (`c.adv`, `c.cr`, `c.advHd`) with a warning above CR ½ × ranks.
- **Prodigy Sequence, 2026-11-05.** A "Sequence" card on the Sheet (`seqCard`; shown with Prodigy levels or a running
  sequence): `ch.seq.n` links, max 4 + ⌊Prodigy level / 3⌋ (`seqMax`); Opener, +1 link, "Turn without a link (−1)", Finish/end;
  the basic finishers ready at the current length; a warning when dazed, helpless, paralyzed, stunned or unconscious.
- **Mass Death Magic, 2026-11-05.** "Raise several at once…" (Companions, with the talent): pick collapsed reanimated undead
  (not your sustained one, not destroyed); the casting limit (2 × CL) and the pool apply to their total; cost 1 + 1 (+2 if any
  are permanent); timers start for each.
- **Prepared and active temporary talents (Bravo), 2026-11-05.** A source can set `act` (active at once, formula) and `uses`
  (per day, formula; `used` counts, a long rest or "reset" refills). With `act`, its talents are prepared and only active ones
  (`p.on`, `p.onAt`) count (`tempLim`, `tempOn`). Tapping a prepared talent (Talents card or the Sheet's chips) makes it active,
  spends a use, and switches off the one active longest when full (`A.tempAct`). A prepared talent from a sphere you don't have
  shows ⚠ (Bravo rule). Preset "Spontaneous Technique (Bravo)": prepared `max(1,om)+floor(max(0,lvl.bravo-4)/3)` (was `pm` before the operative ability existed), active
  `1+min(1,floor(lvl.bravo/8))+min(1,floor(lvl.bravo/14))+min(1,floor(lvl.bravo/18))`, uses `3+floor(lvl.bravo/2)`
  (operative modifier = practitioner modifier, `pm`). Bravo also switches the optional section on.
- **Class levels in formulas, 2026-11-05.** `lvl.<class name>` (lowercase, letters and digits only: `lvl.armiger`, `lvl.bravo`,
  `lvl.thaumaturge`) is that class's level; a class you don't have reads 0 instead of an error. The Armiger preset now uses
  `1+floor((lvl.armiger+1)/4)`.
- **Actions and temporary talents, 2026-11-05.** An action whose name starts with a temporary talent that isn't active is
  greyed on the Sheet with Use off ("temporary talent not active"), the same name rule as modifiers.
- **Workshop tab (2026-11-05; first a trial, kept: owner, 2026-11-19).** Optional tab in Play (`ws`), on automatically with
  Alchemy, Herbalism, Tech, Tinker or Trap (`TAB_DEFAULT.ws` → `wsAny`). One card per sphere you have ("Show every card" shows all).
  - **Ranks** (`wsSkill`): the skill linked to the sphere on its card, else a Craft/Profession line with the right label (alchemy,
    herbalist, mechanical, traps), else 0; `ch.ws.<card>.ranks` (Settings) overrides. Tech and Tinker share Craft (mechanical).
  - **Alchemy:** DC 10 + ½ Craft (alchemy) ranks + practitioner (+ `dc.sphere.alchemy`); poison (Fort or fatigued 1 min, potent
    1 + 1 per 4 ranks rounds), toxins and mutagens you know; formulae you know with Craft DC and summary, Make → "Prepared".
    **Limits (added after the owner asked):** at most ½ ranks (min 1) + formulae talents prepared at one time (`wsLimit`, `wsCount`;
    Make turns off at the limit); 1 + 1 per 4 ranks per 30/15-minute session; missing the Craft DC makes it at minimum potency.
    Package from your talents or Settings.
  - **Herbalism:** batch = ranks + operative modifier (`D.om` from Build by default; Settings can pick an ability), batches per day =
    operative, herb duration ½ ranks + operative rounds; herb types you know (pick three) with counters and "Gather a batch";
    concoctions you know (type, herb cost) with Make; 1 + 1 per 4 ranks per 15 minutes; tonics 1 hour per 2 ranks. Remedy
    package: deadly-wounds time steps from Heal ranks, Physician's Efficacy, +operative per non-utility remedy talent.
  - **Tech:** charges (max ranks + Tech talents, min 4, +1 per Extra Gadgets; work adds 1 + 1 per 2 ranks), gadget hardness/hp/saves.
    Gadgets you know (Tech talents tagged (gadget), `WSLIB.gad`, 76 names) with Make → "Prepared" (Disassemble); at most ½ ranks
    (min 1) + gadget talents (+2 per Extra Gadgets) prepared at one time. Gadgets don't expire on a rest.
  - **Tinker:** gizmo list (level defaults to ranks, DC 10 + ½ level + practitioner, battery tick, depleted/ready), gizmo limit =
    ranks + Tinker talents, Maintain restores all.
  - **Trap:** DC 10 + ½ Craft (traps) ranks + practitioner; trap AC 10 + ranks, hardness = ranks, 5 + 5 per 2 ranks hp; dart attack
    max(ranks + Int, BAB + Dex), 1d6 +1d6 at 3 ranks and every 2 after, close range, 20/×3; area 1 + 1 per 5 ranks squares;
    Place from your check result (lasts result − 5 rounds) with a countdown.
  - **Data:** `ch.ws` (see `wsBlank`); library `#wsLib` (JSON, ~27 KB): 30 formulae with Craft DC, 30 toxins/mutagens, 10 herb types,
    22 concoctions with herb cost, 10 remedy talents, pulled from the wiki bundle by `tools/wslib.py` in the scratchpad.
  - **Long rest:** clears formulae and concoctions made, herbs, batches and placed traps; charges, gadgets and gizmos stay.
  - Items added with "Something else you made" count toward the Alchemy/Tech limit (meant for formulae or gadgets the list
    doesn't know).
  - **Rollback:** the file from just before the Workshop is kept (rollback-before-workshop/), with its check.js and notes.
- **Operative ability (2026-11-05).** `ch.opAbil` ('' | int | wis | cha) on Build → Spheres abilities, beside casting and
  practitioner. Rule (core rules, skill talents): chosen from Int, Wis or Cha when you first gain a skill talent (or your old casting
  ability if you traded spellcasting for skill expertise). Not chosen = the highest mental modifier, labelled as such. `D.om` and
  formula variable `om` (listed in the formula help). The Sheet's Spheres card shows an Operative tile when you have skill talents.
  Herbalism uses it by default (its card setting still overrides); the Bravo preset counts `max(1,om)` (existing sources keep
  their formula).
- **Skill-rank variables (2026-11-06).** Formulas can read `ranks.<skill>`: base skills by plain name (`ranks.diplomacy`,
  `ranks.knowledgearcana`), Craft/Profession/Perform/… lines by label (`ranks.alchemy`, `ranks.traps`, `ranks.mechanical`,
  `ranks.herbalist`) and in full (`ranks.craftalchemy`); a skill you don't have reads 0 (same rule as `lvl.<class>`). Set right after
  the skills in `deriveCore`, so actions, resources, the Workshop and Roll20 macros see them; modifiers evaluated before the skills
  (rare) read 0 there. Listed in the formula help with `lvl.<class>`.
- **Faces of Death undead variants (2026-11-06, owner-approved; Paizo, Classic Horrors Revisited, on Archives of Nethys).** In
  `RN_VARS` with a 5th field `'p'` (shown under a "Faces of Death … check with your GM" heading): energy (acid by default, or
  electricity/cold/fire/sonic: `rean.energy`; +1d6 on melee and to attackers using unarmed or natural attacks, immunity, Cha 12,
  CR +1), exploding (1d6 per HD within 10 ft., Reflex DC 10 + ½ HD + Cha), host corpse, mudra (skeleton: Dex +4, four claws with
  hands, Multiweapon Fighting and Weapon Finesse, CR +1), multiplying (skeleton, CR +1), skeletal archer (skeleton). Zombies get
  energy, exploding and host corpse. `RN_EXCL` warns on combinations the source forbids. Magus left out (intelligent; not made by
  Reanimate). Each variant still adds ×HD when casting under Expanded Necromancy.
- **Cohort professions and troops (2026-11-06).** A cohort's card (with the Leadership sphere) has Profession (`c.coh.prof`:
  student, thief, warrior, woodsman; acolyte, mage, pact-bound with Magic Cohort; or Manual) and, with Squad, Troop (`c.coh.troop`).
  `cohView` in `compStats`: the profession's Hit Die and good saves, BAB = HD (½ HD for the casters), Con for hp; picking a
  profession fills the base ability scores (race, increases and enhancements go in Bonus). `cohInfo` lists feats (1 + 1 per odd HD),
  combat talents (½ per HD; casters: magic talents ½ HD + 2, caster level ½ HD, spell pool HD + casting modifier), ability increases
  and enhancements due, the profession ability with its numbers, class skills. Troop: damage 1 die (+1 at 3 Diplomacy ranks and every
  3 after; magical at 5), the profession's ability (Bomb/Volley: 1d6 + 1d6 per 3 of the cohort's HD, an assumption flagged on the
  card; Low Blow and Bomb/Volley saves use your Leadership DC), and the troop traits. Data from the wiki's Leadership page.
- **Personas tab (Troubadour), 2026-11-06.** Optional tab in Play (`pers`), on with Troubadour levels or a persona. See `pers.js` in
  the scratchpad and the code comment. `ch.pers = {list:[{id, name, look, tropes:[{k, alt}], quirks:[{k, n}], notes}], active, qc,
  borrow}`. Limits from Troubadour level t: personas 2 + ⌊t/5⌋; tropes 1/2/3 (7th, 15th); quirks 1 at 3rd + 1 per 2 levels; Quick
  Change 1 + ⌊(t−2)/4⌋ per day (a long rest refills); base persona +1 morale on saves (+1 at 5th and every 4 levels) via `modsFor`
  while you're your true self; Performer's Synergy (10th, 20th) lets the true self borrow 1 (2) tropes. Each persona owns a hidden
  temporary-talent source `ps-<id>` (its feats/talents, no budget, only while active) and a toggle group `pg-<id>` (its modifiers; kept
  off the Sheet's buff chips), both switched by `persSync`. Automatic trope effects: Hero (Troubadour levels give full BAB) and Mentor
  (full caster level) in the class loop via `PERSX` (set in `derive`). Trope notes compute Cunning Servant's inspiration pool and
  Scoundrel's sneak attack. Trope library `#persLib` (~24 KB: 9 tropes with benefit, alternate benefit and 80 quirks from the wiki).
  Sheet: a "Persona" card with two rows of buttons: Quick Change (move action, uses one) and Prepare (10 min, no limit).
- **Bug fix (2026-11-06): long rest on a new character.** The long rest failed ("Cannot read properties of undefined (reading
  'made')") on a character made with New character, until its Workshop tab had been drawn: `blankChar` gave `ws:{}`, and only
  `sanitizeChar` (loading) or `rWs` (drawing the tab) filled in the cards. Fixed three ways: `blankChar` now gives `ws:wsBlank()` and a
  full `pers`; New character runs through `sanitizeChar` like every loaded character (so future fields are covered); the long rest
  fills in any missing Workshop card. Regression check in check.js ("New character"). **Lesson:** new top-level data needs its full
  shape in `blankChar`, not `{}`. A bug sweep (`tools/sweep.js` in the scratchpad: every tab and the new buttons on a new character and
  both examples, Sheet buttons pressed before any tab is drawn) found nothing else; characters saved by the live version open, rest
  and draw every tab in the new file without errors.
- **Fields added to `blankChar`:** `tempSrc:[]`, `deathOpt:{}`, `loreOpt:{}`, `seq:{n:0}`, `leadOpt:{}`, `ws:{}` (Workshop), `pers:{}` (Personas). (`sanitizeChar` only keeps fields `blankChar` lists, so any new
  top-level field must be added there or it vanishes on load.)
- **Tests:** `tests/check.js` now has 180 checks (1 Prepare-from-the-Sheet, 1 new-character regression, 12 Workshop, 2 operative ability, 1 skill-rank variables, 3 Faces of Death, 3 cohorts, 4 personas) (2026-11-05 batch: Mass Death Magic, Forbidden Lore ×5 (no backlash in the sheet; the Roll20 macro rolls it), Leadership ×4, prepared talents ×4, class-level formulas): 28 for raised undead (including Template ↔ None switching, the old-copy cleanup, and a custom creature typed in first with the template applied after) (a bloody burning wolf skeleton and a fast ogre zombie,
  numbers worked by hand) 6 for temporary talents (budget, Bluff ranks, modifier pausing, one-at-a-time sets, long rest), and 3 for "times taken" and the optional section.
  Its `patch` helper reloads before editing a save, because leaving the page writes the open character back.

- **Free-plan savers (2026-11-05).** Fewer Firestore reads and writes, so the Spark plan's daily limits (50,000 reads,
  20,000 writes) stay far away. No rules change.
  - **Save delay:** `cloudSoon` waits for 8 s without changes (`SAVE_WAIT`, was 1.2 s), but never more than 30 s after
    the first unsaved change (`SAVE_MAX`, `pushFirst`), so constant clicking in a fight still saves. The device copy is
    still written at once; hiding or closing the tab sends a waiting save straight away, as before.
  - **No empty saves:** `cloudPush` skips the write when the character is the same as the last copy it sent, ignoring
    `savedAt` (`sentSig`, `CL.sent`, keyed by uid + character id). `save()` always stamps `savedAt`, so comparing plain JSON
    would never match. A condition toggled on and off *is* a change (it adds two log lines).
  - **Coming back to the tab:** `syncOpen` re-reads the account only after 60 s or more away (`SYNC_AWAY`,
    `CL.hiddenAt`). Sign-in and opening a character always check. Trade-off: edit on another device and return within a
    minute, and this tab won't notice the newer copy until the next check.
  - **Party summaries:** member writes go through `pubThrottle('m:'+key, MEMBER_WAIT)`, at most every 12 s per party; the
    latest summary always arrives, and hiding the tab flushes it. The GM dashboard can lag a player by up to ~20 s.
  - **Switching characters:** Home and `openChar` send a waiting save first, so the 8 s delay can't leave the previous
    character's last change only on the device.
  - **Test:** `tests/save-check.js` (12 checks, about 2 minutes, emulators like `party-check.js`) counts the page's own
    `put`/`get`/`memberPut` calls. Against the previous version it fails 4 checks, as it should.
  - **Not done:** a small per-user index document so the Characters list costs 1 read instead of 1 per character
    (needs a rules change and a backfill for existing characters).
  - **Emulator note:** running the emulator tests needs an `emulators` section in `firebase.json`
    (`"auth": {"host": "127.0.0.1", "port": 9099}, "firestore": {"host": "127.0.0.1", "port": 8080}`); without it the Auth
    emulator doesn't start.

- **Review fixes (2026-11-01).**
  - Search fields (`input[type=search]`: Characters, History) now share the dark field styling (`appearance:none`).
  - Restricting the Firebase browser key by HTTP referrer is a Cloud Console step for the owner.
- **Gear tab layout (2026-11-01).** Armor and shield are separate cards (`armH`, `shH` in `rGear`), each with its own preset picker, special abilities and notes (`cardNotes.armor` / `cardNotes.shield`). Left column: Worn items, Weapons, Armor, Combat options. Right column: Wealth and load, Items, Containers, Shield.

- **Talent ordering and armor/shield abilities (2026-11-01).**
  - **Talents tab:**
    - **Spheres:** order is `ch.sphOrder` (names; unlisted ones go alphabetically after; renaming a sphere keeps its place). ↑ ↓ on each sphere card (`sphMv`, via `sphCur()`), and a desktop drag handle (`data-drag="sph"`, the card is `data-drop="sph"`).
    - **Talents inside a sphere:** `p.ord` with ↑ ↓ and drag. The base sphere is pinned; `pkSiblings` for talents means same sphere, not base, not tradition. A drop only works within the same sphere.
    - `dropTarget` finds the nearest drop area of the dragged type, so a sphere can be dropped onto its talent rows.
  - **Armor and shield special abilities (optional):** `armor.props` / `shield.props` = [{id, name, eff: note|fort|sr|resist|skill|dr|mod, val, energy, skill, bypass, target, type, cond, on, res, cost, notes}], with presets in `APROPS`.
    - **Into the numbers:** `apropMods` (via `gearMods`): sr, resist.X, skill.X competence, any modifier (`cond` → situational, and `sitFor` includes them). `apropDR` feeds `D.dr`.
    - **Only while in use:** they apply only while that armor or shield is in use (`apropWorn`). Possession and gear-melding forms replace the armor objects, so they drop out.
    - **On the Sheet:** `apropLine` on the Defense card lists the active abilities (fortification %, notes) with Use buttons for charges (`apropUse`).

- **Compressed account saves and size limits (2026-11-01).**
  - **Saving:** `SheetCloud.put` gzips the character JSON with the browser's `CompressionStream` and stores it as Firestore Bytes in field `z` (`enc:'gzip'`, no `json` field). Characters compress about 3x (Anima 50 KB → 16 KB).
  - **Reading:** `SheetCloud.get` gunzips `z` back into `json`, and old records with `json` still open.
  - **Size check:** before sending, compressed ≥ 990,000 bytes (`LIMIT_Z`), or plain ≥ 900,000 characters, is rejected with `code:'sheet/too-big'`.
  - **Fallbacks:**
    - If the server refuses `z` with permission-denied (old rules still deployed), it retries as plain `json`.
    - Browsers without `CompressionStream` (before about 2023) save plain as before.
  - **Rules (`site/firestore.rules`):** accept `z is bytes && size < 1,000,000` OR `json is string && size < 900,000`. Deploy them with the page (`firebase deploy`, as usual).
  - **Messages:**
    - `cloudErrMsg` gives plain-language reasons (too big, with KB and the next steps; permission-denied near the limit points to size). Used by every account save: auto save, Save to account, Organize/Duplicate, restore.
    - `sizeNote` keeps the last saved size per character (`CL.size`) and toasts once a session at ≥ 750 KB (`SIZE_WARN`).
  - **History tab:**
    - Shows the character's size, its history share and its account size.
    - **Archive old history…** (`histArchive`): pick "before level N", it downloads those entries as .txt (`histText`), removes them, and records an "Archived" entry (Undo works).
  - **Not done:** compressing the copies on the device (localStorage, about 5 MB for all characters). It needs a synchronous compressor (an outside library, which the session's permissions blocked) or moving device storage to async IndexedDB.

- **Playtester requests (2026-11-01).**
  - **Toggle notes:** `group.notes` (notes box at the bottom of each toggle card on Modifiers). On the Sheet, chips with a note show ✎ and a tooltip, and the notes of active toggles are listed under the chips. Exported presets carry the note.
  - **Weapon notes:** multi-line (`notesBox`). The Sheet's attack row shows the first line, with the rest behind "more" (`longNote`).
  - **Weapon special abilities (optional):** a folded "Special abilities" section per weapon. `w.props` = [{id, name, dmg, dtype, when: always | crit | note | "vs …", crit, atk, on, res, cost, notes}].
    - Presets (`WPROPS`): elemental, burst, alignment, bane, merciful, vicious, wounding, keen, speed.
    - **Attack line** (`wpropText`): always-on extra dice show after the damage ("+ 1d6 fire"). Crit dice are scaled by the multiplier (`critDice`: ×3 → 2d10). Conditional ones show as "(+2 to hit, +2d6 vs undead)".
    - An always-on attack bonus is added to the attack. Extra dice aren't added to the damage number, since they're a different damage type.
    - Abilities that spend a resource get a Use button on the Sheet (`wpropUse`).
  - **History tab (Advanced, optional):**
    - `ch.history` = [{at, lvl, t: start|add|remove|rename|level|note, cat, text, k}]; `ch.histSnap` = the last recorded {key: {category, name}} from `histKeys`. `ensureIds` now covers weapons, mods, groups, resources, actions, containers, companions and forms.
    - **When it records:** `histSync` diffs ~4 s after edits stop (`histSoon` from `save`), and immediately on tab change, going home or the page hiding (`histNow`).
    - **Renames:** a new item renamed within the hour updates its "added" line instead of logging a rename.
    - **Level-ups** write one detailed entry (class level, hp rolled, favored class, +1 ability, ranks, picks); that level's picks, class and new resources aren't logged separately.
    - Notes can be added and edited. There's no clear; Undo reverts both the change and its entry.
    - Filter by level, search, download as .txt. A size warning appears above 400 KB.
  - **Organization:**
    - **Always-on modifiers** can sit under headings (`m.grp`; Section menu "Always on › X" / "New heading…"; folding heading blocks with Rename).
    - **Every modifier row** has ↑ ↓ (`modMv` swaps within its section) and a ⠿ drag handle on fine pointers (`FINE`). Dropping onto a row adopts its section or heading.
    - **Feats, traits and features** (not talents or tradition grants): `p.ord` order and `p.grp` heading (Heading field with a datalist). ↑ ↓ in the card summary (`pkMv`), plus desktop drag (`data-drag`/`data-drop`).
    - Drag handles are hidden on coarse pointers.

- **Shapeshift tab (Alteration sphere / Shifter), 2026-10-31.** Optional tab in Play. It's on automatically with an Alteration talent, a Shifter class, or any saved form (`TAB_DEFAULT.shape`).
  - **Data:**
    - `ch.forms` = [{id, name, tf, traits:[{k, p, free, name, notes, group}], meld ''|'1'|'0', group (a toggle that switches on), hybrid (Anthropomorphic), legs8 (Vermin), notes}].
    - `ch.shape` = {form, dur:'conc'|'min', left/total in rounds}.
    - `ch.shapeOpt` = {cl (formula override), extra (extra traits, e.g. Greater Changes)}.
  - **Rules data:**
    - `TF` holds the 14 transformations (Blank, Anthropomorphic, Animalistic, Aquan, Avian, Dragon, Elemental, Object, Ooze, Orb, Plant, Serpentine, Subterranean, Vermin): limbs, speech, hands, legs, gear melding, land/other speeds, maneuverability, natural attacks (Medium dice), natural armor (dodge for Orb) and special notes, all scaling with Alteration CL.
    - `STRAIT` is the curated trait list: the ones hard to free-form (attacks, speeds, AC, size, DR, resistances, situational saves, carrying), plus "Other" (name, notes, optional toggle).
    - `p` = a parameter (steps/energy/bypass/attack name), `cost` = extra spell points, `rep` = can be granted more than once.
  - **Engine:**
    - `derive` → if a form is active (and you're not possessing): `deriveCore(shapeView(ch,f,acl))`. `D.form` = info (name, tf, notes, warnings, hands, speech, meld, sizeSteps, used/limit, cost, attacks); `D.formW` = the form's natural attacks.
    - A non-Blank form drops your natural weapons unless `w.keepShape` ("Keeps in other forms", for bestial traits).
    - Gear melds → armor and shield are blanked; constant gear bonuses stay.
    - Size Change → `size` steps plus ±2 Str/∓2 Dex per step, clamped to 1 + CL/5 steps and to Tiny–Large (Diminutive–Huge from CL 10).
    - Legs: quadruped carrying at 4+, +4 CMD vs trip per extra pair (situational), a "can't be tripped" note at 0.
  - **Alteration CL** (`shapeCL`): your caster level + `cl.sphere.alteration` modifiers, with Shifter levels counted in full ("uses her class level as her caster level for this sphere"); `shapeOpt.cl` overrides it.
  - **UI:**
    - A gold "In form" strip on the Sheet and an "In form" tag in the header.
    - Attacks show the form's natural attacks; manufactured weapons are dimmed with a note in a form without hands.
    - Taking a form: concentration, or 1 min/CL for 1 spell point plus trait costs (a timer with −1 round / −1 min). "Spend 1 spell point" switches from concentration to the timer.
    - Possession and a form can't both be on at once.
  - Each form's editor shows `formPreview` (speeds, natural armor/dodge, size, attacks with dice, gear melding, and every special note at your current Alteration CL). The "In form" card lists natural armor too (`info.na`, `info.dodge`).
  - A form's natural attack is skipped when you already have an attack of the same name (`anm` normalizes the name: count, plural, brackets). Your own attack takes its place (one bite per head; bestial traits). It's listed in `info.replaced` so it isn't dimmed in a form without hands, and a note says so.
  - **All wiki traits (2026-11-01):**
    - `#traitLib` (JSON) holds 160 traits from the 38 trait-granting Alteration talents in the current wiki section (02-magic-spheres-part1.md lines 95–787; the copy after line 1387 is the old version). Each has its group, name, full rules text (`d`), `rep` and `cost`.
    - The generator is `shape/gen.py` and the parser `shape/parse.py` in the scratchpad.
    - At load, the built-in traits get their rules text attached; the other 106 become note traits ("Name: first sentence" on the form).
    - `TRAIT_FX` gives a few of them real effects: Gift of Hands and Gift of Speech set `info.hands`/`info.speech`, and Aquatic Tail adds +1 + 1 per 5 CL to Swim.
    - The editor shows a folded "Rules" block per trait. The trait picker is grouped by talent, with base traits first and Other last.
    - Not included as traits: base-form packages (Serpentine Constrictor/Poisonous, Ooze Amoeba…, Elemental Air/Earth/Fire/Water), which belong to the transformation itself.
  - **Durations (`shapeDur`):**
    - Base: 1 min/CL for a spell point.
    - Lingering Transformation talent (`shapeOpt.lingT`): +2 rounds after concentrating; 1 min → 10 min/CL, or 10 min → 1 hour/CL.
    - Shifter by class level, unless `shapeOpt.noShiftDur` (an archetype replaces them): Lingering 4th (+½ shifter level rounds after concentrating), Extended 9th (10 min/level), Greater 17th (1 hour/level), Second Skin 20th ("free" duration, no spell point).
    - Permanent Transformation (`shapeOpt.permT`, CL 10): a "perm" duration for 2 spell points.
    - The timer counts rounds and shows h/min/rd, with −10 min and −1 hour buttons for long durations.
  - **Packages and choices (`TF_PK`, stored as form.pk / pk2 / xsp / noArms):**
    - Dragon: breath energy and line/cone.
    - Elemental: Air/Earth/Fire/Water (speeds, resistance = CL, Earth's +2 stacking natural armor, Fire's 40 ft land, bonus-trait notes), the arms choice, and the extra spell point option.
    - Ooze: Amoeba/Gelatinous Cube/Jelly/Pudding, plus the extra spell point option.
    - Serpentine: Constrictor (grab +4 + 1 per 5 CL, situational) or Poisonous.
    - Packages don't count as traits.
  - `info.fx` lists the number changes from traits and packages (resistances, DR, skills, AC types) in the preview and on the "In form" card.
  - **Talent filter:** "Alteration talents you have" checklist (`shapeOpt.tal[slug(group)]`).
    - Auto-ticked from your Alteration talents by name (`talAuto`/`talNorm`: brackets and "Transformation" stripped); an explicit tick or untick wins.
    - `talFilter()` limits the trait picker and the transformation list to known talents. Always offered: the base traits, Other, Blank, the form's current transformation, and that transformation's own traits.
    - `shapeOpt.showAll` turns the filter off. Nothing ticked = everything shown.
  - **Trait choices (2026-11-01).** A trait def's `p` is either an option list in `STRAIT_P`, `natatk` (pick from the form's natural attacks, own kept ones included) or `text` (with label `pl`); `chk` is a yes/no stored in `t.legs`.
    - Option lists: Elemental Movement (element), Elemental Empowerment and Elemental Resistance (four energies), Extra head (benefit), Holey (holy/unholy), Amorphous Weaponry (weapon feature).
    - Natural attack: Lunge, Trip, Powerful Charge, Push/Pull, Grab, Daemon Body, Armor Shredder, Razor Claws, Powerful Claws.
    - Text: Graft Weapon, Shape Weapon, Powerful Arms, Assimilate Tool.
    - Yes/no: Aquatic Tail and Serpentine Tail "replaces the legs".
    - Effects that change numbers:
      - Elemental Movement sets the element's speeds.
      - Extra head: +1 on skills, or a situational +2 vs enchantment.
      - Tails: Aquatic sets land to 5 ft. and swim to 30 ft. (or +15); Serpentine takes 10 ft. off land speed. Both make the form untrippable.
    - The note on the form includes the choice, e.g. "Lunge (Bite)".
  - **Companions in a form (2026-11-01).** `c.shape` = {form, dur, left, total}, using your forms, your Alteration CL (`compACL(V)`) and your spell points.
    - `compStats` → `compShaped(c,V)` runs `shapeView` on a stand-in built from the companion (size, attacks mapped primary↔nat1 and secondary↔nat2, speeds from `parseSpeeds`, HD as levels), then maps the result back:
      - size and Size Change Str/Dex;
      - natural armor = the higher of its own and the form's;
      - modifiers the companion supports (`CT_OK` + `resist.*`); skills, situational bonuses and DR with a bypass become notes;
      - attacks with dice re-scaled by size steps; a speed text; gear melding sets armor and shield to 0.
    - Returns `o.form` (info) and `o.view` (the shaped companion).
    - **Possession:** `H.c` = the shaped view, so possessing a shapeshifted creature uses its form (speeds, attacks), and `D.hostHands` respects the form's hands.
    - **Shifter features** (Lingering/Extended/Greater/Second Skin) apply only to yourself (`shapeDur(acl, other)`).
    - **Mass Alteration** (`shapeOpt.massT`): tick several targets in "Take a form", +1 spell point, up to 1 + max(1, CL/2) creatures. The duration and trait costs are paid once.
    - **UI:**
      - Target checkboxes (Yourself unless you're in a form or possessing; present companions not in a form).
      - A "Companions in a form" card with timers and Dismiss.
      - A gold strip on each companion card; an "In form" tag on the Sheet's companion list.
      - "Keeps in other forms" on companion natural attacks.
      - Removing a form ends it on everyone.
    - Not built: forms owned by a companion (a cohort casting Alteration itself).
  - **Scaling traits (2026-11-01).** About 45 note traits now compute their caster-level numbers (`TRAIT_FX`, quiet, with `diceStep` for size-step dice and `ladder` for 1→1d2→1d3…). `x.dc` is the Alteration sphere DC.
    - Damage dice: Burn (+1 size per 5 CL; the Fire elemental package too), Shock, Beam, Acid Spit, Spray Fondue, Thorn Spray, Swallow Whole, Roper Strands, Blood Drain.
    - Areas and ranges: Nauseating Spray, Mucus, Pollen, Sporepod, Sprint, Sticky Tongue, Aquatic Tail riptide, Whirlwind.
    - DCs, percentages and caster-level gates: Shadow Blend 5, Spiritual Touch 6, Blood Drain/Fear Aura 10, Holey 11, Ethereal/Incorporeal 15.
    - Real sheet effects:
      - Appealing Visage: Diplomacy/Perform.
      - Inured, Inevitable, Protean and Angel Body: situational saves and AC.
      - Protean Body: Escape Artist. Affinity for Treasure: Appraise.
      - Earth/Water Mastery: situational attack and damage.
      - Cheese Body: DR/slashing.
  - The Tabs dialog label says what turns each automatic tab on (Possession: Wraith; Shapeshift: Alteration sphere, Shifter or a saved form).
  - **Not built (pinned):** shapeshifting companions or allies; Swarm Shape and other non-transformation forms (use Blank + traits).

- **Armor enhancement on clothing (2026-10-31).** With no armor worn (and not possessing), `armorenh` modifiers apply to clothing or skin as an armor bonus of 0 plus the enhancement (`D.clothEnh`). It's listed as "Clothing or skin" in the AC breakdown. Rule: Oath boon Enhanced Defenses ("or your clothing/skin, if you do not wear armor"); magic vestment works the same way. As an armor-type bonus it competes with mage armor and bracers, and it stays out of touch AC.

- **Characters screen organization and sign-in confirmation (2026-10-30).**
  - **Data:** `ch.meta` = {campaign, status, pin} (`metaOf` normalizes it).
    - It's also written beside name/summary in the account doc as `meta`, plus `level`, so the list doesn't open every character.
    - `SheetCloud.list` returns them. No Firestore rules change: the rules only check `json`.
  - **Statuses** (`STATUSES`): active, npc, concept, retired, dead. Retired and dead are `ARCHIVED` and fold into "Archived (n)" inside their campaign.
  - **List** (`homeList`, `charRow`, `homeHTML`):
    - A "★ Pinned" section on top, then a collapsible `<details class=campgrp>` per campaign (Unsorted last).
    - Each campaign heading has a Rename link (`campRename` moves every character in it).
    - Search (`#homeQ`, `homeFilter`) hides rows without repainting. Sort is Recent / Name / Level (`UI.homeSort`).
  - **Row buttons:** ☆ pin, Open, Organize… (campaign with a datalist of existing ones, status, pin), Duplicate (new id, same campaign, unpinned, saved to the device and the account), Save to account, Delete.
  - **Helpers:**
    - `charFull(id)` gets the newest copy, from this device or the account.
    - `charStore(c)` writes a character back where it lives.
    - `setMeta(ids, patch)` changes campaign/status/pin on characters that aren't open.
  - **Backup:** "Back up all characters" downloads `{app:'spheres-sheet-backup', chars:[…]}`. Import recognizes it (`restoreBackup`), adds new characters, replaces only older copies, and pushes them to the account when signed in.
  - **Sign-in:**
    - The header shows "Signed in as <first name>" (full name and email on hover), and the account card title too.
    - A toast confirms a fresh sign-in.
    - The redirect fallback sets `sessionStorage.sheetAuthRedirect`. On return, `getRedirectResult` errors and "came back signed out" are explained instead of failing silently.
    - App built-in browsers (`INAPP`) get a note that Google blocks sign-in there.
  - **`authDomain` = the site's own hostname** when served from spheres-character-sheet.web.app or .firebaseapp.com.
    - Why: Opera desktop lost popup sign-ins to cross-site storage blocking, and Firebase reported them as "popup closed".
    - **Requires** both handler URLs in the Google Cloud OAuth Web client's Authorized redirect URIs: `https://spheres-character-sheet.web.app/__/auth/handler` and `https://spheres-character-sheet.firebaseapp.com/__/auth/handler`.
  - A popup that closes after more than 4 seconds without signing in now shows an explanation.
  - `SheetCloud.current()` is re-checked on window focus.
  - **Opera desktop "signed in for half a second" (2026-10-31):**
    - Cause: Firebase keeps the login in IndexedDB and re-reads it every 0.8 s (`_POLLING_INTERVAL_MS`). If the write didn't stick, the re-read finds no user, `_onStorageEvent` treats it as a sign-out in another tab, and you're signed out.
    - Fix: `initializeAuth` with `browserLocalPersistence` first, then IndexedDB, then session.
    - A sign-out within 20 s of signing in that the user didn't ask for (`CL.inAt`, `CL.signingOut`) shows an explanation.
    - `save()` toasts once if localStorage is full or blocked (`lsWarned`).

- **Hardness and "no score" abilities (2026-10-30).**
  - **Hardness:**
    - New modifier target `hardness` ("Hardness (objects, constructs)") for both characters and companions.
    - The Sheet shows a Hardness tile when you have any (`D.hardness`).
    - A host's hardness reaches you while you're actively possessing it (the `possView` filter). It's meant for Anima animated plants, which count as animated objects.
  - **No score (—):**
    - A "None" column in the Ability scores table on Build and in each companion's ability table (`ch.noAb`, `c.noAb`).
    - The score shows as "—" with no modifier, and counts as 10 wherever a number is needed.
    - Undead companions with no Con and HP from Cha use Cha for Fortitude.
    - New undead companions start with `noAb.con`. Old ones with Con 0 still read as "—".
  - **Companion cards** now list DR/—, hardness, SR and resistances under the attacks.

- **Second subagent review (2026-10-30): bugs, formatting, rules.**
  - **Rules:**
    - Prestige classes that advance an existing casting class have two new casting settings (`CASTP.adv`, `CASTP.advcl`).
      - `adv` ("+1 level of existing class"): Spheres Archwizard, Justicar, Alternate Justicar, Kinetic Mystic, Spellwyle. Their levels count as levels of your highest casting class (`advBase`) for caster level, spell points and magic talents.
      - `advcl` ("add levels to all caster levels"): Hand of Eternity. It adds to caster level only.
    - The armor/load speed table runs to 120 ft (70→50 … 120→80).
    - Consume Host also shows during passive possession, per its rule text "while possessing".
    - Base spheres (`baseLib`):
      - Every "choose one package" entry is now named "X (package)", and each package's own abilities are folded into it. This covers Athletics, Alchemy, Guardian, Beastmastery, Tinker, Herbalism and Survivalism. "Add all from the wiki" holds packages back (regex `/ \(?package\)?$/`).
      - A "Sphere basics" entry was added (free skill ranks, skill leverage, bonus talent) to Alchemy, Fencing, Gladiator, Scoundrel, Scout, Tech, Tinker (plus Battery), Artifice, Bluster, Body Control, Communication, Faction, Infiltration, Occultism, Performance, Spellhacking, Study, Herbalism and Survivalism.
      - New entries: Trap basics (placing traps), Guardian's Delayed Damage Pool, and the Veilweaving sphere.
  - **Bugs:**
    - Removing a possessed temporary host no longer deletes another companion.
    - Ticking the timer mid-possession starts it.
    - Changing "Willing host" mid-possession recalculates the time left.
    - The Tabs dialog only stores Possession when it differs from the automatic default.
    - Companion-card Possess buttons are hidden while you're possessing (outside Collective mode).
    - Long rest clears companion nonlethal.
    - Exported toggles keep the "Body effect" flag.
    - The level-up skill budget uses permanent Int (`D.intPermMod`).
    - Not changed: a reviewer flagged active↔passive switching as subtracting "in the wrong units". The rule is 1 unit for 1 unit whatever the units, so the existing behaviour is correct.
  - **Formatting:**
    - The selected tab scrolls into view on phones.
    - Skills and Ability scores (`table.stick`) keep the first and last columns pinned on phones.
    - Formula previews in `fF` fields are unsigned; modifier values keep their sign.
    - The "Now" field lines up with the resource fields (`.fields.top`).
    - Checkboxes no longer shrink.
    - Radios on the Possession tab are styled.
    - Sheet tiles are at least 124px, so "CONCENTRATION" fits.
    - Modifier source and section fields span the full width on phones.
    - "Add <name> from the wiki" is used when only one ability is missing.
    - US "Defense" spelling throughout.
    - Action costs read "Spell points −1".
    - Companion cards say "flat-footed" and "Temp hp".
  - **Left as is (minor):**
    - While possessing, the level-up dialog's HP step shows the host's Con.
    - The header reflows on phones while possessing.
    - Shield Max Dex shows 99 when no shield is carried.
    - "Worn items" counts only magic slots.
  - **Class list corrections (user-confirmed):** Kineticist gets 4 + Int skill ranks; Spiritualist has good Fort and Will saves.

- **Possession gaps closed (2026-10-30).** Everything is optional and invisible to characters without the Possession tab.
  - **"Haunts and options" checklist** on the Possession tab, stored in `ch.possessOpt`, all off by default:
    - Haunts: Lengthened Control (its checkbox only shows when ticked, and ticking it takes 1 spell point), Lingering Incorporeality, Disorienting Possession, Amnesiac Possession, Consume Host (`possConsume`).
    - Tracking: time left (`P.left`/`P.total`/`P.unit`, with Renew/Extend; passive and active time traded 1 for 1 on switching), failed attempts (`c.possFails` adds to the cost; it resets on a success).
    - Leaving in wraith form: `wfRes` names the resource it spends from (End in wraith form).
    - Gear: absorbed by default (`D.gearAbsorbed`); `gearCounts` makes it count against the host.
    - The Collective option moved here.
  - **Creature cards:** a folded Possession section (only when the Possession tab is on) holds CR, body type, remove-after, new body each time, and "costs no spell point" (`possFree`).
  - **Toggles:** a "Body effect" flag (`group.body`) pauses the whole toggle while possessing. The common Haste, Enlarge/Reduce Person, Mage Armor and Shield come with it ticked (`BODY_TOGGLES`).
  - **Engine:**
    - Your own racial-type bonuses to Str/Dex/Con skills are set aside.
    - Host modifiers can target DR/—, SR and energy resistance, and they reach you.
    - A body without hands greys out your weapons (`D.hostHands`).
  - **Skipped for now (user decision):** keeping the host's own conditions when you leave.
  - **Not built:** Greater Possession (several hosts at once) and casting the host's spells at 18th.

- **Host traits while possessed (2026-10-29).** Rules: the Wraith's Active Possession table.
  - **The rule:** the host's passive abilities, defensive abilities and racial bonus feats always work. Ex abilities that need activating unlock at wraith 6, Su at 12 and Sp/SLA at 16. The host's other feats unlock at 18.
  - **Data:** each host trait has `use` (`''` auto, `always`, `active`, `feat`). Auto counts (Su)/(Sp) as `active` and everything else as `always` (`traitUse`, `traitNeed`).
  - **Modifiers:** a host modifier named after a trait counts only while that trait is usable (`hostModOk`). Usable host init, skill, CMB and CMD modifiers reach the wraith (`possView` adds them).
  - **Burn:** the user rules it passive.
  - **Racial bonus feats:** these are the ones marked "B" in the creature's stat block on Archives of Nethys.

- **Fixes from the Anima Wraith review (2026-10-29).**
  - **Age:** while possessing, your age no longer touches the host. `gearMods` skips Str/Dex/Con age modifiers when `ch._host`; the mental side stays.
  - **Host speeds:** read from its speed text by `parseSpeeds`. Land speed is 0 if the text doesn't start with a number; fly/swim/climb/burrow and maneuverability are picked up.
  - **CR:** accepts fractions (1/2) and shows them that way (`crText`).
  - **Companions:** a new "New body each time" option (`freshHost`) resets the host's damage when you possess it, for Anima elementals.
- **Casting tradition talents (2026-10-29).** Talents listed under a *separate* casting tradition are the 2 bonus magic talents, so they use those slots (`tradPays`, `tradPaid`). Martial and trade tradition talents, and unified traditions, stay free.
- **Base abilities (2026-10-29).**
  - **Truncated text restored:** six base abilities had been cut at 9,000 characters: Summon, Create, Alternate Divinations, Illusion, Geomancing and Control Weather. Their full text is back from the bundle.
  - **Geomancing:** split into the general rules plus "Geomancing: <Air/Earth/Fire/Metal/Plant/Water> package". "Add all from the wiki" skips the packages, which you add one at a time.
  - **Existing characters:** they keep the base-ability text they already saved.
- **Shapeshift tab: built 2026-10-31** (see its section). Still pinned: shapeshifting companions or allies, and shapeshifting while possessing.

- **Tab toggles (2026-10-29).**
  - Per character in `ch.tabsOff` (`{tabKey:true}` = hidden), set with the ⚙ Tabs button on the tab bar (`A.tabsCfg`).
  - `TAB_LOCKED` keeps Sheet, Build and Save & print. A group with no shown tabs loses its button.
  - A link to a hidden tab still opens it, shown in italics while you're there (`tabsShown`).
- **Possession (built 2026-10-29).** Spec: `wraith-possession-spec.md`, with the rules checked against the Wraith's Possession (Su) in the wiki bundle (classes part 5).
  - **Data:** `ch.possess` = `{host, mode, willing, lengthen, at, held}`. `ch.possessLvl` is a wraith-level formula; `ch.possessCollective` defaults to false. Companions gain `cr` and `tempHost`, and there's a new kind, "Creature to possess" (`host`).
  - **Engine:** `derive()` is a wrapper. It runs `deriveCore(ch, null)`, then, while actively possessing, `deriveCore(possView(ch, H), H)` with `H = compStats(host, V, {bab: wraith BAB})`.
    - `possView` takes away the wraith's armor and shield, its physical modifiers (`POSS_PHYS` targets and the armor/deflection/resistance/shield/natural-armor types), its movement and its DR. It uses the host's size and speed.
    - From the host: Str, Dex and Con; AC, Fort and Ref, with conditions on top; HP; natural attacks (`D.hostAtk`).
  - **Conditions:** `MIND_CONDS` stay with the wraith. The wraith's body conditions are kept in `possess.held` and come back on leaving; the host's body conditions stay with it. A slain host gives Dazed.
  - **Costs and durations:** a spell point comes out of the Spell points resource for an active or unwilling possession. Switching to a cohort under the Collective option is free. Durations come from `possTier` / `POSS_DUR` / `durFill`. Host abilities are gated by their (Ex)/(Su)/(Sp) tags.
  - **UI:** the Possession tab (`rPoss`) is in the Play group. It's off unless the character has a Wraith class (`TAB_DEFAULT`). The Sheet tab shows a strip (`possStrip`); damage and healing go to the host (`hpObj`); the header shows a tag; the print view gets a line. Formulas can use `wlvl`.
  - **Not built:** the extra spell point cost after a failed attempt, Greater Possession, the host's racial skill bonuses, and host DR/immunities as numbers (they stay as text).

- **Tradition base spheres (reported 2026-10-28, fixed).**
  - **Issue:** a tradition could only grant a base sphere if its name ended in "sphere" or matched the sphere name. On the Talents tab, the base sphere's own row also looked like an extra talent sitting above its base abilities.
  - **Fix, Traditions tab:** a talent grant has a **"Base sphere"** checkbox (`data-grbase`, sets `role:'sphere'`). It fills in the name ("Life sphere") and the wiki base abilities.
  - **Fix, Talents tab:** a base sphere shows as a header line (`details.basehead`: tags + Edit) above its base abilities. Base abilities start open while the list is empty, so "Add all from the wiki" is in view.

- **Bug sweep (2026-10-27).** Three reviewers went through the whole file; all confirmed bugs are fixed and tested.
  - **Rules:**
    - The at-least-1-hp-per-HD floor now uses the hp each level actually gives.
    - Combat Expertise affects melee only.
    - Ability **damage** gives −1 per 2 points on the modifier; **drain** lowers the score. These are separate fields: `abilDmg` and `abilDrain`.
    - Bone material now works on shields.
    - A worse condition replaces the milder one: `COND_WORSE`, `condCovered`.
    - Negative levels also lower initiative.
    - `sanitizeChar` checks the enum fields and drops null rows.
  - **UI:**
    - The caret and selection survive a repaint.
    - Level-up Back keeps the class picked from the list, and the HP step checks the die size.
    - Gear, picks and grants get stable ids (`ensureIds`), so open rows follow their item.
    - Deleting a toggle or house rule frees the damage reduction tied to it.
    - Importing table rules remaps modifiers to rules with the same name.
    - Range and duration fields accept plain words.
    - Resources never show more than their max.
    - An empty or invalid import says so.
  - **Known, left as is:** two-weapon penalties apply to every manufactured weapon while two-weapon fighting is on.

- **Color themes, per character (2026-11-01).** "◐ Theme" on the tab bar, next to ⚙ Tabs (`A.themeCfg`).
  - **Data:** `ch.theme = {preset, c: {token: '#rrggbb'}, name?}`; no theme = the standard dark colors. `themeClean`
    (also in `sanitizeChar`) keeps only known presets and 6-digit hex colors, so imported files can't inject CSS.
  - **Tokens:** the 19 CSS variables in `THEME_KEYS` (`--ground` … `--warn`, plus the new `--bad-deep`, which
    replaced the one hard-coded color, active condition chips). `applyTheme` sets them on `<html>` in `render()`;
    the Characters screen always uses the standard colors. Printing stays black on white.
  - **Presets** (`THEMES`): Dark (standard), Light, High contrast, Parchment, Midnight, Forest, Ember, Violet.
    Most are generated by `themeFrom(background, text, accent)`, which the "Quick colors" pickers also use.
  - **Dialog:** presets, quick colors, "Fine-tune every color" (all 19), live preview, readability warnings
    (`themeWarn`: WCAG contrast, 4.5:1 for text, 3:1 for accents and labels), Export/Import theme
    (`{app:'spheres-sheet-theme', name, preset, c}`), Back to standard. Cancel restores the old colors.
    All 8 presets pass the readability check.
- **Example characters (2026-11-01).** Both level 12, both in the "Examples" campaign.
  - **Ilyra Voss, Incanter 12 (human):** Destruction sphere specialization (3 points: bonus sphere, +1 CL via
    `cl.sphere.destruction`, Intense Magic; bonus feats left at 4, 8, 12). Casting tradition Ashwright Academy:
    4 general drawbacks, Easy Focus boon, Energy Focus (fire) → +5 spell points, +1 talent; it grants
    Protection + Armored Magic (the 2 casting bonus talents). 21 magic talents (12 + 6 bonus + 2 + 1).
    Spell points 29. Fire and searing blast actions, Explosive Orb, Summon, Aegis (turns on a toggle whose
    deflection beats her ring), conjuration companion Ember (Powerful + Armored Companion modifiers), two
    shapeshift forms (Avian, Blank + Size Change) with Lingering and Mass Alteration, slots, a wand with
    charges, a handy haversack, and the Ember theme.
  - **Tova Rask, Striker 12 (half-orc):** expert, Con practitioner. Boxing from Bare Knuckles, Brute and Unarmored
    Training from her martial tradition (Ironhand Pit), Athletics (Run package). Extra Skill Talent ×2 → Bluster
    (Intimidate) + Frightening Threat. Free ranks: 10 Acrobatics, 10 Intimidate. 12 unarmed-sphere talents → 2d6
    unarmed strike, amulet of mighty fists +1 flaming. AC bonus = min(Con, level) as an untyped AC modifier
    (a separate CMD modifier of the same size, since the class feature adds to AC and CMD; untyped AC no longer reaches CMD by itself, 2026-11-11). Tension resource (max Con + level/3 + 2 for
    High Tension ×2), tension actions that turn on toggles, Power Attack, Tight Guard, Haste.
  - **Rules note:** the sheet counts magic item Int (a headband) toward skill ranks per level, so Ilyra's budget
    shows 156; strict Pathfinder gives 132 (a headband grants ranks only in specific skills). She spends 128.
    Not changed; flag it if the table cares.
- **QOL review:** see `QOL_HANDOFF.md`. Done: all of Priority 1 (the Bren item is moot: the example was replaced); 2.1 (grouped tabs); 2.3 (Gear/Notes split); 3.1 and 3.2; Priority 4; Priority 5; 6.2–6.4.
  - Kept by choice: Sheet order (2.2), removal confirmations (6.1), separate tabs (2.4).

- **Sphere effects on actions (2026-11-01).** An optional "Effect" section in each action's editor (`fxEditor`).
  - **Data (typed dice, 2026-11-01):** `a.fx = {atk: ''|rtouch|mtouch|ranged|melee, dmg, dtype, area}` where `dmg` is typed dice
    (`1d8`, `5d4+2`, `2d6+1d4`), read by `diceParse`/`diceText`. Formulas work like in other fields, no braces needed:
    `ceil(cl/2)d6+floor(lvl/2)`, `(2+3)d(2*4)`. A `d` is a die when it starts a term or follows a number or `)`, and is followed
    by a number or `(`; so names like `dc`, `dex`, `medium` stay names, and a bare name before the d needs parentheses: `(hd)d6`
    (`hdd6` is refused). Braces still work (`{ceil(cl/2)}d6`) and are still how Area and notes take formulas.
    `a.aug = [{id, name, grp, on, cost, add (typed extra damage), addType (its own damage type; blank or the same type = same roll),
    n (replaces the first dice term's count), die (replaces its size, text like d8), dtype, area, save, atk ('' keep, 'none'), note}]`.
    Extra damage of another type is a separate pool: the card reads "1d8 fire + 5d4 acid" and Roll20 rolls each pool on its own.
    Old saves (`fx.n/die/flat`, `aug.nAdd/flat`) are converted by `fxMigrate` in `sanitizeChar`. Reported by the owner: a Scholar
    flashbang (1d8) with an Ooze option (+5d4) couldn't mix die sizes, and the die list was too rigid.
    Augments work without `fx` too (cost and notes only, e.g. Summon's "Lasts without concentration"). `sanitizeChar` checks both.
  - **Engine:** `actVars(a)`: when the action names a magic sphere, `cl` (and close/medium/long/durcl) use that sphere's
    caster level, for the effect and for the action's range, duration, cost and custom DC. `fxCalc(a,V)` applies the augments
    that are on, in order, and returns {hit, dmg, dtype, area, save, notes, cost, names, line}. Area and notes take formulas
    in braces: `{10+5*floor(cl/5)}-ft. burst` (`fxFill`). Attack bonus = BAB + Dex (ranged) or Str (melee) + size + attack modifiers.
  - **Sheet:** the action card shows the effect line in bold ("Ranged touch +8 · 7d6+6 fire"), augment chips (`augChips`,
    `A.augTog`: one per `grp` at a time, the owner's choice of toggles on the card), and notes. Use spends base + augment costs.
  - **Presets:** `FXBASE` (Destructive blast: 1d6 per odd CL, ranged touch; Damage (blank)) and `FXAUG` (one die per CL for a
    spell point; Fire, Frost, Electric, Acid, Thunder, Force and Searing Blast; Explosive Orb, Energy Sphere, Chain Blast,
    Energy Wall), all from the wiki's Destruction page.
  - Formula previews (`fF(path,label,soft,actionIndex)`, `data-fv`) use the action's sphere caster level too.
  - The augment editor shows On, name, group, cost, extra damage (+ its type) and notes; the replace fields (dice count, die size,
    damage type, attack roll, save, area) fold under "More" (`aum-<id>`). Remove is a button at the bottom of each augment.
  - Owner feedback (2026-11-01): "a bit awkward", augments can feel confusing; to playtest before more changes. Labels on the card's
    augment groups were offered and declined. Roll20 export: keep as is for now and see how it goes (the Skills dropdown works well).
- **Sphere-specific drawbacks on the sphere's card (2026-11-02).** Data unchanged: they're still in
  `traditions.casting.drawbacks` with `kind:'sphere'` and `sphere`, so the +1 magic talent each, tradition export/import and old
  saves work as before. Shown under the base sphere's header (`sphDbLines`: "Drawback: name, notes") and edited inside the header,
  above the notes (`sphDbEdit`, `A.sphDbAdd`/`sphDbDel`), on magic spheres or any sphere that has one. The Traditions tab lists
  general drawbacks only, with a summary line of the sphere ones; a sphere drawback with no sphere named still shows there to be
  assigned. Renaming a sphere carries its drawbacks.
  - **Talents it gives (2026-11-02):** a sphere drawback's `weight` (the same field general drawbacks use for "Counts as") is
    now its number of bonus magic talents, default 1, for the rare ones that give more. Edited beside its name on the sphere
    card; the line shows "N talents" above 1. (Before this, sphere drawbacks always counted 1 whatever `weight` held.)
  - **Combat and skill spheres too (2026-11-02):** every sphere card has the drawback box. Magic sphere drawbacks stay in the
    casting tradition (magic talents, only with the tradition on). Combat and skill sphere drawbacks are stored in
    `ch.sphDrawbacks = [{id, name, sphere, weight, notes, tk: 'combat'|'skill'}]` and add their `weight` in bonus talents to the
    expected total, no tradition needed (wiki: "Spheres of Might allows you to take drawbacks in return for additional talents in
    a given sphere"; Guile: "Usually a drawback's benefit is a talent from the same sphere"). `sphDbs(k)` returns both kinds
    with their data path; `A.sphDbAdd` picks the store by `sphereKind(k)`; `A.sphDbDel` takes `data-src` (cast/own).
- **Resources that empty on a rest (2026-11-02).** `reset` can also be `short0` ("Empties on a short rest", and on a long rest) or
  `long0` ("Empties on a long rest"), for pools that build up (tension, delayed damage). Rests report what they emptied.
  Tova's Tension uses `short0`.
- **Base sphere detection fixed (2026-11-02).** `roleOf` used to call any talent with the word "sphere" in its name a base sphere
  ("Energy Sphere", a Destruction blast shape, was labeled one). Now: with a sphere filled in, only "<sphere>" or "<sphere>
  sphere"; without one, "X sphere" when X is a sphere in the wiki library. An explicit "Counts as" (`p.role`) always wins.
- **Point buy (2026-11-02).** "Point buy" beside the Ability scores heading on Build (`A.pointBuy`): Pathfinder 1e costs
  (7 = −4 … 10 = 0 … 18 = 17) for the base scores, 7–18, a running total from 0 (race- and budget-neutral, by the owner's
  choice; the usual budgets are listed as a note), All 10s, and "Use these scores" sets `ch.abil` (racial and level +1s stay
  separate; Undo works). Scores outside 7–18 start the dialog at 10.
- **"Parties you're in" (2026-11-02).** A list on the Characters screen (`partiesInCard`, signed in only, hidden when empty):
  each party with buttons to open your characters in it. Built from `homeList()`: local copies read `ch.parties` directly;
  the account's list record now also stores `parties: [{pid, name}]` (no codes; `partyNames`, `cloudRec`, `SheetCloud.list`),
  filled in the next time each character saves. No extra reads, no rules change (the character rule only checks z/json).
- **Bug hunt (2026-11-02, four reviewers; every fix re-tested).**
  - **Dice and Roll20:** only a number, (formula) or one name may follow the d ("1d6 per caster level" used to make a d72);
    counts capped at 500; Roll20 rolls only text that reads as dice (`r20dice`), other weapon/property dice print as words; a
    save shows even without a DC; total costs never go below 0; augment groups match ignoring case/spaces; `dc`/`mdc` use the
    sphere's DC in an action's formulas; no Skills macro when there are no skills. Old augments' "more dice" (`nAdd`) is kept
    (adds to the main dice, as originally), so converted saves keep their old damage.
  - **Rules:** sphere drawbacks count only once you have the sphere (blank sphere: counted, as before), magic ones with or
    without a casting tradition (wiki: a caster can take one when gaining the sphere); combat/skill drawbacks for spheres you
    don't have are listed on the Talents tab, magic ones stay editable on Traditions. A drawback's bonus talents don't count
    for skill ranks (`sphRankTalents`; wiki "Counting Bonus Talents"). Craft/Profession/Perform/Artistry/Lore have no
    automatic associated skill (`SK_GENERIC`: Craft (alchemy) ≠ Craft (traps)). Level-up doesn't top up pools that start
    empty. Print labels for short0/long0. `roleOf` accepts "base" wording and compares like sphere names; "X sphere" with no
    sphere filled in counts as before. Sphere names that differ only in capitals merge (`normSph` in `render`).
  - **Security (rules + client):** new party and share ids start with the creator's uid (a deleted party or a stopped link
    can't be re-created by someone else); parties record `owner`; non-owner GMs can only add/remove themselves; "New GM
    invite link"; member/sheet/share docs have field allow-lists and size caps, and a member's id must match its `charId`;
    imports and backups drop `share`/`parties` (`noLinks`), Export JSON leaves them out; a party that refuses a character
    (removed or deleted) is dropped from it with a notice; no email as the player name; the viewer blocks drag-and-drop;
    `memberCard` tolerates malformed members; a pending save goes out before the viewer opens.
  - **Robustness/UI:** `sanitizeChar` cleans nested lists (drawbacks, boons, log, companion abil/attacks/mods/traits,
    weapon props), forces names/spheres to strings, normalizes resource resets, and uses own-key checks (`own`) so
    "constructor"/"__proto__" can't pass as a theme, condition, size or form. `paint` catches a drawing failure and falls back
    to the Characters screen with a message (`renderFailed`) instead of a blank page. Undo never changes share/party state.
    Importing a character already in the list makes a separate copy. The theme preview survives repaints (`UI.themeDlg`).
    Print shows action effects, drawbacks, boons and sphere drawbacks. Dice fields have accessible names.
  - **Not changed (noted):** an empty breakdown button on maneuver rows. (Fixed 2026-11-08, see "Playtest batch": focus
    after changing an associated skill, unlabelled text boxes, the level-up skill step and new talents, spheres sharing a
    skill, Athletics Leap + Run, History and drawbacks, one invite code making many member records.)
- **Playtest batch (2026-11-08).** Requests from the table, plus the small fixes left on the list.
  - **Trade overlap +4** (Vocation sphere, "Trade Talents": an overlapping class skill from two (trade) talents that you don't
    swap out gives +4 instead of +3; swaps are limited to 1 per 2 trade talents). `traditions.trade.plus4` = [skill ids], ticked
    in "Overlapping class skills" on the trade card (only skills the tradition makes class skills; only while it replaces
    class skills). `deriveCore` builds `cs4` next to `cs`; class skill lines read "Class skill (trade overlap)" +4, Craft/Perform
    lines follow their base skill; `D.csFrom` says "(overlap, +4)". The swap limit is shown as text, not enforced.
  - **A skill using another ability:** `ch.skillAbil = {skill id: {a, why, sit}}` (in `blankChar`; `sanitizeChar` keeps only
    valid abilities, `why` ≤ 200). The Skills tab's Ability cell is a button (`skAbCell`) opening `A.skAbil` (ability, why, "only
    sometimes", "Back to X"). Always: the skill uses that ability, the line reads "Str (instead of Cha: why)", the cell is marked
    *. Only sometimes: the total doesn't change; `skAbSit(D, …)` adds a situational line "+4 Str instead of Cha (why)" shown
    under the skill (and in Roll20 cards with the other situational bonuses). Works for extra Craft/Perform/… lines too;
    custom skills already pick their ability.
  - **Extra Magic / Combat / Skill Talent feats** count toward "Talents you get" by themselves (`xtalFeats`: feat picks
    named "Extra … Talent", "Times taken" counts; `D.xtal`). Old workarounds are pointed out on the Build tab:
    a class's Bonus talents above 0 ("Lower Bonus talents by N", `xtalFix`) and free talents (Bonus talent / free base sphere)
    whose name or notes mention an Extra Talent feat ("Count them as normal talents", `xtalFree`). Tova's example now counts
    Bluster and Frightening Threat as normal talents (14 / 14).
  - **Shared associated skill:** highest sphere wins (see "Free skill ranks from spheres"). **Athletics** may list Acrobatics
    twice (Leap and Run packages: `SSK.athletics.dup = {acro: 2}`), which gives the shared-skill competence bonus.
  - **Level-up order:** Class, Hit points, Feats & talents, Skills, Review (the skills step sees the new spheres).
  - **Focus:** after choosing or removing an associated skill the keyboard stays on that skill's box (or the "add" box),
    without scrolling (`UI.focusSel`, checked first in `restoreUI`).
  - **Labels:** card notes, the import box, the class-list search and the level-up hit points box have accessible names.
  - **History** records drawbacks and boons (`db:` / `bn:` keys; ids added by `ensureIds`). A history started earlier takes
    the ones already there as known once (`ch.histDb`), so they aren't listed as new.
  - **Party members (database rule):** a member record can only be created for a character saved in the player's account
    (`exists(users/{uid}/characters/{charId})`), so one invite code can't make endless records. Joining saves the character
    to the account first. **The rules are published by the GitHub deploy** (since 2026-11-12, after the one-time setup in "GitHub and automatic deploys"; by hand: `firebase deploy --only firestore`).
    The site change works with the old rules too, so the order doesn't matter.
  - **GitHub workflow:** `actions/checkout@v5`, `actions/setup-node@v5` (the v4 ones ran on Node 20, which GitHub is retiring).
- **Quick fixes (2026-11-08).**
  - **Weapon rows closing (owner's report):** a weapon's "Special abilities" section used the same `data-keep` key as the
    weapon's row (`wp-<id>`). `snapUI` stores open states by key, so the closed section overwrote the open row and every
    edit closed the weapon (and lost the keyboard focus). The section is now `wpp-<id>`; `wpropAdd` opens it with
    `UI.openNew='wpp-'+id`. **Rule: every `data-keep` key must be unique on a tab.** An audit (all tabs, both examples, every
    `<details>` open) found no other duplicates.
  - **Combat maneuver rows** (kind `cmb`, no dice) no longer draw an empty damage button on the Sheet.
  - **Temporary talents:** see above (Actions tab tag).
- **Sheet tab layout (2026-11-01):** the Companions card moved from the right column to the left, under Spheres, to balance the columns.
  - Ilyra's four blast actions became one "Destructive blast" with augments (Fire Blast on by default).
- **Roll20 export (2026-11-01).** A "Roll20 macros" card on Save & print (`roll20Card`, `roll20Macros`). Free accounts only:
  no Mod (API) scripts, since some of the table's GMs don't have Pro; Roll20 has no way for outside sites to write into a game.
  - **One macro per roll** (owner's choice; no chat menu): Init (with `&{tracker}`), Saves (a dropdown like Skills: pick one
    save and only it rolls, with its situational bonuses in the card; changed 2026-11-02 because rolling all three confused players), Checks (CMB, CMD,
    concentration, magic skill check, DCs), Skills (one dropdown of every usable skill; uses `&#125;`-escaped query options, so
    it must be pasted as a character Ability), one per weapon (full attack: each hit with crit-range highlight `cs>N`, a
    confirmation roll and damage with always-on special ability dice), and one per action (attack, damage, area, save/DC,
    range, duration, notes) using the augments switched on now; its suggested name includes them so versions get distinct names.
  - Every macro uses Roll20's built-in `default` template and asks for an extra modifier (`?{Modifier|0}`,
    `?{Attack modifier|0}`, `?{Damage modifier|0}`). Text from the sheet goes through `r20t` (braces, `[[`, `|` neutralized).
  - Copy buttons (`copyText`: clipboard API, `execCommand` fallback), "Show the text" for manual copying, Download all (.txt),
    step-by-step instructions, and a warning when toggles or conditions are on (their bonuses are baked in).
  - **Not yet tested in a real Roll20 game.** The owner will paste the examples' macros and report back. The Skills macro is the
    likeliest to need a fix (nested query escaping).
- **Share links and parties (2026-11-02; released to everyone the same day).** Controlled by `BETA_ALL` (now true); with it
  false, the features only show with `?beta` (remembered in localStorage `spheres-beta`; `?beta=0` turns it off). Share links
  and invite links work regardless.
  - **Owner's decisions:** only GMs see the dashboard (players never see each other); share links open for anyone with the link,
    read-only; GMs can open full sheets read-only; a character can be in several parties; GMs never edit players' sheets.
  - **Database (`firestore.rules`):** `users/{uid}/characters` unchanged. `shares/{id}`: get by anyone, no list, owner-only
    write (`owner` field). `parties/{pid}` {name, gms[], code, gmCode, by}: only GMs read; a GM edits; anyone can add only
    themselves to `gms` by writing `gmJoin` = `gmCode`. `parties/{pid}/members/{uid_charId}`: the player creates it with the
    current `code`, updates keep the same code, GMs read and delete. `parties/{pid}/sheets/{uid_charId}`: the full copy, only
    while a member doc exists, GMs read. Codes and ids: 22 random characters (`SheetCloud.rnd`).
  - **Client:** `SheetCloud.share*/party*/member*/sheet*/watchMembers` in the module. `publishCopies(c)` runs after each
    successful account save (never blocks it): share copy at most every 60 s, party summary (`partySummary`) only when it
    changes, full sheet copy at most every 30 s, all flushed when the tab is hidden. Copies go through `copyRec`, which strips
    `share` and `parties` (no invite codes in copies). `ch.share = {id, uid}`, `ch.parties = [{pid, code, name, uid}]`;
    only entries whose `uid` is the signed-in user are used (imports and duplicates can't write over someone else's copies;
    Duplicate clears both).
  - **Read-only viewer:** `roOpen`/`roExit`, `UI.ro`; `save`, `cloudPush`, `syncOpen`, `undo`, `histNow` and the change/input
    handlers do nothing while it's on; `roLock` disables every field and every button except `RO_OK` (breakdowns, folding).
  - **Links:** `?share=ID`, `?join=PID&code=…&n=Name&beta=1`, `?gmjoin=…` are read into `LINK` and removed from the address.
    `linkGo()` opens the viewer, or (after sign-in) asks which character joins / confirms becoming a GM.
  - **UI:** Characters screen "Parties you run" (`partiesCard`: create, open, player and GM invite links, rename, new invite
    link, stop being a GM, delete); dashboard (`partyHTML`, `memberCard`, live via `watchMembers`), each card with Open sheet
    and Remove (Remove also changes the player invite code so the old link can't re-add them); Save & print "Share and
    parties" (`shareCard`: make, copy or stop a share link; leave a party).
  - **Tests:** `tests/rules-check.js` (69 checks of the rules) and `tests/party-check.js` (31 end-to-end checks with four
    browsers: GM, player, signed-out share viewer, second GM), both against the Firebase emulators (`?emu` on localhost
    points the page at them; never active on the real site). Commands at the top of each file.
  - **Deploying:** `firebase deploy` sends the page and the rules together. Test on the live site with `?beta` and two Google
    accounts before setting `BETA_ALL`.
  - **Tested live by the owner (2026-11-02):** deployed with the new rules; GM in a normal window, player in an incognito window
    (one Google sign-in per browser profile, so two accounts need separate profiles, browsers or a private window). Joining,
    live HP changes on the dashboard and opening the sheet read-only all worked.
  - **Released to everyone (2026-11-02):** `BETA_ALL=true` at the owner's request (the players know the sheet is in heavy testing).
    The cards still carry a "beta" tag. Invite links no longer add `&beta=1`. To hide the features again, set `BETA_ALL=false`
    and redeploy; existing parties and share links keep working.
- **Feature roadmap (agreed with the owner, 2026-11-01).** Done: new examples, skill sphere ranks, color themes, automated
  checks, sphere effects, Roll20 export, share links and parties (beta). Still to discuss:
  - **Talent descriptions: phase 1 built 2026-11-06** (see "Wiki descriptions" under "How the sheet is built"; the
    numbers below were the plan, the built ones are there). Decisions agreed with the owner:
    - **Scope (phase 1):** all sphere talents (magic, combat, skill), Equipment sphere talents (in
      `09-items-equipment`), and tradition drawbacks and boons (in `08-traditions`). Feats aren't included.
    - **Text:** the Ultimate version only; each page's `**Tab: Original**` part is skipped.
    - **Size (measured from the Oct 2026 bundle):** about 4,000 sphere talents in 68 spheres, 3.5 MB raw, about 0.9 MB gzipped
      (the earlier 6.1 MB figure counted the Original copies too). One sphere is about 30–80 KB; Tinker is the largest (~290 KB raw).
    - **Wiki layout:** talents are `####` headings under any heading (level 1–3) containing "Talents" (but not
      "Talent Types"); tags sit in the heading (`(ghost strike)`, `[utility]`, source like `[Gravecaller's HB]`).
    - **Build:** a script (kept outside `public/`) reads the bundle and writes `public/talents/<sphere>.json`
      (name, type tags, source, section normal/advanced/legendary, markdown, wiki link) plus `public/talents/index.json`
      (all names, sphere, tags; ~150 KB). Rerun only when the wiki bundle updates.
    - **Sheet:** fetch a sphere's file on demand (when a talent row opens) and cache it; show the description
      in the row using the `#baseLib` renderer. Matching is forgiving (case, punctuation, `(…)`/`[…]` ignored); unmatched
      picks show "Couldn't find this talent" with a search to link it, saved as `p.ref` (a new, optional field).
    - **Downloaded file (file://):** can't fetch, so it shows the wiki link instead. (Offline mode isn't wanted.)
    - **Tests:** new `check.js` checks (descriptions load, matching, not-found, file:// fallback) and checks on the
      build output (talent counts per sphere, no empty descriptions).
    - **Deploy:** upload the `talents/` folder only when the wiki changes; normal updates stay one file.
    - **Matching test on the examples (2026-11-06):** sphere talents matched; base abilities are already in `#baseLib`;
      misses were an Equipment talent, a drawback (Energy Focus), and "Summon Ember" (not in the wiki under that name).
    - **Built differently from the plan:** a downloaded sheet loads the text from the website when online (CORS header),
      rather than only showing a link; base sphere picks keep using `#baseLib`.
    - **Tested with Anima (Wraith, Nature sphere), 2026-11-06:** Create Nature (4.4 KB of text), Earth Mastery, Nature Lord
      and Expanded Geomancing match; "Expanded Geomancy" (misspelt) suggests Expanded Geomancing first; Consciousness
      Linked, Innate Curse and Anima's other general drawbacks match; "Drawback Feat boon" matches the Drawback Feat boon. Anima's notes repeat the wiki text on most talents, so
      "Clear my notes" shows there.
    - **Deployed 2026-11-06;** the owner confirmed the talent text shows on the live site.
    - **Phase 2 built 2026-11-06** (owner's choices: search in both the Talents tab and level-up, plus a Browse list on each
      sphere card). See "Adding talents from the wiki" under "Wiki descriptions".
    - **Not covered:** feats; talents typed on the Feats & features tab; martial-tradition drawbacks (the sheet has no
      list for them; the 157 martial sphere drawbacks are in `drawbacks.json` for later).
  - **Feats from the wiki: low priority (owner, 2026-11-06).** The table uses both Spheres feats and core Pathfinder 1e feats,
    and the wiki bundle only has the Spheres ones, so a feat library would always be incomplete. Revisit only with a source
    for PF1e feats too. Martial-tradition drawbacks (already in `drawbacks.json`) could still get a list on their own.
  - **Archetypes from the wiki (watch the size):** same approach; the lightest version records the name, the
    replaced features and a wiki link.
  - **Pinned, low priority:** Mythic (the table doesn't play it). Not wanted: an installable app / offline mode.
- Spell points tracker: **already automatic** (corrected 2026-11-06): level-up adds a Spell points resource (max `spmax`) when a
  casting class arrives, and Martial focus for a martial one.
