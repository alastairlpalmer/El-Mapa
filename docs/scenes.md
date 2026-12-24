# Scenes

How the painted world is built and how React talks to it.
Code: `src/scenes/`. Art: `assets/art/`. Rules: `design/art/art-bible.md` (sections 5, 8, 12, 17).

**Status:** the scene system is real. The art is interim art that code paints (`npm run art`, see "Paint art").

## Parts

| File                               | Job                                                                |
| ---------------------------------- | ------------------------------------------------------------------ |
| `types.ts`                         | Types for scene definitions                                        |
| `defs/*.ts`, `defs/index.ts`       | Scenes as data, and the registry by scene id                       |
| `layout.ts`                        | Pure maths: fit the 1920 × 1080 frame to the canvas, object rects  |
| `colour.ts`                        | Pure maths: mastery state and village colour level → colour matrix |
| `palette.ts`, `motion.ts`          | Colours and durations for Phaser. They copy `src/ui/tokens.css`.   |
| `controller.ts`, `sceneStore.ts`   | The typed API for React, with a queue                              |
| `GameCanvas.tsx`                   | Mounts Phaser (dynamic import)                                     |
| `SceneHotspots.tsx`, `scenes.css`  | DOM buttons on top of scene objects                                |
| `phaser/VillageScene.ts`           | The one Phaser scene. It builds any definition.                    |
| `phaser/ObjectView.ts`             | One object in all its looks, and the restoration effect            |
| `phaser/textures.ts`               | Small effect textures made in code                                 |
| `ScenePreview.tsx`, `preview.html` | The preview page (development tool)                                |

Rules that the code keeps:

- No Spanish and no game text in `src/scenes/`. Labels come from the caller.
- The canvas is `aria-hidden` and takes no input. Every usable object has a DOM hotspot.
- All text is DOM, so nothing the player must read is sepia.

## Use it from the app

```tsx
import { GameCanvas } from '@/scenes/GameCanvas';
import { SceneHotspots } from '@/scenes/SceneHotspots';
import { sceneController } from '@/scenes/sceneStore';

// In the layout: the two elements share one positioned box (`.app`).
<GameCanvas />
<SceneHotspots
  hotspots={[{ id: 'hall.mesa', label: hotspotName, active: true }]} // names come from content
  onSelect={(objectId) => openObject(objectId)}
/>;

// Anywhere, at any time. Commands wait in a queue until the engine is ready.
await sceneController.setScene('casa.hall');
sceneController.setObjectStates({ 'hall.mesa': 'new', 'hall.silla': 'known' });
sceneController.setVillageColour(0.25);
sceneController.setSafeRect({ x: 0, y: 0, width: 390, height: 420 }); // the part above the dock
sceneController.setFocusMode(true);
sceneController.highlightObject('hall.mesa');
await sceneController.restoreObject('hall.mesa', 'learning');
```

`GameCanvas` props (all optional): `controller`, `initialScene` (default `casa.outside`; `null` = wait for `setScene`), `onReady`, `renderer`.
`useSceneStore` gives React state: `status` (`loading`, `ready`, `error`), `renderer`, `sceneId`, `rects`.

## Controller API

| Command                               | What it does                                                                                  |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| `setScene(sceneId)`                   | Fade out, load art, build, fade in (600 ms; reduced motion: two 150 ms fades). Promise.       |
| `setObjectState(id, state, { fade })` | Look of one object. States: `unmet`, `new`, `learning`, `known`, `mastered`, `fading`.        |
| `setObjectStates(map)`                | The same for many objects. States stay when the scene changes.                                |
| `restoreObject(id, toState)`          | The restoration effect. Default end state: `learning`. Promise.                               |
| `setVillageColour(level)`             | 0 to 1. Grades scenery, props and unmet objects from sepia to full colour (600 ms).           |
| `setFocusMode(on)`                    | Scrim at 25%, ambient life at 30% speed, 30% of the dust, no parallax.                        |
| `setReducedMotion(on)`                | No parallax, no particles, no drift. Every change is a 150 ms fade.                           |
| `setSafeRect(rect \| null)`           | The free part of the canvas (CSS pixels). The scene keeps its subject area inside it.         |
| `setPan(0 to 1 \| null)`              | Portrait screen: a tall view that the player moves from side to side. Null = the usual fit.   |
| `setWorldMode(mode)`                  | `clock`, `story` (the calendar only) or `painted`. The next `setScene` uses it.               |
| `setSpeaking(id \| null)`             | Moves the mouth of a character while a voice plays.                                           |
| `react(id, mood)`                     | `happy` or `puzzled` for under 1 s, then the face at rest.                                    |
| `highlightObject(id \| null)`         | Gold outline. In focus mode: a soft hole in the scrim. A highlighted character = full colour. |
| `getObjectRects()`                    | `{ [objectId]: { x, y, width, height } }` in CSS pixels of the canvas. 44 × 44 or more.       |
| `onLayout(listener)`                  | Called after resize, scene change, safe-area change. Returns "unsubscribe".                   |
| `getSceneId()`, `ready`               | The scene on screen. If the engine is connected.                                              |

