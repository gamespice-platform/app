The GameSpice App's releases, newest first. A version here is the one in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json`; the release workflow refuses a tag that disagrees with `tauri.conf.json`.

## 0.6.1

- Changed: the server browser's favourite button now sits beside Monitor and Join on the right, styled as an outlined button with a label.

## 0.6.0

- New: a redesigned app. A grouped sidebar with a quick jump (Ctrl K), and the same page layout on every screen.
- New: the avatar editors were rebuilt, with a Studio, saved looks, favourites and compare. Items you do not own link to the store on the website.
- Fixed: two sandboxes that share a game folder could change it at once. A file you changed yourself now stays in place and stays tracked.
- Fixed: wearing a saved look no longer discards unsaved avatar edits.
- Fixed: security hardening of archive extraction, file paths, downloads, plugin folders and console commands, and crates updated for published advisories.
- Fixed: screens load on first open and file-heavy work no longer blocks the window.
- Fixed: your party stats showed an error, and Messages now fills the window.
- Fixed: the Workshop shows its packs when you are signed out, with a sign-in prompt for subscribing.
- Fixed: an avatar editor whose data the site fails to send now says so plainly and offers to try again.
- Fixed: the Linux install script no longer accepts ARM computers for which no release is built.
- Fixed: wording on Friends, RCON, Console and catalogue screens, and "1 subscriber".
- Fixed: uninstalling a game or changing a sandbox's mods is refused while another action is writing those files, and an install or staging cut short by a crash is recovered on the next start.

## 0.5.28

- Fixed: on Android, Play with no server opened the game's listing page instead of the game. It now opens GameSpice's solo player for that game and starts it on arrival.
- Fixed: the update check found nothing on a phone, so no notice ever appeared. With the site silent it now asks the app's GitHub releases, and the banner's Get it button opens the release page, where the APK is.

## 0.5.27

- Fixed: widening a filter (for example unticking a game on the Favourites tab) kept showing the old rows: the header said 5 servers and the table drew 1. The row window now sees the new count straight away.

## 0.5.26

- Fixed: the monitor's chat and alerts showed blank "joined." and "left." entries. They were players still connecting, which servers list without a name. Blank names are ignored; the join shows once the name appears.

## 0.5.25

- Fixed: the monitor's side panel cut off its Chat tab. The four tabs no longer carry icons, so all of them fit.

## 0.5.24

- Fixed: filtering a scrolled server list loaded more servers, because the browser's own scroll adjustment when the list shrank counted as you scrolling. Only scrolling down counts now, and a new filter starts the list at the top.

## 0.5.23

- Fixed: resizing or maximizing the app so the end of the server list is on screen now loads the next page, without needing a scroll. A resize in the middle of the list still loads nothing.

## 0.5.22

- Fixed: the server browser loaded more servers on any scroll, wherever you were in the list, which caused lag. The next page now loads only when you reach the bottom (within about 120 px of the end) instead of 1500 px early.

## 0.5.20

- Fixed: the server browser pages only when you scroll, no longer lists a server twice, and renders only the rows in view.
- New: the monitor has a Notifications tab with per-server alert rules, shown through the system's notifications.
- New: opt-in estimated latency (Settings, Servers, off by default). Downloads the free IP2Location LITE database (CC BY-SA 4.0, attribution shown) with your own download token and a configurable https source, keeps it in the app data dir with progress, size and last-updated, refreshes it monthly, and shows `~45 ms est.` beside servers using website-city's distance formula. Server and own addresses are looked up locally; off means no download and no lookups, and Delete database removes it. See `docs/geo-latency.md`.

## 0.5.19

- Fixed: the release gate. The exec manifests are signed by the real exec key, Forge and NeoForge installer flags are verified, and Quilt servers install through a signed exec step. 0.5.18 stopped at the gate and was never built.

## 0.5.18

- Changed: Downloads says what a game row is. An engine update reads "Godot engine 1.2026…" with "Engine update from <old version> · used by <your games>", a game reads "Game install" or "Game update from <old version>", and the expanded details add Version, Previous version, Platform, Used by and whether it was an automatic update or a manual request.

