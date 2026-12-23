# Decisions for the owner

Each line gives the draft choice. Say "OK" or give a different choice.
The full lists are in the linked documents.

## Most important (these block Phase 1)

| #   | Decision                                   | Draft choice                                                                                                | Details                              |
| --- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 1   | Studio template (Claude Code Game Studios) | Not installed. The session could not get the repository. Add it later, or continue without it.              | `production/gate-checks/phase-0.md`  |
| 2   | Login before play, or guest first          | Guest first. The game asks for an email after the first session summary.                                    | `design/ux/README.md` D1             |
| 3   | Login method                               | One email with a 6-digit code and a link                                                                    | `design/ux/README.md` D2             |
| 4   | The look of Villaluz                       | A white La Mancha village. White walls and terracotta are not typical of northern Castilla.                 | `design/art/art-bible.md` D4         |
| 5   | Art source and budget                      | Illustrator for characters, key scenes and the map. AI images with hand repair for backgrounds and objects. | `design/art/art-bible.md` D2         |
| 6   | Fonts                                      | Atkinson Hyperlegible Next (interface), Caveat (Rosa), Fraunces (titles)                                    | `design/art/art-bible.md` D3         |
| 7   | Vowel task                                 | The radio says the vowel, then the word ("E, mesa."). "uno" is a sound example only.                        | `design/narrative/prologue-notes.md` |
| 8   | "mesa" without "la"                        | Accept it, with a note that shows "la mesa"                                                                 | `design/ux/README.md` D21            |
| 9   | Limit of 3 new words                       | The limit applies to each beat, not each scene. The letter shows one line at a time.                        | `design/ux/README.md` D6             |
| 10  | Zone 1 listening check                     | The unlock rule needs one. The quest list has none. Not decided.                                            | `design/narrative/prologue-notes.md` |
| 11  | Animation tool                             | Spine or Rive. Needs a technical test with Phaser 4 first.                                                  | `design/art/art-bible.md` D6         |

## Plan conflicts found

The UX design lists 17 conflicts in the plan (C1–C17) with a proposed answer for each: `design/ux/README.md`.
Examples: `build_sentence` is a Phase 2 task type, but Quest 1 needs it. `fill_gap` is a Phase 1 task type, but the Prologue does not use it.

## Full lists

- Art: `design/art/art-bible.md`, section 18 (10 decisions)
- UX: `design/ux/README.md`, section 6 (26 decisions)
- Story and content: `design/narrative/prologue-notes.md` (10 questions)

## Owner answers (2026-12-23)

The owner answered on the decisions page. Answers:

| Point                                | Answer                                                                                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Art bible (D1)                       | **Approved**                                                                                                                                   |
| Palette, fonts, Rosa's face          | OK as drafted                                                                                                                                  |
| Budget for the 4 signature moments   | OK: decide after the animatics                                                                                                                 |
| UX design, with D1–D26 as drafted    | **Approved** (D1 changes: see decision 2)                                                                                                      |
| Keyboard shortcuts setting (D10)     | OK: add it, default on                                                                                                                         |
| Size of Spanish lines (D26)          | OK: 18 px now, test 20 px in the first playtest                                                                                                |
| 1. Studio template                   | OK: continue without it                                                                                                                        |
| 2. Login before play, or guest first | **Change, then chosen:** email first at the front door, then a 6-digit code once per device. "Play on this device only" stays as a small link. |
| 3. Login method                      | OK: one email with a code and a link                                                                                                           |
| 4. Look of Villaluz                  | OK: a white village of La Mancha                                                                                                               |
| 5. Art source and budget             | OK: illustrator for characters, key scenes, map; AI + hand repair for the rest                                                                 |
| 6. Fonts                             | OK                                                                                                                                             |
| 7. Vowel task                        | OK (built)                                                                                                                                     |
| 8. "mesa" without "la"               | OK (built)                                                                                                                                     |
| 9. Limit of 3 new words              | OK (built)                                                                                                                                     |
| 10. Zone 1 listening check           | OK: about 5 audio-only items in the last Zone 1 quest, written in Phase 3                                                                      |
| 11. Animation tool                   | OK: test Rive first; Spine only if Rive fails                                                                                                  |
| Place of the radio                   | OK: in the hall (as built). The UX draft (D13, C5) changes to match.                                                                           |
| Colour of the faded village          | OK: make it warmer, closer to real sepia (art bible values to change)                                                                          |

Decision 2 is built: `src/ui/components/EmailLogin.tsx`. The Supabase login settings (code length 6, email with the code) are set with the Supabase project.
