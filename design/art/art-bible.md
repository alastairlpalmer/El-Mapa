# El Mapa del Tiempo: art bible

**Status: APPROVED by the owner on 2026-12-23 (v0.1). The warmer sepia that the owner asked for is in 5.4.**

**Change on 2026-12-31: the owner asked for a more futuristic look in the whole game, and chose it from pictures. See 1.1.**

| Item                   | Value                                                                             |
| ---------------------- | --------------------------------------------------------------------------------- |
| Owner of this document | Art director                                                                      |
| Approval               | The owner of the game must approve this document before any final art is made     |
| Source plan            | `design/PLAN.md`, section "Visual design and art"                                 |
| Design tokens          | `src/ui/tokens.css` (must match this document exactly)                            |
| Contrast check         | `node design/art/contrast-check.mjs` (reads the tokens, prints the tables in 4.5) |
| Scope of detail        | Zone 1 (Villaluz) is specified in full. Zones 2–6 are direction only.             |

**How to use this document**

- This document is the single source of truth for every visual decision.
- If an asset and this document disagree, the asset is wrong.
- If this document and readability disagree, readability wins. Then correct this document.
- Until approval, only placeholder art is allowed (section 17).

**Contents**

1. Vision and pillars
2. Mood board
3. Base style in one table
4. Colour
5. Colour restoration
6. Lighting
7. Shape, brush and line
8. Scene construction
9. Characters
10. Interface kit
11. Typography
12. Motion
13. Signature moments
14. Asset standards
15. Asset list for the vertical slice (Prologue)
16. Art sources and rights
17. Placeholder policy
18. Decisions needed from the owner
19. Checklist against the plan

---

## 1. Vision and pillars

**Vision:** a living, painted Spain that grows brighter as the player's Spanish grows.

**The one goal:** Spanish brings the world to life.

| #   | Pillar                             | What it means                                                                            | How it helps the learning                                     |
| --- | ---------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | **Spanish brings colour back**     | The world starts in sepia. Each learned word returns colour.                             | The player sees progress in the world, not in a score.        |
| 2   | **A living world**                 | Light, people, animals and weather always move a little. The player can name what moves. | Each moving thing is a word the player can find.              |
| 3   | **Each era has its own art style** | Each zone has its own rendering style on the shared base style.                          | The player knows the place and the time before anyone speaks. |
| 4   | **The world is the interface**     | Menus, maps and tools are objects in the world.                                          | The player stays in the story. Spanish stays the controls.    |

**Foundation (below all four pillars):** readability, comfort and performance.

**Rules**

1. An idea that supports no pillar is not added.
2. An idea that damages the foundation is not added, even if it supports a pillar.
3. The player has ADHD-friendly needs: short tasks, fast feedback, calm screens. A screen shows one clear thing to do.
4. The mood is warm, quiet and kind. It is never loud, busy or ironic.

**Test for each new visual idea**

- [ ] Which pillar does it support?
- [ ] Does text stay easy to read?
- [ ] Is the screen still calm during a task?
- [ ] Does it run at the performance budget (60 fps laptop, 30 fps phone)?

### 1.1 The futuristic layer

The owner approved this layer on 2026-12-31. It is a warm Spain some years from now: the old village is still there, and new things are built into it.

**Short description:** the painted, sunny village stays. Thin lines of light, solar roofs, glass and small drones are added.

| Part            | Rule                                                                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base            | The painted style of section 3 does not change: warm sun, white walls, clay roofs, visible brush strokes.                                           |
| Light lines     | Thin aqua lines (`--color-glow`) on edges: roads, squares, panels. A little amber (`--color-gold-glow`) beside them. Never a neon sign.             |
| Built in        | A new thing stands on the ground or is part of a building. It has the same sun, the same shadow and the same brush. It never floats on top.         |
| Village map     | Solar roofs, light rings, a glass house on the garden, post drones, a gate of light at the river, a city far away behind the hills.                 |
| Names on a map  | Letters on the ground with a cream outline. No white boxes.                                                                                         |
| Panels          | Cream, with a thin lit edge and a line of light at the top (10.2).                                                                                  |
| Amount          | The light is decoration. If it makes text harder to read or a task less calm, remove it.                                                            |
| Painted scenes  | The places of the present day: Zone 1, Zone 2 (not O Cebreiro, which is in the past) and Zone 6. The parts are in `scripts/art/sources/future.mjs`. |
| Historical eras | Pillar 3 stays: Zone 3, 5 and 7 keep the look of their time. No solar panels in the past.                                                           |
| High contrast   | No light, no glow, no glass.                                                                                                                        |

---

## 2. Mood board

All references are in the public domain. A reference is something to study. It is not something to copy or trace.

### 2.1 Joaquín Sorolla (1863–1923): Spanish light

| Work                                                     | Year | Take from it                                                                                                                      | Do not copy                                                |
| -------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| _Paseo a orillas del mar_                                | 1909 | White cloth in sun. The whites are not white: they are warm cream in light and blue-violet in shadow.                             | The figures, the composition, the sea setting              |
| _Chicos en la playa_ (also known as _Niños en la playa_) | 1910 | Light that reflects from wet surfaces. Warm skin with cool reflected light.                                                       | The subject (children at the beach)                        |
| _Cosiendo la vela_                                       | 1896 | Sun through leaves: broken patches of light on white cloth and on the ground. Use this for the plaza trees and the bakery awning. | The composition                                            |
| _El baño del caballo_                                    | 1909 | Strong backlight. A bright rim on the edge of a figure. Short blue shadows on pale ground.                                        | The subject                                                |
| _La siesta_                                              | 1911 | Loose, fast brush strokes that still show form. Use this for grass and for foreground plants.                                     | The level of looseness for faces (our faces must be clear) |
| _Visión de España_, panel _Castilla. La fiesta del pan_  | 1913 | Castilla: big sky, wheat colours, a crowd in a festival. Use this for La Fiesta del Pueblo.                                       | The regional costumes (our village is in the present day)  |

**Summary of what we take from Sorolla**

- Light: one strong, warm sun. Shadows are blue and violet, never grey or black.
- Palette: cream whites, clean blues, small strong accents of red.
- Brushwork: visible, confident strokes. Large strokes in the background, smaller strokes near faces.

**What we do not take:** his exact compositions, his figures, or a fake "Sorolla signature look" on characters. Our characters are cleaner and more graphic than his figures.

### 2.2 Gustave Doré (1832–1883): Zone 5, La Biblioteca

| Work                                                                            | Year | Take from it                                                                                                                                                        | Do not copy                                                          |
| ------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Illustrations for _Don Quijote_ (French edition, 1863; wood engravings)         | 1863 | Black line only. Tone is made with parallel lines and cross-hatching. Strong contrast between a bright centre and dark edges. Tall, thin figures against a big sky. | Whole plates as scenes. The game draws new scenes in this technique. |
| The plate of Don Quijote in his study, with the figures of his books around him | 1863 | The idea that stories come out of pages. Use this for "characters step out of pages".                                                                               | The plate itself as a background                                     |

- Zone 5 scenes are new drawings in engraving style.
- A culture lesson can show an original Doré plate as an exhibit, with the title and the year.

### 2.3 Other public-domain references

| Reference                                                | Use for                          | Take from it                                                            | Do not copy                                    |
| -------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------- |
| _Cantigas de Santa María_ manuscripts (Alfonso X, 1200s) | Zone 2 borders; culture lesson 8 | Flat colours, gold, red and blue frames, figures in small arches        | Religious scenes as decoration without context |
| El Greco, _Vista de Toledo_ (about 1600)                 | Zone 3 mood; culture lesson 7    | Dramatic sky, cool greens, the city on its hill                         | The painting as a game background              |
| Diego Velázquez, _Las Meninas_ (1656)                    | Culture lesson 1; interior light | Light from a side window into a dark room. Use for the hall of La Casa. | — (the lesson shows the painting itself)       |

### 2.4 Photos of real Castilian villages

Use photos only as reference. Use photos that the team takes, or photos with a CC0 or public-domain licence. Do not trace a photo. Do not copy a real building exactly: Villaluz is an invented village.

**Places to study** (white villages of La Mancha and plaza towns of Castilla): Campo de Criptana, Almagro, Villanueva de los Infantes, Chinchón, Pedraza.

**What to look for**

| Subject    | Details to collect                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| Walls      | Thick lime whitewash with soft, uneven edges. A painted base band in indigo or ochre. Cracks and repairs.             |
| Roofs      | Curved clay tiles (teja árabe). Colour changes from tile to tile. Moss and lichen on the north side.                  |
| Iron       | Balcony rails, window grilles (rejas), lamp brackets, door knockers. Simple forged shapes.                            |
| Wood       | Heavy doors with iron studs. Faded paint: green, blue-green, brown.                                                   |
| Plants     | Geraniums in pots on walls and balconies. Vines. One big tree in the plaza for shade.                                 |
| Stone      | Warm sandstone for the church and the fountain. Arcades with stone or wood columns around the plaza.                  |
| Ground     | Pale earth, worn cobbles, a stone bench.                                                                              |
| Land       | A flat high plain. Wheat and stubble fields, olive trees, vines. A very big sky. A castle or windmills far away.      |
| Light      | Hard sun at midday with short shadows. Long golden light in the evening. Very clear night sky.                        |
| Life today | Parked small cars, plastic chairs outside the bar, a pharmacy cross, recycling bins, satellite dishes, mobile phones. |

**Note:** many villages in northern Castilla are stone and adobe, not white. White walls with an indigo band are typical of La Mancha. See decision D4 in section 18.

### 2.5 Things that are never in the mood board

- Works by Picasso, Dalí, Miró, Kahlo, or any artist whose work is still in copyright (see section 16.3).
- Screenshots or art from other games.
- Tourist clichés: bullfighting, flamenco dresses in daily life, sombreros, castanets as decoration.

---

## 3. Base style in one table

This is the shared base for every zone. Each zone adds its own style on top (section 4.7).

| Property        | Rule                                                                                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Medium look     | Painted with gouache and watercolour on paper. Digital tools are fine, but the result looks hand-painted.                                                                           |
| Brush           | Visible strokes. See 7.2.                                                                                                                                                           |
| Line            | No black outlines. Edges are made by colour and light. See 7.3.                                                                                                                     |
| Light           | One warm key light, cool blue shadows. See 6.                                                                                                                                       |
| Shapes          | Round and soft. See 7.1.                                                                                                                                                            |
| Detail          | High detail at the centre of interest, low detail at the edges and in the far background.                                                                                           |
| Perspective     | Gentle and a little flattened. Front or three-quarter views. No extreme angles.                                                                                                     |
| People          | Real, modern rural Spain. Slightly stylised proportions. Clear faces. See 9.                                                                                                        |
| Text in the art | No baked text in scene art, except short shop signs that are also content words (for example "PANADERÍA"). Signs come from a separate layer so that content files control the text. |
| Finish          | A light paper grain over every scene. See 7.2.                                                                                                                                      |

**Short style description for an illustrator or an image tool**

> Hand-painted gouache and watercolour illustration. A small village in central Spain, present day. Strong warm sunlight, cool blue-violet shadows. Whitewashed walls, curved terracotta roof tiles, black iron balconies, red geraniums. Visible brush strokes, soft edges, no black outlines, light paper grain. Calm, warm, kind mood. Rounded, friendly shapes. No text. No people unless specified.

Always add the palette from 4.1 and the time of day from 6.2.

---

## 4. Colour

Every hex value in this section is in `src/ui/tokens.css`. The token name is in the tables.

### 4.1 Zone 1: Villaluz palette

| Name                | Hex       | Token                              | Use                                                                  |
| ------------------- | --------- | ---------------------------------- | -------------------------------------------------------------------- |
| Whitewash           | `#F6EFE2` | `--color-villaluz-whitewash`       | Walls in light. Never use pure white `#FFFFFF` in a scene.           |
| Whitewash in shadow | `#B9C3D6` | `--color-villaluz-whitewash-shade` | Walls in shadow                                                      |
| Indigo band         | `#3F5E9A` | `--color-villaluz-indigo`          | Painted base band on walls                                           |
| Terracotta          | `#C4623A` | `--color-villaluz-terracotta`      | Roof tiles, pots                                                     |
| Terracotta dark     | `#9A4526` | `--color-villaluz-terracotta-dark` | Tiles in shadow                                                      |
| Stone               | `#D8BC8A` | `--color-villaluz-stone`           | Church, fountain, arcades                                            |
| Stone dark          | `#A88B5E` | `--color-villaluz-stone-dark`      | Stone in shadow, joints                                              |
| Iron                | `#2F3338` | `--color-villaluz-iron`            | Balconies, grilles, lamps. The darkest colour in a scene.            |
| Geranium red        | `#D1343F` | `--color-villaluz-geranium`        | Flowers, Rosa's scarf, small accents. Maximum 5% of a scene.         |
| Olive               | `#7A8450` | `--color-villaluz-olive`           | Leaves, shutters                                                     |
| Olive dark          | `#56613A` | `--color-villaluz-olive-dark`      | Leaves in shadow                                                     |
| Wheat               | `#E2C36B` | `--color-villaluz-wheat`           | Fields, straw                                                        |
| Earth               | `#B98B5A` | `--color-villaluz-earth`           | Paths, ground of the plaza                                           |
| Rosa's door         | `#1F6F78` | `--color-villaluz-door`            | The door of La Casa. This blue-green is used only for Rosa's things. |
| Wood                | `#7B5234` | `--color-villaluz-wood`            | Doors, beams, furniture                                              |
| Warm sun            | `#FFD27A` | `--color-villaluz-sun`             | Key light colour                                                     |
| Pale sun            | `#FFE9B8` | `--color-villaluz-sun-pale`        | Light rays, bright edges                                             |
| Cool blue shadow    | `#5B6FA3` | `--color-villaluz-shadow`          | Shadow colour (multiply)                                             |
| Deep shadow         | `#3A4A78` | `--color-villaluz-shadow-deep`     | Deepest shadow, night shadow                                         |
| Lamp                | `#FFB45E` | `--color-villaluz-lamp`            | Streetlamps and interior lamps                                       |

**Sky by time of day** (top colour to horizon colour; full lighting data is in 6.2)

| Time           | Top       | Horizon   | Tokens                                           |
| -------------- | --------- | --------- | ------------------------------------------------ |
| Morning        | `#9CCBEA` | `#FCE6C8` | `--color-villaluz-sky-morning-top`, `-horizon`   |
| Afternoon      | `#4F9BD9` | `#BFE1F5` | `--color-villaluz-sky-afternoon-top`, `-horizon` |
| Golden evening | `#6C7FB8` | `#F7B267` | `--color-villaluz-sky-evening-top`, `-horizon`   |
| Night          | `#101B3A` | `#2A3A6B` | `--color-villaluz-sky-night-top`, `-horizon`     |

