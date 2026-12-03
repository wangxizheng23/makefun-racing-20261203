// Screenshot presets: ?shot=start / ?shot=play / ?shot=end (with ?seed=)
// puts the game into a fixed, readable state and draws one frame, so the
// screenshots are real renders of the game's own code, taken headless.
import { pointAt } from './track.js';

function placeOnTrack(track, car, index, lateral, speed) {
  const p = pointAt(track, index, lateral);
  car.x = p.x;
  car.y = p.y;
  car.angle = p.angle;
  car.sampleIndex = ((index % track.count) + track.count) % track.count;
  car.speed = speed;
  car.maxFrac = 0;
}

// Arrange the four cars on the starting grid, just behind the line.
export function applyStartShot(state) {
  const { track, cars } = state;
  const grid = [
    { index: -14, lateral: -42 },
    { index: -14, lateral: 42 },
    { index: -30, lateral: -42 },
    { index: -30, lateral: 42 },
  ];
  cars.forEach((car, i) => {
    placeOnTrack(track, car, track.count + grid[i].index, grid[i].lateral, 0);
    car.lap = 1;
  });
  state.mode = 'title';
  state.raceTime = 0;
  state.position = 4;
}

// Mid-race: lap 2 of 3, player chasing the leader, speed high, boost half full.
export function applyPlayShot(state) {
  const { track, cars } = state;
  const n = track.count;
  const spots = [
    { index: Math.floor(n * 0.47), lateral: -30, speed: 560, lap: 2 }, // player
    { index: Math.floor(n * 0.49), lateral: 35, speed: 585, lap: 2 }, // leader
    { index: Math.floor(n * 0.44), lateral: 40, speed: 540, lap: 2 },
    { index: Math.floor(n * 0.40), lateral: -38, speed: 520, lap: 2 },
  ];
  cars.forEach((car, i) => {
    placeOnTrack(track, car, spots[i].index, spots[i].lateral, spots[i].speed);
    car.lap = spots[i].lap;
    car.boost = i === 0 ? 62 : 40 + i * 12;
    car.boosting = i === 0;
    car.maxFrac = 0.5;
  });
  state.mode = 'racing';
  state.raceTime = 31.85;
  state.position = 2;
}

// Race over: player won, final time on screen.
export function applyEndShot(state) {
  const { track, cars } = state;
  const n = track.count;
  const spots = [
    { index: Math.floor(n * 0.06), lateral: -20, speed: 0, lap: 4 },
    { index: Math.floor(n * 0.99), lateral: 30, speed: 480, lap: 3 },
    { index: Math.floor(n * 0.96), lateral: -35, speed: 470, lap: 3 },
    { index: Math.floor(n * 0.93), lateral: 35, speed: 455, lap: 3 },
  ];
  cars.forEach((car, i) => {
    placeOnTrack(track, car, spots[i].index, spots[i].lateral, spots[i].speed);
    car.lap = spots[i].lap;
    car.finished = i === 0;
    car.maxFrac = 0;
  });
  state.mode = 'finished';
  state.raceTime = 57.64;
  state.finalTime = 57.64;
  state.position = 1;
}

export function applyShot(state, name) {
  if (name === 'start') applyStartShot(state);
  else if (name === 'play') applyPlayShot(state);
  else if (name === 'end') applyEndShot(state);
}
