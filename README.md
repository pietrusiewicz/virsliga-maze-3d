# Virsliga Maze 3D

A first-person 3D maze game built with plain HTML, CSS, and JavaScript. This project is a customized raycasting game with a Virsliga theme, inspired by Latvia's top football league.

![Current game: stadium campaign, gameplay and controls](docs/away-days.svg)

|   |   |   |
| --- | --- | --- |
| [![Away Days](docs/nav/campaign.svg)](#away-days-campaign) | [![Controls](docs/nav/controls.svg)](#controls) | [![Erasmus+ BIP](docs/nav/bip.svg)](#erasmus-bip) |

[Play Virsliga Maze 3D online](https://pietrusiewicz.github.io/virsliga-maze-3d/)

## Erasmus+ BIP

Virsliga Maze 3D began as a student project during the Erasmus+ **Blended Intensive Programme (BIP)** at **RTU Liepāja Academy**, part of Riga Technical University in Latvia, in summer 2026. Students from **Akademia Nauk Stosowanych w Elblągu (ANS Elbląg)** explored how to build graphics engines and interactive mazes in HTML, CSS and JavaScript. The game applies those ideas to a football trip across Latvia.

<img src="assets/eu-emblem.svg" alt="European Union emblem" height="42" /> &nbsp; <img src="assets/ans-elblag.webp" alt="Academy of Applied Sciences in Elbląg logo" height="42" /> &nbsp; **RTU Liepāja Academy**

[University announcement about the BIP in Latvia](https://ans-elblag.pl/studenci-informatyki-ans-w-elblagu-na-bip-na-lotwie/) · [Erasmus+](https://erasmus-plus.ec.europa.eu/) · [RTU Liepāja](https://www.rtu.lv/en/liepaja)

This is an independent educational fan game, not an official product of or endorsement by the universities, the European Union or the football league. The institutional marks identify the programme and its academic context; no separate funding or sponsorship of this game is claimed.

## How to play locally

Open `index.html` in a browser. No libraries or build step are required.

## Road to Virslīga - career calendar (feature preview)

From the main menu choose **Road to Virslīga · Career**. The first demo season starts 1 April 2026 in the Latvian 3. līga western region. Choose one of five clubs, browse the calendar, record scheduled training, advance to the next date or league round, simulate round results and monitor your standings. Dates and results are a generated practice scenario, not the official schedule or historical scores. The regional 2026 competition and club names are based on the [Latvian Football Federation list](https://lff.lv/zinas/18920/apstiprinati-dali-dali-3-ligas-dalibnieki/). No club crests or copyrighted game artwork are used.

Progress stays in the browser's local save (when local storage is available); changing club mid-season or resetting asks for confirmation. Penalty practice is the separate, already playable training mode. Its outcomes do not count as league match results. League matches are currently simulated, and promotion mechanics plus the upper divisions are planned, not implemented. Classic Maze and Away Days remain unchanged.

## Penalty Shootout (feature preview)

Open the local game, select your club and choose **Penalty Shootout**. Each series has five kicks.

1. Choose **Mouse** or **Keyboard / Buttons** before each kick. The highlighted control stays selected for the next shot and replay. Controls lock while charging and during the kick.
2. Start charging when the marker reaches green. In **Mouse**, move over the goal to aim and hold the left mouse button on the pitch. In **Keyboard / Buttons**, aim with arrows or WASD and hold Space or **Shoot**. On a touchscreen, drag on the goal with one finger while holding **Shoot** with another. Mouse mode also supports holding and dragging directly on the touchscreen.
3. Hold to build power, then release around 55–80%. You can still adjust your aim during the run-up. Press Escape while charging to cancel without spending a kick. Full power can lift the ball over the bar.
4. Check the five dots for goals and failed attempts. Choose **Play again** after shot five, or **Menu** to leave at any time.

The keeper commits independently before contact. Maze difficulty does not affect penalties. The standalone model in `penalty-model.js` handles direction, flight, saves and scoring. The Canvas view and input controller live in `penalty-view.js` and `penalty.js`. The packaged browser test is `node tests/penalty-smoke.cjs` after installing Playwright and building _site.

## Controls

- Mouse: look around after clicking the game screen
- W A S D or arrow keys: move
- Shift: sprint
- Esc: release the mouse cursor
- Touchscreen: left joystick to move, swipe the pitch to look, hold Sprint to run
- A fixed 60 Hz simulation keeps movement, barriers, opponents and the initial grace period consistent across different display refresh rates.

## Difficulty

The main menu has one Minecraft-style difficulty button. Each click cycles the setting:

- Easy: slow defenders, recommended for finishing the game comfortably
- Medium: faster defenders
- Hard: the fastest defenders, for a bigger challenge

Difficulty changes defender speed only. Level layouts, ball count, sprinting, and the win condition stay the same. You can also click the difficulty label in the HUD while playing.

## Player Role

You choose your player club in the main menu. FK Liepaja is selected by default. The first-person view uses the selected club's colors for the kit, so the game feels more like stepping onto the pitch than moving through a plain maze.

## Objective

Collect every match ball in the level. Once all balls are collected, the exit gate turns green and you can move to the next stadium maze. Rival defenders patrol the map; contact with them ends the game.

**Start Game · Classic** runs three consecutive mazes. **Away Days · Latvia** runs four separate fixtures. Each kickoff includes a short grace period.

## Virsliga Theme

Levels and colors are inspired by 2026 Virsliga clubs: Riga FC, RFS, FK Liepaja, FK Auda, BFC Daugavpils, FS Jelgava, FK Tukums 2000, SK Super Nova, FK Grobina, and Ogre United.

The project does not copy official crests or trademarks. Player sprites, balls, hurdles, gates, and the first-person kit are drawn procedurally in `script.js`. Local stadium-style sound effects are stored in `sounds/`.

## Files

- `index.html` - menus, instructions, HUD, and game screen
- `style.css` - menu, HUD, and message styling
- `script.js` - raycasting engine, levels, controls, defender AI, sounds, and sprites
- `game-clock.js` - fixed-step simulation clock
- `touch-controls.js` - joystick, touchscreen camera and sprint
- `latvia-map-data.js` - geographic boundary and city coordinates
- `season-map.js` - SVG travel map and campaign progress
- `svg-minimap.js` - live SVG maze overview
- `tests/` - simulation and browser checks
- `sounds/` - local WAV effects for kickoff, ball collection, tackles, level completion, and the final whistle

## Tech Stack

HTML, CSS, and vanilla JavaScript. The 3D view is rendered with raycasting on a single `<canvas>`.


## Away Days campaign

Choose **Away Days** to progress from Liepāja through Jelgava and Rīga to Daugavpils. Win the stadium challenge to unlock the next destination, then follow the coach journey on the SVG map and enter the next maze. Each completed challenge earns three fictional points. The original three-level classic mode remains available.

The campaign uses a geographic outline of Latvia and approximate distances between city centres. Routes are schematic and are not an actual road navigation service. The minimap is rendered as SVG; the first-person raycast scene remains Canvas.

**Quit** and a tackle return you to the map. After arrival you can retry without repeating the coach trip. Back cancels a trip in progress. Wins and points stay in this tab until you choose **New season** or reload. The maximum is 12 points.

## Checks and standalone GitHub Pages package

Run `node --test tests/*.test.js` and the browser checks in `.github/workflows/test.yml`. The HTTP smoke test covers keyboard and touch input. The campaign test opens the packaged game and walks each maze using simulated key events and synchronous movement steps, without advancing defender AI during the walk.

Run `node tools/package-pages.cjs` with Node 24 to create a fresh `_site/` directory. Its root contains index.html, scripts, styles, assets and the existing WAV files. All game resources use relative paths for the project URL `https://pietrusiewicz.github.io/virsliga-maze-3d/`. The game package can be published separately from the portfolio. For the manual deployment workflow, select GitHub Actions under Settings → Pages, then run **Publish Virsliga to GitHub Pages** from the Actions tab on `main`. The current game is published at the project URL.

Map data: [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) (1:50m public-domain country boundary) and city-centre coordinates from [GeoNames](https://www.geonames.org/lv/largest-cities-in-latvia.html) (CC BY 4.0).

## Branding sources

- [ANS logo and emblem](https://ans-elblag.pl/logo-i-godlo-uczelni/): official logo, unchanged.
- [European Union emblem](https://european-union.europa.eu/principles-countries-history/symbols/european-flag_en): official colour SVG, used solely for programme identification ([terms](https://european-union.europa.eu/legal-notice_en)).
- [RTU brand assets](https://zimols.rtu.lv/en/downloads/): the Liepāja Academy-specific logo is restricted to authorised RTU staff downloads, so the institution is identified by its name here rather than an imitation logo.

## Player career highlights (prototype)

The simple menu offers Career, Training, Original Maze and Settings. The 2026 calendar is fictional. At your club's fixture, choose **Play match** or simulate it. A schematic top-down match view shows both teams, passing sequences, possession changes and simulated goals as the match clock advances to 65′. It pauses for a playable shot, then resumes the overview to full time. Most chances are open play: receive the ball, reposition, then shoot from varying angles or pass to a teammate. A moving defender can block or intercept. A successful pass can create a teammate shot and an assist. The fifth personal fixture is a distinct penalty opportunity. This is not a full football simulation or full eleven-player match. On desktop, aim directly at the goal with the mouse (default), hold the left button for power and release to begin the run-up. The keyboard and touch controls remain available. Confirm the full-time result to update the standings, appearances, highlight goals and simple demo performance rating. Quit or reload without confirming to discard the attempt; other matches remain simulated. Training is a standalone five-shot challenge. Classic Maze and Away Days remain under Original Maze.

Mouse wheel over the pitch: scroll up for a Panenka chip and down for a normal shot. Press P or use the shot-type button as alternatives; the chip has a slower, higher arc.

WASD repositions the player within a bounded approach area before the shot. Use mouse or arrow keys to aim; Space or click to charge. The movement stops during charging and the run-up, leaving the ball fixed in this prototype.

The disabled Online menu entry is a placeholder for possible future work, not an available network mode.

Open play: E or the Shoot / Pass button selects the marked teammate. Hold and release to pass; a completed pass leads to a teammate shot, and a goal from that shot counts as an assist, not a personal goal. A moving defender can intercept passes or block shots. This is a short situational highlight, not continuous dribbling or a full eleven-a-side engine.
