# El Mapa del Tiempo: Spanish learning game build plan

Dec 21, 2026 · @alastair LL palmer

## Overview and goals

El Mapa del Tiempo (working title) is a browser game. It teaches Spanish to an adult beginner through exploration, world building and time travel. The player uses Spanish to act in the world. The game never uses Spanish only as a quiz at a gate.

**Design rule:** Spanish is the controls. Every action in the world needs the player to understand or produce Spanish.

**Player:** one adult learner (the owner of this plan). Native language: English. Spanish level: zero. Play time: 10–20 minutes a day, with longer sessions possible.

**Goals**

1. Take the player from zero to CEFR level A1 in Zone 1, then to A2 in Zone 2.
2. Make daily practice something the player wants to do.
3. Train all skills: vocabulary, listening, reading, writing, speaking and grammar.
4. Teach the history, geography and literature of Spain and Latin America as part of the story.

**Success criteria for the first playable version (MVP)**

- The player completes the Prologue and Quest 1 in one session of 15 minutes or less.
- Progress is saved in Supabase. It is the same on the laptop and the phone.
- New words go into a review queue, and the game asks for them again on the correct days.
- After 14 days of daily play, the player knows 150 or more words (measured by the review system).
- After Zone 1, the player can greet people, give their name and origin, count to 100, buy food and ask simple questions.

## Learner profile and teaching approach

The game teaches from zero with meaning first: picture, then sound, then written word. Grammar explanations come only after the player has seen a pattern many times.

**Learner profile**

- Adult, native English speaker, lives in the UK.
- Knows no Spanish.
- Plays in short sessions. Needs fast feedback and clearly visible progress.

**Design for focus**

- Each task takes less than 2 minutes.
- Feedback comes immediately after each answer.
- No screen shows more than 3 short lines of instructions.
- Progress is always visible (map, house, word count).
- The player can stop at any time. The game saves after each task.

**Teaching principles**

1. **Comprehensible input.** Content is only a little above the player’s level. Each new screen adds a maximum of 3 new words.
2. **Meaning before form.** Each new word comes with an image, audio and text together. English is a hint only. The player thinks first: the English is hidden, also at the first meeting, until the player asks for it or answers (owner, 25 December 2026).
3. **Spaced repetition.** The FSRS algorithm (library: ts-fsrs) schedules when each word comes back for review.
4. **Retrieval practice.** The player must produce words (type, say, build), not only recognise them.
5. **Chunks before rules.** The game teaches useful phrases as one unit first. Examples: “Me llamo...”, “Quiero...”, “¿Cuánto cuesta?”
6. **Production from day 1.** The player speaks and writes small chunks in the first session.
7. **Mistakes are safe.** There are no lives and no game over. A mistake gives a hint and a new try. Each mistake puts the word back into the review queue earlier.
8. **Pronunciation from day 1.** Spanish has 5 vowel sounds that do not change. The Prologue teaches them.

**English fades out**

| Zone | Interface language | English hints |
| --- | --- | --- |
| Zone 1 | English, with Spanish labels | On request, always available |
| Zone 2 | Mostly Spanish | On request, for new words only |
| Zone 3 and after | Spanish | Spanish definitions instead of English |

**Spanish variety**

The whole game uses one variety: Castilian Spanish (Spain). This applies to all zones, characters, audio and answers. The game teaches vosotros (the plural “you” used in Spain) from Zone 2. Zones 4 and 6 are set in Latin America, but the characters speak the same Spanish as in Zone 1. Regional words from Latin America appear only on postcards, as culture facts. The player does not need to learn them.

## Game concept and world

The player searches for a lost relative who disappeared into a magic map. To follow her, the player must learn the Spanish of each place and time.

**The story**

The player’s great-aunt, Tía Rosa, lived in Villaluz, a small invented village in Castilla, Spain. One year ago she disappeared. She left her house to the player. On the wall of the house is El Mapa del Tiempo: an old map that moves people through places and periods of history.

The map is dark. A region becomes visible only when the player can speak the Spanish of that region. Letters from Rosa arrive from different places and times. Each letter is a clue. Each letter is also reading practice, and the letters get more difficult as the player progresses.

**The four parts of the world**

| Part | What it is | Language purpose |
| --- | --- | --- |
| **La Casa** (the house) | Home base. Rooms open as the player learns. Each object is a vocabulary item. | Vocabulary review, journal writing, letters |
| **El Pueblo** (the village) | Villaluz and its people. The player helps to rebuild the village. | Zone 1 quests, everyday Spanish |
| **El Mapa** (the map) | Travel screen. Shows dark and visible regions. | Shows progress, opens new zones |
| **El Tiempo** (time) | Grammar powers. Each tense opens a new kind of travel or action. | Grammar (see Grammar powers) |

**Characters in Villaluz (Zone 1)**

| Character | Role | Language content |
| --- | --- | --- |
| Javi | The postman (el cartero). Brings Rosa’s letters. | Reading, greetings |
| Don Tomás | An old man in the plaza. Rosa’s friend. Tells stories about history. Speaks slowly. | Introductions, polite forms (usted), listening |
| Carmen | The baker (la panadera). | Food, numbers, prices, “Quiero...” |
| Lucía | Carmen’s daughter, 10 years old. Plays word games. | Family, colours, games |
| Doña Pilar | The mayor (la alcaldesa). Gives village repair projects. | Instructions, time, days |

**The village grows with the player**

At the start, Villaluz is quiet and partly broken. Each completed quest repairs one place: the bakery, the market, the clock in the plaza, the fountain. The repaired village is a visible record of what the player has learned.

**Culture collectibles: Postales (postcards)**

Each place gives postcards with one short fact about culture, history or geography. Example: meal times in Spain are later than in the UK. The postcards go into a room in La Casa called El Museo. Next to it, La Galería del Tiempo holds culture lessons about famous artists and musicians (see Culture lessons).

## Core game loop

A normal session takes about 15 minutes and has 5 steps. Each session ends with a visible change in the village.

*Diagram: Each session: review, one quest, a reward, a bigger village (core game loop · 5 steps, about 15 minutes)*

A mistake in a quest gives a hint and a new try. The loop continues only when the quest passes. In longer sessions, the player can also use free play: the journal, mini-games, side quests and Rosa’s letters.

## Skill mechanics

Each skill has its own game mechanic, and each mechanic is an action in the world, not a test screen.

| Skill | Game mechanic | Example in Zone 1 |
| --- | --- | --- |
| Vocabulary | **Name it to restore it.** Objects in La Casa are grey. The player names an object to give it colour. Words that are not reviewed start to fade. | Say or type “la mesa” to restore the table. |
| Listening | **Spoken-only lines.** Some characters only speak; no text shows. Replay button at normal and slow speed (0.75×). | Carmen says the price aloud. The player pays the correct coins. |
| Listening | **El Pozo de los Ecos** (the well of echoes). A dictation mini-game: hear a word or phrase, then type it. | Hear “buenos días”, type it. |
| Reading | **Letters, signs, menus, lists.** The player must read to find the next action. Tap a word to see its meaning. | Rosa’s letter says where the key is. The player finds it. |
| Writing | **Three steps:** fill a gap in a chunk, then build a sentence from word tiles, then write freely in the journal (el diario) or in a letter. | “Me llamo \_\_\_.” Then a letter to Javi. |
| Speaking | **Repeat and respond.** Repeat after a character (shadowing). Say a dialogue choice aloud to select it. A typed answer is always possible. | Say “¡Hola!” to Javi to answer him. |
| Grammar | **Powers and patterns.** The game shows a pattern many times. Then a “tool card” in the journal explains it in one short screen. | After 5+ uses of “el/la”, the tool card for gender opens. |

**Rules for all tasks**

