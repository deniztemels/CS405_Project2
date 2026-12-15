# CS405 Project 2 - Space Racer

Repository: [https://github.com/deniztemels/CS405_Project2](https://github.com/deniztemels/CS405_Project2)

Built with Three.js 0.187.0 (`WebGPURenderer` + TSL).

## Running locally

```bash
npm install
npm run dev
```

Then open `http://localhost:5173` in Chrome (WebGPU enabled). If textures are missing, run `npm run textures` to fetch them into `public/textures/`.

## Controls

- `Enter`: start game
- `Arrow keys`: steer ship
- `W` / `S`: increase / decrease speed
- `Space`: fire lasers
- `C`: switch between chase and cockpit camera
- `P`: pause / resume
- `G`: enter/exit god mode (drag mouse to look, `WASD` to move, `Q`/`E` down/up, `Shift` to fly faster)
- `R`: restart

## Implemented Techniques

| ID | Technique | Code | In the game |
|---|---|---|---|
| T1 | sRGB color textures, linear data maps | `src/game.js` (`loadTextures`) | Ship hull, asteroids |
| T2 | Spherical UVs in TSL with `fwidth` seam fix | `src/world.js` (`sphUV`) | Planet |
| T3 | Sky sphere following the camera | `src/world.js` (`createSky`) | Starfield background |
| T4 | Normal maps | `src/ship.js`, `src/asteroids.js` | Hull plates, rock surfaces |
| T5 | Mipmaps, trilinear and anisotropic filtering | `src/game.js` (`loadTextures`) | Distant asteroids and planet |
| T6 | Roughness / metalness maps | `src/ship.js`, `src/asteroids.js` | Shiny and matte plates on the hull |
| S1 | Ship scene graph `root -> hull -> wing -> engine -> flame`, animated flames and banking | `src/ship.js` (`Ship`, `animate`) | The ship while steering |
| S2 | Intro fly-in, predictive chase camera, chase/cockpit transition with cubic Bezier curves | `src/bezier.js`, `src/camera.js` (`CameraRig`) | Intro after Enter, chase view, `C` key |
| S3 | Directional sun light, PBR materials, TSL day/night terminator | `src/game.js` (`init`), `src/world.js` (`createPlanet`) | Day and night side of the planet |
| S4 | God mode with free camera and Bezier/slerp return | `src/camera.js` (`GodCamera`) | `G` key |
| 3.3 | Instanced asteroids with per-instance color | `src/asteroids.js` | Asteroid field |
| 3.3 | Post-processing: bloom and hit flash | `src/postfx.js` | Glow on lasers, flames and sun; red flash on a hit |
| 3.3 | Environment mapping | `src/ship.js` (`envMap`) | Cockpit glass and hull reflect the sky |

## Texture Credits

- `planet_earth_daymap.jpg` – Solar System Scope ([https://www.solarsystemscope.com/textures/](https://www.solarsystemscope.com/textures/)), CC BY 4.0
- `sky_stars_milky_way.jpg` – Solar System Scope ([https://www.solarsystemscope.com/textures/](https://www.solarsystemscope.com/textures/)), CC BY 4.0
- `metal_*.jpg` – ambientCG Metal Plates 006 ([https://ambientcg.com/view?id=MetalPlates006](https://ambientcg.com/view?id=MetalPlates006)), CC0
- `rock_*.jpg` – ambientCG Rock 030 ([https://ambientcg.com/view?id=Rock030](https://ambientcg.com/view?id=Rock030)), CC0

## Reused Code

None.

## AI Usage

AI tools were used during development when I ran into debugging or implementation issues (such as WebGPU/TSL shader syntax, texture seam artifacts, and tuning the camera transitions).
