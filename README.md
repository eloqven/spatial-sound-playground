# Spatial Sound Playground

A 3D spatial-audio toy in a single HTML page: up to 8 glowing orbiters circle your head with real HRTF binaural panning. Each orbiter plays its own repeating tone, and you can steer, flock, or scatter them while you walk around the scene.

**Headphones strongly recommended** 🎧

![Playground](docs/action.png)

## Quick start

Open `spatial-sound-playground.html` in a browser. That's it - no server, no build.

- Click **▶ Demo sound** to hear the two orbiters.
- Click **Orbit** / **Boids** / **Noise** to switch motion modes (they combine).
- Pick a sound per orbiter, set its **rate** (seconds between pulses) or **hz**, and its **volume**.
- Use **+** / **−** next to the % field to nudge every rate up or down by a percentage of itself.
- **+** on the tab strip adds orbiters, up to 8.

## Controls

| Area | Keys |
| --- | --- |
| Orbiter position | `A`/`D` X · `W`/`S` Y · `Q`/`E` Z |
| Select orbiter | `Tab` / `Shift+Tab` · `Shift+1..8` |
| Rotate POV | Arrow keys · `Shift` + drag |
| Move yourself | `I`/`K` forward/back · `J`/`L` strafe · `U`/`O` down/up · `R` reset |
| Camera | Wheel = sound distance · `Shift` + wheel = zoom |
| Fine tuning | `Shift`+`+`/`−` sets the increment · `G`+`=`/`−` ghost decay · `S`+`=`/`−` motion speed |

Dragging the canvas moves the selected orbiter in 3D; the wheel pulls it closer or farther.

## Presets and the map

Save the current setup as a preset, then click **Add to map** to drop it as a sphere further along the map. Walk into another sphere (`I`/`J`/`K`/`L`) and its preset takes over - different sounds, rates and modes per zone. Presets persist in localStorage.

## Songs

Song files are JSON:

```json
{
  "name": "Close To You (excerpt, approx)",
  "bpm": 66,
  "tracks": [
    { "role": "melody", "voice": "piano", "orb": 0,
      "notes": [["E4", 0, 1], ["G4", 1, 1]] }
  ]
}
```

Load one in the page via **Song JSON**, then **▶ Song**. Each track is assigned to an orb, each note is `[note name, beat, beats]`.

The `songs/` folder has a working example, and the CLI validates/summarizes a song:

```bash
node cli.js songs/close-to-you.json
node cli.js --voices
```

## Engine

`engine.js` is the shared library (browser: `window.SoundEngine`, Node: `require('./engine.js')`):

- instrument voices: piano, epiano, organ, harp, marimba, glass, bass, chip, pad, strings
- note parsing (`C4`, `F#3`, `Bb2`), `midiToFreq`, `flattenSong`

## Screenshot

![Playground](docs/hero.png)