- An accent bar on screen gives á é í ó ú ñ ü ¿ ¡ for typed answers.
- Every audio line has captions that the player can turn on.
- When the player taps a word to see its meaning, the game records a “lookup”. A lookup lowers that word’s mastery score a little.
- Every speaking task has a typed fallback, because browser speech recognition is not reliable for every browser.

**Task types (used by the content files)**

| Task type | What the player does |
| --- | --- |
| `name_object` | Says or types the name of an object in the scene |
| `listen_choose` | Hears audio, chooses the correct picture or text |
| `listen_type` | Hears audio, types what was said (dictation) |
| `read_choose` | Reads text, chooses an answer or an action |
| `read_find` | Reads an instruction, taps the correct place in the scene |
| `say_repeat` | Repeats a line after a character |
| `dialogue_choice` | Chooses (by tap or voice) what to say in a conversation |
| `fill_gap` | Types the missing word in a chunk |
| `build_sentence` | Puts word tiles in the correct order |
| `match_pairs` | Matches Spanish to pictures or audio |
| `pay_coins` | Hears or reads a price, pays with coins (numbers practice) |
| `free_write` | Writes freely in the journal or a letter (checked in Phase 4) |

## Grammar powers

Each main grammar point is a power that changes what the player can do in the world. The order follows the usual CEFR order for Spanish.

| Power | Grammar | Opens in | What it does in the game |
| --- | --- | --- | --- |
| **La Voz** (the voice) | Present tense, ser and estar, el/la/un/una, hay | Zone 1 | The player can talk and act in the present. |
| **El Mando** (the command) | Imperative (commands), giving directions | Zone 2 | The player gives directions to a travel companion and to animals. |
| **El Mañana** (tomorrow) | ir a + infinitive (“voy a viajar”) | Zone 2 | The player plans routes on the map. |
| **El Ayer** (yesterday) | Preterite (completed past) | Zone 2 | The player travels to fixed moments in the past and tells what happened. |
| **El Recuerdo** (the memory) | Imperfect (past habits and descriptions) | Zone 3 | The player sees how a place “used to be” and describes it. |
| **El Futuro** (the future) | Simple future tense | Zone 3 | The player makes predictions that open new paths. |
| **El Deseo** (the wish) | Present subjunctive (“Quiero que...”, “Ojalá...”) | Zone 4 (start), Zone 5 (full) | Magic: wishes and requests change the world. |
| **El Si** (the “if”) | Conditional and “si” clauses | Zone 6 | Alternative histories: “Si Rosa no hubiera...” (If Rosa had not...) |
| **La Palabra** (the word, “the floor”) | Past subjunctive in all uses, como si, concessives, passive se, connectors, register | Zone 7 | Words change minds: the player persuades people, and their choices change. |

**How a power opens**

1. The player meets the form many times in quests before any explanation.
2. A character uses it in a story moment. Example: Don Tomás tells a story in the past.
3. A short challenge asks the player to use the form.
4. The power opens. A tool card in the journal explains the pattern in one screen with 3 examples.
5. Future quests need the power to continue.

## Progression and unlock rules

The player opens new content by showing mastery, not by spending time. Every unlock needs more than one skill.

**Word mastery states**

| State | Rule (based on FSRS stability) | What the player sees |
| --- | --- | --- |
| New | Seen once | Object is grey with an outline |
| Learning | Stability less than 7 days | Object has pale colour |
| Known | Stability 7–20 days | Object has full colour |
| Mastered | Stability 21 days or more | Object has full colour and a small gold mark |
| Fading | Review is overdue | Object loses colour slowly |

The stability numbers are starting values. Tune them after playtests.

**Unlock rules**

- **Quest:** opens when the quests before it are complete.
- **Quest complete:** the player completes all its tasks. Accuracy must be 70% or more on the final task set.
- **Zone boss (final event):** opens when all main quests in the zone are complete.
- **Next zone:** opens when all three conditions are true:
  1. The zone boss is complete.
  2. 80% or more of the zone’s core words are Known or Mastered.
  3. The player passed the zone’s listening check.
- **Map pieces:** each main quest gives one map piece. All pieces of a region make it visible.

**Daily play**

- A session starts with a review of fading words (3–5 minutes), then a quest.
- A session target is 15 minutes. At the end, a summary shows new words, reviewed words and map progress.
- New words per day: default 15. The player can set 5–30 in Settings.
- Free play (side quests, mini-games, journal) has no time limit, for longer sessions.

**No punishment**

- A missed day does not break anything. Words fade slowly, and one review session restores them.
- The game shows a count of days played, but it never shows a lost streak as a failure.

**Adaptive support**

- If accuracy in a quest is less than 70%, the game adds support: more images, slower audio, the first hint shown.
- If accuracy is more than 95%, the game removes support: fewer hints, normal audio speed.

## Zone map

The game has seven zones, from A1 to C2 (Zone 7 added in December 2026). The MVP builds Zone 1 only. Zones 2–6 are a direction, and their details can change.

| Zone | CEFR | Place and time | Language themes | History, geography, literature | Final event (boss) |
| --- | --- | --- | --- | --- | --- |
| 1. Villaluz | A1 | Invented village in Castilla, Spain. Present day. | Greetings, names, numbers 0–100, food, house, family, colours, days, time | Village life, the plaza, Spanish meal times, tortilla de patatas | La Fiesta del Pueblo (the village festival) |
| 2. El Camino | A2 | The Camino de Santiago, northern Spain. Medieval period and present day. | Directions, travel, weather, the body, past events | Pilgrims, Galicia, the Basque Country, Spain’s other languages | Arrive in Santiago and tell the story of the journey |
| 3. Toledo | B1 | Toledo, about the 1200s. | Jobs and trades, describing people and places, past habits | Christian, Muslim and Jewish communities. Arabic words in Spanish (aceite, almohada, ojalá) | Solve the mystery of the lost manuscript |
| 4. Las Américas | B1–B2 | Tenochtitlan (Mexico) and Cusco (the Andes) | Nature, food, comparing, giving opinions | Aztec and Inca civilisations. The conquest, told from more than one point of view. Nahuatl and Quechua words (chocolate, tomate, cancha) | Present two accounts of one historical event |
| 5. La Biblioteca | B2 | A library where the player enters books | Storytelling, emotions, wishes, the subjunctive | Don Quijote, Lazarillo de Tormes, Bécquer, Rubén Darío (all public domain) | Write a new chapter of Don Quijote |
| 6. El Mundo Hoy | C1 | Present-day Spain, Mexico, Argentina, Colombia, the Caribbean | News, debate, work, formal and informal language | Modern culture and society | Host a radio programme |
| 7. La Otra Cara | C2 | Cádiz under French siege, 1810–1812 | Nuance, irony, wordplay, debate, register, summary and paraphrase | The Cortes de Cádiz, the Constitution of 1812 (“La Pepa”), freedom of the press | Win a public debate in a café, then report it. Outline: `design/narrative/zone7-outline.md` |

**Literature and copyright**

Only texts published before 1929 are quoted in the game. Modern authors (for example Neruda, Borges, García Márquez) can be mentioned and described, but not quoted. Old texts are given in simplified versions first, then in the original.

## Culture lessons: art, music and famous people

Culture lessons are short, optional side levels (5–10 minutes each). In each one, the player learns Spanish by doing something an artist, musician or architect did: paint, build, play or describe. Each lesson teaches 10–15 words and a small set of facts.

**Where they live: La Galería del Tiempo**

- A new room in La Casa, next to El Museo. Each lesson is a door with an empty frame.
- A lesson opens when the player reaches its Spanish level or grammar power. It does not depend on the zone’s geography.
- When the player completes a lesson, the frame fills with colour (the same colour mechanic as the village).
- Rosa’s letters sometimes mention an artist, as a hint that a new door is open.

**Lesson list**

