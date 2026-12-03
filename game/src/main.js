// Sunset Speedway — entry point. Owns the game state machine (title,
// countdown, racing, paused, finished), the frame loop, particles and the
// screenshot presets (?shot=start|play|end).
import { makeRng } from './rng.js';
import { buildTrack } from './track.js';
import { makeCar, updateCar, separateCars, totalProgress, TOTAL_LAPS } from './car.js';
import { makeInput } from './input.js';
import { drawGame, formatTime } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7');
const rng = makeRng(seed);

const track = buildTrack();
const input = makeInput();

const RIVALS = [
  { name: 'Mara', color: '#ff5252', accent: '#ffd23e', number: '2', baseSpeed: 585, lateral: 38, wobble: 0.4 },
  { name: 'Juno', color: '#7ee0ff', accent: '#ffffff', number: '3', baseSpeed: 560, lateral: -38, wobble: 2.1 },
  { name: 'Pip', color: '#9dff8a', accent: '#1c2b1a', number: '4', baseSpeed: 535, lateral: 30, wobble: 4.2 },
];

function freshCars() {
  const cars = [
    makeCar(track, { name: 'You', color: '#ffb020', accent: '#7a2d12', number: '1', isPlayer: true, startIndex: track.count - 14, lateral: -42 }),
  ];
  RIVALS.forEach((r, i) => {
    cars.push(makeCar(track, {
      name: r.name, color: r.color, accent: r.accent, number: r.number,
      startIndex: track.count - 14 - (i + 1) * 16, lateral: r.lateral,
      baseSpeed: r.baseSpeed, wobble: r.wobble,
    }));
  });
  return cars;
}

const state = {
  track,
  cars: freshCars(),
  particles: [],
  mode: 'title',
  raceTime: 0,
  countdown: 0,
  position: 4,
  finalTime: 0,
  lastLapShown: 1,
  message: '',
  messageTimer: 0,
};

function resetRace() {
  state.cars = freshCars();
  state.particles = [];
  state.raceTime = 0;
  state.position = 4;
  state.finalTime = 0;
  state.message = '';
  state.mode = 'countdown';
  state.countdown = 2.1;
}

function rankPosition() {
  const player = state.cars[0];
  const mine = totalProgress(player, track);
  let pos = 1;
  for (let i = 1; i < state.cars.length; i++) {
    if (totalProgress(state.cars[i], track) > mine) pos++;
  }
  return pos;
}

function spawnParticles(dt) {
  const player = state.cars[0];
  if (state.mode !== 'racing') return;
  if (player.dust && Math.random() < 0.6) {
    const back = { x: player.x - Math.cos(player.angle) * 22, y: player.y - Math.sin(player.angle) * 22 };
    state.particles.push({
      sx: 0, sy: 0, wx: back.x, wy: back.y,
      vx: (rng() - 0.5) * 30, vy: (rng() - 0.5) * 30,
      life: 0.7, maxLife: 0.7, size: 5 + rng() * 6, color: '#c9b18a',
    });
  }
}

function updateParticles(dt) {
  // Particles live in world space; convert to screen space at draw time.
  for (const p of state.particles) {
    p.life -= dt;
    p.wx += p.vx * dt;
    p.wy += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

// The renderer draws particles in screen space; project world coords here.
function projectParticles() {
  const scale = Math.min(1280 / 2400, 720 / 1400) * 0.98;
  const offX = (1280 - 2400 * scale) / 2;
  const offY = (720 - 1400 * scale) / 2;
  for (const p of state.particles) {
    p.sx = offX + p.wx * scale;
    p.sy = offY + p.wy * scale;
  }
}

function update(dt) {
  const oneShot = input.consume();
  if (oneShot.restart) {
    resetRace();
    return;
  }
  if (state.mode === 'title') {
    if (oneShot.enter || oneShot.click) resetRace();
    return;
  }
  if (state.mode === 'countdown') {
    state.countdown -= dt;
    if (state.countdown <= 0) state.mode = 'racing';
    return;
  }
  if (state.mode === 'racing') {
    if (oneShot.pause) {
      state.mode = 'paused';
      return;
    }
    state.raceTime += dt;
    const player = state.cars[0];
    for (const car of state.cars) updateCar(car, track, dt, input, state.raceTime);
    for (let i = 0; i < state.cars.length; i++) {
      for (let j = i + 1; j < state.cars.length; j++) separateCars(state.cars[i], state.cars[j]);
    }
    state.position = rankPosition();
    spawnParticles(dt);
    updateParticles(dt);
    // Lap callouts.
    const lap = Math.min(player.lap, TOTAL_LAPS);
    if (player.lap > state.lastLapShown) {
      state.lastLapShown = player.lap;
      if (player.lap <= TOTAL_LAPS) {
        state.message = player.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${player.lap}`;
        state.messageTimer = 1.6;
      }
    }
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }
    if (player.lap > TOTAL_LAPS && !player.finished) {
      player.finished = true;
      player.finishTime = state.raceTime;
      state.finalTime = state.raceTime;
      state.position = rankPosition();
      state.mode = 'finished';
    }
    return;
  }
  if (state.mode === 'paused') {
    if (oneShot.pause || oneShot.enter) state.mode = 'racing';
    return;
  }
  if (state.mode === 'finished') {
    updateParticles(dt);
    return;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  update(dt);
  projectParticles();
  drawGame(ctx, state);
  const player = state.cars[0];
  statusEl.textContent = `Lap ${Math.min(player.lap, TOTAL_LAPS)} of ${TOTAL_LAPS}, ` +
    `speed ${Math.round(Math.abs(player.speed) * 0.32)} kilometres per hour, ` +
    `position ${state.position} of 4, time ${formatTime(state.raceTime)}.`;
  requestAnimationFrame(frame);
}

// Screenshot mode: one deterministic frame, no loop, so a headless capture
// always sees the finished state.
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  projectParticles();
  drawGame(ctx, state);
} else {
  requestAnimationFrame(frame);
}