- New: the monitor's Players table sorts by any column (click a header), and a new Vars tab lists every server variable with a filter and sortable Var and Value columns; Rules moved out of Details into it.

- New: the monitor's latency line is coloured by height (green under 90 ms, yellow, orange, red from 300 ms), so spikes stand out.
- New: the monitor window's Join button opens the main window's server page and starts the Play dialog straight away. For games started through an installed client, a per-game "Never ask me again" box in the Connect step makes a quick Join connect immediately (kept on this device only).
- New: screens for mods from other sites, as ready-made pieces for the Mods page: paste field with progress and Undo, confirm step for opened links, setup and edit dialogs for the link handlers (nxm, curseforge, modrinth, ror2mm, prismlauncher; nothing is replaced without an explicit tick), provider key panel, and a file picker with folder tri-state, search, presets and remembered layout. Installs from a chosen set of files work. Not on a page yet.

- New: backend for mods from other sites (no screens yet). Paste or drop a Modrinth, Thunderstore or GitHub link or a direct .zip/.jar and the core resolves, downloads, verifies (sha512 or sha256 where the site publishes one) and adds it as a library mod; CurseForge, Nexus and mod.io are recognised but stay off until the TMC AdminCP enables them. Links opened from the OS (nxm, curseforge, modrinth, ror2mm, prismlauncher) only ever show a confirm step. New setting `externalMaxDownloadMb` (0, the default, is unlimited).
- New: CurseForge and mod.io links resolve through the TMC site, which holds our API keys, so no key is ever in the app; they stay off until the site enables them. Nexus Mods uses your own API key, kept in the OS keychain (an encrypted file with a notice when there is none) and never shown back. Free Nexus accounts install from "Download with manager" links.
- Fixed: setting the download limit to 0 now really means unlimited (there was a hidden 32 GiB cap).
- New: game versions and loaders. A sandbox picks its game version, loader and loader build from the website's catalog (cached, with an offline banner, a stale cache and a compiled snapshot behind it); the plan preview lists every step and the full argv of any installer; an installer that runs a program needs consent and a signature by a built-in exec key; loader builds are installed once into shared, sealed layers and deployed through the ledger, so undo restores the folder byte for byte. Deploy reports each plan step (`deploy://plan-step`) to the progress view. A hardlink deploy seals the shared layer's files read-only, so an edit through one sandbox cannot change another's. A consent no longer replays onto a plan whose hash has changed. See `docs/loaders-and-versions.md`.
- New: release CI runs `manifests:check --release` before any build, so a tag with placeholder markers or the test exec key stops there (`docs/loader-manifests.md`, "What blocks a release").
- New: a full Linux installer, `curl -fsSL https://gamespice.net/install.sh | sh`. It detects the distribution, package manager, immutable roots, WSL, containers, Wayland/X11 and FUSE; offers the right prerequisite command without ever running `sudo` unasked; installs the AppImage per-user so the app updates itself; verifies `checksums.txt` (and the minisign signature when `minisign` is present); and registers the launcher, the full GameSpice hicolor icon set and `gs://`. Flags include `--uninstall`, `--dry-run`, `--channel beta`, `--system` and `--prefix`. Releases now attach `install.sh` and `GameSpice-App-icons.tar.gz`. See `docs/install-linux.md`; `scripts/install.test.sh` covers 20 distribution profiles.
- New: EXPERIMENTAL virtual-filesystem deployment for Minecraft Java on Windows. The injected hook now merges directory listings (`FindFirstFileW`/`ExW`/`FindNextFileW`/`FindClose`), answers `GetFileAttributesExW`, and follows `CreateProcessW`/`CreateProcessAsUserW` into child processes of the game. `usvfs-hooks` is on by default in the app, `tmc_usvfs.dll` is bundled beside the exe on Windows, Minecraft lists `usvfs` as supported (default stays Copy), and a game with kernel anti-cheat is refused it. Type-checked for Windows but not yet run on a real launch.
- Fixed: a Minecraft sandbox no longer deploys into the real `.minecraft`. A new sandbox gets its own folder under the app data `instances/` directory (`isolatedInstance` in `sandbox.json`), and an isolated game with no folder of its own now fails with a message instead of using the app-wide one. A sandbox made earlier with no folder needs Change once.
- New: a launch rule's `execSearch` lists per-platform places to find a launcher outside the game folder (`<programFiles>`, `<localAppData>`, `<appData>`, `~`, or a bare `PATH` name). Minecraft uses it for the official launcher on Windows, macOS and Linux; a miss lists what was searched.
- New: rules for about 380 more games (the rest of the Vortex, Mod Organizer 2, r2modman and Gale game lists), each with detection by Steam id, folder name and marker files. The README's games table is now generated by `scripts/gen-readme-games.py`.
- New: manager descriptors for Gale, GDLauncher, Modrinth App and Prism's .minecraft layout, one per Thunderstore loader for r2modman and Gale; Prism and r2modman descriptors updated.
- New: the `extract` step takes `stripSingleRoot`, which drops one wrapper folder when the whole archive sits under it; the Paradox rules use it so a mod zipped with or without its folder installs the same.
- New: `.7z` archives unpack through the same jail and caps as zips (pure-Rust `sevenz-rust2`); links, anti-items and encrypted archives are refused. Imports accept `.7z`. RAR is not supported.
- New: importing a Modrinth `.mrpack` or a CurseForge manifest zip. The overrides unpack through the usual jail and caps; an `.mrpack`'s listed files download through the queue (https, Modrinth's four allowed hosts, SHA-512 required) into a staging folder and are checked before they reach the mod. CurseForge mod files need CurseForge's keyed API and are listed as unresolved. 
- New: a sandbox exports as a Modrinth `.mrpack` (or a TMC share zip) into the downloads folder, by id only. The importer reads it back with matching hashes.
- New: Export .mrpack and Export share zip buttons on the sandbox screen.
- New: a plugin path root `prefix` for a Steam game's Proton/Wine prefix (Linux only), limited to an allowlist of user-data folders and jailed like the others. Rules for The Sims 4, The Sims 3 and Baldur's Gate 3.
- New: a `download` step can list `mirrors`; each passes the same https and host checks, a pinned SHA-256 is required, and it fails over only on a network error or a mismatch.
- Fixed: `rusqlite` 0.40 to 0.41 (bundled SQLite, `libsqlite3-sys` 0.38 to 0.39), which clears RUSTSEC-2026-0459; the advisory ignore is gone from `audit.toml`.
- New: `CREDITS.md` names the projects the rules were drafted from.