| # | Lesson | Person | Level | Spanish focus | Game mechanic | Rights |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Las Meninas: ¿quién es quién? | Diego Velázquez (painter) | A1 | People, family, colours, “hay”, left and right | The guide gives clues in Spanish. The player finds details in the painting: “¿Dónde está el perro?” | Public domain: show the painting |
| 2 | La luz del mar | Joaquín Sorolla (painter) | A1 | Colours, weather, the beach | Mix paint to match the light that the guide describes | Public domain |
| 3 | La orquesta del pueblo | Traditional Spanish music | A1 | Instruments, numbers, rhythm | Hear an instrument, name it. Clap a rhythm by number. | Traditional music: new recordings |
| 4 | El retrato cubista | Pablo Picasso (painter) | A2 | Body parts, positions (encima de, debajo de), adjectives | Build a cubist-style portrait from shapes by following Spanish instructions: “Pon el ojo encima de la nariz” | Describe only. No copies of his works. |
| 5 | El mosaico de Gaudí | Antoni Gaudí (architect) | A2 | Shapes, colours, numbers, commands | Make a broken-tile mosaic (trencadís) by following instructions. Linked to Zone 2: Gaudí’s Bishop’s Palace in Astorga is on the Camino. | Public domain |
| 6 | El compás del flamenco | Flamenco tradition | A2–B1 | Feelings, rhythm words, listening | Clap the rhythm (palmas). Name the feeling of each piece. | Traditional forms: new recordings. Modern artists are described only. |
| 7 | Los colores de Toledo | El Greco (painter) | B1 | Describing people and places, the imperfect tense | Describe how Toledo “used to look” in his paintings. Linked to Zone 3. | Public domain |
| 8 | Música de tres culturas | Cantigas de Santa María (Alfonso X, 1200s) | B1 | Listening, the past | Find the instruments in a medieval picture, then hear and match them. Linked to Zone 3. | Public domain: new recordings |
| 9 | Las caras de Goya | Francisco de Goya (painter) | B1–B2 | Emotions, opinions, history | Match faces in his portraits to feelings. Explain what you see. | Public domain |
| 10 | Música de España | Albéniz, Granados, Falla (composers) | B2 | Describing music, the subjunctive | Choose music for a scene and explain why: “Quiero que la música sea triste” | Old compositions: new recordings |
| 11 | Autorretrato | Frida Kahlo (painter, Mexico) | B2 | Self-description, emotions, reflexive verbs | The player makes and describes their own self-portrait | Describe only. No copies of her works. |
| 12 | El sueño surrealista | Salvador Dalí and Joan Miró (painters) | B2–C1 | Conditional and “si” clauses | Build a dream scene: “Si los relojes fueran blandos...” | Describe only. No copies of their works. |
| 13 | Guernica | Pablo Picasso (painter) | C1 | History, opinion, debate | Learn about the 1937 bombing and the painting. Give and defend an opinion. | Describe only. Link to the Reina Sofía museum. |
| 14 | Música de hoy | Modern Spanish musicians | C1 | Slang, interviews, opinions | Prepare questions for an interview on the Zone 6 radio programme | Describe only. Link to official videos outside the game. |
| 15 | Los Caprichos | Francisco de Goya (etchings, 1799) | C2 | Irony, satire, double meaning | Find the double meaning in a caption, then write an ironic caption | Public domain |
| 16 | El juramento | José Casado del Alisal (painting, 1863) | C2 | Passive se, ser and estar | Find people in the painting from spoken clues, then write what happened | Public domain |

**Design rules**

- The same design rule applies: Spanish is the controls. The player paints, builds or plays by following or giving Spanish instructions.
- A guide character, Inés, a young museum guide, leads each lesson.
- Painters from long ago (for example Velázquez and Goya) can appear as characters in their studios. People who died more recently (for example Picasso, Dalí and Kahlo) do not appear as speaking characters. Their story is told with facts by Inés.
- Every fact comes from a reliable source, such as the Prado museum, the Reina Sofía museum or the Museo Picasso Málaga. Sources are listed in the lesson’s content file.
- Sensitive history (for example the Spanish Civil War in the Guernica lesson) shows facts and more than one point of view.

**Rights rules**

- Works by artists who died long ago are in the public domain and can be shown. Example: Velázquez, Goya, El Greco, Sorolla.
- Works by Picasso, Dalí, Miró and Kahlo are still protected by copyright. The game does not show or copy them. It describes them, uses original activities in the style (a style itself is not protected), and links to the official museum page.
- Old music compositions can be in the public domain, but every recording has its own rights. The game uses new recordings made for the game, or licensed ones.
- The game never shows the lyrics of modern songs.
- Before a public release, a rights expert checks every lesson.

## Zone 1 content: Villaluz (A1)

Zone 1 has a Prologue, 7 main quests and a final event. It teaches about 250 core words and 40 chunks. The MVP builds the Prologue and Quests 1–2 first.

**Quest list**

| # | Quest | Place | New language | Main skills | Reward |
| --- | --- | --- | --- | --- | --- |
| P | La llegada (The arrival) | Outside and inside La Casa | 18 words, the 5 vowels | Listening, vocabulary | Hall restored. Map shows Villaluz. |
| 1 | En la plaza (In the plaza) | The plaza | Greetings, names, origin, “usted” | Listening, speaking | Don Tomás becomes a friend. Postcard: the plaza. |
| 2 | La panadería (The bakery) | Carmen’s bakery | Numbers 1–20, food, “Quiero...”, “¿Cuánto cuesta?” | Listening, numbers | Kitchen opens in La Casa. Bakery repaired. |
| 3 | La llave de Rosa (Rosa’s key) | La Casa | Rooms, objects, el/la, hay, está + en / debajo de / encima de | Reading | Bedroom and study open. Tool card: gender. |
| 4 | La familia de Lucía | Carmen’s house | Family, colours, ser + adjectives, tengo | Reading, writing | Journal opens. Photo wall in La Casa. |
| 5 | El mercado (The market) | Saturday market | Fruit and vegetables, numbers to 100, “un kilo de”, plurals | Listening, reading a list | Market repaired. |
| 6 | El reloj de la plaza (The plaza clock) | Clock tower | Days, telling the time, present tense of -ar/-er/-ir verbs | Grammar, listening | Power La Voz complete. Clock repaired. |
| 7 | Una carta para Rosa (A letter for Rosa) | La Casa | Writing a short letter, “me gusta” | Writing | Villaluz region fully visible. Fiesta opens. |
| Boss | La Fiesta del Pueblo | The plaza | All of Zone 1 | All | Map piece: El Camino (Zone 2) opens. |

**Prologue: La llegada (about 8 minutes)**

Narration (English): “You arrive in Villaluz. This is Tía Rosa’s house. Rosa disappeared one year ago.”

| Step | Speaker | Spanish | English hint | Task type |
| --- | --- | --- | --- | --- |
| 1 | Javi | ¡Hola! | Hello! | `dialogue_choice`: \[¡Hola!\] \[¡Adiós!\] |
| 2 | Javi | Soy Javi. Soy el cartero. | I am Javi. I am the postman. | `listen_choose`: picture of a postman or a baker |
| 3 | Javi | Una carta para ti. | A letter for you. | `say_repeat` of the player’s answer: “Gracias.” |
| 4 | Javi | ¡Adiós! | Goodbye! | `dialogue_choice`: \[¡Adiós!\] \[¡Hola!\] |
| 5 | Letter | Hola, querido/querida \[name\]: Estoy bien. La casa es para ti. Mira el mapa. Un beso, Rosa. | Hello, dear \[name\]: I am well. The house is for you. Look at the map. A kiss, Rosa. | `read_choose`: What does Rosa want? \[Look at the map\] \[Sell the house\] |
| 6 | Old radio | a, e, i, o, u in: casa, mesa, sí, no, uno | The 5 vowel sounds | `listen_choose`: tap the vowel you hear (5 rounds) |
| 7 | Scene | la puerta, la mesa, la silla, la lámpara, la llave | door, table, chair, lamp, key | `name_object`: each correct name restores colour |
| 8 | Scene | el mapa | the map | `name_object`: the map glows. Villaluz becomes visible. |
| 9 | Summary | — | “18 new words. Come back tomorrow to keep them bright.” | — |

