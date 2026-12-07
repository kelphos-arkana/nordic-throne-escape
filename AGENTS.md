<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Game rules live in pure modules under `src/game/` (board, moves, captures, victory, engine); UI in `src/components/tafl/` only renders state and calls `applyMove`. Why: rules must stay testable and reusable by a future AI opponent.
- Rule tests live in `src/test/tafl-rules.test.ts`; update them with any rule change. Why: rule accuracy is the top priority.
- Installable app is manifest-only (`public/manifest.webmanifest`), no service worker. Why: offline was not requested and service workers break previews.
- Local computer search lives in `src/game/ai.ts`, simulates exclusively through `applyMove`, and runs in a cancellable module Web Worker created from a client effect. Why: one rules engine and a responsive UI must be preserved.
- Move/capture animation, captured-piece holders and sounds are presentation-only (`useMoveAnimation`, `CapturedHolder`, `sound.ts` in `src/components/tafl/`); they read engine state and never alter it. Why: game mechanics must stay untouched and skins swappable.
- Board grid declares both `grid-cols-11` and `grid-rows-11` with `min-h-0 min-w-0` cells. Why: auto rows sized to content collapsed empty rows.
- Animation locks include the first render of an applied move and initialize before paint; moving and captured pieces skip entrance effects. Why: prevent premature computer turns and visual flicker without changing engine state.
- Match setup creates one `SavedMatch` with fixed random sides, one registered skin, and engine state; `/play` restores and saves that object locally without rerandomizing it. Why: navigation and refresh must preserve the same match while a genuine new match gets a fresh configuration.
- AudioControls persists independent master/effects/ambient preferences; gesture-unlocked Web Audio and capture/victory presentation stay outside the engine. Why: autoplay safety and audiovisual polish must not change rules or AI pacing.
- Series metadata lives separately from board state in the saved match, with pure lifecycle helpers in `src/components/tafl/series.ts`; player identities rotate from one initial side draw. Why: rounds must reuse the engine without resetting accumulated results or rerandomizing players.