## 0.5.17

### Fixed

- Android: the app no longer crashes on launch. The first network call needed a certificate verifier that was never set up on Android and aborted the app; it now checks servers against built-in trusted roots (verification stays on).

## 0.5.16

### Fixed

- Stores: the built-in App downloads folder is created when it is missing, so a fresh install (or one whose folder was removed) no longer shows "This folder is missing" for it.
- Discover > Servers: scrolling no longer stalls. The fix is server-side (stable paging order); it takes effect when the site deploys it.

## 0.5.15

### Fixed

- Release builds: the bundled `tmc` build failed on Windows (Node could not read `packaging/tmc-cli.json` through a Git Bash path), so 0.5.13 and 0.5.14 never published installers. Nothing changes in the app itself.

## 0.5.14

- Changed: Library is now the single catalogue of every game and app: GameSpice games stand out with players, peak, servers and a play graph, plus small Quick play and Play solo buttons; Managed, Unmanaged and GameSpice tabs; install and uninstall; create a sandbox or open a workshop from the card. The Apps entry and the Play page are gone (their addresses redirect to Library).
- New: Library > Mods lists installed and imported mods for each game with sort, filter, enable/disable, update, uninstall, open folder and workshop page.
- Fixed: New sandbox now lists every game the app can manage, including Minecraft.
- Fixed: a Subscribed row that cannot be installed shows "Not installable" with Unsubscribe and Open page.
- Fixed: the Android build compiles again (autostart commands are desktop only).