The app decides when to call these. The art bible says: change the colour level and the safe area between tasks only.

## How a scene fits the screen

- The frame is 1920 × 1080 logical pixels. Each scene has a **subject area** (default `x 360, y 90, 1200 × 612`: the safe centre without the bottom zone). All usable objects are inside it. A unit test checks this.
- Rule: "cover" (fill the canvas, cut the sides or the top), but the subject area is always inside the safe rect.
- Laptop: plain cover. With a dock, the scene moves up and can get a little smaller. The painting always reaches both sides. A very tall dock can cover the lower edge of the subject.
- Portrait phone with a dock: the subject area fills the width.
- Portrait phone with no dock: the middle of the scene is larger, and the sides are cut.
- The painting starts at the top of the screen. Below it, the floor colour goes into shadow.
- The canvas is drawn at device pixels (2 at most).
- Hotspot rects have no parallax. Objects move 7 px at most with the pointer, and not at all in focus mode.

## Add an object

1. Put the art in `assets/art/` (WebP at 2×, or SVG with `width`, `height` and `viewBox`; no text inside). Word pictures: `art/objects/<word>.webp` (the path in `words.json`). Other parts: `art/zone1/`, `art/zone2/`, `art/zone3/`, `art/zone5/` or `art/zone6/` with the names of art bible 14.2.
2. Add it to `objects` in the scene definition:

```ts
{
  id: 'hall.reloj',            // the object id that the content uses
  kind: 'nameable',            // 'nameable' | 'character' | 'prop'
  layer: 'mid',                // sky | far | mid | char | fg (not fx)
  texture: { path: 'art/objects/reloj.webp' },
  rect: { x: 900, y: 150, width: 120, height: 160 }, // logical pixels, inside the subject area
}
```

3. Run `npx vitest run tests/unit/scenes` and look at the preview page.

Only `nameable` objects show mastery states. A `character` follows the village colour level but keeps 35% saturation. A `prop` follows the village colour level. `tappable: false` = no hotspot.

## Add a scene

1. Copy `src/scenes/defs/casaHall.ts`. Set `id` to the scene id in the content (`casa.hall`, `plaza.main`).
2. Fill `scenery` (sprites with no id), `objects`, `ambient` (optional) and `bleed`.
3. Full-frame scenery uses `OVERSCAN_RECT` (2560 × 1440, the frame plus 320 / 180 on each side). Paint with the origin at (-320, -180). The top and bottom edges must be the `bleed` colours.
4. Add the definition to `SCENE_DEFS` in `src/scenes/defs/index.ts`.
5. Keep usable objects above `y = 702`. The dock can cover the lower 35%.

Layers and parallax (art bible 8.1): `sky` 0%, `far` 10%, `mid` 40%, `char` 60%, `fg` 120%. A sprite in `fx` uses `parallaxAs` to follow another layer.

## Paint art

`npm run art` paints every image from the drawings in `scripts/art/sources/`. It takes a few seconds. `npm run art -- plaza` paints only the files with "plaza" in the name.

| Part                        | Job                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| `scripts/art/lib.mjs`       | Shapes to reuse: walls, roofs, windows, leaves, pots, trees, clouds, paving                       |
| `scripts/art/sources/*.mjs` | One list of drawings per place. Each entry: `file`, `width`, `height`, `scale`, `style`, `draw()` |
| `scripts/art/painter.js`    | Turns a drawing into brush strokes on paper                                                       |

