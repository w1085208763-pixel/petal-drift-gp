# Petal Drift GP — Kart Racing

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/w1085208763-pixel/petal-drift-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/w1085208763-pixel/petal-drift-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A complete kart racer that runs entirely offline in a desktop browser.
Pseudo-3D circuits rendered on a 2D canvas — hills, banked-feeling
bends, grandstands, hot-air balloons — with eight racers, drifting,
items and a three-lap grand prix. Plain HTML, CSS and JavaScript:
no libraries, no web fonts, no images, no network requests, no build step.

## The circuits

- **🌴 Coral Coast Circuit** — daytime palms, sandy shoulders and a
  lighthouse hairpin under a bright sky.
- **🌇 Ember Canyon GP** — golden-hour switchbacks, cacti and balloons
  under a violet dusk.

## The race

You start eighth on the grid. Seven AI rivals (Biscuit, Miso, Pepper,
Waffle, Sprout, Bubble and Comet) race with their own pace, cornering
bravery, lane choices and item use, rubber-banded so the pack stays
honest. Position, lap and clock update live; the minimap tracks every
kart; the results table settles it at the flag.

- **Drifting** — hold `Shift` while steering at speed: sparks turn blue,
  then orange, and releasing fires a boost sized by your charge.
- **Items** — rainbow crates deal a Turbo Chili, Banana Peel, Homing
  Acorn, Bubble Shield or Comet Star, weighted by position so trailing
  racers draw comebacks and leaders draw defence. AI racers use theirs too.
- **Boost pads** glow on corner exits; grass and canyon dirt scrub speed;
  a banana or an acorn spins you exactly once.

## Controls

| Keys | Action |
| --- | --- |
| `↑` / `W` | accelerate |
| `←` `→` or `A` `D` | steer |
| `↓` / `S` | brake |
| `Shift` / `C` | hold + steer to drift, release for boost |
| `Space` / `E` | use item |
| Mouse hold + drag | steer |
| `P` / `Esc` | pause |
| `R` | restart |
| `M` | mute |

Touch pedals appear on phones and tablets. Sound — engine, drift
screech, item jingles, countdown and fanfare — is synthesised with
WebAudio; there are no audio files.

## Layout

`game/` is the playable static site (`index.html` plus one classic
script per job under `game/src/`: config, track, sprites, audio, input,
race, render, hud, main). `main.ts` hands the entry in: it copies
`game/` and `screenshots/` to the output directory and writes
`dossier.json` with the kit's `buildDossier`, deterministically.

Built for the [make.fun kart racer bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
MIT licensed — see `LICENSE`.
