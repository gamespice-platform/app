# Avatar studio

The app edits avatars with the same code the website runs: `@modcommunity/shared/avatar` (`AvatarStudio` and `AvatarEditor` on `/avatar`, `AppAvatarEditor` for one game). This page is the app's side of it.

| Piece | Where |
| --- | --- |
| Pages (`/avatar`, `/games/:slug/avatar`), lazy-loaded | `src/routes/avatar-member.tsx`, `avatar-games.tsx` |
| Host (what the studio is given) and the two pages | `src/components/avatar-studio.tsx` |
| The Studio view (default on `/avatar`) and its IPC transport | `src/components/avatar-look-studio.tsx`, `src/lib/avatar/studio-transport.ts` |
| Avatar shelf (game editor) and saved looks (Studio) | `src/components/avatar-shelf.tsx`, `saved-looks.tsx`, `src/lib/avatar/favorites.ts` |
| Loaders and the write mapping | `src/lib/avatar/studio-data.ts` |
| Studio class names mapped onto the app theme, scoped to `.avatar-studio` | `src/styles/avatar-studio.css` |
| IPC wrappers | `ipc.avatar*` in `src/lib/ipc/commands.ts`; `api.studioGet/studioPut` |
| Rust commands | `src-tauri/src/commands/avatar.rs`; logic in `src-tauri/core/src/avatar.rs` |

## The one rule still holds

The webview has no `fetch` and no token. Every read and write is an IPC call:

- `avatar_manifest`, `avatar_library(app_id)`: public TMC documents.
- `avatar_me(app_id)`, `avatar_me_put(body)`: the member's choice in one game.
- The global avatar, wearables, actions, outfits and points go through the
  existing authenticated `/api/app/v1` client (`api.studioGet/studioPut`).
- `avatar_asset(url, app_id, me)` returns a model file's bytes
  (`tauri::ipc::Response`). Rust rebuilds an allowlist from TMC's manifest, the game's library and (with `me`) the member's wearables, and refuses any other URL before a request leaves. This is what lets the studio's `loadModel` hook work without opening `connect-src` to TMC.

## CSP

`connect-src` gained `blob:` and nothing else (see `SECURITY.md`): three.js decodes glTF textures through `blob:` URLs.

## Behaviour

- Signed out: a sign-in prompt, no studio.
- Avatars off for a game (library 404): "switched off" note.
- No WebGL: the studio's own stage shows its fallback message and the editor
  keeps working (three is imported lazily inside the studio, so app start-up and the Safari 13 build target are unaffected).
- A failed write reports 401 (signed out), 0 (no network) or 400 to the studio,
  which shows its own text.

## Favourites and compare

The shared studios have neither, so the app adds both beside them. A game's editor has a shelf of picture cards with search, stars and a comparison of up to three avatars; wearing one writes the game's choice and reloads the editor. The Studio has saved looks: the last saved look can be kept, renamed, compared, worn again or forgotten. Stars and saved looks stay on this device (`localStorage`, read through zod) and are not synced to the account. Items inside the shared grids cannot be starred or compared; that needs a change in `@modcommunity/shared`.

## Not done here

- The Studio has no store purchase here: its adapter is built without `buy`, so Get answers 501. Game icons are not passed to it.
- `PLATFORM_GAMES` (`src/lib/gamespice/games.ts`) is still a copy of the
  website's list.
