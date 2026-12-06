# Final TAFL audiovisual polish

## What will change

- Replace the capture knock with a restrained synthesized metallic clash, triggered once when the existing capture fade begins; use a deeper single impact when the captured group includes the king.
- Add a short spark/flash on each captured square during the existing 350ms capture fade, with a slightly stronger king variant and skin-aware colors. Reduced-motion mode removes travel/spark movement rather than adding delay.
- Keep victory detection and input locking immediate, then wait 500ms after move/capture presentation before revealing the unchanged skin-specific victory banner and playing its sound.
- Turn the existing sound button into a compact audio panel with Master audio, Sound effects, and Ambient audio switches. Save all three choices; migrate the old mute preference, default ambient to off, and synthesize quiet wind only after user interaction.
- Leave the setup screen, rules engine, AI, skins, movement/capture durations, and match storage unchanged.

## Technical work

- Extend `sound.ts` with validated audio preferences, metallic impact synthesis, and a lightweight start/stop ambient noise loop.
- Add an accessible `AudioControls` popover using the existing UI primitives.
- Pass captured piece kinds from `useMoveAnimation` to the sound hook and add a state-based victory-pause hook.
- Render presentation-only capture effects in `TaflBoard`; add scoped effect tokens/keyframes in `styles.css`.
- Add focused tests for audio defaults/persistence, single capture-event sound behavior, king capture payload, ambient lifecycle, and victory delay; run the complete existing suite.
- Browser-check local and AI moves, audio controls and reload persistence, capture/victory presentation where reachable, both skins, reduced motion, and phone/desktop layouts.

## Verification limits

Actual speaker output cannot be heard through automated checks; audio timing and node creation will be tested, with any unverified listening aspect called out in the final report.