Setting asked at the start: “How should characters talk to you?” \[querido / bienvenido / encantado\] or \[querida / bienvenida / encantada\]. This sets grammatical gender for all lines about the player.

**Quest 1: En la plaza (about 10 minutes)**

| Step | Speaker | Spanish | English hint | Task type |
| --- | --- | --- | --- | --- |
| 1 | Don Tomás | Buenos días. | Good morning. | `dialogue_choice`: \[Buenos días\] \[Buenas noches\]. Clue: the sun is in the sky. |
| 2 | Don Tomás | Me llamo Tomás. ¿Cómo te llamas? | My name is Tomás. What is your name? | `fill_gap`: “Me llamo \_\_\_.” (player’s name) |
| 3 | Don Tomás | Mucho gusto. ¿De dónde eres? | Nice to meet you. Where are you from? | `dialogue_choice`: \[Soy de Inglaterra\] \[Soy de España\] |
| 4 | Don Tomás | ¡Inglaterra! ¿De Londres? | England! From London? | `dialogue_choice`: \[Sí\] \[No\] |
| 5 | Don Tomás | Bienvenido/Bienvenida a Villaluz. ¿Qué tal? | Welcome to Villaluz. How are you? | `build_sentence`: \[Bien\] \[gracias\] \[¿Y\] \[usted?\] |
| 6 | Note | “Usted” is the polite “you” for older people and strangers. | — | Tool card: tú and usted |
| 7 | Don Tomás | Muy bien. Soy amigo de Rosa. Hasta luego. | Very well. I am Rosa’s friend. See you later. | `say_repeat`: “Hasta luego.” |
| 8 | Check | Don Tomás’s lines again, audio only | — | `listen_choose` × 3: his name, where the player is from, how he is |

**Quest 2: La panadería (about 12 minutes), short outline**

1. Read Rosa’s old shopping list on the kitchen door: pan, leche, huevos, queso (`read_find`).
2. Carmen: “¡Buenos días! ¿Qué te pongo?” (What can I get you?). The player builds “Quiero pan, por favor.” (`build_sentence`).
3. Carmen says each price aloud only: “Un euro.” “Dos euros.” The player pays the correct coins (`pay_coins`).
4. The player asks “¿Cuánto cuesta el queso?” (`fill_gap`), then pays.
5. Numbers mini-game with Lucía: hear a number from 1 to 20, tap it (`listen_choose`).
6. Carmen: “Gracias. ¡Hasta mañana!” The bakery is repaired. Postcard: bread in Spain.

**Core vocabulary for the MVP (Prologue, Quests 1–2)**

- **Prologue (18):** hola, adiós, sí, no, gracias, soy, el cartero, la carta, para ti, estoy bien, la casa, mira, el mapa, la puerta, la mesa, la silla, la lámpara, la llave
- **Quest 1 (22):** buenos días, buenas tardes, buenas noches, me llamo, ¿cómo te llamas?, mucho gusto, encantado/encantada, ¿de dónde eres?, soy de, Inglaterra, Londres, España, bienvenido/bienvenida, ¿qué tal?, bien, muy bien, mal, ¿y tú?, ¿y usted?, hasta luego, el señor, la plaza
- **Quest 2 (34):** la panadería, la panadera, el pan, la barra, la leche, los huevos, el queso, el agua, la manzana, quiero, por favor, ¿qué te pongo?, ¿cuánto cuesta?, el euro, hasta mañana, numbers 1–20 (uno to veinte)

All Spanish lines in this plan need a check by a native speaker before release.

## Studio framework: Claude Code Game Studios

The game is built inside [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios), an MIT-licensed template for Claude Code. It gives Claude Code the structure of a game studio: specialist agents, slash-command workflows, document templates and quality checks.

**What the template gives, and how this game uses it**

| Area | What the template gives | How this game uses it |
| --- | --- | --- |
| Roles | 49 agents in 3 levels: directors (creative, technical, producer), department leads (game design, art, audio, narrative, QA) and specialists (UI programmer, technical artist, UX designer, writer, world-builder, accessibility specialist and others) | art-director and ux-designer own the visual quality. writer and world-builder own the story and the Spanish content. qa-lead owns testing. |
| Art and UX | /art-bible, /asset-spec, /asset-audit, /ux-design, /ux-review | Art bible, asset specifications, asset checks, screen designs |
| Quality slice | /vertical-slice | The Prologue, finished to the full quality bar |
| Planning | /create-epics, /create-stories, /dev-story, /story-done, /sprint-plan | The build phases become epics and stories |
| Checks | /gate-check, /milestone-review, /code-review, /security-audit, /playtest-report | End of each phase, after each playtest, before release |
| Polish | /team-polish, /team-audio, /team-ui | Polish pass before each milestone |
| Structure | CLAUDE.md, project.yaml, .claude/ (agents, skills, hooks, rules), design/, docs/, src/, assets/, tests/, production/ | This plan goes in design/ |
| Engine | Web (default), with optional starters for three.js, Phaser or PixiJS. Also Godot, Unity, Unreal. | Web, with the Phaser starter |

**Settings for this project**

- Engine: Web, Phaser starter.
- `modes.rigor` in `project.yaml`: `standard`. The `full` mode adds more process than one person needs. Change to `full` before a public release if wanted.

**What the template does not do**

- It does not include Supabase. The backend in this plan is added to the template.
- Its agents plan, check and write code. They do not replace a professional illustrator or voice actors for final art and audio.

**Requirements on your computer**

Git, Claude Code, Python 3, Bash (on Windows: Git for Windows), Node.js, jq (recommended), and Chrome or Edge for playtests.

## Visual design and art

The visual goal is a living, painted Spain that grows brighter as the player’s Spanish grows. Four pillars guide every visual decision, and each one supports the learning.

*Diagram: Four visual pillars carry one goal: Spanish brings the world to life (visual pillars · 1 goal, 4 pillars, 1 foundation)*

A visual idea that does not support at least one pillar is not added to the game.

### Signature mechanic: Spanish brings colour back

The world starts as a faded memory, in sepia and grey. Each word the player learns brings back colour. By the end of Zone 1, Villaluz is in full colour. The player can see their own progress in the world.

| Moment | What the player sees and hears | How it is made |
| --- | --- | --- |
| Start of Zone 1 | The whole village in soft sepia. Dust in the light. Quiet sound. | Global colour filter at 0% |
| A word is restored | The spoken word appears as gold letters. The letters fly to the object. Colour spreads from that point like watercolour on wet paper. A soft chime plays. | Per-object colour filter with a noise mask that grows from the touch point (about 1 second) |
| The village grows | Each Known word adds a little colour to the whole village. Streets, sky and people become brighter. | Global colour level = share of Zone 1 core words that are Known or Mastered |
| A word fades | Colour drains slowly from the edges of the object. A little dust falls. | Per-object filter moves back towards sepia. One review restores it. |
| End of Zone 1 | La Fiesta del Pueblo: the village in full colour, at night, with lanterns. | Global colour level at 100% |

**Rule:** colour is only a reward signal. Nothing that the player needs to read or understand is shown in sepia.

### A living world

No scene is a still picture. Light, people, animals and weather move a little all the time, and the player can name most of what moves.

**Scene layers**

| Layer | Contents (plaza example) | Parallax movement |
| --- | --- | --- |
| Sky | Colour gradient, clouds, sun or moon | Very slow, by time of day |
| Far background | Hills, a castle on a hill, fields | 10% of pointer movement |
| Middle | Church, houses, bakery, fountain | 40% |
| Characters | Villagers, animals | 60% |
| Foreground | Plants, a lamp post, a wall edge (soft blur) | 120% |
| Effects | Light rays, dust, leaves, rain | Moves with its own layer |
| Interface | Dialogue, tasks | No movement |