## 0.5.13

- Fixed: the server table now has a horizontal scrollbar pinned to the bottom of the window when it is wider than the window (Windows had none).
- New: Servers > Favourites shows your TMC account favourites when signed in and local favourites when signed out; favouriting syncs to your account. Account favourites need the matching website update to be live; until then the list stays empty.
- New: the Console runs the `tmc` command-line tool in a terminal screen, signed in as the app user.
- New: Library > My apps lists your games with a Manage button for each: install folder and Find my games moved there from Settings > Games, which is now Settings > Downloads (the download cache location only). The old address redirects.
- New: release builds include the `tmc` command-line tool, so the Console works without a pip install. A bundled `tmc` wins over one on PATH; set `TMC_CLI_PATH` to use another. The installer grows by about 9 MB.


## 0.5.12

- Changed: the game cards on the Play page now carry the numbers the website's Games cards show: players now, the 24 hour peak and servers up as tiles, with a players-per-hour chart under them. The chart appears once the site sends the hourly history in the play page; until then the card says so instead of guessing.

## 0.5.11

- Fixed: starting a solo game with an installed game build that is too old no longer ends in a refusal after pressing Play. The chooser says so up front and defaults to the web build.

## 0.5.10

- Fixed: 0.5.9 shipped without the start-on-login backend; it is included here.
- Fixed: the mobile app loaded nothing ("The play center could not be loaded") when the build's API base variable was empty; an empty base now means the live site.

## 0.5.9

- Added: Settings → Startup → "Start GameSpice when I log in". Off by default.

## 0.5.8

- Fixed: a GameSpice notification card no longer takes focus, so it stops minimising the game you are playing.

## 0.5.7

- Fixed: 0.5.6 failed the release build's formatting check; same changes as 0.5.6, formatted.

## 0.5.6

- Changed: pressing Play on a game you have not installed now opens the chooser with "Install and play" ready (with a progress percentage), instead of silently opening the web build. With native installed, left click still launches native; right click always opens the chooser.
- Fixed: on Linux AppImage, native games inherited the AppImage's library paths, which could leave the game window gray. Games now start with a clean environment.
## 0.5.5

- Fixed: the server table cut off its right-hand columns in a narrow window; it now scrolls sideways.

## 0.5.4

- New: right-clicking the tray icon opens a small GameSpice-styled menu (Open, Play, Downloads, Settings, Quit) instead of the plain system menu.
- Fixed: "Show test notification" did nothing on Windows.
- Fixed: closing the window to the tray left the app unresponsive.

## 0.5.3

- Fixed the 0.5.2 build, which shipped a malformed `Cargo.lock`. Same fixes as 0.5.2.

## 0.5.2

- Fixed: saving an edited RCON server (and every other command that returns nothing) wrongly reported "the app and its backend disagree" even though it succeeded.

## 0.5.1

- Release fix: the Linux AppImage build failed on the CI runner ("Can't detect any appindicator library") because the tray icon needs `libayatana-appindicator3`; the release and CI workflows now install it. No app changes since 0.5.0, which was never published.

## 0.5.0

