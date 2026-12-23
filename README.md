# Race Bike Pro

A landscape motorcycle stunt racer for phones: 86 illustrated bikes that inherit abilities, 36 tracks in four worlds, and motion control. It installs as an app (PWA) and works offline after the first visit.

## Controls

| | Phone | Keyboard |
|---|---|---|
| Gas / brake | Right half and left half of the screen (buttons when motion is off) | Up / Down |
| Lean | Roll the phone like a steering wheel, or the lean buttons | Left / Right |
| Retry / pause | Buttons at the top right | R / Esc |

Motion needs HTTPS and motion access.

## Run it

There is no build step. Serve the folder and open it:

    python3 -m http.server 8000

## Publish it with GitHub Pages

Settings > Pages > Deploy from a branch > `main` > `/ (root)`.

## Files

- `index.html`: screens and styles
- `sim.js`: physics, abilities, bikes and tracks (no drawing in here)
- `art.js`: bike, rider and wheel artwork
- `game.js`: controls, scenery, sound and flow
- `sw.js`, `manifest.webmanifest`, `icons/`, `version.json`: install, offline and update support
- `fonts/`: Passion One and Barlow Condensed (SIL Open Font License)

For a new release, raise the version in `game.js`, `version.json` and `sw.js`.
