# Local computer opponent

## Existing game preserved
The board is still 11×11 with the original distribution, special squares, captures, and victory conditions. No existing rule module, board component, piece artwork, or stylesheet was changed.

Inspection confirmed `GameState` contains the board, turn, winner/reason, capture counts, and last move. `legalMoves` generates destinations, `isLegalMove` validates movement, `findCaptures` resolves flanking, and `checkVictory` resolves wins. `applyMove` combines these and alternates turns. The original `newGame` still creates every match; the New game button now opens opponent/side/difficulty choices first.

## Search
- Entirely local, with no external services or API calls.
- Minimax with alpha-beta pruning, ordered moves, iterative deepening, cached evaluations, and transposition bounds.
- All child positions and actual computer moves go through the existing `applyMove` engine. All move enumeration uses the existing `legalMoves`.
- Defender-positive evaluation values material, king mobility, corner distance and open escape lanes; stronger levels add attacker pressure, king restriction, defender support, and edge blockade positioning. Tactical captures and king safety are evaluated through simulated replies, not new capture rules.
- Easy: depth 1, 250 ms / 5,000 nodes, with variation among up to four similarly scored moves. Normal: up to depth 3, 1,400 ms / 35,000 nodes. Hard: up to depth 5, 2,800 ms / 90,000 nodes. Actual completed depth depends on the position and budget.
- One shallow root pass completes before applying search limits to guarantee a legal fallback and detect immediate wins, even with no remaining budget.
- A module Web Worker keeps the page responsive. Opening New game, ending a game, or leaving the page terminates the worker; stale responses are ignored. Human board input is blocked on computer turns. Worker errors/timeouts use one engine-validated fallback move and display a notice.

## Files
Modified: `src/routes/index.tsx` (new-game options, computer-turn integration, side labels, and page description), `AGENTS.md` (architecture rule).

Added: `src/game/ai.ts`, `src/game/ai.worker.ts`, `src/components/tafl/NewGameDialog.tsx`, `src/components/tafl/useComputerTurn.ts`, `src/test/tafl-ai.test.ts`, `src/test/tafl-computer-turn.test.tsx`, `roadmap.md`, and this report.

## Verification
- Existing eight rule tests and routing test retained and run.
- AI tests cover both sides at every difficulty, legal destinations, input immutability, king-only squares, immediate king escape/capture, symmetrical corner flanking, throne neutrality, diagonal non-capture, avoiding immediate losses at Normal/Hard, capture counts, legal fallback, search budgets, and a 24-ply computer match.
- Turn tests cover engine-applied worker replies, two-player mode, cancellation/stale responses, victory cancellation, and invalid-response fallback.
- Live-browser checks: two-player opening; Hard computer White reply; Normal computer Black opening and reply; Easy computer Black on mobile; blocked human board input and responsive controls while thinking; switching to two-player mode during search; 390×844 phone game/settings layout. No browser errors were observed.
- Tactical victory outcomes were tested automatically; a full human-vs-computer match through to victory was not played in the browser. Maximum depth is a cap, not a guarantee or claim of tournament strength.