- Visual review pass: Play, Apps, game pages and the view page share one load-error banner (danger border, detail line, Try again button) instead of bare text; Installs, when signed out, shows a Sign in card; Settings > Games shows a retry row when the game list fails and a message when it is empty.
- Monitor, Stores, Workshop and RCON polish: the Monitor chart computes its paths once per data change (hover no longer rebuilds them) and draws single samples as a dot; the Stores page has a skeleton, retry, empty-state icon, focus rings and a scrollable modal that closes on backdrop click; Workshop cards clamp long pack names; RCON buttons and server list show focus rings and the footer wraps in narrow windows.
- Polish: Apps catalogue and Settings pages show skeleton placeholders while loading; content cards lift and show a focus ring on hover/keyboard focus; rail links show a focus ring.
- Server browser, round 2: the Favourites view sorts locally by the column headers and the sort dropdown; a sort without a direction uses its natural one (names and maps A to Z, numbers most-first); the latency chart has axis labels and a hover read-out; the server page has a Favourite button.
- Accessibility and sandboxes: one shared dialog behaviour (focus moves in, Tab stays inside, Escape closes, focus returns to the opener) now backs the store item dialog, the play dialog, the launch confirmation, quick play, report and folder picker. Sandboxes: failed Update, Check again, Add missing and Delete actions now show the error instead of failing silently; Delete shows progress; a failed list load has Retry; the selected sandbox is marked for screen readers, and a stale sandbox link says so.

- Server browser polish: the table header sticks while scrolling, narrow windows drop columns instead of scrolling sideways, rows are keyboard-focusable (Enter or Space expands) with a player fill bar, a skeleton table replaces the card skeleton while loading, a failed load shows a Retry banner instead of "Nothing matched", the search box follows the URL when you switch tabs or go back, and an invalid `?sort=` falls back to the default.
- Hardening: the desktop app now runs a single instance (a second launch, or a `gs://` link while it is open, focuses the running window instead of starting a second process on the same library database). A panic hook writes every panic to `crash.log` in the logs folder (size-capped, never sent anywhere) as well as the console.
- Polish: a friendly "Something went wrong" crash screen with Reload and Copy details; a real "Page not found" screen for unknown routes (it used to bounce to Play); an offline banner with Retry when GameSpice cannot be reached; routes fade in instead of snapping; skeleton placeholders replace "Loading…" text on Friends, game pages and item pages.
- Fixes (routes review 2): the view page Back button goes to Play when the page was opened directly (it did nothing). Apps search waits 250ms after typing before querying. A friend's avatar retries when its URL changes. Store, per-game Stats and Plugins no longer hang or mislabel failures: a bad game id shows "does not exist", load errors show with a retry (log, plugins, game stats), and the store's website checkout no longer raises an unhandled error. Sandbox update, dependency, make-default and delete actions no longer raise unhandled errors when they fail. Plugin enable toggle likewise; plugin and key forms announce errors.
- Fixes (website links): article, user, mod, server and map links opened from the app no longer land on "Page Not Found" (articles go to /blog/<slug>, users to /u/<name>, mods/servers/maps under their game); older website deployments are corrected in the app.
- **Server Monitor windows**: a Monitor button beside Join (server rows, cards and the server page) opens a resizable window per server, so several can be open at once. Each has a fluid latency chart (gradient, grid, hover crosshair, timeouts marked), a synced player-count chart, min/avg/max/p95/jitter/loss cards, a 1m/5m/15m/1h/session range and pause, a live player list, server details and rules, and an RCON console (graph, split or RCON only; remembered) that reuses your saved RCON login or offers to set one up. Not yet exercised in a running build.
- Fixes (routes review): the Settings download speed limit and simultaneous-downloads controls now keep the value you choose (they snapped back). Installs: make default, delete and create now refresh the list, and failures show on the card. A malformed port in a join link and unknown Apps type/sort values in the URL are ignored. Copying the sign-in code, clearing the log, removing a plugin or trusted key and the test notification no longer raise unhandled errors when they fail.
- Fixes: left-click Play no longer hangs on "Starting..." when a game has no launch mode (the normal dialog now opens), and waits for the platform answer before picking the default mode; the play dialog is announced as a dialog. Signing out clears the previous account's cached settings and social data. A plugin theme chosen and then replaced no longer paints the stale theme's colours. Favourites no longer crash when local storage is blocked. Nav highlights match on path-segment boundaries. Media-query hooks no longer resubscribe on every render.
- Security: the play hand-off link now opens only gs://, tmc://, https:// or a known game-client scheme (it was a blocklist that let schemes like ms-msdt: through), and links with control characters are refused.
- **Workshop browse redesign**: pack cards with banner image (lazy, kind-coloured gradient fallback), kind/game badges, author, subscriber count, version/size/updated chips and a runs-code badge; state-aware Subscribe button with optimistic feedback; debounced search with icon, active-filter chips, skeleton grid, infinite scroll and clear empty/error states. The Subscribed and My packs tabs use the same cards.