On a phone, device tilt moves the layers instead of the pointer.

**Light**

- Real-time 2D light with normal maps, so objects have depth and real shadows. Phaser 4 supports self-shadows and light height on most game objects ([Phaser 4.0 release](https://github.com/phaserjs/phaser/discussions/7274)).
- Day and night follow the player’s real local time: morning light, strong afternoon sun, golden evening light, night with streetlamps.
- Inside La Casa: lamp light and beams of light through the windows, with dust in them.

**Ambient life (each thing can be named)**

- Villagers walk past. A cat sleeps on a wall, then moves. Pigeons fly up in the plaza. Steam comes from the bakery chimney. Washing moves in the wind.
- The church bell rings on the hour. In Quest 6 the player learns to say the time it rings (“Son las tres”).
- Tap a moving thing to hear and see its name: “el gato”, “las palomas”. This is extra vocabulary that the player finds, not forced.

**Weather**

- Sun, wind, rain and, rarely, snow on the high plain of Castilla.
- The player sees the weather before Zone 2 teaches the weather words.

**Real calendar**

- December: Christmas lights and a nativity scene (belén) in the plaza.
- 6 January: the Three Kings parade (Reyes Magos).
- Summer: preparations for the village fiesta.
- Each event gives a postcard.

### Each era has its own art style

Time travel is visible: each zone uses its own rendering style on top of the shared base style. The player knows where and when they are before anyone speaks.

| Zone | Era | Rendering style | Signature details | Transition into the zone |
| --- | --- | --- | --- | --- |
| 1. Villaluz | Present day | Warm painted style with strong, clear sunlight | White walls, terracotta roofs, iron balconies, geraniums | The bus arrives at dusk |
| 2. El Camino | Medieval and present day | Painted landscapes. Medieval scenes have borders like an illuminated manuscript. | Scallop shells, stone crosses, green hills, morning mist | A manuscript page turns |
| 3. Toledo | About 1200 | Rich gold and stone. Geometric patterns and tiles. | Horseshoe arches, lanterns, patterned ceilings, the river Tajo | A geometric pattern unfolds across the screen |
| 4. Las Américas | Before and during the 1500s | Bright, strong colours. Designed with research and cultural advisers. No copied sacred symbols. | Lake city, volcanoes, mountain terraces | Water ripples, then the new place appears |
| 5. La Biblioteca | Inside books | Black ink and engraving style, like 19th-century book illustration | Text lines become hills and roads. Characters step out of pages. | Ink spreads across the page |
| 6. El Mundo Hoy | Present day | Clean, modern graphic style | City lights, radio studio, screens | Radio static, then a clear picture |

**The time-travel effect**

1. The player touches a region on El Mapa. The camera moves down into the map.
2. The paper curls. Ink lines draw the new place, one stroke at a time.
3. Colour washes in. The sound of the new place starts.
4. Length: 2–3 seconds. The player can skip it.

### Characters, camera and signature moments

Characters must feel like real people the player wants to talk to. Their faces also help the learning: the player sees how Spanish sounds are made.

**Characters**

- Skeletal (bone) animation, not frame-by-frame drawing. Tools: Spine or Rive. Check that the runtime works with Phaser 4 before choosing.
- Idle life: breathing, blinking, small gestures, looking at the player.
- **Lip sync:** mouth shapes follow the Spanish voice files. Spanish has 5 clear vowel shapes, so the player sees how to make each sound.
- **Reactions:** a character reacts to each answer. Correct: a smile or a nod. Wrong: a friendly, puzzled look and a hint. Never mocking.
- Each character has a turnaround sheet, an expression sheet (8 expressions), a colour key and a silhouette test.

**Camera**

- The camera moves slowly and gently in every scene.
- In dialogue, the background goes soft (depth of field), and light falls on the speaker.
- The camera never moves while the player reads or types.

**Signature moments**

Each moment is storyboarded and tested as a short animatic before it is built. Each one is 20 seconds or less, and the player can skip it.

| Moment | What happens |
| --- | --- |
| The arrival | Dusk. The bus stops in the empty plaza. The player walks to Rosa’s door. The village is in sepia. |
| The first word | The player says “la puerta”. Gold letters fly to the door. Colour floods it for the first time. |
| Rosa’s first letter | The wax seal breaks. Rosa’s handwriting writes itself on the paper. Each word glows when the voice reads it. |
| The map wakes | El Mapa glows. Ink draws Villaluz on the empty paper. |
| La Fiesta del Pueblo | Night. The village in full colour, with paper lanterns, music and fireworks. All characters dance in the plaza. |
| The first journey | The player touches El Camino on the map and travels for the first time. |

### The world is the interface

Menus, maps and tools are objects in the world, not floating panels. This keeps the player inside the story.

| Function | Object in the world |
| --- | --- |
| Main menu | The front door of La Casa |
| Level select | El Mapa on the wall. The player zooms into it. |
| Vocabulary, tool cards, writing | Rosa’s leather notebook (el diario), with sketches next to the words |
| Letters | Real paper with handwriting. A button changes it to a clean, easy-to-read font. |
| Payment | Euro coins that the player drags onto the shop counter |
| Progress | The colour of the village, and the pieces of El Mapa |
| Settings | A small gear icon in the corner. This is the only fixed icon on screen. |

**Readability rules**

- Spanish text for tasks and dialogue is always on a clean panel with strong contrast, in the readable interface font.
- The style never makes text harder to read. If style and readability conflict, readability wins.
- Font: one readable font that has all Spanish characters (á é í ó ú ñ ü ¿ ¡), for example Atkinson Hyperlegible or Nunito. Spanish lines are 18 px or larger.
- Feedback: correct = green with a tick. Wrong = orange (not red) with a hint. There is always an icon and text, not only colour.
- Design tokens (colours, font sizes, spacing, corner sizes) are CSS variables in `src/ui/tokens.css`.

### Art bible, production and art sources

The art bible is the single source of truth for every visual decision. /art-bible makes it with the art-director agent, and the owner approves it.

**Art bible contents**

- [ ] Mood board. Public-domain references for light and mood: Joaquín Sorolla’s paintings for Spanish sunlight, Gustave Doré’s Don Quijote engravings for Zone 5, photos of real Castilian villages.
- [ ] Colour palette for each zone, plus the sepia “faded” palette.
- [ ] Lighting rules: warm sunlight, cool blue shadows, light for each time of day.
- [ ] Shape language: round, soft shapes for friendly people and places. Sharp shapes only for danger or mystery.
- [ ] Brush and texture: visible brush strokes, a light paper grain over every scene.
- [ ] Character sheets: turnaround, 8 expressions, colour key, silhouette.
- [ ] Interface kit: panels, buttons, the notebook, letters, icons.
- [ ] Motion rules: soft ease-out, no movement faster than 150 ms, no looping movement near text.
- [ ] Typography: interface font, handwriting font for Rosa, title font.

**Production process**

1. /art-bible: the art bible, approved by the owner.
2. Style frames: 3 finished key images (La Casa hall, the plaza, El Mapa).
3. A 10-second “living scene” test: the plaza with layers, light, ambient life and one colour restoration. This proves the look in motion, not only as a picture.
4. Storyboards and animatics for the signature moments.
5. /asset-spec: a specification for each asset (size, layers, normal map, states, animation).
6. Produce the assets. Placeholder art is allowed until then.
7. /asset-audit: check every asset against the art bible.
8. /team-polish before each milestone.

**Where the art comes from**

| Source | Quality | Use for | Notes |
| --- | --- | --- | --- |
| A professional illustrator (commissioned) | Highest and most consistent | Characters, key scenes, the map | Costs money. The best route to a studio look. |
| AI image tools, controlled by the art bible | High, if checked carefully | Backgrounds, first versions of objects | Check the licence terms of each tool. Fix differences in style by hand. |
| Licensed asset packs | Medium to high | Interface parts, particles, sound effects | Check the licence of each pack. |
| Claude Code (SVG, shaders, CSS) | Good for shapes and effects | Placeholders, icons, visual effects, animation code | Not enough alone for final illustrated art. |

### Performance, comfort and accessibility

Immersion must never make learning harder. During a task, the world becomes calm so that the player can focus on the Spanish.

**Focus mode during tasks (always on)**

- Ambient life slows down and the background dims a little.
- No camera movement and no particles behind text.
- Background sound gets quieter. Voices are always the loudest sound.

**Comfort settings**

| Setting | What it does |
| --- | --- |
| Reduced motion | Turns off parallax, camera drift and particles. Transitions become short fades. |
| Effects quality (High, Medium, Low) | Changes light, particles and layers for slower devices |
| High contrast | Stronger panel colours and outlines |
| Text size | 3 sizes |
| Skip cinematics | Shows signature moments as one still image with a caption |

The game never flashes more than 3 times in one second.

**Performance budget**

- 60 frames per second on a mid-range laptop. 30 or more on a recent phone.
- Art is loaded one zone at a time. Images use texture atlases and modern formats (WebP or AVIF), at 2× resolution for sharp screens.
- If the frame rate falls too low, the game moves to a lower effects quality and tells the player.

### Screens, art list and sound

**Screens to design for the vertical slice**

1. The arrival (opening cinematic)
2. La Casa: front door (main menu) and hall
3. El Mapa (on the wall, and zoomed in)
4. Rosa’s letter
5. Dialogue (with depth of field on the background)
6. One component for each task type used in the Prologue
7. Colour restoration moment
8. Session summary
9. Settings

**Art list for the vertical slice (Prologue)**

- **Scenes, with all layers and normal maps:** the plaza at dusk, outside La Casa, the hall of La Casa.
- **Characters, rigged for skeletal animation:** Javi (Prologue). Don Tomás, Carmen and Lucía follow in Phase 2.
- **Objects (colour and normal map):** door, table, chair, lamp, key, map, letter, old radio.
- **El Mapa:** blank paper, ink-drawing animation, Villaluz visible.
- **Effects:** gold letters, watercolour colour spread, dust in light, lamp light.

**Sound that changes with progress**

- **Adaptive music:** each zone has one theme in layers. At the start, one Spanish guitar plays alone. As the village gets colour, more instruments join. At La Fiesta, the full band plays.
- **Background sound for each place:** the plaza (fountain, birds, distant voices), the bakery (oven, door bell), the market (sellers calling out in Spanish).
- **Sound effects for every action:** correct, wrong, colour restored, letter arrives, map piece found.
- **Voices:** recorded by native speakers of Castilian Spanish, or generated and checked by a native speaker. Browser speech is only a fallback.
- /team-audio with the audio-director and sound-designer agents plans and checks all audio.

## Technical architecture

The game is a static web app: TypeScript and React, with all Spanish content in data files and all progress saved in the browser. Supabase is the backend from Phase 0.

**Stack**

| Part | Choice | Reason |
| --- | --- | --- |
| Build tool | Vite | Fast start, simple setup. If the template’s web starter uses a different build tool, use that one. |
| Language | TypeScript (strict mode) | Finds errors early. Content types are checked. |
| UI | React | The game is mostly screens, dialogue, cards and menus |
| Scenes | Phaser 4 (WebGL), from the template’s Phaser starter. React draws the interface on top. | Layers, light, filters and animation give a studio-quality look. |
| Studio framework | Claude Code Game Studios | Agents, workflows, templates and checks (see Studio framework). Phaser 4.0 was released in April 2026. |
| State | Zustand | Small and simple |
| Saves | Supabase Postgres (main copy), plus IndexedDB with the Dexie library (local copy for offline play) | Progress is safe if the browser clears storage, and it is the same on every device. |
| Spaced repetition | ts-fsrs | TypeScript library for the FSRS algorithm |
| Spanish audio | Voice files: recorded by native speakers, or generated and checked | Same professional quality on every device |
| Spanish audio (fallback) | Web Speech API: SpeechSynthesis with an es-ES voice | Only for lines that have no voice file yet |
| Speech input | Web Speech API: SpeechRecognition | Only partial support in browsers. Optional, with a typed fallback. |
| Content checks | Zod schemas, run at build time | A content error stops the build |
| AI feedback (Phase 4) | Claude API through a Supabase Edge Function | Checks free writing. The API key never goes into the browser code. |
| Tests | Vitest (unit), Playwright (end-to-end) | Standard tools for Vite projects |
| Hosting | Static hosting (for example Cloudflare Pages or GitHub Pages), as a PWA | Free. A PWA works offline and installs on a phone. |
| Backend | Supabase: Postgres database, Auth (login), Edge Functions | One service for login, data and server code. Set up in Phase 0. |

**Folder structure**

```
el-mapa-del-tiempo/
  src/
    app/          routing, layout, settings screen
    scenes/       Casa, Pueblo, Mapa, Quest, Diario (journal)
    engine/       questRunner, dialogue, tasks, unlocks
    learner/      srs (ts-fsrs wrapper), mastery, stats
    services/     tts.ts, stt.ts, answerChecker.ts, ai.ts
    store/        Zustand stores
    ui/           WordCard, AccentBar, AudioButton, Hint
  content/
    zones/zone1/
      zone.json
      words.json
      quests/     p-llegada.json, q1-plaza.json, q2-panaderia.json
      letters/
      postcards/
    grammar/powers.json
  public/
    art/          SVG scenes and objects
    audio/        (later) audio files
  supabase/
    migrations/   SQL files: tables and RLS policies
    functions/    Edge Functions (ai-feedback, from Phase 4)
    seed.sql      test data for local development
  tests/
```

Inside the Claude Code Game Studios template, use the template’s own folders: code in `src/`, art and audio in `assets/` (not `public/`), tests in `tests/`, and this plan and other design documents in `design/`. Add `content/` and `supabase/` at the project root.

**Answer checker rules**

- Ignore capital letters, spaces at the start and end, and the punctuation ¿ ¡ . , ! ?
- Missing accent (for example “esta” for “está”): accept in Zone 1, and show a short note with the correct form.
- ñ is required. “ano” is not “año”: the meaning changes.
- Each answer can have a list of accepted alternatives (for example “encantado” or “mucho gusto”).
- One wrong letter in a word of 5 letters or more: “almost correct”, show a hint, give a new try.
- Speech answers: compare the recognised text with the same rules, but be more tolerant (accept a small difference).

**Speech: important limits**

- Browser voices differ. At start-up, choose the best es-ES voice that the browser has. If no Spanish voice exists, show a message and use text only.
- Speech recognition works in some browsers only (mainly Chrome and Edge). If it is not available, hide the microphone button and use typing.

## Backend and data storage

Supabase is the backend from Phase 0. It gives the game a Postgres database, email login and server functions (Edge Functions). The game is “local first”: it saves to the browser immediately, then syncs to Supabase. This keeps the game fast and lets it work offline.

**What Supabase does**

| Need | How |
| --- | --- |
| Login | Supabase Auth with an email magic link (no password to remember) |
| Save progress | Postgres tables, one row for each word, quest and reward |
| Play on laptop and phone | The same login gives the same data on every device |
| Offline play | A local copy in IndexedDB, plus an outbox of changes that syncs when online |
| AI writing feedback (Phase 4) | An Edge Function calls the Claude API |
| Content (quests, words, letters) | Stays as files in the app, in Git. Not in the database. |

Content stays in files because Git keeps its history, Claude Code can edit it easily, and the build tests it. The database keeps only player data. Player data refers to content by its id (for example `z1.la-mesa`).

**Database tables**

| Table | Main columns | Purpose |
| --- | --- | --- |
| `profiles` | id (= login user id), player\_name, address\_form, settings (jsonb), created\_at | Player and settings |
| `word_progress` | user\_id, word\_id, fsrs\_state (jsonb), due\_at, stability, lookups, updated\_at | One row for each word. Controls reviews and fading. |
| `review_log` | id, user\_id, word\_id, task\_type, rating, correct, reviewed\_at | Every answer. Stats, and FSRS tuning later. |
| `quest_progress` | user\_id, quest\_id, status, best\_accuracy, completed\_at, updated\_at | Quest and zone unlocks |
| `collectibles` | user\_id, kind (map\_piece, postcard, tool\_card, room), item\_id, unlocked\_at | Rewards |
| `sessions` | id, user\_id, started\_at, ended\_at, new\_words, reviewed\_words, accuracy | Session summary and days played |
| `journal_entries` | id, user\_id, text, feedback (jsonb), created\_at | Free writing (feedback from Phase 4) |

Primary keys: (user\_id, word\_id) for `word_progress`, (user\_id, quest\_id) for `quest_progress`, (user\_id, kind, item\_id) for `collectibles`.

**Security rules**

- Row Level Security (RLS) is on for every table. Policy: a user can read, add and change only rows where `user_id = auth.uid()`.
- The browser uses only the Supabase publishable key (`sb_publishable_...`). Do not use the old anon and service\_role keys: [Supabase is deprecating them](https://supabase.com/docs/guides/api/api-keys).
- The secret key and the Claude API key are only in Edge Function secrets. Never in browser code or in Git. `.env.local` is in `.gitignore`.
- From Phase 4: a daily limit on AI calls (for example 50) controls cost.

**Sync rules**

1. Each change is written to IndexedDB first and added to a local outbox.
2. When online, the outbox sends the changes to Supabase (upsert): after each task, and at the end of the session.
3. Conflicts: the row with the newer `updated_at` wins. `review_log` rows are only added, never changed, so they never conflict.
4. At the first login on a new device, the game downloads all rows into IndexedDB.

**Development set-up**

- Supabase CLI. A local Supabase for development (`supabase start`, needs Docker). The hosted project is for real play.
- All tables and policies are SQL migration files in `supabase/migrations`. No changes by hand in the Supabase dashboard.
- TypeScript types are generated from the database with the Supabase CLI.
- Environment variables in `.env.local`: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

**Free plan limits**

- A Free plan project pauses after about one week of low database activity. Daily play keeps it active. A paused project can be restored from the dashboard with its data. ([Supabase: project pausing](https://supabase.com/docs/guides/platform/free-project-pausing))
- The Free plan has no automatic backups ([Supabase pricing](https://supabase.com/pricing)). Keep the “Export save” button as a backup, or move to a paid plan later.

## Data model and content schemas

All Spanish text, quests and rules are data files in `content/`. Code never contains Spanish lines or correct answers. This lets new quests and zones be added without code changes.

**Core types (TypeScript)**

```ts
type WordId = string;   // e.g. "z1.la-mesa"

interface Word {
  id: WordId;
  es: string;               // "la mesa"
  en: string;               // "the table"
  gender?: "m" | "f";
  partOfSpeech: "noun" | "verb" | "adj" | "chunk" | "number" | "other";
  image?: string;           // "art/objects/mesa.svg"
  audio?: string;           // later: "audio/z1/la-mesa.mp3"
  alternatives?: string[];  // accepted other answers
  zone: number;
  tags: string[];           // ["house", "furniture"]
}

type TaskType =
  | "name_object" | "listen_choose" | "listen_type" | "read_choose"
  | "read_find" | "say_repeat" | "dialogue_choice" | "fill_gap"
  | "build_sentence" | "match_pairs" | "pay_coins" | "free_write";

interface Line {
  speaker: string;          // "javi"
  es: string;               // may hold {playerName} and {g:querido|querida}
  en: string;
  audioOnly?: boolean;      // no text shown (listening)
}

interface Task {
  id: string;
  type: TaskType;
  prompt?: Line;
  options?: { es: string; correct: boolean; image?: string }[];
  answer?: string[];        // accepted answers for typed or spoken tasks
  tiles?: string[];         // for build_sentence
  words: WordId[];          // words this task practises (for SRS)
  hint?: string;
}

interface Quest {
  id: string;               // "z1.q1-plaza"
  title: { es: string; en: string };
  place: string;
  requires: string[];       // quest ids that must be complete
  newWords: WordId[];
  steps: (Line | Task)[];
  passAccuracy: number;     // 0.7
  culture?: {               // only for culture lessons
    person: string;         // "Diego Velázquez"
    rights: "public_domain" | "describe_only";
    sources: string[];      // URLs of reliable sources for every fact
  };
  rewards: Reward[];
}

type Reward =
  | { kind: "restore_place"; placeId: string }
  | { kind: "open_room"; roomId: string }
  | { kind: "map_piece"; regionId: string }
  | { kind: "postcard"; postcardId: string }
  | { kind: "tool_card"; grammarId: string };

interface ZoneUnlockRule {
  zone: number;
  bossQuest: string;
  minKnownShare: number;    // 0.8
  listeningCheck: string;   // quest id
}

interface LearnerState {
  version: number;
  settings: { playerName: string; gender: "m" | "f"; newWordsPerDay: number;
              englishHints: "always" | "onRequest"; audioRate: number };
  cards: Record<WordId, FsrsCard>;   // from ts-fsrs
  lookups: Record<WordId, number>;
  completedQuests: string[];
  questAccuracy: Record<string, number>;
  mapPieces: string[];
  postcards: string[];
  daysPlayed: string[];   // ISO dates
}
```

**Example content: one Quest 1 step**

```json
{
  "id": "z1.q1.s3",
  "type": "dialogue_choice",
  "prompt": { "speaker": "tomas", "es": "Mucho gusto. ¿De dónde eres?", "en": "Nice to meet you. Where are you from?" },
  "options": [
    { "es": "Soy de Inglaterra.", "correct": true },
    { "es": "Soy de España.", "correct": false }
  ],
  "words": ["z1.mucho-gusto", "z1.de-donde-eres", "z1.soy-de", "z1.inglaterra"]
}
```

**Save file**

The save is one JSON object (`LearnerState`) with a `version` number. When the format changes, a migration function updates old saves. Settings has “Export save” and “Import save” buttons as an extra backup. In Supabase, the same data is stored in separate tables (see Backend and data storage).

## Build phases

The build has 6 phases. Phases 0–1 give a playable Prologue. Phase 3 gives the full Zone 1. Stop at the end of each phase, run /gate-check, play it and give feedback before the next phase starts.

1. **Phase 0: Setup**
   - Clone Claude Code Game Studios. Run /start and /setup-engine (Web, Phaser starter). Set modes.rigor to standard. React and TypeScript, lint, formatting, Vitest, Playwright. Design tokens in src/ui/tokens.css. Supabase CLI, local Supabase, first migration (all tables and RLS policies), email login, generated TypeScript types. /art-bible and /ux-design: art bible and screen mock-ups, approved by the owner.
   - Zod schemas for all content types. A build script that checks all content.
   - Done when: the app runs, a sample content file passes the check, the player can log in, and a test row saves to Supabase.
2. **Phase 1: Core engine and Prologue (first playable version)**
   - Quest runner, dialogue engine and 6 task types: `dialogue_choice`, `listen_choose`, `read_choose`, `say_repeat` (typed fallback only), `name_object`, `fill_gap`.
   - Text-to-speech service with es-ES voice selection and slow speed.
   - SRS wrapper on ts-fsrs. Save to IndexedDB, with sync to Supabase through the outbox.
   - Accent bar. Answer checker with all rules.
   - The Prologue as a vertical slice (/vertical-slice): final art, animation, voices and sound, to prove the quality bar.
   - Done when: the Prologue plays from start to end, the 18 words go into the review queue, and the same progress loads after a reload and on a second device.
3. **Phase 2: Home base and Quests 1–2**
   - La Casa scene with fading objects and a daily review session.
   - Task types: `build_sentence`, `pay_coins`, `listen_type`, `match_pairs`.
   - Speech recognition for `say_repeat` and `dialogue_choice`, with the typed fallback.
   - Session summary screen. Settings screen.
   - Done when: Quests 1–2 are playable, and the next-day review shows the correct words.
4. **Phase 3: Full Zone 1**
   - Quests 3–7 and La Fiesta del Pueblo. El Mapa screen. Unlock rules. Postcards and El Museo. Tool cards. Journal (guided writing).
   - Stats screen: words by state, days played, accuracy.
   - Save export and import. PWA (offline, install on phone). Polish pass with /team-polish. La Galería del Tiempo with culture lessons 1–3 (Velázquez, Sorolla, traditional music).
   - Done when: Zone 1 can be completed, and Zone 2 opens only when the unlock rule is true.
5. **Phase 4: AI writing feedback**
   - A Supabase Edge Function that calls the Claude API (see Backend and data storage).
   - Feedback on free writing in the journal and in letters: corrections at the player’s level, one tip only.
   - Characters reply to the player’s letters, using only words the player knows plus a maximum of 2 new words.
   - Done when: a journal entry gets correct, level-appropriate feedback in less than 5 seconds.
6. **Phase 5: Zone 2 and the first time travel**
   - El Camino content. Powers El Mando, El Mañana and El Ayer. Culture lessons 4–6 (Picasso, Gaudí, flamenco). Time-travel visual effect on the map.
   - Optional: a village that the player can walk through.

Later: Zones 3–6, a simple content editor, native-speaker review of all content, generated audio files.

## Testing and acceptance

Every phase must pass automatic tests and one real play session by the owner before the next phase starts.

**Automatic tests**

- **Unit tests (Vitest):** answer checker (accents, ñ, capitals, punctuation, alternatives, “almost correct”), SRS wrapper (correct due dates), unlock rules, save migration, sync conflict rules. Database tests: a second test user cannot read the first user’s rows (RLS).
- **Content tests:** every content file passes its Zod schema. Every `WordId` in a task exists in `words.json`. Every quest in `requires` exists. Every culture lesson has a rights value and at least one source.
- **End-to-end test (Playwright):** play the Prologue with typed answers only, reload the page, check that progress is kept.

**Playtest log (the owner, after each session)**

| Date | Minutes played | Fun (1–5) | Hardest moment | Words remembered next day | Notes |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |

**Accessibility and comfort**

- The whole game can be played with the keyboard only.
- Every audio line has captions that the player can turn on.
- Settings for text size, audio speed and reduced motion.
- No time pressure in any task, unless the player turns on a timed mode. Exception (owner, January 2027): the daily review has a speed bonus. A slow answer loses only extra points, and the clock can be hidden.

**Performance**

- First load in less than 3 seconds on normal home broadband.
- After Phase 3, the game works offline after the first load.

## Risks and open decisions

The largest risk is size: a game with 6 zones is a very large project. The plan controls this by building one complete zone first.

**Risks**

| Risk | Effect | Action |
| --- | --- | --- |
| The project is too large | The game is never finished | Build the Prologue first, then Zone 1. Do not start Zone 2 before Zone 1 is complete. |
| Tasks feel like a quiz | The player gets bored | For each task, ask: “Is this an action in the world?” If not, redesign it. |
| Errors in the Spanish content | The player learns incorrect Spanish | Native-speaker review before each zone is released. Mark each content file as “reviewed” or “not reviewed”. |
| Browser voices sound bad or differ | Poor pronunciation model | Test the voices in Chrome, Edge and Safari. Plan pre-generated audio files. |
| Speech recognition fails | The player becomes frustrated | Speech is always optional. Typed answers always work. |
| One-sided history (Zone 4) | Incorrect or unfair content | Show more than one point of view. List sources in the postcards. |
| Copyright (Zone 5 and culture lessons) | Legal problems | Quote only texts published before 1929. Follow the rights rules for culture lessons. A rights expert checks before release. |
| The browser clears saved data | Progress is lost | Supabase keeps the main copy. Export of a save file is an extra backup. |
| Interest drops after the first weeks | The player stops | Rosa’s letters as a story hook. Short sessions. Visible growth of the village. |
| The Supabase Free plan pauses the project after about one week of low activity | Sync stops | Daily play keeps it active. The game still works offline from IndexedDB. Restore the project from the dashboard. |
| The studio process is too heavy for one person | Slow progress | Use rigor “standard”, not “full”. Use /prototype for quick experiments. |
| Professional art and audio cost money and time | The game looks unfinished, or it is late | Approve the art bible and style frames first. Make final art one zone at a time. Use placeholders until then. |

**Open decisions**

- [ ] Voices and music: record with native speakers and a composer, or use generated voices and licensed music?
- [ ] Art budget: commission an illustrator, or use AI images checked against the art bible?
- [ ] Use the Claude API in Phase 4? It costs money for each use and needs an API key.
- [ ] Phone play: PWA in Phase 3, or desktop only?
- [ ] Final name of the game (“El Mapa del Tiempo” is a working title).

## Instructions for the Claude Code session

**Steps before you start**

1. Create a Supabase account and an empty project at supabase.com.
2. Clone the template into a new folder: `git clone https://github.com/Donchitos/Claude-Code-Game-Studios.git el-mapa-del-tiempo`
3. Export this doc as Markdown. Save it as `design/PLAN.md` in that folder.
4. Open a terminal in the project root folder (not a subfolder, or the template’s hooks do not run). Start Claude Code with `claude`.
5. Paste the prompt below.

```markdown
Read design/PLAN.md completely before you do anything else. It is the plan
for "El Mapa del Tiempo", a professional-quality browser game that teaches
Spanish (Castilian, from Spain) to an adult beginner.

Set-up:
1. Run /start. Use the Web engine with the Phaser starter (/setup-engine).
   Set modes.rigor to standard in project.yaml.
2. Add Supabase as PLAN.md describes in "Backend and data storage".
   Tell me which values to copy into .env.local.

Work rules:
1. Follow the build phases in PLAN.md. At the end of each phase, run
   /gate-check and stop. Tell me how to run it, what to test, and what
   is not done yet.
2. Use the studio agents for their areas: art-director and ux-designer for
   all visuals, writer and world-builder for the story and Spanish content,
   qa-lead for testing.
3. Run /art-bible and /ux-design before any final art or screens. Show me
   the results and wait for my approval.
4. Build the Prologue as a vertical slice (/vertical-slice) to the full
   quality bar before you build other quests.
5. Design rule: Spanish is the controls. Every task is an action in the
   game world, not a quiz screen.
6. Put all Spanish text, answers and quest data in content/ files.
   Never write Spanish lines or correct answers in components.
7. Use TypeScript strict mode. Validate all content with Zod at build time.
8. Write unit tests for the answer checker, the SRS wrapper, the unlock
   rules and the sync rules before you build the screens that use them.
9. Every speaking task must also work with a typed answer.
10. Never put the Supabase secret key or the Claude API key in browser
    code or in Git.
11. Do not add features from later phases. Put ideas in IDEAS.md.
12. If PLAN.md is unclear, or it disagrees with the template's rules,
    ask me before you continue.

Start with /start. Then show me the folder structure and the list of
packages you will install, and wait for my OK.
```

**Sources**

- [Phaser 4.0.0 changelog (released 10 April 2026)](https://raw.githubusercontent.com/phaserjs/phaser/HEAD/changelog/v4/4.0/CHANGELOG-v4.0.0.md)
- [ts-fsrs on GitHub](https://github.com/open-spaced-repetition/ts-fsrs)
- [Speech Recognition API browser support (caniuse)](https://caniuse.com/speech-recognition)
- [Web Speech API (MDN)](https://developer.mozilla.org/docs/Web/API/Web_Speech_API)
