# Best of Three
- [x] Add optional match format and initial saved series configuration; Single Match remains the default.
- [x] Define consistent player identities and alternating side assignment.
- [ ] Confirm whether series wins follow player identities or colors (brief conflicts when sides rotate).
- [ ] Add exactly-once scoring, saved round transitions, scoreboard, and series results.
- [ ] Verify local and AI series, refresh, both skins, and desktop/mobile layouts.

# Final audiovisual polish
- [x] Add one synchronized metallic capture sound, with a deeper king-capture variant and no stacked multi-capture sounds.
- [x] Add brief reduced-motion-aware capture effects for both skins without changing board layout.
- [x] Delay the existing victory banner briefly while preserving its skin-specific design and immediate move locking.
- [x] Add persisted master, effects, and ambient audio controls; ambient defaults off and starts only after interaction.
- [x] Test audio timing/preferences, capture and victory presentation, both skins, local and AI play, and mobile/desktop layouts.

# New match setup
- [x] Preserve the rules engine, AI search, board presentation, animations, sounds, holders, and both registered skins.
- [x] Add a main menu, dedicated setup screen, and separate game-board screen.
- [x] Randomize opposite player sides and a registered skin exactly once when Start Game creates a match.
- [x] Save the complete current match locally so refresh/resume keeps its configuration and board position.
- [x] Run automated rule, configuration, persistence, and routing tests.
- [x] Verify local and all AI difficulties plus refresh/new-match behavior on desktop and mobile.

# Gameplay polish
- [x] Refine travel to 450ms, capture fade to 350ms, and minimum computer delay to 500ms without changing rules or strategy.
- [x] Verify movement directions/distances and computer/restart flows on desktop, tablet and phone; automated tests cover single/multiple captures and capture-victory sequencing.
- [x] Captured-piece holders (sides on desktop, above/below on mobile).
- [x] Board grid row collapse fixed.
- [x] Synthesized sounds with remembered mute toggle.
- [x] "Runes of the Old Gods" skin, selectable in New Game, remembered.
