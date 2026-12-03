// All drawing: the sunset infield, the track ribbon, the cars, the particles
// and the big HUD (lap, speed, time, position). One fixed camera shows the
// whole track, so every screenshot reads as a racing game at a glance.
import { TOTAL_LAPS, CAR_LENGTH, CAR_WIDTH } from './car.js';
import { WORLD_W, WORLD_H, TRACK_HALF_WIDTH, pointAt } from './track.js';

const VIEW_W = 1280;
const VIEW_H = 720;
const SCALE = Math.min(VIEW_W / WORLD_W, VIEW_H / WORLD_H) * 0.98;
const OFF_X = (VIEW_W - WORLD_W * SCALE) / 2;
const OFF_Y = (VIEW_H - WORLD_H * SCALE) / 2;

function toScreen(x, y) {
  return { x: OFF_X + x * SCALE, y: OFF_Y + y * SCALE };
}

function tracePath(ctx, track) {
  const pts = track.points;
  ctx.beginPath();
  const s0 = toScreen(pts[0].x, pts[0].y);
  ctx.moveTo(s0.x, s0.y);
  for (let i = 1; i < pts.length; i++) {
    const s = toScreen(pts[i].x, pts[i].y);
    ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function drawGame(ctx, state) {
  const { track, cars, particles, mode, raceTime, countdown, message } = state;
  drawGround(ctx);
  drawTrack(ctx, track);
  drawParticles(ctx, particles);
  for (const car of cars) drawCar(ctx, car);
  drawHud(ctx, state);
  if (mode === 'title') drawTitle(ctx, state);
  else if (mode === 'countdown') drawCountdown(ctx, countdown);
  else if (mode === 'paused') drawPaused(ctx);
  else if (mode === 'finished') drawFinished(ctx, state);
  if (message) drawMessage(ctx, message);
}

function drawGround(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#2b1a4d');
  g.addColorStop(0.55, '#3d1e4f');
  g.addColorStop(1, '#57203a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Infield speckles: a warm sunset glow around the track.
  ctx.fillStyle = 'rgba(255, 170, 80, 0.05)';
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, VIEW_H / 2, 430, 210, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTrack(ctx, track) {
  const w = TRACK_HALF_WIDTH * 2 * SCALE;
  // Grass edge, then asphalt, then a lighter inner ribbon.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  tracePath(ctx, track);
  ctx.strokeStyle = '#1f7a3d';
  ctx.lineWidth = w + 14;
  ctx.stroke();
  tracePath(ctx, track);
  ctx.strokeStyle = '#333945';
  ctx.lineWidth = w;
  ctx.stroke();
  tracePath(ctx, track);
  ctx.strokeStyle = '#3d4452';
  ctx.lineWidth = w - 10;
  ctx.stroke();
  // Dashed centre line.
  tracePath(ctx, track);
  ctx.strokeStyle = 'rgba(255, 214, 90, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Edge lines.
  tracePath(ctx, track);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawStartLine(ctx, track);
}

function drawStartLine(ctx, track) {
  const p = pointAt(track, 0, 0);
  const s = toScreen(p.x, p.y);
  const across = p.angle + Math.PI / 2;
  const half = TRACK_HALF_WIDTH * SCALE;
  const rows = 2;
  const cols = 8;
  const cellW = (half * 2) / cols;
  const cellH = 12;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(across);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f5f5' : '#161616';
      ctx.fillRect(-half + c * cellW, -cellH + r * cellH, cellW, cellH);
    }
  }
  ctx.restore();
  // "START" label above the line.
  ctx.save();
  ctx.translate(s.x, s.y - half - 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START', 0, 0);
  ctx.restore();
}

function drawCar(ctx, car) {
  const s = toScreen(car.x, car.y);
  const len = CAR_LENGTH * SCALE;
  const wid = CAR_WIDTH * SCALE;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(car.angle);
  // Boost flame.
  if (car.boosting) {
    ctx.fillStyle = '#ff9a1f';
    ctx.beginPath();
    ctx.moveTo(-len / 2, -wid * 0.32);
    ctx.lineTo(-len / 2 - 16 - Math.random() * 8, 0);
    ctx.lineTo(-len / 2, wid * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(-len / 2, -wid * 0.18);
    ctx.lineTo(-len / 2 - 10, 0);
    ctx.lineTo(-len / 2, wid * 0.18);
    ctx.closePath();
    ctx.fill();
  }
  // Body shadow, body, nose stripe, windshield, number.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  roundRect(ctx, -len / 2 + 2, -wid / 2 + 3, len, wid, 6);
  ctx.fill();
  ctx.fillStyle = car.color;
  roundRect(ctx, -len / 2, -wid / 2, len, wid, 6);
  ctx.fill();
  ctx.fillStyle = car.accent;
  ctx.fillRect(len * 0.18, -wid / 2 + 2, len * 0.16, wid - 4);
  ctx.fillStyle = '#101418';
  roundRect(ctx, len * 0.02, -wid / 2 + 3, len * 0.2, wid - 6, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(wid * 0.62)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(car.number, -len * 0.28, 1);
  ctx.restore();
  // Name tag for rivals, only when zoomed enough to read.
  if (!car.isPlayer) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '700 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(car.name, s.x, s.y - wid / 2 - 8);
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.55;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function hudBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 10, 26, 0.72)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawHud(ctx, state) {
  const player = state.cars.find((c) => c.isPlayer);
  const speedKmh = Math.round(Math.abs(player.speed) * 0.32);
  const pos = state.position;
  ctx.textBaseline = 'alphabetic';
  // Lap box.
  hudBox(ctx, 16, 14, 210, 74);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP', 32, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px Arial, sans-serif';
  ctx.fillText(`${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 32, 76);
  // Speed box.
  hudBox(ctx, 240, 14, 250, 74);
  ctx.fillStyle = '#7ee0ff';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('SPEED', 256, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px Arial, sans-serif';
  ctx.fillText(`${speedKmh}`, 256, 76);
  ctx.font = '700 16px Arial, sans-serif';
  ctx.fillStyle = '#bcd6ff';
  ctx.fillText('km/h', 386, 76);
  // Time box.
  hudBox(ctx, 504, 14, 250, 74);
  ctx.fillStyle = '#9dff8a';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('TIME', 520, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px Arial, sans-serif';
  ctx.fillText(formatTime(state.raceTime), 520, 76);
  // Position box.
  hudBox(ctx, 768, 14, 150, 74);
  ctx.fillStyle = '#ff9ad5';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('POSITION', 784, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px Arial, sans-serif';
  ctx.fillText(`${pos}/4`, 784, 76);
  // Boost bar.
  hudBox(ctx, 932, 14, 332, 74);
  ctx.fillStyle = '#ffa94d';
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillText('BOOST  [SPACE]', 948, 38);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  roundRect(ctx, 948, 50, 300, 20, 6);
  ctx.fill();
  ctx.fillStyle = player.boost > 25 ? '#ff9a1f' : '#ff5252';
  const bw = 300 * (player.boost / 100);
  if (bw > 0) {
    roundRect(ctx, 948, 50, bw, 20, 6);
    ctx.fill();
  }
  // Bottom hint.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '600 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Arrows / WASD drive   •   SPACE boost   •   P pause   •   R restart', VIEW_W / 2, VIEW_H - 14);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(12, 6, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 84px Arial, sans-serif';
  ctx.fillText('SUNSET SPEEDWAY', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 30px Arial, sans-serif';
  ctx.fillText('3 laps  •  4 racers  •  one sunset track', VIEW_W / 2, 305);
  ctx.fillStyle = '#7ee0ff';
  ctx.font = '700 34px Arial, sans-serif';
  ctx.fillText('Press ENTER or click to start', VIEW_W / 2, 380);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '600 20px Arial, sans-serif';
  ctx.fillText('Steer with arrows or WASD — brake early for the hairpin, boost on the straights.', VIEW_W / 2, 430);
  ctx.textAlign = 'left';
}

function drawCountdown(ctx, countdown) {
  const label = countdown > 0.5 ? String(Math.ceil(countdown)) : 'GO!';
  ctx.textAlign = 'center';
  ctx.fillStyle = countdown > 0.5 ? '#ffd23e' : '#9dff8a';
  ctx.font = '700 120px Arial, sans-serif';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 10;
  ctx.strokeText(label, VIEW_W / 2, VIEW_H / 2 + 40);
  ctx.fillText(label, VIEW_W / 2, VIEW_H / 2 + 40);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(12, 6, 30, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 64px Arial, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '600 24px Arial, sans-serif';
  ctx.fillText('Press P to keep racing', VIEW_W / 2, VIEW_H / 2 + 50);
  ctx.textAlign = 'left';
}

function drawFinished(ctx, state) {
  ctx.fillStyle = 'rgba(12, 6, 30, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 76px Arial, sans-serif';
  ctx.fillText('FINISH!', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px Arial, sans-serif';
  ctx.fillText(state.position === 1 ? '1st PLACE — YOU WIN!' : `You finished ${state.position}${ordinalSuffix(state.position)} of 4`, VIEW_W / 2, 320);
  ctx.font = '600 32px Arial, sans-serif';
  ctx.fillText(`Final time  ${formatTime(state.finalTime)}`, VIEW_W / 2, 380);
  ctx.fillStyle = '#7ee0ff';
  ctx.font = '700 28px Arial, sans-serif';
  ctx.fillText('Press R to race again', VIEW_W / 2, 440);
  ctx.textAlign = 'left';
}

function ordinalSuffix(n) {
  if (n === 1) return 'st';
  if (n === 2) return 'nd';
  if (n === 3) return 'rd';
  return 'th';
}

function drawMessage(ctx, message) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px Arial, sans-serif';
  ctx.fillText(message, VIEW_W / 2, 130);
  ctx.textAlign = 'left';
}