Zone 2 is in three files: `zone2.mjs` (places), `zone2-people.mjs` (people and Txuri), `zone2-words.mjs` (word pictures). Zone 3 has the same three files: `zone3.mjs`, `zone3-people.mjs`, `zone3-words.mjs`. `book.mjs` makes the pictures of Rosa's book from the scenes: the map, the regions, the quest places (`STOPS`), the postcards and the title. A new place also needs its id in `src/ui/bookArt.ts`. Zones 5 and 6 also have these three files. A word picture that is not a thing goes in `leaveOut` in `content/lantern/lantern.json`. Pictures that look alike go in `neverTogether`. Zone 4 has two files (art bible 16.4): `zone4-words.mjs` (neutral word pictures) and `zone4.mjs` (six backgrounds with nature and food only). It has no people in the scenes until an adviser helps. For a new zone: add `sources/zoneN.mjs`, export a list, and add it to `ART` in `sources/index.mjs`. Styles: `scene` (backgrounds), `soft` (sky, far land), `sprite` (objects), `figure` (people), `engraving` and `engraving-…` (Zone 5: ink lines with a light wash), `poster` (Zone 6: flat tones), `clean` (no brush).

### App icon, share picture and first look

| File                            | Use                                                | Made by             |
| ------------------------------- | -------------------------------------------------- | ------------------- |
| `assets/icons/icon*`, `favicon` | App icon: Spain, a road and a pin                  | `npm run art:brand` |
| `assets/icons/share.jpg`        | The picture of a shared link (1200 × 630)          | `npm run art:brand` |
| `assets/art/book/dusk.webp`     | The blurred street that shows before the game code | `npm run art`       |
| `assets/art/stamps/*.webp`      | Story stamps, 4:3. No picture for the Inca story   | `npm run art`       |

The share picture is the only image with text. Links show it outside the game.

## Life in a scene

| Kind in `ambient`         | What it is                                                  |
| ------------------------- | ----------------------------------------------------------- |
| `drift`                   | Clouds and birds that cross the area                        |
| `dust`, `petals`, `steam` | Small things that float. Off in reduced motion.             |
| `glow`                    | A light that breathes. `glow()` in `defs/art.ts` makes one. |
| `twinkle`                 | Stars, light on water                                       |
| `bloom`                   | Slow fireworks: 1 new one in 2.4 s, no flash                |

`person('javi')` in `defs/art.ts` gives a character that breathes, blinks, talks and reacts.

## Clock and calendar

Code: `src/scenes/world/`. `applyWorld` changes a definition before the scene is built.

| What                | Rule                                                                                               |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| Time of day         | Morning 6–11, afternoon 12–17 (as painted), evening 18–20, night 21–5. Art bible 6.2               |
| Places with a clock | The list in `places.ts`: outdoor scenes that are painted by day. All other scenes stay as painted  |
| Quests              | A quest keeps the hour of the story, because a task can ask for "Buenos días"                      |
| Light               | One soft picture, multiplied over the scene. At night each person stands in a pool of light        |
| December            | 1 December to 6 January: lights in the plaza, at the door and in the hall. Snow outdoors in Zone 1 |
| Tests               | `?hour=21&date=2026-12-24` in the address of the game or of the preview page                       |

`defs/spots.ts` has the place of things that are part of a painting (the church, the fountain). A visitor can touch them (`src/visit/`).

## Preview page

Run `npm run dev` and open `http://localhost:5173/src/scenes/preview.html`.

- Buttons: scene, state of all nameable objects, restore one object, colour level, focus mode, reduced motion, dock, show hotspots, highlight.
- URL values: `scene`, `state`, `level`, `focus=1`, `reduced=1`, `dock=1`, `hotspots=1`, `highlight=<id>`, `panel=0`, `renderer=canvas`.
- `window.__scene` is the controller, for the console and for screenshot scripts.
- The page is a development entry. It is not in the production build.

## What is not final

| Thing                       | Now                                          | Final                                                              |
| --------------------------- | -------------------------------------------- | ------------------------------------------------------------------ |
| All images in `assets/art/` | Interim art that code paints                 | The art source of decision 5. Atlases, normal maps (art bible 14). |
| Colour spread, fading       | A soft blob mask with an uneven edge         | A mask for each object                                             |
| New outline                 | 8 flat copies of the sprite behind it (3 px) | An uneven pencil line                                              |
| Light                       | Painted light, and glows that breathe        | Phaser lights with normal maps                                     |
| Characters                  | One pose, 6 faces, breath                    | A rig with gestures                                                |

Not built yet: phone tilt parallax, effects quality levels, high-contrast outline width, Rosa's paper tags on objects, the "light strength" row of art bible 5.4.
