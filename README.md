[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/wangxizheng23/makefun-racing-20261203/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/wangxizheng23/makefun-racing-20261203/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Sunset Speedway

A tiny original top-down racing game, built for make.fun's
[Make the best racing game](https://make.fun/bounty/best-racing-game-20261202-2000)
bounty ($100 in USDC).

## The game

Four cars, one sunset track, three laps. You drive the yellow #1 car
against Mara, Juno and Pip. Brake early for the hairpin, boost on the
straights, and take the chequered flag first.

- **Track you can recognise at a glance** — the whole loop is on screen,
  with a chequered start line, a dashed centre line and a sunset infield.
- **Big readable HUD** — LAP 1/3, SPEED in km/h, race TIME, POSITION 1/4
  and a BOOST meter, all in large type at the top of the screen.
- **Complete race** — countdown start, 3 laps with a FINAL LAP callout,
  a finish screen with your final time and place, and restart.
- **Off-track slows you down** and kicks up dust; rivals follow the
  racing line at their own pace, so the field stays close.

## Controls

| Key | Action |
|---|---|
| ↑ / W, ↓ / S | Accelerate / brake and reverse |
| ← → / A D | Steer |
| Space | Boost (drains the meter, refills slowly) |
| Enter / click | Start |
| P | Pause |
| R | Restart |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files.

## License

MIT — see [LICENSE](LICENSE).
