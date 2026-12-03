// Cars: the player's car with arcade physics, and rival cars that follow the
// racing line with their own pace. All four cars share the same shape.
import { clamp, wrapAngle } from './rng.js';
import { nearestSample, pointAt, TRACK_HALF_WIDTH } from './track.js';

export const TOTAL_LAPS = 3;
export const CAR_LENGTH = 44;
export const CAR_WIDTH = 22;

const PLAYER_MAX_SPEED = 640;
const PLAYER_ACCEL = 480;
const PLAYER_BRAKE = 700;
const PLAYER_REVERSE_MAX = 170;
const OFFTRACK_MAX_SPEED = 235;

// Make one car. `isPlayer` picks the control scheme; rivals get a racing line.
export function makeCar(track, opts) {
  const start = pointAt(track, opts.startIndex, opts.lateral);
  return {
    name: opts.name,
    color: opts.color,
    accent: opts.accent,
    number: opts.number || '1',
    isPlayer: !!opts.isPlayer,
    x: start.x,
    y: start.y,
    angle: start.angle,
    speed: 0,
    lap: 1,
    sampleIndex: opts.startIndex,
    maxFrac: 0,
    finished: false,
    finishTime: 0,
    boost: 100,
    boosting: false,
    offTrack: false,
    baseSpeed: opts.baseSpeed || 520,
    lateral: opts.lateral || 0,
    wobble: opts.wobble || 0,
    dust: 0,
  };
}

// Total race progress in "track lengths", used to rank the four cars.
export function totalProgress(car, track) {
  return (car.lap - 1) * track.count + car.sampleIndex;
}

// Update one car for a frame. `input` only matters for the player.
export function updateCar(car, track, dt, input, raceTime) {
  if (car.isPlayer) {
    updatePlayer(car, track, dt, input);
  } else {
    updateRival(car, track, dt, raceTime);
  }
  // Keep cars inside the world.
  car.x = clamp(car.x, 40, 2360);
  car.y = clamp(car.y, 40, 1360);
  // Lap bookkeeping: where am I on the loop, and did I cross the line?
  const near = nearestSample(track, car.x, car.y);
  const prev = car.sampleIndex;
  car.sampleIndex = near.index;
  car.offTrack = near.dist > TRACK_HALF_WIDTH;
  const frac = near.index / track.count;
  if (frac > car.maxFrac && frac < 0.98) car.maxFrac = frac;
  // Crossing the start line forward (index wraps high -> low) after covering
  // most of the loop counts as a lap.
  if (prev > track.count * 0.85 && near.index < track.count * 0.15 && car.maxFrac > 0.9) {
    car.lap += 1;
    car.maxFrac = 0;
  }
}

function updatePlayer(car, track, dt, input) {
  const boosting = input.boost && car.boost > 1 && car.speed > 60;
  car.boosting = boosting;
  let maxSpeed = PLAYER_MAX_SPEED;
  let accel = PLAYER_ACCEL;
  if (car.offTrack) {
    maxSpeed = OFFTRACK_MAX_SPEED;
    accel = PLAYER_ACCEL * 0.55;
  }
  if (boosting) {
    maxSpeed += 250;
    accel += 320;
    car.boost = Math.max(0, car.boost - 42 * dt);
  } else {
    car.boost = Math.min(100, car.boost + 9 * dt);
  }
  if (input.up) {
    car.speed += accel * dt;
  } else if (input.down) {
    if (car.speed > 30) car.speed -= PLAYER_BRAKE * dt;
    else car.speed -= PLAYER_ACCEL * 0.45 * dt;
  } else {
    // Coast: gentle drag, plus rolling resistance.
    car.speed -= car.speed * 0.55 * dt;
    if (Math.abs(car.speed) < 4) car.speed = 0;
  }
  car.speed = clamp(car.speed, -PLAYER_REVERSE_MAX, maxSpeed);
  // Steering bites harder the faster you go, but never at a standstill.
  const steerAuthority = clamp(Math.abs(car.speed) / 320, 0, 1);
  const direction = car.speed >= 0 ? 1 : -1;
  car.angle += input.steer * 2.7 * steerAuthority * direction * dt;
  car.angle = wrapAngle(car.angle);
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
  car.dust = car.offTrack && Math.abs(car.speed) > 120 ? 1 : 0;
}

// A rival steers toward a lookahead point on the racing line and eases off in
// tight corners, so each rival has its own pace and mistakes.
function updateRival(car, track, dt, raceTime) {
  const look = pointAt(track, car.sampleIndex + 26, car.lateral + Math.sin(raceTime * 0.7 + car.wobble) * 14);
  const want = Math.atan2(look.y - car.y, look.x - car.x);
  const diff = wrapAngle(want - car.angle);
  car.angle += clamp(diff * 2.4, -2.4, 2.4) * dt;
  // Corner speed: how much the track bends ahead.
  const ahead = track.points[(car.sampleIndex + 60) % track.count];
  const now = track.points[car.sampleIndex];
  const bend = Math.abs(wrapAngle(ahead.angle - now.angle));
  let target = car.baseSpeed * (1 - clamp(bend * 1.4, 0, 0.38));
  if (car.offTrack) target = Math.min(target, 240);
  car.speed += clamp(target - car.speed, -620 * dt, 430 * dt);
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
}

// Push two overlapping cars apart so they cannot drive through each other.
export function separateCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 36;
  if (d > 0.01 && d < min) {
    const push = (min - d) / 2;
    const nx = dx / d;
    const ny = dy / d;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
    const avg = (a.speed + b.speed) / 2;
    a.speed = avg * 0.96;
    b.speed = avg * 0.96;
  }
}