- Library > Stores is now a real page. A store is a named folder for downloads and installs, permanent or temporary. Temporary stores are emptied when the app closes and again at the next launch. Create, rename, set as default and delete stores, with used and free space shown on each card. Deleting a permanent store only forgets it and never touches its files. The default store is the download folder, so existing behaviour is unchanged. Choosing a store per download is not wired yet.

## 0.4.1

- **Play buttons**: left-click on Quick play / Play / Play solo now starts the installed native build with no dialog, falling back to the web build with a visible warning if native is unavailable. Right-click opens the advanced options (native, install, web, sandbox, connect).

## 0.4.0

- **Close to the system tray** (Settings → Advanced, desktop, OFF by default): closing the window keeps GameSpice running in a tray icon (Open / Quit; left-click opens). If the OS has no tray, closing quits as before rather than leaving an unreachable app.
- **Desktop notifications** (Settings → Advanced, OFF by default): while the app is running — in the tray or with the window open — it checks your notifications on an interval you choose (30 s to 15 min) and shows each new one as a styled card in the bottom-right corner, themed per kind (friends, parties, messages, releases, credits…). Needs the site's `GET /api/app/v1/notifications`. The first check only records what already exists, so nothing old is announced; bursts collapse into one card; nothing is shown while the app is in front. Click a card to open its link (site links only); text from the server is only ever shown as text. Needs `libayatana-appindicator3-1` on Linux (added to the deb dependencies).

## 0.3.1

- **Release build fix**: the Tauri CLI rejected the empty updater key while signing, so the 0.3.0 tag produced no release. The workflow now passes the key from `src-tauri/updater.pub`. Same app as 0.3.0.

- **Android and iOS builds in the release pipeline**: tagged releases now also attach `GameSpice_<version>.apk`, `.aab` and `.ipa` (checksummed with the rest). Android is signed with the owner's keystore when `ANDROID_KEYSTORE_*` secrets exist, otherwise debug-signed and without an AAB; iOS needs the Apple Developer secrets and is skipped without them. Both `gs://` and `tmc://` are checked in the built app. See `docs/RELEASING.md`.

## 0.3.0

The first release as the GameSpice App, published from `gamespice-platform/app`.

- **Renamed to GameSpice App**: new crate and binary name, data folders and keyring entries migrated on first start, the `gs://` deep-link scheme, the GameSpice theme and icons, and a small "Powered by TMC" footer. Release files are named `GameSpice-App_*`.
- **Updates from the new home**: new installs poll `latest.json` on the `gamespice-platform/app` releases (or the downloads bucket when one is configured). Installs from before the rename keep updating through the bucket's `downloads/tmc-app/` manifests and the bridge release on `modcommunity/tmc-app` (`scripts/bridge-release.sh`). The updater key is unchanged.
- **GameSpice hub**: the games catalogue, a hub per game with its live servers, points and outfits, and pack discovery.
- **Avatar studio**: pick an avatar, wearables and emotes per game, against the site's library.
- **Store and Stats**: the store directory, a game's store, inventory and loadout; stats overview and drill-down with an activity chart.
- **Workshop in the app**: browse, subscribe, pause, auto-update, a per-game picker and owner edit and delete.
- **Safer workshop updates**: downloads are verified against the server's digest, an installed mod is kept when its update fails, interrupted updates recover, and a failed uninstall keeps the subscription and its journal.
- Fixed: a game just updated kept offering "Update to" the build it was already on.
- Fixed: the footer could overlap content in narrow windows.

## 0.2.4

- Solo launch refuses a shell build that predates `--solo` instead of opening its menu.
- An uninstall step that fails keeps the subscription row and its journal.
