import { W, H, rand } from './config';
import { game } from './game';
import { drawCreature, drawEnemy, drawFood } from './entities';
import { drawEnvironment } from './world';
import { drawParticles, drawBioLights } from './particles';
import { drawEvolutionScreen, drawGameOver, updateHUD } from './ui';
import type { Creature, Enemy, Food, Shore } from './types';

// --- Minimap ---
function drawMinimap(ctx: CanvasRenderingContext2D, creatures: Creature[], enemies: Enemy[], foods: Food[]) {
  const mx = W - 90, my = 8, mw = 80, mh = 56;
  ctx.fillStyle = '#040c16';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(29,158,117,0.3)'; ctx.lineWidth = 0.5;
  ctx.strokeRect(mx, my, mw, mh);

  ctx.globalAlpha = 0.5;
  for (const f of foods) {
    ctx.fillStyle = '#EF9F27';
    ctx.fillRect(mx + f.x / W * mw, my + f.y / H * mh, 1.5, 1.5);
  }
  ctx.globalAlpha = 1;
  for (const c of creatures) {
    ctx.fillStyle = '#5DCAA5';
    ctx.fillRect(mx + c.x / W * mw, my + c.y / H * mh, 2, 2);
  }
  for (const e of enemies) {
    ctx.fillStyle = e.type === 'boss' ? '#BA7517' : '#F09595';
    const s = e.type === 'boss' ? 3 : 2;
    ctx.fillRect(mx + e.x / W * mw, my + e.y / H * mh, s, s);
  }
}

// --- Shore ---
function drawShore(ctx: CanvasRenderingContext2D, shore: Shore | null, time: number) {
  if (!shore) return;
  const s = shore;
  const grad = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y);
  grad.addColorStop(0, 'rgba(99,153,34,0.05)');
  grad.addColorStop(1, 'rgba(99,153,34,0.25)');
  ctx.fillStyle = grad;
  ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.strokeStyle = 'rgba(99,153,34,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y + s.h); ctx.stroke();
  ctx.globalAlpha = 0.3 + Math.sin(time * 2) * 0.15;
  ctx.fillStyle = '#639922';
  ctx.font = '10px "Courier New",monospace'; ctx.textAlign = 'right';
  ctx.fillText('БЕРЕГ →', s.x - 5, s.y + s.h / 2);
  ctx.globalAlpha = 1;
}

// --- Menu background creatures ---
const menuCreatures: Creature[] = [];
for (let i = 0; i < 4; i++) {
  menuCreatures.push({
    id: 900 + i, x: rand(100, 680), y: rand(80, 400),
    vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3), r: rand(10, 18),
    speed: 1, senseRadius: 60,
    flagellaAngle: rand(0, 6), state: 'idle',
    hp: 100, maxHp: 100, energy: 100, age: 0,
    traits: { speed: 3, size: 1, sense: 1, armor: 0, regen: 0, split: 0, toxin: 0 },
  });
}

function drawMenuScreen(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = '#060d1a'; ctx.fillRect(0, 0, W, H);
  drawBioLights(ctx, time);

  for (const mc of menuCreatures) {
    mc.x += mc.vx * 0.5; mc.y += mc.vy * 0.5;
    mc.flagellaAngle += 0.02;
    if (mc.x < 20 || mc.x > W - 20) mc.vx *= -1;
    if (mc.y < 20 || mc.y > H - 20) mc.vy *= -1;
    ctx.globalAlpha = 0.4;
    drawCreature(ctx, mc, time, 1);
    ctx.globalAlpha = 1;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1D9E75'; ctx.font = '48px Georgia,serif';
  ctx.fillText('PRIMORDIUM', W / 2, H / 2 - 60);
  ctx.fillStyle = 'rgba(93,202,165,0.7)'; ctx.font = '13px "Courier New",monospace';
  ctx.fillText('ЭВОЛЮЦИЯ С НУЛЯ', W / 2, H / 2 - 30);
}

// --- World scene (shared between PLAYING / EVOLUTION) ---
function drawWorldScene(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = '#060d1a'; ctx.fillRect(0, 0, W, H);
  drawEnvironment(ctx, time);
  drawBioLights(ctx, time);
  drawShore(ctx, game.shore, time);
  for (const f of game.foods) drawFood(ctx, f, time);
  for (const c of game.creatures) drawCreature(ctx, c, time, game.generation);
  for (const e of game.enemies) drawEnemy(ctx, e, time);
  drawParticles(ctx);
  drawMinimap(ctx, game.creatures, game.enemies, game.foods);
}

// ======================
// MAIN RENDER FUNCTION
// ======================
export function renderFrame(ctx: CanvasRenderingContext2D, time: number) {
  if (game.state === 'MENU') {
    drawMenuScreen(ctx, time);
    return;
  }

  if (game.state === 'PLAYING') {
    drawWorldScene(ctx, time);
    if (game.paused) {
      ctx.fillStyle = 'rgba(6,13,26,0.6)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#5DCAA5'; ctx.font = '20px "Courier New",monospace'; ctx.textAlign = 'center';
      ctx.fillText('ПАУЗА', W / 2, H / 2);
      ctx.font = '12px "Courier New",monospace'; ctx.fillStyle = 'rgba(159,225,203,0.5)';
      ctx.fillText('Пробел — продолжить', W / 2, H / 2 + 25);
    }
    updateHUD();
    return;
  }

  if (game.state === 'EVOLUTION') {
    drawWorldScene(ctx, time);
    drawEvolutionScreen(ctx, time);
    updateHUD();
    return;
  }

  if (game.state === 'GAME_OVER' || game.state === 'WIN') {
    ctx.fillStyle = '#060d1a'; ctx.fillRect(0, 0, W, H);
    drawBioLights(ctx, time);
    drawParticles(ctx);
    drawGameOver(ctx, time);
    return;
  }
}