**Proportion rule for a Villaluz scene:** about 50% whitewash and sky, 25% terracotta, stone and earth, 15% greens, 5% iron, 5% accents (geranium, Rosa's door, gold).

### 4.2 Sepia "faded" palette

The faded world is warm, like an old photo. It is not sad and not dark.

| Name               | Hex       | Token                   | Use                                                             |
| ------------------ | --------- | ----------------------- | --------------------------------------------------------------- |
| Sepia 100          | `#F1E6D2` | `--color-sepia-100`     | Lightest: faded walls, faded sky                                |
| Sepia 200          | `#DCCBAD` | `--color-sepia-200`     | Light mid tone                                                  |
| Sepia 300          | `#BFA884` | `--color-sepia-300`     | Mid tone. Also the tint colour of the global filter.            |
| Sepia 400          | `#9A8463` | `--color-sepia-400`     | Dark mid tone                                                   |
| Sepia 500          | `#74624A` | `--color-sepia-500`     | Shadows                                                         |
| Sepia 600          | `#4E4233` | `--color-sepia-600`     | Darkest: iron, deep shadow                                      |
| New-object grey    | `#B8B1A6` | `--color-sepia-grey`    | Fill of an object in the New state                              |
| New-object outline | `#5F564B` | `--color-sepia-outline` | Outline of an object in the New state (3.38:1 on the grey fill) |

### 4.3 Gold of restored words

| Name            | Hex       | Token               | Use                                                                            |
| --------------- | --------- | ------------------- | ------------------------------------------------------------------------------ |
| Gold            | `#E8B33A` | `--color-gold`      | Gold letters of a restored word, the Mastered mark, coins, the glow of El Mapa |
| Gold glow       | `#FFE08A` | `--color-gold-glow` | Glow around gold letters. Effect only, never text.                             |
| Gold deep       | `#6B4700` | `--color-gold-deep` | Gold-coloured text and outlines on light surfaces                              |
| Gold background | `#FFF4D6` | `--color-gold-bg`   | Reward panels, Mastered rows                                                   |

**Rules**

- Gold means "a word you made yours". Do not use gold for decoration.
- Gold letters are read only on the dark scrim `--color-night` (7.97:1) or with a `--color-gold-deep` outline. Gold on a light surface without an outline fails contrast (2.2:1).
- The restored word is also always shown in `--color-text` on the task panel. The gold letters are the reward. They are not the only place to read the word.

### 4.4 Interface palette

| Name                 | Hex                      | Token                    | Use                                                                          |
| -------------------- | ------------------------ | ------------------------ | ---------------------------------------------------------------------------- |
| Background           | `#FBF6EC`                | `--color-bg`             | Page background, behind the scene while it loads                             |
| Panel                | `#FFFDF8`                | `--color-surface`        | Dialogue, task and summary panels                                            |
| Raised               | `#FFFFFF`                | `--color-surface-raised` | Cards, word tiles, inputs                                                    |
| Sunken               | `#F3EBDC`                | `--color-surface-sunken` | Wells, the tray of the accent bar                                            |
| Text                 | `#2A2420`                | `--color-text`           | Body text and every Spanish line                                             |
| Muted text           | `#574D44`                | `--color-text-muted`     | English hints, captions, labels                                              |
| Border               | `#3F7C82`                | `--color-border`         | Outlines of panels, inputs, buttons                                          |
| Soft border          | `#CFD9D0`                | `--color-border-soft`    | Decorative dividers only (not for meaning)                                   |
| Lit edge             | `#2FC9C6`                | `--color-edge`           | The thin bright edge of panels, round buttons and portraits. Decoration only |
| Light                | `#4FE6E0`                | `--color-glow`           | Light lines and glows. Decoration only                                       |
| Glass                | `rgba(255,253,248,0.94)` | `--color-glass`          | A panel that stands over the scene                                           |
| Map letters          | `#33240F`                | `--color-lettering`      | Names on the village map                                                     |
| Map letters, outline | `#FFF6DC`                | `--color-lettering-edge` | The outline around these names                                               |
| Cover                | `#18565E`                | `--color-cover`          | The cover of the notebook, the phone of the messages                         |
| Accent               | `#1B5E66`                | `--color-accent`         | Primary button, links, selected state. Related to Rosa's door.               |
| Accent hover         | `#154B52`                | `--color-accent-hover`   | Hover and pressed                                                            |
| Accent background    | `#E2F1F1`                | `--color-accent-bg`      | Selected option                                                              |
| On accent            | `#FFFFFF`                | `--color-on-accent`      | Label on a primary button                                                    |
| Correct text         | `#135730`                | `--color-correct`        | "Correct" text                                                               |
| Correct background   | `#E3F4E7`                | `--color-correct-bg`     | Correct feedback panel                                                       |
| Correct mark         | `#288F50`                | `--color-correct-mark`   | Tick icon, border                                                            |
| Wrong text           | `#803800`                | `--color-wrong`          | Hint text after a wrong answer                                               |
| Wrong background     | `#FFEED8`                | `--color-wrong-bg`       | Wrong feedback panel                                                         |
| Wrong mark           | `#C46508`                | `--color-wrong-mark`     | Hint icon, border. **Orange, not red.**                                      |
| Focus (outer ring)   | `#1D4FD8`                | `--color-focus`          | Keyboard focus                                                               |
| Focus (inner ring)   | `#FFFFFF`                | `--color-focus-inner`    | Separates the ring from any background                                       |
| Night                | `#1B2440`                | `--color-night`          | Solid dark panel for captions over cinematics, and behind gold letters       |
| On night             | `#FFFDF8`                | `--color-on-night`       | Text on the night panel                                                      |
| Scrim                | `rgba(27,36,64,0.25)`    | `--color-scrim`          | Focus-mode dim over the scene                                                |
| Strong scrim         | `rgba(27,36,64,0.6)`     | `--color-scrim-strong`   | Behind the letter, the notebook, settings                                    |

**Feedback rules**

- Correct = green + tick icon + text. Wrong = orange + hint icon (a light bulb) + hint text.
- Feedback is never colour alone. There is always an icon and text.
- Red is not used for feedback anywhere. Geranium red is a scene colour only.
- "Wrong" panels do not shake, flash or play a harsh sound.

**Focus ring rule:** 2 rings. Inner ring 2 px `--color-focus-inner`, outer ring 3 px `--color-focus` (token `--focus-ring`). The white inner ring makes the focus visible on every background, also on the accent button and on dark scenes.

### 4.5 Contrast table

Rule: body text is 7:1 or more. The absolute minimum for any text is 4.5:1. Icons, borders and focus rings are 3:1 or more.
Method: WCAG relative luminance. The numbers below are the output of `node design/art/contrast-check.mjs`, which reads the hex values from `src/ui/tokens.css`.

**Standard theme: text**

| Use                                             | Foreground                   | Background                       | Ratio   | Minimum | Result |
| ----------------------------------------------- | ---------------------------- | -------------------------------- | ------- | ------- | ------ |
| Body text and Spanish lines on a panel          | `--color-text` #2A2420       | `--color-surface` #FFFDF8        | 15.06:1 | 7:1     | Pass   |
| Text on cards, word tiles, inputs               | `--color-text` #2A2420       | `--color-surface-raised` #FFFFFF | 15.31:1 | 7:1     | Pass   |
| Text on the page background                     | `--color-text` #2A2420       | `--color-bg` #FBF6EC             | 14.21:1 | 7:1     | Pass   |
| Text in wells and the accent bar                | `--color-text` #2A2420       | `--color-surface-sunken` #F3EBDC | 12.92:1 | 7:1     | Pass   |
| English hints, captions, labels                 | `--color-text-muted` #574D44 | `--color-surface` #FFFDF8        | 8.10:1  | 7:1     | Pass   |
| Hints on cards                                  | `--color-text-muted` #574D44 | `--color-surface-raised` #FFFFFF | 8.23:1  | 7:1     | Pass   |
| Hints on the page background                    | `--color-text-muted` #574D44 | `--color-bg` #FBF6EC             | 7.64:1  | 7:1     | Pass   |
| Small labels in wells (not body text)           | `--color-text-muted` #574D44 | `--color-surface-sunken` #F3EBDC | 6.95:1  | 4.5:1   | Pass   |
| Primary button label                            | `--color-on-accent` #FFFFFF  | `--color-accent` #1B5E66         | 7.40:1  | 7:1     | Pass   |
| Primary button label, hover and pressed         | `--color-on-accent` #FFFFFF  | `--color-accent-hover` #154B52   | 9.72:1  | 7:1     | Pass   |
| Links and secondary button label                | `--color-accent` #1B5E66     | `--color-surface` #FFFDF8        | 7.27:1  | 7:1     | Pass   |
| Selected option label                           | `--color-accent` #1B5E66     | `--color-accent-bg` #E2F1F1      | 6.37:1  | 4.5:1   | Pass   |
| Selected option text                            | `--color-text` #2A2420       | `--color-accent-bg` #E2F1F1      | 13.19:1 | 7:1     | Pass   |
| Correct feedback text                           | `--color-correct` #135730    | `--color-correct-bg` #E3F4E7     | 7.54:1  | 7:1     | Pass   |
| Spanish answer inside correct feedback          | `--color-text` #2A2420       | `--color-correct-bg` #E3F4E7     | 13.39:1 | 7:1     | Pass   |
| Correct text on a panel                         | `--color-correct` #135730    | `--color-surface` #FFFDF8        | 8.49:1  | 7:1     | Pass   |
| Hint text after a wrong answer                  | `--color-wrong` #803800      | `--color-wrong-bg` #FFEED8       | 7.44:1  | 7:1     | Pass   |
| Spanish answer inside wrong feedback            | `--color-text` #2A2420       | `--color-wrong-bg` #FFEED8       | 13.47:1 | 7:1     | Pass   |
| Wrong text on a panel                           | `--color-wrong` #803800      | `--color-surface` #FFFDF8        | 8.32:1  | 7:1     | Pass   |
| Mastered label, reward text                     | `--color-gold-deep` #6B4700  | `--color-gold-bg` #FFF4D6        | 7.59:1  | 7:1     | Pass   |
| Gold text on a panel                            | `--color-gold-deep` #6B4700  | `--color-surface` #FFFDF8        | 8.18:1  | 7:1     | Pass   |
| Text on a gold badge or coin                    | `--color-text` #2A2420       | `--color-gold` #E8B33A           | 7.98:1  | 7:1     | Pass   |
| Gold restored word over the dark scrim          | `--color-gold` #E8B33A       | `--color-night` #1B2440          | 7.97:1  | 7:1     | Pass   |
| Captions on the dark scrim                      | `--color-on-night` #FFFDF8   | `--color-night` #1B2440          | 15.05:1 | 7:1     | Pass   |
| Handwriting on letter paper                     | `--color-ink` #2B2A4A        | `--color-letter` #F4E9D0         | 11.36:1 | 7:1     | Pass   |
| Clean-font letter text                          | `--color-text` #2A2420       | `--color-letter` #F4E9D0         | 12.69:1 | 7:1     | Pass   |
| Notebook page text                              | `--color-text` #2A2420       | `--color-diary` #FAF5EA          | 14.08:1 | 7:1     | Pass   |
| Label on the notebook cover                     | `--color-diary` #FAF5EA      | `--color-cover` #18565E          | 7.63:1  | 7:1     | Pass   |
| Names that are written on the village map       | `--color-lettering` #33240F  | `--color-lettering-edge` #FFF6DC | 13.91:1 | 7:1     | Pass   |
| Ink on a sepia still (decorative captions only) | `--color-sepia-600` #4E4233  | `--color-sepia-100` #F1E6D2      | 7.90:1  | 7:1     | Pass   |

**Standard theme: icons, borders and focus (non-text, minimum 3:1)**

| Use                                       | Foreground                     | Background                       | Ratio  | Minimum | Result |
| ----------------------------------------- | ------------------------------ | -------------------------------- | ------ | ------- | ------ |
| Panel, input and button outlines          | `--color-border` #3F7C82       | `--color-surface` #FFFDF8        | 4.68:1 | 3:1     | Pass   |
| Card outlines                             | `--color-border` #3F7C82       | `--color-surface-raised` #FFFFFF | 4.75:1 | 3:1     | Pass   |
| Outlines on the page background           | `--color-border` #3F7C82       | `--color-bg` #FBF6EC             | 4.41:1 | 3:1     | Pass   |
| Key outlines in the accent bar            | `--color-border` #3F7C82       | `--color-surface-sunken` #F3EBDC | 4.01:1 | 3:1     | Pass   |
| Tick icon and correct border              | `--color-correct-mark` #288F50 | `--color-correct-bg` #E3F4E7     | 3.58:1 | 3:1     | Pass   |
| Tick icon on a panel                      | `--color-correct-mark` #288F50 | `--color-surface` #FFFDF8        | 4.02:1 | 3:1     | Pass   |
| Hint icon and wrong border                | `--color-wrong-mark` #C46508   | `--color-wrong-bg` #FFEED8       | 3.54:1 | 3:1     | Pass   |
| Hint icon on a panel                      | `--color-wrong-mark` #C46508   | `--color-surface` #FFFDF8        | 3.96:1 | 3:1     | Pass   |
| Focus ring (outer) on a panel             | `--color-focus` #1D4FD8        | `--color-surface` #FFFDF8        | 6.53:1 | 3:1     | Pass   |
| Focus ring (outer) against its inner ring | `--color-focus` #1D4FD8        | `--color-focus-inner` #FFFFFF    | 6.64:1 | 3:1     | Pass   |
| Outline of gold marks on light surfaces   | `--color-gold-deep` #6B4700    | `--color-gold` #E8B33A           | 4.33:1 | 3:1     | Pass   |

**Pairs that are not allowed**

| Pair                                                   | Ratio          | Reason                                                                                                                                              |
| ------------------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--color-gold` text on `--color-surface`               | 2.16:1         | Fails. Use `--color-gold-deep` for gold-coloured text.                                                                                              |
| `--color-correct-mark` or `--color-wrong-mark` as text | 3.5–4.0:1      | For icons and borders only. Use `--color-correct` and `--color-wrong` for text.                                                                     |
| `--color-border-soft` as the only edge of a control    | below 3:1      | Decorative only.                                                                                                                                    |
| Any text directly on scene art                         | not controlled | Text is always on a panel (10.2). Exception: names on the village map, with a cream outline and a soft light behind them (13.9:1 with the outline). |

### 4.6 High-contrast variant

Switch: `data-contrast="high"` on `<html>`. Token block: `[data-contrast="high"]` in `tokens.css`.

| Token                                                     | Standard                          | High contrast                     |
| --------------------------------------------------------- | --------------------------------- | --------------------------------- |
| `--color-bg`, `--color-surface`, `--color-surface-raised` | `#FBF6EC`, `#FFFDF8`, `#FFFFFF`   | `#FFFFFF` (all three)             |
| `--color-surface-sunken`                                  | `#F3EBDC`                         | `#F2F2F2`                         |
| `--color-text`                                            | `#2A2420`                         | `#000000`                         |
| `--color-text-muted`                                      | `#574D44`                         | `#2B2B2B`                         |
| `--color-border`                                          | `#3F7C82`                         | `#000000`                         |
| `--color-border-soft`                                     | `#CFD9D0`                         | `#4D4D4D`                         |
| `--color-accent` / hover                                  | `#1B5E66` / `#154B52`             | `#003A42` / `#00262C`             |
| `--color-accent-bg`                                       | `#E2F1F1`                         | `#E6F7F9`                         |
| `--color-gold` / deep / bg                                | `#E8B33A` / `#6B4700` / `#FFF4D6` | `#FFD34D` / `#5C3D00` / `#FFF8E1` |
| `--color-correct` / bg / mark                             | `#135730` / `#E3F4E7` / `#288F50` | `#0A4D27` / `#F0FFF3` / `#0A4D27` |
| `--color-wrong` / bg / mark                               | `#803800` / `#FFEED8` / `#C46508` | `#6B2E00` / `#FFF6E8` / `#8F3F00` |
| `--color-focus`                                           | `#1D4FD8`                         | `#0033CC`                         |
| `--color-night`                                           | `#1B2440`                         | `#0B1226`                         |
| `--color-letter`, `--color-diary`                         | `#F4E9D0`, `#FAF5EA`              | `#FFFDF5` (both)                  |
| `--color-ink`                                             | `#2B2A4A`                         | `#14132B`                         |
| `--color-cover`                                           | `#18565E`                         | `#00262C`                         |
| `--color-edge`, `--line-light`, glows                     | Aqua light                        | Black edge, no light              |
| Border width                                              | 2 px                              | 3 px                              |
| Focus ring                                                | 2 px + 3 px                       | 3 px + 4 px                       |
| Shadows                                                   | Soft blue shadows                 | Solid black outlines              |
| Scrim over the scene                                      | 25%                               | 45%                               |

In high contrast, the lowest interface text ratio is 9.31:1 (the caption on a sepia still does not change: 7.90:1). The lowest non-text ratio is 6.81:1. All pairs pass (same script).

Other high-contrast behaviour:

- Panels are fully opaque. No blur and no texture on panels.
- Objects in the New state get a 4 px outline.
- Letters open in the clean font by default.

### 4.7 Direction palettes for Zones 2–7

Direction only. These palettes can change. Each zone gets its own full palette and contrast check before its art starts. The interface palette (4.4) is the same in all zones.

| Zone                                          | Mood                                    | Key colours                                                                                                                                                                                  | Rendering note                                                                                         |
| --------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 2. El Camino                                  | Green, wet, early morning               | Moss `#5E8C4A`, mist `#C9D6D3`, granite `#8C8F94`, scallop cream `#F2E6C9`, pilgrim red `#A63A2B`, manuscript blue `#2B4C8C`, leaf gold `#D9A520`                                            | Painted landscapes. Medieval scenes get a manuscript border in red, blue and gold.                     |
| 3. Toledo                                     | Gold, stone, lantern light              | Stone gold `#C9A45C`, brick `#A8552F`, tile blue `#1F5F8B`, tile green `#2F7D6B`, ivory `#F1E7D0`, night indigo `#22264D`, lantern `#FFB347`                                                 | Geometric tile patterns as frames. Warm interior light.                                                |
| 4. Las Américas                               | Bright, strong, high sun                | Lake turquoise `#1FA6A0`, cochineal red `#B5203A`, maize `#F2B632`, jade `#3E8E5A`, volcanic grey `#4A4A52`, sky `#3D8FD9`, earth `#8A5A3C`                                                  | Made only with research and cultural advisers. No copied sacred symbols (16.4).                        |
| 5. La Biblioteca                              | Ink on paper                            | Ink `#1B1B1F`, paper `#F3ECDC`, old paper `#E2D4B7`, sepia ink `#5A4632`, one accent: red initial `#9E2B25`                                                                                  | Engraving style: black line and hatching. Colour comes back as watercolour washes over the ink.        |
| 6. El Mundo Hoy                               | Clean, graphic, city at night           | Night `#14213D`, studio teal `#1FA6A0`, signal orange `#F28C28`, white `#FFFFFF`, concrete `#C8CCD0`, neon pink `#E0457B`, yellow `#FFD23F`                                                  | Flat shapes, few gradients, sharp but rounded forms.                                                   |
| 7. La Otra Cara (draft, needs owner approval) | Cádiz 1812: white city, sea, bright day | Lime `#F7F1E3`, lime shade `#BFC6DC`, sea `#2F7FA8`, bay `#5FB3C0`, ochre `#E3B35B`, shell stone `#C9A877`, flag red `#B8322F`, flag gold `#F2C230`, shutter green `#3E7D5A`, navy `#1F2E52` | Painted (gouache) like Zones 1–3. Watchtowers on flat roofs. Short blue shadows. Clothes of 1810–1812. |

The colour-restoration mechanic works in every zone. The faded state of each zone uses the sepia palette (4.2), except Zone 5, where "faded" means ink only and "restored" means ink plus colour.

---

## 5. Colour restoration (visual specification)

This is pillar 1. It is the main reward signal in the game.

### 5.1 The first rule

**Colour is only a reward signal. Nothing that the player must read or understand is shown in sepia.**

| Always in full colour and full contrast                                            | Reason                                             |
| ---------------------------------------------------------------------------------- | -------------------------------------------------- |
| All text and all panels                                                            | Reading                                            |
| Pictures in task options (for example postman or baker)                            | The picture is the meaning                         |
| Coins, word tiles, the accent bar                                                  | They are controls                                  |
| The face of a speaking character (minimum values in 5.4)                           | The player reads the mouth shapes and the reaction |
| Icons for correct and wrong                                                        | Feedback                                           |
| The object that the task asks about keeps a clear shape and outline in every state | The player must find it                            |

### 5.2 The five mastery states of an object

The art for an object is painted once, in full colour. A shader makes the states. No separate art per state.

| State        | Rule (from the plan) | Saturation                             | Tint and wash                                                                                            | Outline                                            | Extra                                           |
| ------------ | -------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------- |
| **New**      | Seen once            | 0%                                     | Values mapped to the range `--color-sepia-200` → `--color-sepia-500`, then mixed 60% with grey `#B8B1A6` | 3 px `#5F564B`, slightly uneven like a pencil line | Details are flat. The shape is clear.           |
| **Learning** | Stability < 7 days   | 45%                                    | 20% wash of whitewash `#F6EFE2` over the object                                                          | None                                               | Looks like the first thin layer of watercolour. |
| **Known**    | Stability 7–20 days  | 100%                                   | None                                                                                                     | None                                               | Full light and normal-map response.             |
| **Mastered** | Stability ≥ 21 days  | 100%                                   | None                                                                                                     | None                                               | Small gold mark (5.3).                          |
| **Fading**   | Review is overdue    | Centre: 100% → 45%. Edges: 100% → 10%. | Edges move towards sepia 300 `#BFA884`                                                                   | None                                               | Colour drains from the edges inward (5.5).      |

Outline widths are in logical pixels (see 14.1). In high contrast, the New outline is 4 px.

**State changes**

| Change                              | What the player sees                                                                                                                                      | Duration |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| New → Learning (first correct name) | The full restoration effect (5.6), which ends at the Learning look. For the very first word ("la puerta") the effect ends at full colour: see section 13. | 1000 ms  |
| Learning → Known                    | A second, smaller wash. Saturation 45% → 100%. The white wash goes.                                                                                       | 600 ms   |
| Known → Mastered                    | The gold mark draws itself. One glint.                                                                                                                    | 600 ms   |
| Any → Fading                        | Slow. The player does not see the change happen. The object is already a little faded when the scene opens.                                               | —        |
| Fading → Known (one review)         | Colour flows back from the centre to the edges.                                                                                                           | 600 ms   |

### 5.3 The gold mark (Mastered)

| Property        | Value                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------- |
| Shape           | A small sun with 8 short rays: the sign of Villaluz ("village of light")                    |
| Size            | 20 px logical in a scene. 16 px in notebook lists.                                          |
| Colour          | Fill `--color-gold`, 1.5 px outline `--color-gold-deep`                                     |
| Position        | Lower right of the object, inside its bounds                                                |
| Motion          | No loop. One glint (600 ms) when the state is reached.                                      |
| Text equivalent | The notebook shows the word "Mastered" next to the mark. The mark is never the only signal. |

### 5.4 Global village colour level (0–100%)

Level `L` = share of Zone 1 core words that are Known or Mastered (0.0 to 1.0).
The grade applies to the scene layers Sky, Far background, Middle, Characters, Foreground. It never applies to the Interface layer.

| Property         | L = 0%                        | L = 50%                 | L = 100%  | Formula                |
| ---------------- | ----------------------------- | ----------------------- | --------- | ---------------------- |
| Full colour      | 12%                           | 56%                     | 100%      | `12% + 88% × L`        |
| Warm sepia print | 88%                           | 44%                     | 0%        | `88% × (1 − L)`        |
| Dust in the air  | 100%                          | 60%                     | 20%       | `100% − 80% × L`       |
| Ambient life     | Few villagers, the cat sleeps | More villagers, pigeons | Full life | Steps at 25%, 50%, 75% |
| Light strength   | 80%                           | 90%                     | 100%      | `80% + 20% × L`        |

The warm sepia print maps black to sepia 600 and white to sepia 100, with a 45% wash of pale sunlight (`#FFE9B8`). Code: `SEPIA_PRINT` in `src/scenes/colour.ts`.

**Limits**

- Characters: saturation is never below 35%. The face of a speaking character is at 100% while it speaks.
- Restored objects (Learning, Known, Mastered) show their own state. The global grade does not pull them back to sepia. A restored object in a faded room is the point of the mechanic.
- The level changes only between tasks, with a 600 ms fade. It never changes while the player reads or types.
- The level never goes down in a visible jump. If words fade, the level moves by a maximum of 5 points per session start.

**Milestones (the player should notice these)**

| L    | What changes                                    |
| ---- | ----------------------------------------------- |
| 0%   | Soft sepia. Dust. Quiet.                        |
| 10%  | The sky gets its first blue.                    |
| 25%  | Geraniums and Rosa's door show colour.          |
| 50%  | Roofs and fields are in colour. More villagers. |
| 75%  | Shadows become blue. Full ambient life.         |
| 100% | Full colour. La Fiesta del Pueblo opens.        |

### 5.5 Fading

| Property                  | Value                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| Progress `f`              | 0 to 1. Set by how long the review is overdue (the learner system gives `f`).                  |
| Edge mask                 | Distance from the object's edge + noise. Stored in the `_m` mask texture (14.3).               |
| Centre saturation         | `100% − 55% × f` (floor 45%)                                                                   |
| Edge saturation           | `100% − 90% × f` (floor 10%)                                                                   |
| Width of the drained edge | `f × 40%` of the object's width                                                                |
| Dust                      | 3–5 dust particles fall once when the scene opens. No loop.                                    |
| Floor                     | A fading object never goes back to the New look. The player never loses the colour completely. |
| Tone                      | Gentle. No warning icon, no red, no sound alarm.                                               |

### 5.6 The restoration effect (one word)

Total about 2.2 s. The player can continue after the first 400 ms; the effect finishes in the background.

| #   | Time         | What happens                                                                            | Values                                                                                |
| --- | ------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1   | 0–400 ms     | The word appears as gold letters above the task panel, on a small `--color-night` plate | `--font-title`, `--text-2xl`, `--color-gold`, glow `--color-gold-glow`                |
| 2   | 400–1000 ms  | The letters fly to the object on a soft curve and shrink                                | Ease `--ease-in-out`. Trail of maximum 12 particles.                                  |
| 3   | 1000–2000 ms | Colour spreads from the touch point like watercolour on wet paper                       | Noise mask grows from the touch point. Soft edge 24 px. `--motion-restore` (1000 ms). |
| 4   | 2000–2200 ms | The object settles. A soft chime plays.                                                 | No flash. Brightness change is under 10%.                                             |

Reduced motion: steps 2 and 3 become one 150 ms cross-fade from the old state to the new state. The chime still plays.
Low effects quality: no particles; the mask is a simple circle with a soft edge.

---

## 6. Lighting

### 6.1 General rules

| #   | Rule                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | One key light: the sun (or the moon, or one main lamp). It is warm.                                                                               |
| 2   | Shadows are cool blue (`#5B6FA3`, multiply). Never grey. Never black.                                                                             |
| 3   | Light from the ground and walls reflects warm colour into shadows. Add a warm bounce at the bottom of shadowed walls.                             |
| 4   | The brightest value in a scene is whitewash in sun. The darkest is iron. Keep a clear range between them.                                         |
| 5   | The centre of interest (a character, the task object) has the strongest light contrast.                                                           |
| 6   | Light direction is the same for every asset in a scene. See 6.2.                                                                                  |
| 7   | Assets are painted with soft, neutral local light. Strong directional light and cast shadows come from the real-time light and normal maps (8.3). |
| 8   | Light never flickers quickly. Lamps and fire change slowly (period 3 s or more, change under 10%).                                                |
| 9   | Interface shadows are also cool blue (`--shadow-*` tokens).                                                                                       |

### 6.2 The four times of day

The time of day follows the player's real local time. Cinematics set their own time (the arrival is always at dusk).

|                                | Morning                                  | Afternoon                              | Golden evening                            | Night                                  |
| ------------------------------ | ---------------------------------------- | -------------------------------------- | ----------------------------------------- | -------------------------------------- |
| Local time                     | 06:00–11:59                              | 12:00–17:59                            | 18:00–20:59                               | 21:00–05:59                            |
| Key light colour               | `#FFE9B8`                                | `#FFF6E0`                              | `#FFB45E`                                 | Moon `#9FB4E8` + streetlamps `#FFB45E` |
| Key light strength             | 80%                                      | 100%                                   | 85%                                       | Moon 25%, lamps 90% near the lamp      |
| Sun or moon direction          | From the left, 30° high                  | From top left, 65° high                | From the right, 15° high                  | Moon from top right, 50° high          |
| Shadow colour                  | `#7C8DBF`                                | `#5B6FA3`                              | `#6A5C9E`                                 | `#1A2550`                              |
| Shadow length                  | Long                                     | Short                                  | Very long                                 | Soft, short, around each lamp          |
| Shadow strength                | 45%                                      | 60%                                    | 55%                                       | 70%                                    |
| Ambient light                  | `#DCEBFA`                                | `#EAF2FB`                              | `#F4C9A0`                                 | `#2A3A6B`                              |
| Sky gradient (top → horizon)   | `#9CCBEA` → `#FCE6C8`                    | `#4F9BD9` → `#BFE1F5`                  | `#6C7FB8` → `#F7B267`                     | `#101B3A` → `#2A3A6B`                  |
| Sky details                    | Thin mist near the horizon, a few clouds | Small white clouds, heat haze far away | Pink and orange edges on clouds, swallows | Stars, moon, warm windows              |
| Sound and mood (for reference) | Fresh, quiet                             | Bright, sleepy at siesta time          | Warm, social: people in the plaza         | Calm, safe                             |

**Night rules**

- Night is blue, not black. The player always sees shapes and faces.
- Streetlamps are iron lamps on wall brackets. Each makes a warm pool of light, radius about 220 px logical, with a soft edge.
- Windows glow `#FFD27A`. A few are lit, not all.
- A speaking character at night always stands in lamp light.

**Seasons and weather** change the ambient light only a little: rain = strength −20%, cooler ambient; snow = brighter ambient, softer shadows.

### 6.3 Interiors (La Casa)

| Element           | Specification                                                                                                                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lamp light        | Colour `#FFB45E`. Radius about 260 px logical. Soft fall-off. Slow breathing: ±5% strength over 4 s. Off in reduced motion.                                                                     |
| Window beams      | 1–2 beams per room, from the window to the floor. Colour `#FFE9B8`, 25–35% opacity, soft edges, additive blend. The angle follows the time of day. At night: a cool moon beam `#9FB4E8` at 15%. |
| Dust in beams     | 20–40 small particles inside the beam only. Very slow drift (8–14 s to cross). Size 1–3 px. Maximum opacity 60%.                                                                                |
| Room ambient      | Warm and dark enough that the beams read: `#8A6F5A` multiply at 35% in the faded state.                                                                                                         |
| Shadows           | Cool blue, soft. Furniture casts a short shadow on the floor.                                                                                                                                   |
| Rule for text     | No beam and no dust passes behind a text panel (8.4).                                                                                                                                           |
| Dust and progress | More dust when the house is faded. Dust becomes less as rooms are restored (5.4).                                                                                                               |

---

## 7. Shape, brush and line

### 7.1 Shape language

| Subject              | Shapes                                                          | Examples                                                  |
| -------------------- | --------------------------------------------------------------- | --------------------------------------------------------- |
| Friendly people      | Circles, ovals, soft rectangles                                 | Carmen's round bun and apron; Don Tomás's round shoulders |
| Friendly places      | Thick walls with soft corners, arches, round pots, curved tiles | The bakery door is an arch                                |
| Interface            | Rounded rectangles (radius 12 px), pills for small buttons      | Panels, word tiles                                        |
| Mystery (not danger) | Longer, thinner shapes; a few sharp corners; spirals            | El Mapa, the old radio dial, Rosa's handwriting           |
| Danger               | Sharp triangles and hard diagonals. **Not used in Zone 1.**     | Reserved for later zones                                  |

**Rules**

- No perfect straight lines and no perfect right angles in scene art. Walls lean a little. Roof lines sag a little.
- Every character has one main shape (9.2). It must read in the silhouette test.
- Sizes are a little exaggerated: big doors, big pots, big bread. This makes objects easy to see and tap on a phone.
- A nameable object must be 64 px logical or more on its shortest side, with clear space around it.

### 7.2 Brush and texture

| Element            | Rule                                                                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stroke             | Visible, flat or round bristle strokes. The direction follows the form (along a wall, around a pot).                                                        |
| Stroke size        | Far background: large (40–80 px logical). Middle: medium (16–40 px). Characters and task objects: small (4–16 px). Faces: smooth, almost no stroke texture. |
| Edges              | Soft or broken edges in backgrounds. Firm, clean edges on characters and nameable objects.                                                                  |
| Watercolour blooms | Allowed in skies, in shadows, and in the restoration effect.                                                                                                |
| Paper grain        | One tiling grain texture (512 × 512, seamless) over the whole scene. Blend: multiply. Strength 6–8%. Fixed to the screen. It does not move.                 |
| Grain and text     | The grain is under the Interface layer. It never covers text or panels.                                                                                     |
| Not allowed        | Airbrush gradients without texture. Photo textures. Lens flares. Outer glows, except gold and lamps. Vector-flat fills in final scene art.                  |

### 7.3 Line and edge

| Rule                       | Detail                                                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| No black outlines          | Forms are separated by value and colour.                                                                                         |
| Coloured lines are allowed | Thin, darker-colour lines for details (window bars, hair, cloth folds). The line colour is a darker version of the local colour. |
| Rim light                  | A thin warm edge on the sunny side of characters. It separates them from the background.                                         |
| The only real outlines     | (1) Objects in the New state (5.2). (2) Interface controls. (3) Zone 5 engraving style.                                          |
| Value separation           | A character must be 20% or more lighter or darker than the background directly behind it.                                        |
| Edge hierarchy             | Sharpest edges: the face of the speaker, the task object. Softest edges: far background, foreground blur.                        |

---

## 8. Scene construction

### 8.1 The seven layers

| #   | Layer          | Code   | Contents (plaza example)             | Parallax                                                | Notes                                                                                             |
| --- | -------------- | ------ | ------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 1   | Sky            | `sky`  | Colour gradient, clouds, sun or moon | Very slow, by time of day. Does not follow the pointer. | The gradient is drawn by a shader from the tokens. Only clouds, sun, moon and stars are textures. |
| 2   | Far background | `far`  | Hills, a castle on a hill, fields    | 10% of pointer movement                                 | Low contrast, cooler and paler (air perspective)                                                  |
| 3   | Middle         | `mid`  | Church, houses, bakery, fountain     | 40%                                                     | Holds most nameable objects                                                                       |
| 4   | Characters     | `char` | Villagers, animals                   | 60%                                                     | Skeletal animation                                                                                |
| 5   | Foreground     | `fg`   | Plants, a lamp post, a wall edge     | 120%                                                    | Soft blur (6 px). Dark and simple. Never covers a nameable object.                                |
| 6   | Effects        | `fx`   | Light rays, dust, leaves, rain       | Moves with its own layer                                | Each effect is attached to one of layers 1–5                                                      |
| 7   | Interface      | `ui`   | Dialogue, tasks                      | No movement                                             | React, on top of the canvas                                                                       |

**Parallax values**

| Property              | Value                                                                                                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pointer range         | The pointer at the screen edge = 100% movement                                                                                                     |
| Maximum shift at 100% | 24 px logical. A layer moves `24 px × its parallax value` (far 2.4 px, mid 9.6 px, char 14.4 px, fg 28.8 px).                                      |
| Smoothing             | The layers follow the pointer with a soft delay (about 400 ms to settle)                                                                           |
| Phone                 | Device tilt replaces the pointer. ±10° of tilt = 100%. Ask for motion permission only once, from Settings. If there is no permission: no parallax. |
| Idle camera drift     | Very slow: 8 px over 20 s, then back                                                                                                               |
| During a task         | Parallax and drift are off (8.4)                                                                                                                   |
| Reduced motion        | Parallax and drift are off                                                                                                                         |

### 8.2 Layer export rules

| Rule                      | Detail                                                                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Design frame              | 1920 × 1080 logical pixels (16:9). All sizes in this document are logical pixels unless stated.                                                            |
| Safe centre               | All nameable objects and all characters are inside the centre 1200 × 900 area. A portrait phone crops the sides. See decision D7.                          |
| Bottom zone               | The lower 35% of the frame can be covered by the task panel. Put nothing there that the player must see.                                                   |
| Overscan                  | Each parallax layer is wider and taller than the frame: add `32 px × parallax value` on each side, rounded up to 8 px (far +8, mid +16, char +24, fg +40). |
| One source file per scene | Layered file (PSD, Krita or Procreate export). Top-level groups named with the layer codes: `sky`, `far`, `mid`, `char`, `fg`, `fx`.                       |
| Separate sprites          | Each nameable object, each restorable building, each animated thing is its own sprite with a transparent background. It is not flattened into its layer.   |
| Behind objects            | Paint the background complete behind every separate sprite. Objects can move, fade or be absent.                                                           |
| No baked state            | Do not bake sepia, time of day, strong cast shadows or glow into the art. Shaders and lights do this.                                                      |
| No baked text             | See section 3.                                                                                                                                             |
| Trim                      | Sprites are trimmed to their content with a 4 px transparent margin (2× pixels: 8 px).                                                                     |
| Anchor                    | Each sprite has an anchor point at its base (where it touches the ground), stored in the asset specification.                                              |

### 8.3 Normal maps

| Rule                | Detail                                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| What needs one      | Every sprite in `mid`, `char` and nameable objects. Foreground sprites: optional. Sky and far background: none.                  |
| Format              | Tangent space. RGB = XYZ. Y axis up (OpenGL convention). Flat = `#8080FF`.                                                       |
| Size                | The same pixel size and trim as the colour texture.                                                                              |
| Detail level        | Large forms only: the roundness of a pot, the planes of a wall, roof tile rows. No noise and no brush texture in the normal map. |
| File                | Same name as the colour file + `_n` (14.2). Lossless WebP. Never lossy (lossy compression breaks normals).                       |
| Light height        | Set per scene in the asset specification. The sun is high; lamps are at lamp height.                                             |
| Check               | Test each asset under the four times of day (6.2) before approval.                                                               |
| Low effects quality | Normal maps are not loaded. Sprites use a simple painted light. They must still look correct.                                    |

### 8.4 Focus mode during tasks (always on)

When a task or a dialogue line waits for the player, the world becomes calm.

| What                                                | Normal          | Focus mode                                                                                                        | Change time              |
| --------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Scene brightness                                    | 100%            | Scrim `--color-scrim` (dark blue at 25%) over layers 1–6. In high contrast: 45%.                                  | 400 ms (`--motion-slow`) |
| Scene saturation                                    | By colour level | No change. Saturation is the reward signal, so focus mode does not touch it.                                      | —                        |
| Background blur (depth of field)                    | 0               | 4 px on `sky`, `far`, `mid`. 0 on the speaker and on the task object. Effects quality High only.                  | 400 ms                   |
| Light on the speaker                                | Scene light     | A soft warm spotlight on the speaker or the task object: +15% brightness, radius 300 px                           | 400 ms                   |
| Ambient animation speed                             | 100%            | 30%                                                                                                               | 400 ms                   |
| New ambient events (pigeons fly, villager walks in) | Yes             | None                                                                                                              | —                        |
| Particles                                           | By effect       | None behind or within 48 px of a text panel. Maximum 30% of the normal number in the rest of the scene.           | 400 ms                   |
| Camera drift and parallax                           | On              | Off. The camera does not move while the player reads or types.                                                    | Settle in 400 ms         |
| Weather                                             | On              | Rain and snow continue at 30% density, never behind a panel                                                       | 400 ms                   |
| Ambient sound                                       | 100%            | About −12 dB. Voices stay the loudest sound.                                                                      | 400 ms                   |
| Task object                                         | By its state    | Keeps full shape contrast. A slow highlight outline (2 px `--color-gold`, no pulse) shows what the task is about. | 250 ms                   |

Focus mode ends 400 ms after the feedback for the task is shown.

### 8.5 Ambient life and effects quality

| Item                            | High                   | Medium               | Low                               | Reduced motion                  |
| ------------------------------- | ---------------------- | -------------------- | --------------------------------- | ------------------------------- |
| Real-time light and normal maps | Yes                    | Yes, no self-shadows | No (painted light)                | As quality setting              |
| Layers                          | All 7                  | All 7                | `far` joined into `sky`; `fg` off | All, no parallax                |
| Depth-of-field blur             | Yes                    | No (scrim only)      | No                                | No                              |
| Particles (maximum on screen)   | 150                    | 60                   | 0                                 | 0                               |
| Ambient animations at one time  | 6                      | 3                    | 1                                 | 1 (breathing and blinking only) |
| Restoration effect              | Noise mask + particles | Noise mask           | Soft circle                       | 150 ms cross-fade               |
| Texture set                     | 2×                     | 2×                   | 1×                                | As quality setting              |

**Rules for ambient life**

- Each moving thing can be named. If it has no Spanish name the player could learn, do not add it.
- Ambient loops are long (8 s or more) and slow. No fast repeating motion.
- No ambient motion within 48 px of a text panel.
- A tapped thing shows its name on a small panel with the article ("el gato", "las palomas"), in `--color-text` on `--color-surface`.

---

## 9. Characters

### 9.1 General rules

| Topic            | Rule                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who they are     | Real people of a village in Spain today. Not folklore figures. They have phones, trainers, jobs and bad days.                                                 |
| Avoid            | Stereotypes and costumes: no flamenco dress, no bullfighter, no "siesta under a sombrero". No exaggerated features based on ethnicity, age, weight or gender. |
| Variety          | A real range of ages, body types, skin tones and hair. Variety is normal and is not explained.                                                                |
| Proportions      | A little stylised. Adult height is about 5.5 heads. The head and hands are a little large, so the face and gestures read on a phone.                          |
| Faces            | Clear and simple. Eyes, eyebrows and mouth carry the expression. Mouth width in dialogue framing is 28 px logical or more.                                    |
| Dialogue framing | From the waist up, three-quarter view, on the left or right third of the frame. The character looks at the player.                                            |
| Warmth           | Default expression: relaxed and friendly. Characters are patient.                                                                                             |
| Animation        | Skeletal (Spine or Rive; the technical choice is open). Not frame by frame.                                                                                   |
| Colour           | Each character has one signature colour that no other Zone 1 character uses as a main colour.                                                                 |
| Faded state      | Characters fade with the village, but never below 35% saturation (5.4).                                                                                       |

**Height line-up (for the turnaround sheets)**

| Javi   | Doña Pilar | Inés   | Carmen | Don Tomás | Tía Rosa | Lucía  |
| ------ | ---------- | ------ | ------ | --------- | -------- | ------ |
| 185 cm | 172 cm     | 168 cm | 165 cm | 163 cm    | 158 cm   | 138 cm |

### 9.2 Character definitions

#### Javi — the postman (el cartero)

| Item                   | Specification                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Age, build             | 29. Tall and thin. Long legs, quick walk.                                                                                                                        |
| Silhouette idea        | A tall figure with a large cross-body mail bag, and one hand up with a letter. Curly hair on top. Main shape: a tall, soft rectangle.                            |
| Costume                | Mustard-yellow work polo shirt. Navy work trousers. Worn trainers. Tan leather mail bag full of letters. A pen behind the ear. **No real postal logo or brand.** |
| Colour key             | Polo `#E3A72F` · trousers `#27365A` · bag `#A8733F` · hair `#2B211C` (skin `#C98F6B`)                                                                            |
| Personality in posture | Open and light. Leans a little forward towards the player. Weight on one leg. Always a little in a hurry, but never rude.                                        |
| Idle gestures          | Moves the bag strap on his shoulder. Looks at the letters in his bag. Small wave. Checks his watch, then smiles.                                                 |
| Voice of the design    | The first friendly face. The player must feel safe to speak to him.                                                                                              |

#### Don Tomás — Rosa's old friend

| Item                   | Specification                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Age, build             | 79. Short and solid. Round shoulders. Slow.                                                                                                                           |
| Silhouette idea        | A seated figure on the plaza bench, with a flat cap and both hands on a walking stick. Main shape: a wide oval.                                                       |
| Costume                | Checked shirt, buttoned to the top. Olive knitted cardigan. Grey trousers with a belt. Clean brown shoes. Reading glasses in the shirt pocket. A plain grey flat cap. |
| Colour key             | Cardigan `#6E7A4A` · shirt `#E9E1CF` with check `#8B5E3C` · cap `#5B5F66` · hair `#ECE8E0` (skin `#D2A07E`)                                                           |
| Personality in posture | Calm and attentive. Sits back. Turns his whole body to listen. Hands are slow and exact.                                                                              |
| Idle gestures          | Taps the stick on the ground two times. Lifts his cap a little as a greeting. Looks at the sky. Nods slowly.                                                          |
| Voice of the design    | Patient. He speaks slowly, so his mouth shapes are held a little longer (9.4).                                                                                        |

#### Carmen — the baker (la panadera)

| Item                   | Specification                                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Age, build             | 43. Medium height. Strong arms and shoulders from work.                                                                                                                               |
| Silhouette idea        | A figure with a high bun, a long apron, and a tray of bread on one arm. Main shape: a solid, soft trapezoid.                                                                          |
| Costume                | White baker's jacket with the sleeves rolled up. Terracotta apron. A blue-green cloth band on her hair. Small gold earrings. Flour on her forearms and apron. Comfortable work clogs. |
| Colour key             | Apron `#C4623A` · jacket `#F6EFE2` · hair band `#1F6F78` · hair `#3A2A22` (skin `#B97F5C`)                                                                                            |
| Personality in posture | Direct, busy, warm. Hands on hips, or hands working. Big smile that arrives fast.                                                                                                     |
| Idle gestures          | Cleans her hands on the apron. Moves a loaf on the shelf. Blows hair away from her face. Counts on her fingers (this supports the numbers lessons).                                   |
| Voice of the design    | Efficient but kind. She works while she talks.                                                                                                                                        |

#### Lucía — Carmen's daughter

| Item                   | Specification                                                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Age, build             | 10. Small and thin. Fast. Never completely still.                                                                                                             |
| Silhouette idea        | A small figure with a high, uneven ponytail, a large backpack, and one foot on a football. Main shape: a small circle on a triangle.                          |
| Costume                | Geranium-red school tracksuit top, open. Striped T-shirt. Navy leggings. Trainers; one lace is undone. Yellow backpack with key rings. A plaster on one knee. |
| Colour key             | Tracksuit `#D1343F` · backpack `#F2C14E` · leggings `#2F3E6B` · hair `#4A3226` (skin `#C68E6A`)                                                               |
| Personality in posture | Curious and playful. Stands on her toes. Leans in close. Big gestures.                                                                                        |
| Idle gestures          | Rolls the ball under her foot. Pulls the backpack straps. Counts on her fingers. Hops one time.                                                               |
| Voice of the design    | She is a child, drawn as a real child: not cute-sexualised, not a small adult. She laughs with the player, never at the player.                               |

#### Doña Pilar — the mayor (la alcaldesa)

| Item                   | Specification                                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Age, build             | 61. Tall. Straight back.                                                                                                                                                                               |
| Silhouette idea        | A figure with a structured blazer (clear shoulders), a short bob haircut, and a folder under one arm. Main shape: a tall rectangle with a clear top line.                                              |
| Costume                | Indigo blazer. Cream blouse. A small patterned scarf. Dark trousers. Flat, practical shoes (she walks the village every day). Glasses on a chain. A lapel pin with the Villaluz sun (invented emblem). |
| Colour key             | Blazer `#3F5E9A` · blouse `#F3EBDC` · scarf `#B5673C` · hair `#B9A68A` (skin `#D9AE90`)                                                                                                                |
| Personality in posture | Organised and proud of her village. Stands straight, chin a little up. Precise hand gestures. Her smile is small but real.                                                                             |
| Idle gestures          | Puts her glasses on, reads the folder, takes them off. Looks at the plaza clock. Makes a note. Points to a building with an open hand.                                                                 |
| Voice of the design    | Authority without coldness. She gives instructions, so her gestures are clear and readable.                                                                                                            |

#### Inés — the museum guide (La Galería del Tiempo)

| Item                   | Specification                                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Age, build             | 26. Medium height. Light on her feet.                                                                                                                                                    |
| Silhouette idea        | A figure with short curly hair, a big canvas bag on one shoulder, and one arm open towards a painting. A lanyard with a card. Main shape: a soft diamond (wide at the open arm).         |
| Costume                | Plum overshirt, sleeves pushed up. White T-shirt. Wide charcoal trousers. White trainers. Blue-green lanyard with a guide card (no real museum logo). Small notebook in her back pocket. |
| Colour key             | Overshirt `#6B4C7A` · trousers `#3A3D45` · lanyard `#1F6F78` · hair `#1E1A1A` (skin `#8E5E43`)                                                                                           |
| Personality in posture | Enthusiastic and clear. She steps to the side so the player sees the art. She points with an open hand, never with one finger at the player.                                             |
| Idle gestures          | Tilts her head to look at a painting. Moves her bag strap. Shows a size with two hands. Steps back to see the whole work.                                                                |
| Voice of the design    | Plum is not a Villaluz colour. It marks her as part of the gallery, across all zones.                                                                                                    |

#### Tía Rosa — the great-aunt (seen in photos and letters only)

| Item                   | Specification                                                                                                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Age, build             | 71 when she disappeared. Small, thin, strong. Full of energy.                                                                                                                                                        |
| Silhouette idea        | A small figure with a wide straw hat, a long scarf in the wind, and a map tube on her back. Main shape: a small triangle with a long moving line (the scarf).                                                        |
| Costume                | Cream linen shirt. Olive field waistcoat with many pockets. Geranium-red scarf. Round glasses. Walking boots. Ink on her fingers. A small brass compass on a cord.                                                   |
| Colour key             | Scarf `#D1343F` · shirt `#EADFC8` · waistcoat `#56613A` · hair `#D9D6D0` (skin `#CFA283`)                                                                                                                            |
| Personality in posture | In every photo she is moving or laughing. She never looks straight at the camera: she looks at something outside the picture.                                                                                        |
| How she appears        | Framed photos in La Casa (painted, in the game style). Small ink sketches of herself in the margins of her letters. Her objects: the scarf colour on the wax seal `--color-seal`, the blue-green door, the notebook. |
| Rules                  | No full animated model in Zone 1. Her face is clear in photos, but each photo hides something (hat shadow, turned head). This keeps the mystery.                                                                     |

### 9.3 Character sheet requirements

Each character needs all four sheets before rigging starts.

| Sheet               | Requirement                                                                                                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Turnaround**      | 5 views: front, three-quarter front, side, three-quarter back, back. Neutral pose. Flat colours on a mid-grey background. With the height line.                                                                      |
| **Expressions**     | The 8 named expressions below. Head and shoulders, three-quarter view.                                                                                                                                               |
| **Colour key**      | Flat swatches with hex for: skin (light, shadow), hair, each costume part, signature colour. Shown under the 4 times of day (6.2) and in the faded state at 35% saturation.                                          |
| **Silhouette test** | The character in solid black in 3 poses (neutral, talking, signature pose). A person who knows the cast must name the character from the silhouette alone. All Zone 1 characters are tested together in one line-up. |
| **Mouth chart**     | The 12 mouth shapes in 9.4, front and three-quarter view.                                                                                                                                                            |
| **Rig notes**       | Separate parts for: head, jaw, mouth shapes, eyes, eyelids, eyebrows, hair parts, torso, arms (upper, lower, hand), props. Layer names as in 14.4.                                                                   |

**The 8 expressions**

| #   | Name          | Used for                                      | Notes                                                                     |
| --- | ------------- | --------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | `neutral`     | Default, idle                                 | Relaxed, a small smile. Never blank or bored.                             |
| 2   | `happy`       | Correct answer                                | Smile and a small nod                                                     |
| 3   | `delighted`   | Quest complete, big moments                   | Open smile, raised eyebrows                                               |
| 4   | `listening`   | While the player speaks or types              | Head a little to one side, eyes on the player                             |
| 5   | `puzzled`     | Wrong answer                                  | Friendly: one eyebrow up, small smile stays. Never a frown at the player. |
| 6   | `encouraging` | With a hint, before a new try                 | Warm eyes, small nod, open hand                                           |
| 7   | `thinking`    | Before the character speaks; "almost correct" | Eyes up and to the side                                                   |
| 8   | `surprised`   | Story moments (the map glows)                 | Open eyes, small open mouth. Positive surprise.                           |

### 9.4 Mouth shapes for lip sync

Spanish has 5 vowel sounds that do not change. The player learns to make each sound by looking at the mouth. The vowel shapes must be clear and different from each other.

| #   | Code   | Sounds                   | Shape                                                                    | Notes                                                                           |
| --- | ------ | ------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| 1   | `rest` | Silence                  | Lips closed, relaxed, small smile                                        | Default                                                                         |
| 2   | `A`    | a                        | Jaw fully open. Wide, tall opening. Tongue low and visible.              | The most open shape                                                             |
| 3   | `E`    | e                        | Jaw half open. Lips pulled to the sides. Top teeth visible.              |                                                                                 |
| 4   | `I`    | i                        | Jaw almost closed. Lips wide to the sides (like a smile). Teeth visible. | The widest shape                                                                |
| 5   | `O`    | o                        | Lips in a clear round "O". Jaw half open.                                |                                                                                 |
| 6   | `U`    | u                        | Lips pushed forward in a small, tight circle.                            | The smallest shape                                                              |
| 7   | `MBP`  | m, b, v, p               | Lips pressed together, flat line                                         | Spanish b and v are the same sound                                              |
| 8   | `F`    | f                        | Top teeth on the lower lip                                               |                                                                                 |
| 9   | `LDT`  | l, d, t, n               | Mouth a little open. Tongue tip at the top teeth.                        | Spanish d and t touch the teeth                                                 |
| 10  | `Z`    | z, c (before e, i)       | Tongue tip between the teeth                                             | Castilian "th" sound. It shows the variety the game teaches.                    |
| 11  | `S`    | s, ch, y, ll, ñ, j, g, k | Teeth close together, lips a little open                                 | General consonant shape                                                         |
| 12  | `R`    | r, rr                    | Mouth a little open, tongue tip up                                       | For rr, alternate `R` and `LDT` quickly (not faster than 12 changes per second) |

**Lip-sync rules**

- The 5 vowels and `rest` are required for every character. Shapes 7–12 are required for the speaking cast of Zone 1.
- Timing comes from the voice file. A vowel shape is held for the full vowel.
- In the vowel lesson (Prologue step 6) and at slow speed (0.75×), vowel shapes are held 25% longer and the camera frames the face closer.
- The mouth blends between shapes in 60–90 ms. This is part of speech, so the 150 ms rule for interface motion (12.1) does not apply.
- Tía Rosa needs no mouth shapes in Zone 1.

### 9.5 Reaction rules

| Situation                              | Character reaction                            | Not allowed                                                              |
| -------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------ |
| Correct answer                         | `happy`: a smile or a nod. Short (under 1 s). | Jumping, confetti on every answer, long celebrations                     |
| Wrong answer                           | `puzzled`, then `encouraging` with the hint   | Laughing, frowning, shaking the head, eye-rolling, sighing, crossed arms |
| Almost correct                         | `thinking`, then `encouraging`                | Any sign that the answer was bad                                         |
| The player takes a long time           | `listening`, patient idle                     | Looking at a watch, tapping a foot, yawning                              |
| The player asks for a hint or a replay | A small nod; the character repeats happily    | Any sign of impatience                                                   |
| Quest complete                         | `delighted`                                   | —                                                                        |

**Rule:** a character is never mocking. A reaction never makes the player feel small. If in doubt, the reaction is smaller and warmer.

### 9.6 The player's character

The player's character has the same style and proportions as the cast. It is always in full colour, because the player brings the colour back.

| Rule      | Value                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------- |
| Source    | `scripts/art/sources/player.mjs`. Command: `npm run art -- art/player/`                                  |
| Frame     | 230 × 490 units. All layers use the same frame                                                           |
| Layers    | Back hair, body, clothes, face (one for each mood), beard, hair, glasses, keepsake                       |
| Colours   | 6 skin tones, 6 hair colours, 6 cloth colours. The same values are in `tokens.css` as `--color-player-*` |
| Free look | No choice depends on the form of address. A dress, a beard or a headscarf is open to every player        |
| Keepsakes | One for each region. The player gets it when they finish the region                                      |

---

## 10. Interface kit

Pillar 4: the world is the interface. Each tool is an object in the world. But all text sits on clean panels.

### 10.1 Base rules

| Rule                        | Value                                                                                                                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Minimum touch target        | 44 × 44 px (`--touch-min`). Minimum gap between targets: 8 px.                                                                                                                                 |
| Spanish lines               | 18 px or larger (`--text-es`), in `--font-ui`, colour `--color-text`                                                                                                                           |
| Instructions                | Maximum 3 short lines on one screen                                                                                                                                                            |
| Spacing                     | 4 px base (`--space-1` to `--space-8`)                                                                                                                                                         |
| Corners                     | `--radius-sm` 6 px (inputs, chips), `--radius-md` 12 px (buttons, cards), `--radius-lg` 20 px (panels), `--radius-pill` (round buttons)                                                        |
| Outlines                    | `--border-width` (1.5 px) `--color-border` on main and answer controls. Cards: 1 px `--color-border-soft`. Small extra actions: no outline (10.3, Ghost). High contrast: 3 px on every control |
| Shadows                     | Cool blue, soft (`--shadow-sm`, `-md`, `-lg`)                                                                                                                                                  |
| Fixed icons on screen       | One: the gear. Everything else belongs to a panel or an object.                                                                                                                                |
| Keyboard                    | Every control has a visible focus ring (`--focus-ring`). The whole game works with the keyboard only.                                                                                          |
| State is never colour alone | Selected, correct, wrong, disabled: each also has an icon, a border change or text.                                                                                                            |

**Calm interface rules (added 2026-12-30, the owner asked for a cleaner look)**

| Rule                | Value                                                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| One strong button   | One filled button in a view. All other actions are Secondary or Ghost.                                                      |
| Same job, same look | All places on the village map have the same label. The building shows which place it is (`docs/village.md`).                |
| Tabs                | The same in all books: a name, and a line below the open tab. No boxes.                                                     |
| Village map         | The owner asked for a more realistic look here (2026-12-31): one 3D model with real light. The other scenes stay painted.   |
| Lit edge            | `--border-cover` (2.5 px) `--color-edge` on the book, the games and the character screen                                    |
| Pressed buttons     | A soft shadow, not a thick lower edge                                                                                       |
| Locked things       | A flat card with no shadow. No dashed outline. A dashed outline is only for an empty place where the player puts something. |

### 10.2 Panels

| Panel          | Look                                                                                                                 | Rules                                                                                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dialogue panel | `--color-surface`, radius 20 px, 2 px border, `--shadow-md`. Lower part of the screen. Speaker name on a small tab.  | Fully opaque. Spanish line in `--text-lg`. English hint below in `--text-md`, `--color-text-muted`, hidden until asked. Replay buttons (normal, slow) at the left. |
| Task panel     | The same panel style. One task at a time.                                                                            | The instruction is one line. The action area has large targets.                                                                                                    |
| Feedback strip | Inside the task panel. `--color-correct-bg` or `--color-wrong-bg`, with icon + text, 2 px border in the mark colour. | Appears in 250 ms. Stays until the player continues.                                                                                                               |
| World label    | Small pill on `--color-surface` with the name of a tapped thing                                                      | Appears next to the thing, 250 ms fade                                                                                                                             |
| Night plate    | `--color-night`, radius 12 px                                                                                        | Only for cinematic captions and for the gold restored word                                                                                                         |
| Summary panel  | `--color-surface`, with a `--color-gold-bg` row for rewards                                                          | Numbers are large (`--text-2xl`)                                                                                                                                   |

**Panel rules**

- Panels have no paper grain and no texture under text.
- A panel over the scene is `--color-glass`: 94% solid, so the text ratio stays the same. All other panels are fully solid.
- The lit look: a thin `--color-edge` border, the soft glow in `--shadow-lg`, and `--line-light` at the top edge.
- A very light decoration is allowed on the panel edge only (for example a thin painted line). It never touches the text area.
- Maximum text width: 60 characters (`--measure`).

### 10.3 Buttons

| Type                                                          | Look                                                                                                                                                                      | States                                                                                                                                    |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Primary                                                       | Fill `--fill-accent` (`--color-accent` with a soft change from dark to light), a lit edge, label `--color-on-accent`, radius 12 px, height 48 px, `--text-lg`, weight 600 | Hover and pressed: `--color-accent-hover`. Pressed: moves down 1 px. Disabled: `--color-surface-sunken` fill, `--color-text-muted` label. |
| Secondary                                                     | Fill `--color-surface-raised`, 1.5 px `--color-border`, label `--color-text`                                                                                              | Hover: `--color-accent-bg`                                                                                                                |
| Ghost (small extra actions: Hint, English, Visit, Play again) | No fill and no outline, label `--color-accent`, height 44 px                                                                                                              | Hover and on: `--color-accent-bg`. High contrast: with an outline.                                                                        |
| Choice (dialogue option, picture option)                      | Card: `--color-surface-raised`, 2 px border, radius 12 px, minimum height 56 px                                                                                           | Selected: `--color-accent-bg`, 3 px `--color-accent` border, a check mark at the corner. Correct and wrong: feedback colours + icon.      |
| Word tile                                                     | `--color-surface-raised`, 2 px border, radius 6 px, minimum 44 px high, `--text-es`                                                                                       | Dragged: `--shadow-md`, 2° tilt. Placed: sits in a `--color-surface-sunken` slot.                                                         |
| Icon button                                                   | 44 × 44 px circle, icon 24 px, always with a text label or an accessible name                                                                                             | Same states as Secondary                                                                                                                  |
| Audio button                                                  | Icon button with a speaker icon. A second button with a tortoise icon for slow speed (0.75×).                                                                             | While audio plays: the icon shows 3 static sound bars. No animated loop next to text.                                                     |

### 10.4 El diario (Rosa's leather notebook)

| Part      | Specification                                                                                                                                                                                                                                |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cover     | A lit edge `--color-edge`. On screen, the cover is only this edge. A red ribbon marker (`--color-seal`).                                                                                                                                     |
| Pages     | `--color-diary` (`#FAF5EA`). Very faint ruled lines (`--color-border-soft`).                                                                                                                                                                 |
| Text      | Word lists and tool cards: `--font-ui`, `--color-text`. Rosa's margin notes: `--font-hand`, `--color-ink`, never smaller than `--text-hand`. Margin notes are decoration or English-level hints. Required text is never only in handwriting. |
| Sketches  | A small ink-and-watercolour sketch next to each word. The sketch follows the word's mastery state (5.2): grey pencil → pale wash → full colour → gold mark.                                                                                  |
| Tabs      | Paper tabs at the side: Words, Tool cards, Writing. Each tab is 44 px or more, with a text label.                                                                                                                                            |
| Opening   | The notebook rises from the bottom of the screen and opens (400 ms). Behind it: `--color-scrim-strong`. Reduced motion: 150 ms fade.                                                                                                         |
| Tool card | One page, one pattern, 3 examples. A title in `--font-title`. Looks like a card that Rosa taped onto the page.                                                                                                                               |

### 10.5 Letters

| Part                       | Specification                                                                                                                                                                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Paper                      | `--color-letter` (`#F4E9D0`). Soft fold lines. A little uneven at the edges.                                                                                                                                                     |
| Envelope and seal          | Cream envelope. Round wax seal in `--color-seal` (`#B32A35`) with the Villaluz sun. Stamps are invented (no real stamps).                                                                                                        |
| Handwriting mode (default) | `--font-hand`, `--text-hand` (26 px), `--color-ink`, line height `--leading-loose`. Maximum 45 characters per line.                                                                                                              |
| Clean-font toggle          | A labelled button at the top right of the letter: "Aa — clean font" / "handwriting". It changes the text to `--font-ui`, `--text-lg`, `--color-text`. The layout and line breaks stay as close as possible. The choice is saved. |
| Tap a word                 | The word gets a `--color-gold-bg` highlight and a small meaning panel. Works the same in both modes.                                                                                                                             |
| Read aloud                 | Each word gets a `--color-gold-bg` highlight when the voice reads it (no glow that hides the letters).                                                                                                                           |
| Rules                      | Handwriting is the mood. The clean font is always one tap away. In high contrast, the clean font is the default. Letters used in a task always pass the contrast table (4.5).                                                    |

### 10.6 Coins (`pay_coins`)

| Part        | Specification                                                                                                                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Look        | Painted euro coins, a little simplified. Each coin shows its value as a large numeral on the face. Real two-colour scheme: 1 € = gold ring, silver centre; 2 € = silver ring, gold centre; 10, 20, 50 cent = gold; 1, 2, 5 cent = copper. |
| Tokens      | `--color-coin-gold`, `--color-coin-silver`, `--color-coin-copper`                                                                                                                                                                         |
| Size        | Minimum 56 px diameter on screen (larger than the touch minimum). Sizes differ by value, as real coins do, within 56–72 px.                                                                                                               |
| Readability | The numeral is `--color-text` at 7:1 or more on the coin face. Each coin also has an accessible name ("un euro", "cincuenta céntimos").                                                                                                   |
| Counter     | A wooden shop counter with a small tray (`--color-surface-sunken` zone) where coins are dropped. The tray shows the coins, not a running total, until the player confirms.                                                                |
| Interaction | Drag to the tray, or tap to move. Keyboard: select, then Enter. A coin drops with a 250 ms ease-out. No bounce loop.                                                                                                                      |
| Rights      | Do not copy the exact official coin designs or national sides. See 16.5.                                                                                                                                                                  |

### 10.7 The accent bar

| Part      | Specification                                                                                                                                       |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keys      | á é í ó ú ñ ü ¿ ¡ (9 keys, in this order)                                                                                                           |
| Look      | A tray in `--color-surface-sunken`. Keys: `--color-surface-raised`, 2 px `--color-border`, radius 6 px, `--font-ui` at `--text-lg`, `--color-text`. |
| Size      | Each key 44 × 44 px or more, 8 px gap. On a narrow phone: one row of 9 keys that can scroll sideways, or 2 rows. Never smaller than 44 px.          |
| Position  | Directly above or below the text input. It appears with every typed answer. It does not move while the player types.                                |
| Behaviour | A tap inserts the character at the cursor and keeps the focus in the input. Keys are reachable with Tab.                                            |
| Hint      | In Zone 1, a small label on first use: "Tap for accents".                                                                                           |

### 10.8 The gear icon

| Part            | Specification                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Look            | A simple gear with 8 teeth, 24 px icon inside a 44 × 44 px circle. Fill `--color-surface` at 100%, 2 px `--color-border`, icon `--color-text`. |
| Position        | Top right corner, 16 px from the edges (respect the phone safe area). Layer `--z-gear`.                                                        |
| Rule            | It is the only fixed icon on the screen. It is hidden during cinematics (the skip button replaces it).                                         |
| Accessible name | "Settings" (and "Ajustes" from Zone 2)                                                                                                         |

### 10.9 Other world objects

| Function     | Object                                                     | Art note                                                                                                                            |
| ------------ | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Main menu    | The front door of La Casa (`--color-villaluz-door`)        | The door fills the centre. "Play" = the door opens. Other entries are small objects by the door: the letterbox (letters), the gear. |
| Level select | El Mapa on the wall                                        | See 13.4 and 15. Dark regions are blank old paper, not black.                                                                       |
| Progress     | The colour of the village and the pieces of El Mapa        | No progress bars in the world. The summary screen can show numbers.                                                                 |
| Old radio    | A 1950s wooden radio with a round dial and a cloth speaker | The vowel lesson. The dial has 5 positions: A E I O U.                                                                              |
| Postcards    | Painted postcards with a white border                      | One image and one short fact                                                                                                        |

### 10.10 Icons

- One style: 2 px rounded line, 24 px grid, colour `--color-text` (or the state colour).
- An icon that carries meaning always has a text label or an accessible name.
- Required for the vertical slice: gear, speaker, tortoise (slow), microphone, tick, light bulb (hint), arrow (continue), close, skip, "Aa" (clean font), eye (show English hint).

---

## 11. Typography

### 11.1 Fonts

All four fonts have a free licence (SIL Open Font Licence 1.1) and are on Fontsource as npm packages. All four include á é í ó ú ñ ü ¿ ¡ and the capitals Á É Í Ó Ú Ñ Ü (Latin subset).

| Role                                         | Font                       | npm package                                       | CSS family name                         | Token          |
| -------------------------------------------- | -------------------------- | ------------------------------------------------- | --------------------------------------- | -------------- |
| Interface (all task text, all Spanish lines) | Atkinson Hyperlegible Next | `@fontsource-variable/atkinson-hyperlegible-next` | `"Atkinson Hyperlegible Next Variable"` | `--font-ui`    |
| Handwriting (Rosa)                           | Caveat                     | `@fontsource-variable/caveat`                     | `"Caveat Variable"`                     | `--font-hand`  |
| Titles                                       | Fraunces                   | `@fontsource-variable/fraunces`                   | `"Fraunces Variable"`                   | `--font-title` |
| Small English labels, level numbers          | Oxanium                    | `@fontsource-variable/oxanium`                    | `"Oxanium Variable"`                    | `--font-label` |

Packages were checked with `npm view` on 21 December 2026: all three exist at version 5.3.x with licence OFL-1.1. Static versions also exist (`@fontsource/atkinson-hyperlegible-next`, `@fontsource/caveat`, `@fontsource/fraunces`) if a variable font is not wanted.

| Font                       | Why                                                                                                                | Rules                                                                                                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Atkinson Hyperlegible Next | Made for easy reading. Letters that look alike (I, l, 1; O, 0) are clearly different. Accents are large and clear. | Weights 400, 500, 700. No italics for Spanish lines. No text in all capitals longer than 2 words.                                                                                                                             |
| Caveat                     | Natural, fast handwriting, like a person who writes many letters. Accents and ñ are clear.                         | Only for Rosa's letters and margin notes. Never smaller than 26 px. Never for tasks, buttons or hints. Always with the clean-font toggle (10.5). Weight 500.                                                                  |
| Fraunces                   | A warm, soft serif with an old-book feeling. It fits a map and a painted world.                                    | Only for titles: game title, zone names, quest titles, the gold restored word, tool-card titles. Weight 600. Never for body text. Never smaller than 24 px. Exception: the names on the village map (20 px, with an outline). |
| Oxanium                    | A clear, technical letter. It gives the futuristic layer a voice.                                                  | Only for one or two English words under a name, and for level numbers. Never for Spanish, tasks or body text.                                                                                                                 |

### 11.2 Type scale

1 rem = 16 px at the default text size.

| Token                       | rem    | px (default) | Font        | Use                                                    |
| --------------------------- | ------ | ------------ | ----------- | ------------------------------------------------------ |
| `--text-xs`                 | 0.8125 | 13           | UI          | Legal and meta text only. Never Spanish.               |
| `--text-sm`                 | 0.875  | 14           | UI          | Captions, small labels. Never Spanish.                 |
| `--text-md` (`--text-base`) | 1      | 16           | UI          | English interface text, English hints                  |
| `--text-es`                 | 1.125  | 18           | UI          | **Minimum size for every Spanish line**                |
| `--text-lg`                 | 1.25   | 20           | UI          | Spanish dialogue line, buttons, choices, accent keys   |
| `--text-xl`                 | 1.5    | 24           | UI or title | The word on a word card, panel titles                  |
| `--text-2xl`                | 2      | 32           | Title       | Screen titles, the gold restored word, summary numbers |
| `--text-hand`               | 1.625  | 26           | Hand        | Handwriting in letters and notes                       |
| `--text-title`              | 2.75   | 44           | Title       | Game title, zone names                                 |

| Line height token  | Value | Use                             |
| ------------------ | ----- | ------------------------------- |
| `--leading-tight`  | 1.2   | Titles                          |
| `--leading-snug`   | 1.35  | Buttons, tiles, one-line labels |
| `--leading-normal` | 1.5   | Body text and Spanish lines     |
| `--leading-loose`  | 1.7   | Letters and notebook pages      |

**Text rules**

- Left-aligned. Never justified. Centre only for single short lines (titles, buttons).
- Maximum line length 60 characters. Letters in handwriting: 45.
- Spanish and English are never mixed in one line. Spanish is first and larger. English is below, smaller and muted.
- New words in a line can be bold (weight 700). No underlines except links. No colour as the only mark.
- Numbers in prices use tabular figures where the font supports them.

### 11.3 Three text sizes

Switch: `data-text-size` on `<html>`.

| Setting | Root size      | English text | Spanish line minimum            | Dialogue line |
| ------- | -------------- | ------------ | ------------------------------- | ------------- |
| `small` | 15 px (93.75%) | 15 px        | 18 px (token raised to 1.2 rem) | 20 px         |
| default | 16 px (100%)   | 16 px        | 18 px                           | 20 px         |
| `large` | 20 px (125%)   | 20 px        | 22.5 px                         | 25 px         |

- Spanish lines are 18 px or more in every size.
- Layouts must work at the large size without cut text. Panels grow; text does not shrink.
- Touch targets stay 44 px or more in every size.

---

## 12. Motion

### 12.1 Rules

| #   | Rule                                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1   | Motion is soft: ease-out. Things arrive gently. Nothing bounces more than one time.                                           |
| 2   | Nothing in the interface is faster than 150 ms.                                                                               |
| 3   | No looping motion near text (within 48 px of a text panel), and no loop inside a panel.                                       |
| 4   | The game never flashes more than 3 times in one second. Target: no flashes at all.                                            |
| 5   | The camera never moves while the player reads or types.                                                                       |
| 6   | One thing moves at a time in the interface.                                                                                   |
| 7   | Motion shows cause and effect: the word flies to the object; the coin drops on the counter. Motion is not decoration.         |
| 8   | Interface elements travel 12 px or less (`--motion-distance`). Larger moves are for world objects (the notebook, the letter). |
| 9   | Every cinematic can be skipped. Every effect has a reduced-motion version.                                                    |
| 10  | Feedback appears in 250 ms or less after an answer. Fast feedback is more important than a nice animation.                    |

### 12.2 Named durations and easings

| Token               | Value                              | Use                                                               |
| ------------------- | ---------------------------------- | ----------------------------------------------------------------- |
| `--motion-fast`     | 150 ms                             | Hover, press, focus ring                                          |
| `--motion-base`     | 250 ms                             | Panels appear, tiles move, feedback strip                         |
| `--motion-slow`     | 400 ms                             | Focus-mode dim, notebook and letter open                          |
| `--motion-scene`    | 600 ms                             | Scene change, colour-level change, state change Learning → Known  |
| `--motion-restore`  | 1000 ms                            | Colour spread of a restored word                                  |
| `--motion-fade`     | 150 ms                             | The fade that replaces everything in reduced motion               |
| `--motion-stagger`  | 45 ms                              | Time between two cards that appear in a row                       |
| `--motion-reward`   | 2000 ms                            | The restored word: show, fly, spread (5.6)                        |
| `--motion-press`    | 3 px                               | A pressed button goes down by this                                |
| `--motion-distance` | 12 px                              | Maximum travel of an interface element                            |
| `--ease-out`        | `cubic-bezier(0.22, 0.8, 0.36, 1)` | Default for everything that appears or moves                      |
| `--ease-in-out`     | `cubic-bezier(0.45, 0, 0.25, 1)`   | Things that travel across the screen (gold letters, camera moves) |
| `--ease-linear`     | `linear`                           | Fades in reduced motion; progress of a mask                       |

| Motion in the world | Duration            | Notes                                 |
| ------------------- | ------------------- | ------------------------------------- |
| Time-travel effect  | 2–3 s               | Skippable. See 13.6.                  |
| Signature moment    | 20 s or less        | Skippable. See 13.                    |
| Ambient loop        | 8 s or more         | Slow. Not near text.                  |
| Character reaction  | Under 1 s           | Then back to `listening` or `neutral` |
| Blink               | Every 3–6 s, random | 150 ms                                |
| Breathing           | 4 s cycle           | 1–2% scale of the chest               |

### 12.3 Flashes and brightness

- A flash = a change of 10% or more in the brightness of more than 25% of the screen, up and down.
- Limit: 3 in any one second (plan rule). Design target: 0.
- Fireworks at La Fiesta: slow blooms (600 ms rise, 1500 ms fade), maximum 1 new bloom per second, each under 15% of the screen. No white screen flashes.
- Lightning in storms: not used. Storms are shown with rain, wind and darker light.
- The restoration effect changes colour, not brightness: brightness change under 10%.

### 12.4 Reduced motion

Switch: `prefers-reduced-motion: reduce` (system) or `data-motion="reduced"` (Settings). Setting `data-motion="full"` on `<html>` overrides the system setting if the player chooses that in Settings.

| Element                        | Reduced-motion behaviour                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| All interface transitions      | A 150 ms fade (`--motion-fade`), no travel (`--motion-distance: 0`)                                    |
| Parallax, tilt, camera drift   | Off                                                                                                    |
| Particles (dust, leaves, rain) | Off. Weather is shown as a still overlay and by the light.                                             |
| Ambient life                   | Breathing and blinking only. One slow ambient thing per scene is allowed if it is far from text.       |
| Restoration effect             | A 150 ms cross-fade to the new state + the chime + the gold word as a still on the night plate for 1 s |
| Scene changes and time travel  | A 150 ms cross-fade                                                                                    |
| Signature moments              | The still image with its caption (section 13), unless the player chooses to watch                      |
| Lip sync                       | Stays on. It is part of the teaching.                                                                  |
| Lamp breathing, beam movement  | Off (still light)                                                                                      |

---

## 13. Signature moments

Rules for all six:

- 20 seconds or less. A skip button is visible from the first frame (bottom right, 44 px, label "Skip").
- Each moment is storyboarded, then tested as an animatic, before it is built.
- With "Skip cinematics" on, or in reduced motion, the game shows the still image and the caption, and waits for the player.
- Captions are in English in Zone 1, in `--color-on-night` on a `--color-night` plate, `--text-lg`.
- No moment needs reading during motion. Spanish words appear only when the motion stops.
- Maximum 3 camera moves per moment. No cuts faster than 1.5 s.

### 13.1 The arrival

Place: the plaza, then the street to La Casa. Dusk. Colour level 0%. Total 18 s.

| #   | Time    | Frame                                                                                                                                   | Camera                      | Sound                      |
| --- | ------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------- |
| 1   | 0–4 s   | Wide view of the high plain at dusk. A small bus drives on a long road towards the village. Everything in sepia.                        | Slow move down from the sky | Wind. One far guitar note. |
| 2   | 4–8 s   | The bus stops in the empty plaza. Dust rises in the low light. The fountain is dry. The clock has stopped.                              | Still                       | Bus door. Engine leaves.   |
| 3   | 8–12 s  | The bus goes. The player's suitcase stands in the plaza (the player is not shown: first-person feeling). A cat on a wall opens one eye. | Slow push in                | Quiet. A pigeon.           |
| 4   | 12–16 s | A narrow street. At the end: Rosa's door. It is the only thing with a little colour (blue-green, 25% saturation).                       | Slow walk forward           | Steps on stone             |
| 5   | 16–18 s | The door fills the frame. Dust in a last beam of sun. Hold.                                                                             | Still                       | The guitar note ends       |

- **Still image:** frame 5, with the suitcase at the door.
- **Caption:** "You arrive in Villaluz. This is Tía Rosa's house."

### 13.2 The first word

Place: the hall of La Casa. Total 10 s. This follows a correct answer, so it starts within 250 ms of the answer.

| #   | Time   | Frame                                                                                                                            | Camera       | Sound                                 |
| --- | ------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------- |
| 1   | 0–2 s  | The hall in sepia. The door is grey with a pencil outline (New state).                                                           | Still        | Quiet room                            |
| 2   | 2–4 s  | The words "la puerta" appear in gold letters on the night plate.                                                                 | Still        | The player's word, then a soft bell   |
| 3   | 4–6 s  | The gold letters fly in a soft curve to the door and touch it at the handle.                                                     | Small follow | A rising tone                         |
| 4   | 6–9 s  | Colour floods the door from the handle, like watercolour on wet paper: blue-green paint, brown wood, black iron. Dust falls off. | Slow push in | A soft chime. The first guitar chord. |
| 5   | 9–10 s | The door in full colour in the sepia hall. Warm light on it. Hold.                                                               | Still        | The chord rings                       |

- **Still image:** frame 5.
- **Caption:** "La puerta. Your first word brings back the colour."
- Note: for this first word only, the effect ends at full colour (not the pale Learning look), so the promise of the game is clear. The object then shows its real state after the scene.

### 13.3 Rosa's first letter

Place: the hall, the letter in close view. Total 16 s. The letter stays open after the moment, for the reading task.

| #   | Time    | Frame                                                                                  | Camera                       | Sound                              |
| --- | ------- | -------------------------------------------------------------------------------------- | ---------------------------- | ---------------------------------- |
| 1   | 0–3 s   | The cream envelope on the table. The red wax seal with the sun.                        | Slow push in                 | Paper                              |
| 2   | 3–5 s   | The seal breaks in two clean parts. The letter slides out and unfolds.                 | Still                        | A soft crack. Paper unfolds.       |
| 3   | 5–12 s  | The paper is empty. Rosa's handwriting writes itself, line by line, in blue-black ink. | Still (the player will read) | Pen on paper. Rosa's voice starts. |
| 4   | 12–15 s | The voice reads. Each word gets a soft gold highlight while it is spoken.              | Still                        | Rosa's voice                       |
| 5   | 15–16 s | The full letter, still. The clean-font button and the replay button appear.            | Still                        | Quiet                              |

- **Still image:** the open letter, complete, with the broken seal next to it.
- **Caption:** "A letter from Rosa."
- Rule: the handwriting effect is decoration. The complete text is available at once if the player skips. The reading task starts only when the text is still.

### 13.4 The map wakes

Place: the hall, El Mapa on the wall. Total 15 s.

| #   | Time    | Frame                                                                                                                        | Camera                     | Sound                      |
| --- | ------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------- | -------------------------- |
| 1   | 0–3 s   | The old map on the wall: blank, pale paper in a dark wood frame. The gold words "el mapa" touch it.                          | Slow push in               | A low, soft tone           |
| 2   | 3–5 s   | A warm gold glow grows from the centre of the paper (slow, no flash).                                                        | Still                      | The tone rises             |
| 3   | 5–10 s  | An ink line draws itself: a hill, roofs, the church tower, the plaza. One stroke at a time.                                  | Slow move across the paper | A pen. Soft guitar.        |
| 4   | 10–13 s | A thin wash of colour fills the small drawing. The name "Villaluz" writes itself below it.                                   | Still                      | A chime                    |
| 5   | 13–15 s | The whole map: one small coloured place, and a wide empty paper around it. Faint lines hint at roads that leave the village. | Slow pull back             | The guitar holds one chord |

- **Still image:** frame 5.
- **Caption:** "El Mapa wakes. Villaluz is on the map."

### 13.5 La Fiesta del Pueblo

Place: the plaza. Night. Colour level 100%. Total 20 s.

| #   | Time    | Frame                                                                                                                                                               | Camera                | Sound                                         |
| --- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | --------------------------------------------- |
| 1   | 0–3 s   | The dark plaza. One paper lantern lights. Then lines of lanterns light, one after the other, across the plaza.                                                      | Wide, still           | One guitar                                    |
| 2   | 3–8 s   | The plaza in full colour: white walls warm in the lantern light, red geraniums, the fountain runs, the clock works.                                                 | Slow move across      | More instruments join                         |
| 3   | 8–13 s  | The characters, one group at a time: Carmen with bread, Lucía runs past, Don Tomás lifts his cap, Doña Pilar opens the dance, Javi arrives late with his bag.       | 3 slow holds          | The full band                                 |
| 4   | 13–17 s | Everyone dances in the plaza. The cat watches from the wall.                                                                                                        | Slow pull back and up | Clapping, voices                              |
| 5   | 17–20 s | Fireworks over the roofs: slow blooms of gold and red (12.3). The village is bright below. On the far hill, one small light moves: a hint of the road to El Camino. | Still                 | A soft firework sound. Music ends on a chord. |

- **Still image:** frame 4, with the lanterns and the dance.
- **Caption:** "La Fiesta del Pueblo. Villaluz is alive again."
- Rules: fireworks follow the flash limits in 12.3. Dance is village dancing in normal clothes. No costume clichés.

### 13.6 The first journey

Place: El Mapa, then the first view of El Camino (Zone 2). Total 14 s. The middle part (frames 2–4) is the standard time-travel effect; alone it is 2–3 s on later journeys.

| #   | Time    | Frame                                                                                                                              | Camera       | Sound                                       |
| --- | ------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------- |
| 1   | 0–3 s   | The map. Villaluz in full colour. To the north, a new region shows a pale gold line: El Camino. The player touches it.             | Still        | A soft tone                                 |
| 2   | 3–6 s   | The camera moves down into the map. The paper curls at the edges.                                                                  | Move in      | Paper. Wind starts.                         |
| 3   | 6–9 s   | On the paper, ink lines draw green hills, a stone cross, a path. One stroke at a time. A manuscript border grows around the frame. | Still        | A pen. A far bell.                          |
| 4   | 9–12 s  | Colour washes in: green, mist, morning light. The drawing becomes the place.                                                       | Slow push in | Birds, a stream                             |
| 5   | 12–14 s | The path of El Camino in morning mist. A scallop shell on a stone marker. Hold.                                                    | Still        | The new zone's theme starts: one instrument |

- **Still image:** frame 5.
- **Caption:** "Your first journey: El Camino."

---

## 14. Asset standards

### 14.1 Formats and resolution

| Topic                         | Standard                                                                                                                                 |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Logical pixels                | All sizes in this document are logical pixels in the 1920 × 1080 design frame.                                                           |
| Export resolution             | 2× (a 200 × 300 px object is exported at 400 × 600). A 1× set is made from the 2× set by the build, for phones and Low quality.          |
| Colour images                 | WebP, lossy, quality 85–90, with alpha. AVIF is allowed as an extra version where it is smaller; WebP is always present as the fallback. |
| Normal maps, masks            | WebP lossless                                                                                                                            |
| Interface icons               | SVG                                                                                                                                      |
| Source files                  | Layered PSD, Krita or similar. Kept outside the game build (art source folder). Never deleted.                                           |
| Colour space                  | sRGB, 8 bit                                                                                                                              |
| Maximum texture or atlas size | 4096 × 4096 at 2×; 2048 × 2048 at 1×                                                                                                     |
| Alpha                         | Straight alpha, with colour bled under the transparent edge (no dark or white halo)                                                      |
| Location                      | `assets/art/zone1/…` (the template's `assets/` folder). Placeholders: `assets/art/placeholder/…`                                         |

**Budgets (targets; the technical artist confirms them)**

| Budget                            | Target                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------- |
| Art download for the Prologue     | 12 MB or less                                                                   |
| Art download for all of Zone 1    | 40 MB or less                                                                   |
| Texture memory for one scene (2×) | 160 MB or less. 1× set: 48 MB or less.                                          |
| Full-frame textures per scene     | Maximum 2 (far background, middle base). Everything else is sprites in atlases. |

### 14.2 Naming

Pattern: `{scope}_{place}_{layer}_{name}[_{variant}][_{suffix}].{ext}`

- Lower case. ASCII only: no accents and no ñ in file names (`panaderia`, not `panadería`). Words are joined with `-` inside one part. Parts are joined with `_`.
- Names are Spanish where the thing is a Spanish word in the game (`puerta`, `mesa`). This matches the word ids in `content/`.

| Part               | Values                                                                                                     | Example                              |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| scope              | `z1`–`z6` (zone), `casa`, `mapa`, `ui`, `ch` (character), `fx`, `cine` (cinematic)                         | `z1`                                 |
| place              | Scene or owner                                                                                             | `plaza`, `hall`, `exterior`, `javi`  |
| layer              | `sky`, `far`, `mid`, `char`, `fg`, `fx`, `obj` (nameable object), `ui`                                     | `mid`                                |
| name               | The thing                                                                                                  | `bakery`, `puerta`                   |
| variant (optional) | State or version                                                                                           | `open`, `broken`, `repaired`, `dusk` |
| suffix (optional)  | `_n` normal map · `_m` restoration and fading mask · `_e` emissive (lamps, windows) · `@1x` for the 1× set | `_n`                                 |

| Example                                   | Meaning                                          |
| ----------------------------------------- | ------------------------------------------------ |
| `z1_plaza_mid_bakery.webp`                | Zone 1, plaza, middle layer, the bakery (colour) |
| `z1_plaza_mid_bakery_n.webp`              | Its normal map                                   |
| `z1_plaza_mid_bakery_broken.webp`         | The bakery before repair                         |
| `z1_plaza_fg_lamp-post.webp`              | Foreground lamp post                             |
| `casa_hall_obj_puerta.webp`               | The door in the hall (nameable object)           |
| `casa_hall_obj_puerta_m.webp`             | Its restoration mask                             |
| `casa_hall_obj_lampara_e.webp`            | The lamp's emissive map                          |
| `ch_javi_rig.json` + `ch_javi_atlas.webp` | Javi's skeleton and texture atlas                |
| `mapa_wall_obj_paper-blank.webp`          | El Mapa, blank paper                             |
| `fx_gold-letters_atlas.webp`              | Particle atlas for the gold letters              |
| `ui_icon_gear.svg`                        | The gear icon                                    |
| `cine_arrival_still.webp`                 | The still for "skip cinematics"                  |

### 14.3 Atlas rules

| Rule                    | Detail                                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| One atlas set per scene | For example `z1_plaza_atlas-0.webp` + `.json`. Shared objects go in a zone atlas.                           |
| Matching atlases        | Colour, `_n` and `_m` atlases use the same layout, so one frame name works for all three.                   |
| Padding                 | 4 px between sprites (at 2×), with edge extrusion of 2 px, to stop colour bleeding                          |
| Trim                    | On. The atlas data keeps the original size and the anchor.                                                  |
| Rotation                | Off (normal maps must not be rotated)                                                                       |
| Power of two            | Not required. Maximum size as in 14.1.                                                                      |
| Frame names             | The file name without the extension and without `@1x`                                                       |
| Characters              | One atlas per character. Mouth shapes and expressions are in the same atlas.                                |
| Masks (`_m`)            | Single channel use: R = distance from the edge (for fading), G = noise for the watercolour spread, B = free |

### 14.4 Layer naming in source files

| Level           | Name                                                                                                                                                                                                               | Example                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| Top groups      | The layer codes                                                                                                                                                                                                    | `sky`, `far`, `mid`, `char`, `fg`, `fx` |
| Sprite groups   | The export name without scope and place                                                                                                                                                                            | `mid_bakery`, `obj_puerta`              |
| Inside a sprite | `color`, `normal`, `mask`, `emissive`, `notes` (not exported)                                                                                                                                                      | `obj_puerta/color`                      |
| Character parts | `head`, `jaw`, `mouth_A` … `mouth_rest`, `eye_L`, `eye_R`, `lid_L`, `lid_R`, `brow_L`, `brow_R`, `hair_front`, `hair_back`, `torso`, `arm_upper_L`, `arm_lower_L`, `hand_L` (and `_R`), `leg_L`, `leg_R`, `prop_*` | `mouth_O`, `prop_bag`                   |
| Expressions     | `expr_neutral`, `expr_happy`, `expr_delighted`, `expr_listening`, `expr_puzzled`, `expr_encouraging`, `expr_thinking`, `expr_surprised`                                                                            |                                         |

Left and right are the character's left and right.

### 14.5 Asset acceptance checklist (for /asset-audit)

- [ ] The name follows 14.2.
- [ ] The palette follows section 4. No pure white and no pure black in scene art.
- [ ] Warm light, cool blue shadows. No baked strong shadows, time of day or sepia.
- [ ] Brush strokes are visible. No airbrush. No black outlines.
- [ ] Shapes are round and soft.
- [ ] A nameable object is 64 px or more, and its silhouette is clear in the New state.
- [ ] The normal map exists, has the same size, and was tested under the 4 times of day.
- [ ] The mask exists for each restorable object.
- [ ] No baked text. No real logos or brands. No copied artwork.
- [ ] 2× resolution, the correct format, inside the size budget.
- [ ] The source and the licence are in the asset log (16.2).
- [ ] The asset was checked next to the approved style frames.

---

## 15. Asset list for the vertical slice (Prologue)

Sizes are logical pixels (export at 2×). "Std layers" = sky, far, mid, char, fg, fx.
Status for all rows: not started. Placeholders are allowed until this document is approved.

### 15.1 Scenes

| Done | Asset               | Base name         | Size                   | Layers                                                                                                                                                                         | States and variants                                                                                                                    |
| ---- | ------------------- | ----------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| [ ]  | The plaza at dusk   | `z1_plaza_*`      | 1920 × 1080 + overscan | Std layers. Mid sprites: church, bakery (closed), fountain (dry), clock tower (stopped), 3 houses, bench. Fg: lamp post, geranium pots, wall edge.                             | Dusk light only for the slice. Global colour level 0–100% by shader. Normal maps for mid sprites. Bus sprite for the cinematic.        |
| [ ]  | Outside La Casa     | `casa_exterior_*` | 1920 × 1080 + overscan | Std layers. Mid sprites: house front, door (also the main menu), letterbox, window with grille, vine. Fg: flower pots, street wall.                                            | Door closed and open. Dusk and one day version (main menu follows real time: 4 light set-ups by shader, not 4 paintings). Normal maps. |
| [ ]  | The hall of La Casa | `casa_hall_*`     | 1920 × 1080 + overscan | Sky (seen through the window), mid (walls, floor, stairs, window, shelf), obj (the 8 objects in 15.3), fg (a chair back or a curtain edge), fx (window beam, dust, lamp light) | Faded and restored by shader. Lamp off and on. Window beam for the 4 times of day. Normal maps.                                        |

### 15.2 Characters

| Done | Asset                      | Base name                      | Size                                                          | Parts                                                               | States                                                                                                                   |
| ---- | -------------------------- | ------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [ ]  | Javi: design sheets        | `ch_javi_sheet-*`              | Each sheet 3840 × 2160                                        | Turnaround, 8 expressions, colour key, silhouette test, mouth chart | Owner approves before rigging                                                                                            |
| [ ]  | Javi: rig                  | `ch_javi_rig`, `ch_javi_atlas` | About 520 × 1100 full figure; atlas 2048 × 2048 at 2× or less | Parts as in 14.4, with the bag and a letter as props                | Idle (breathing, blinking, 4 idle gestures), talk (12 mouth shapes), 8 expressions, wave, give letter, walk in, walk out |
| [ ]  | Tía Rosa: one framed photo | `casa_hall_obj_foto-rosa`      | 240 × 300                                                     | Colour, normal (frame only)                                         | Painted in the game style. Fades and restores with the hall.                                                             |
| [ ]  | Ambient: the cat           | `z1_plaza_char_gato`           | About 160 × 120                                               | Simple rig                                                          | Sleep, open one eye, stretch (for the arrival)                                                                           |

Don Tomás, Carmen and Lucía follow in Phase 2 (sheets first).

### 15.3 Objects (colour + normal map + mask)

| Done | Asset                    | Spanish word          | Base name               | Size                                               | States                                                                        |
| ---- | ------------------------ | --------------------- | ----------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------- |
| [ ]  | Door (inside)            | la puerta             | `casa_hall_obj_puerta`  | 360 × 720                                          | 5 mastery states by shader. Closed, open.                                     |
| [ ]  | Table                    | la mesa               | `casa_hall_obj_mesa`    | 520 × 320                                          | 5 mastery states                                                              |
| [ ]  | Chair                    | la silla              | `casa_hall_obj_silla`   | 220 × 400                                          | 5 mastery states                                                              |
| [ ]  | Lamp                     | la lámpara            | `casa_hall_obj_lampara` | 180 × 360                                          | 5 mastery states. Off, on (`_e` emissive map).                                |
| [ ]  | Key                      | la llave              | `casa_hall_obj_llave`   | 96 × 160 (shown larger than life)                  | 5 mastery states. On its hook, in the hand.                                   |
| [ ]  | Map (object on the wall) | el mapa               | `casa_hall_obj_mapa`    | 640 × 440                                          | 5 mastery states. Glow (`_e`). See 15.4.                                      |
| [ ]  | Letter and envelope      | la carta              | `casa_hall_obj_carta`   | Envelope 300 × 200; letter 720 × 960 in close view | Closed with seal, seal broken, open. Paper only: the text comes from content. |
| [ ]  | Old radio                | (not a Prologue word) | `casa_hall_obj_radio`   | 320 × 240                                          | Off, on (dial light `_e`). Dial with 5 positions: A E I O U.                  |

Task pictures (always full colour, 5.1):

| Done | Asset              | Base name              | Size      | Notes                                                                          |
| ---- | ------------------ | ---------------------- | --------- | ------------------------------------------------------------------------------ |
| [ ]  | Picture: a postman | `ui_task_pic_cartero`  | 320 × 320 | For `listen_choose`, step 2. Not Javi's exact portrait, but clearly a postman. |
| [ ]  | Picture: a baker   | `ui_task_pic_panadera` | 320 × 320 | The wrong option in step 2                                                     |

### 15.4 El Mapa

| Done | Asset                        | Base name                    | Size                      | States                                                                          |
| ---- | ---------------------------- | ---------------------------- | ------------------------- | ------------------------------------------------------------------------------- |
| [ ]  | Blank paper with frame       | `mapa_wall_obj_paper-blank`  | 1920 × 1080 (zoomed view) | Old paper, fold lines, compass rose very faint. No regions.                     |
| [ ]  | Villaluz region: ink lines   | `mapa_region_villaluz_ink`   | 480 × 360                 | Vector paths or a stroke-order mask, so the lines can draw one stroke at a time |
| [ ]  | Villaluz region: colour wash | `mapa_region_villaluz_color` | 480 × 360                 | Fades in over the ink. Follows the global colour level.                         |
| [ ]  | Region name label            | from content                 | —                         | Text drawn by the game in `--font-title`, not baked                             |
| [ ]  | Map piece shape              | `mapa_piece_villaluz`        | 240 × 240                 | For rewards from Quest 1 on. Design the shape language now.                     |

### 15.5 Effects

| Done | Asset                     | Base name          | Type                                                                | Notes                                   |
| ---- | ------------------------- | ------------------ | ------------------------------------------------------------------- | --------------------------------------- |
| [ ]  | Gold letters              | `fx_gold-letters`  | Text drawn by the game in `--font-title` + particle atlas 512 × 512 | Trail of maximum 12 particles. See 5.6. |
| [ ]  | Watercolour colour spread | `fx_restore_noise` | Shader + tiling noise texture 512 × 512                             | Uses each object's `_m` mask            |
| [ ]  | Dust in light             | `fx_dust`          | Particle atlas 256 × 256                                            | 3 dust shapes. See 6.3.                 |
| [ ]  | Window light beam         | `fx_beam_window`   | Soft gradient sprite 512 × 1024                                     | Additive. Angle by time of day.         |
| [ ]  | Lamp light                | `fx_light_lamp`    | Phaser light + soft glow sprite 512 × 512                           | Slow breathing                          |
| [ ]  | Paper grain               | `fx_grain_paper`   | Tiling texture 512 × 512                                            | Multiply, 6–8%                          |
| [ ]  | Fading dust fall          | `fx_dust_fall`     | Uses the dust atlas                                                 | 3–5 particles, one time                 |

### 15.6 Interface and cinematic stills

| Done | Asset                      | Base name                 | Size        | Notes                                                                                  |
| ---- | -------------------------- | ------------------------- | ----------- | -------------------------------------------------------------------------------------- |
| [ ]  | Icon set (11 icons, 10.10) | `ui_icon_*`               | 24 × 24 SVG | Gear, speaker, tortoise, microphone, tick, light bulb, arrow, close, skip, Aa, eye     |
| [ ]  | Panel and button kit       | CSS from tokens           | —           | No bitmap needed. Optional painted edge line as SVG.                                   |
| [ ]  | Wax seal                   | `ui_letter_seal`          | 160 × 160   | Whole, broken (2 parts)                                                                |
| [ ]  | Mastered gold mark         | `ui_mark_mastered`        | 20 × 20 SVG | The small sun (5.3)                                                                    |
| [ ]  | Still: the arrival         | `cine_arrival_still`      | 1920 × 1080 | Section 13.1                                                                           |
| [ ]  | Still: the first word      | `cine_first-word_still`   | 1920 × 1080 | Section 13.2                                                                           |
| [ ]  | Still: Rosa's first letter | `cine_first-letter_still` | 1920 × 1080 | Section 13.3. Text from content.                                                       |
| [ ]  | Still: the map wakes       | `cine_map-wakes_still`    | 1920 × 1080 | Section 13.4                                                                           |
| [ ]  | Session summary background | `ui_summary_bg`           | 1920 × 1080 | A soft, blurred view of the hall at the current colour level. Or no image: panel only. |

### 15.7 Style frames (before any asset above)

| Done | Style frame                                     | Purpose                                                           |
| ---- | ----------------------------------------------- | ----------------------------------------------------------------- |
| [ ]  | The hall of La Casa (half faded, half restored) | Proves the restoration look and the interior light                |
| [ ]  | The plaza (afternoon, colour level about 75%)   | Proves the Villaluz palette, light and brush                      |
| [ ]  | El Mapa (Villaluz visible)                      | Proves the ink and wash look                                      |
| [ ]  | 10-second living-scene test of the plaza        | Proves layers, light, ambient life and one restoration, in motion |

---

## 16. Art sources and rights

### 16.1 Where the art comes from

| Source                                       | Quality                     | Use for                                             | Notes                                                                                                                 |
| -------------------------------------------- | --------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| A professional illustrator (commissioned)    | Highest and most consistent | Characters, key scenes, the map                     | Costs money. The best route to a studio look. The contract must give the owner full rights to use and change the art. |
| AI image tools, controlled by this art bible | High, if checked carefully  | Backgrounds, first versions of objects              | Check the licence terms of each tool. Fix differences in style by hand. See 16.2.                                     |
| Licensed asset packs                         | Medium to high              | Interface parts, particles, sound effects           | Check the licence of each pack. Repaint to match section 7 if needed.                                                 |
| Claude Code (SVG, shaders, CSS)              | Good for shapes and effects | Placeholders, icons, visual effects, animation code | Not enough alone for final illustrated art.                                                                           |

### 16.2 Rules for AI image tools

**Before use: licence check**

- [ ] The tool's terms allow use in a product (commercial use), also if the game is released to the public later.
- [ ] The terms say who owns the output, and the owner accepts this.
- [ ] The plan or subscription that gives these rights is active when the image is made.
- [ ] Record for each asset: tool, version, date, plan, prompt, reference images used, who edited it. Keep this in `design/art/asset-log.md` (to be created with the first asset).

**Prompt rules**

- Use the style description in section 3 and the palette in section 4.
- Do not use the name of any living artist, or of any artist whose work is in copyright (for example Picasso, Dalí, Miró, Kahlo), in a prompt.
- Do not use the names of other games, films or studios in a prompt.
- Do not upload a copyright image as a reference. Public-domain paintings (section 2) and the project's own approved art are allowed as references.
- Do not generate real, living people or real brand logos.
- Do not generate text in images. Text comes from the game.
- Do not use AI tools for Zone 4 cultural content without the advisers (16.4). Neutral word pictures are allowed (16.4).

**After generation: style-consistency check (every image)**

- [ ] Compared side by side with the approved style frames (15.7).
- [ ] The palette matches section 4 (sample 5 colours and compare).
- [ ] Light: warm key, cool blue shadows, correct direction for the scene.
- [ ] Brush: visible strokes, no plastic or airbrushed look.
- [ ] No black outlines. Round, soft shapes.
- [ ] Hands, faces, perspective and architecture are correct. No strange details (extra fingers, doors that go nowhere, nonsense signs).
- [ ] No text, logo or signature-like marks in the image.
- [ ] Nothing that looks like a known artwork or a real trademark.
- [ ] Repainted by hand where needed, then split into layers and sprites by the rules in section 8.
- [ ] Characters: AI images are only for exploration. Final characters need consistent sheets and rigs (9.3); a human artist makes or finishes them.

An image that fails the check is fixed by hand or not used.

### 16.3 Rights rules for culture lessons

| Case                                                          | Examples                                              | Rule                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Artists who died long ago: works in the public domain         | Velázquez, Goya, El Greco, Sorolla, Gaudí, Doré       | The game can show the work. Use an image file that is itself free to use (for example an open-access file from a museum). Record the source of the file. Show the title, the artist, the year and the museum.                                                                       |
| Artists whose works are still in copyright: **describe only** | Picasso, Dalí, Miró, Kahlo                            | The game does not show or copy their works. Not in lessons, not as backgrounds, not as "inspired" copies of a specific work. The game describes the works in words, uses original activities in the style (a style itself is not protected), and links to the official museum page. |
| People who died recently                                      | Picasso, Dalí, Kahlo                                  | They do not appear as speaking characters. Inés tells their story with facts. No invented portrait that could be read as a real photo.                                                                                                                                              |
| Painters from long ago as characters                          | Velázquez, Goya                                       | Allowed, in their studios, drawn in the game style.                                                                                                                                                                                                                                 |
| Music                                                         | Traditional music, Albéniz, Granados, Falla, Cantigas | A composition can be in the public domain, but every recording has its own rights. Use new recordings made for the game, or licensed ones. Art for instruments is original.                                                                                                         |
| Modern songs                                                  | Lesson 14                                             | Describe only. No lyrics. No album covers. Link to official videos outside the game.                                                                                                                                                                                                |
| Literature                                                    | Zone 5                                                | Only texts published before 1929 are quoted. Illustrations: Doré plates (public domain) can be shown as exhibits.                                                                                                                                                                   |
| Facts                                                         | All lessons                                           | Every fact has a reliable source in the content file (for example the Prado, the Reina Sofía, the Museo Picasso Málaga).                                                                                                                                                            |
| Sensitive history                                             | Guernica, the conquest                                | Facts and more than one point of view. The art is serious and calm. No shocking images.                                                                                                                                                                                             |
| Before a public release                                       | All lessons                                           | A rights expert checks every lesson. Public-domain status can differ by country.                                                                                                                                                                                                    |

**Art direction for "describe only" lessons:** the activity art (shapes for a cubist-style portrait, objects for a dream scene) is original, in the game's own style and palette. It must not look like a specific protected work. A reviewer compares it with the artist's best-known works before approval.

### 16.4 Zone 4 (Las Américas)

- [ ] No art for Zone 4 starts before research is complete and cultural advisers are engaged. Two exceptions, below: neutral word pictures and nature backgrounds.
- [x] Exception (owner decision, 23 December 2026): neutral word pictures can be made now. Neutral = food, plants, animals, nature, a ship, plain things of today, and feelings on people of today. Not neutral, so still plain: the characters, and the words for the peoples, cities, buildings, clothes and objects of the Mexica and the Inca (for example el templo, la chinampa, la canoa, el quipu, el códice, la terraza). The advisers also check the neutral pictures.
- [x] Second exception (owner decision, 24 December 2026): the six scenes use nature backgrounds until advisers help. They show only nature, food and plain things: a lake, mountains, fields, a table with food. They show no people, no buildings of the Mexica or the Inca, and no symbols. The panel shows who speaks. The advisers also check these backgrounds, and real scenes replace them later.
- [ ] Advisers have knowledge of Nahua and Andean cultures. They review the concept art, the final art and the text.
- [ ] No copied sacred symbols. No sacred or ceremonial objects used as decoration, interface parts, collectibles or rewards.
- [ ] Patterns and designs are made new, with the advisers. They are not copied from specific museum objects or codices.
- [ ] People are shown as real people with daily lives: markets, farming, building, families. Not as exotic figures.
- [ ] The cities are shown as living, advanced cities (the lake city, the terraces), not as ruins.
- [ ] The conquest is shown from more than one point of view. No glory and no shocking images.
- [ ] Sources are listed for every visual reference.
- [ ] The palette in 4.7 is a starting direction only. The advisers can change it.

### 16.5 Other rights rules for art

| Topic            | Rule                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Brands and logos | None in the game. The postman has no real postal logo. Shops, cars and products are invented.                                                                      |
| Euro coins       | Coins are simplified paintings with a large value numeral. They are not exact copies of the official designs. A rights expert checks this before a public release. |
| Real buildings   | Villaluz is invented. Real monuments in later zones (for example the cathedral of Santiago) can be painted from the team's own references.                         |
| Photos           | Reference only (2.4). If a photo is shown in the game, it needs a clear licence, recorded in the asset log.                                                        |
| Fonts            | SIL OFL 1.1 (11.1). Keep the licence files in the build.                                                                                                           |
| Asset packs      | Keep the licence text and the proof of purchase with the pack.                                                                                                     |
| Real people      | No real living people as characters. No likeness of a real person without permission.                                                                              |

---

## 17. Placeholder policy

**Now:** the game uses interim art. Code paints it (`npm run art`, sources in `scripts/art/sources/`), so it costs nothing and has no outside rights. It follows sections 4 to 9. The final art source is still decision 5 in `production/decisions.md`. Final files can replace the interim files one by one.

Until the owner approves this document and the style frames, the game uses placeholders only.

| Rule                        | Detail                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What a placeholder is       | Simple SVG shapes (rectangles, circles, simple paths) made in code. Flat fills. No gradients needed.                                                                            |
| Palette                     | Only the Villaluz palette (4.1), the sepia palette (4.2), gold (4.3) and the interface palette (4.4), through the tokens.                                                       |
| Readability                 | Placeholders follow every readability rule: text on panels, the contrast table (4.5), Spanish lines 18 px or more, touch targets 44 px or more, feedback with icon and text.    |
| Mastery states              | Placeholders show all five states (5.2) with the real values: grey + outline, pale, full, full + gold mark, drained edges. The mechanic can be tested before final art exists.  |
| Shape                       | Round corners and simple, clear silhouettes (7.1). A placeholder door looks like a door.                                                                                        |
| Characters                  | A simple figure from basic shapes in the character's colour key (9.2), with a name label. The 5 vowel mouth shapes can be simple SVG shapes, so the vowel lesson can be tested. |
| Motion                      | Placeholders follow the motion rules (section 12) and reduced motion.                                                                                                           |
| Naming and location         | The same names as the final assets (14.2), in `assets/art/placeholder/`. Replacing a placeholder needs no code change.                                                          |
| Marking                     | A placeholder scene has a small "placeholder art" note in the Settings screen or the build information, not on the play screen.                                                 |
| Not allowed as placeholders | Images from the internet. Art from other games. AI images that were not checked (16.2). Photos.                                                                                 |
| Not a goal                  | Placeholders are not polished. Time goes to the mechanic, not to placeholder beauty.                                                                                            |

**Order of work after approval:** style frames (15.7) → living-scene test → storyboards and animatics → asset specifications → final assets → asset audit.

---

## 18. Decisions needed from the owner

| #   | Decision                                        | Options                                                                                                                                                                                                                                                                                        | Recommendation                                                               |
| --- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| D1  | **Approve this art bible** (or list changes)    | Approve / change                                                                                                                                                                                                                                                                               | —                                                                            |
| D2  | **Art source and budget**                       | (a) Illustrator for characters, key scenes and the map; AI + hand repair for backgrounds and objects. (b) Illustrator for everything. (c) AI tools only, checked against this document.                                                                                                        | (a). Characters need a human artist for consistent sheets and rigs.          |
| D3  | **Fonts**                                       | Atkinson Hyperlegible Next (interface), Caveat (Rosa's handwriting), Fraunces (titles)                                                                                                                                                                                                         | Approve. All are free (OFL) and on Fontsource.                               |
| D4  | **The look of Villaluz**                        | The plan says white walls, terracotta roofs, iron balconies and geraniums, "in Castilla". This look is typical of La Mancha (Castilla-La Mancha). Villages in northern Castilla are mostly stone and adobe. (a) Model Villaluz on a white village of La Mancha. (b) Change to a stone village. | (a). It keeps the plan's look, and La Mancha links to Don Quijote in Zone 5. |
| D5  | **Palette**                                     | The Villaluz palette (4.1), the interface palette (4.4), teal as the action colour, orange for "wrong"                                                                                                                                                                                         | Approve, or name the colours to change.                                      |
| D6  | **Animation tool**                              | Spine (paid licence) or Rive (free plan available). The runtime must work with Phaser 4.                                                                                                                                                                                                       | The technical director tests both. The owner approves any cost.              |
| D7  | **Phone layout**                                | Scenes are painted 16:9 with a safe centre (8.2). (a) Portrait phone: crop the sides. (b) Landscape only on a phone.                                                                                                                                                                           | (a), together with the UX design.                                            |
| D8  | **Rosa's face**                                 | (a) Visible in photos, partly hidden (9.2). (b) Never visible.                                                                                                                                                                                                                                 | (a). The player should care about a real person.                             |
| D9  | **Characters' looks**                           | The cast in 9.2 (ages, clothes, range of skin tones)                                                                                                                                                                                                                                           | Approve, or give changes before the sheets are drawn.                        |
| D10 | **Budget for the 4 Prologue signature moments** | Full animation for all 4, or full animation for "The first word" and "The map wakes" and simpler motion for the other 2                                                                                                                                                                        | Decide after the animatics.                                                  |

---

## 19. Checklist against the plan

"Art bible contents" in `design/PLAN.md`:

| Plan item                                                                        | Section       |
| -------------------------------------------------------------------------------- | ------------- |
| [x] Mood board: Sorolla, Doré, photos of Castilian villages                      | 2             |
| [x] Colour palette for each zone, plus the sepia "faded" palette                 | 4.1, 4.2, 4.7 |
| [x] Lighting rules: warm sunlight, cool blue shadows, light for each time of day | 6             |
| [x] Shape language                                                               | 7.1           |
| [x] Brush and texture                                                            | 7.2           |
| [x] Character sheets: turnaround, 8 expressions, colour key, silhouette          | 9             |
| [x] Interface kit: panels, buttons, the notebook, letters, icons                 | 10            |
| [x] Motion rules                                                                 | 12            |
| [x] Typography: interface font, handwriting font for Rosa, title font            | 11            |

Also in this document: vision and pillars (1), contrast table (4.5), high contrast (4.6), colour restoration (5), scene construction and focus mode (8), signature moments (13), asset standards (14), the Prologue asset list (15), sources and rights (16), placeholder policy (17).

**Not in this document (other owners):** screen layouts and flows (UX design), sound and music (audio direction), the Spanish text (content files).

**Change log**

| Version    | Date             | Change                       |
| ---------- | ---------------- | ---------------------------- |
| DRAFT v0.1 | 21 December 2026 | First draft for owner review |
