import type { Rock, Thermal, Seaweed, Crystal } from './types';
import { rand, randInt } from './config';

export let rocks: Rock[] = [];
export let thermals: Thermal[] = [];
export let seaweeds: Seaweed[] = [];
export let crystals: Crystal[] = [];

export function generateEnvironment() {
  rocks = [];
  seaweeds = [];
  crystals = [];
  thermals = [{ x: 200, y: 370 }, { x: 480, y: 80 }];

  for (let i = 0, n = randInt(4, 6); i < n; i++) {
    const cx = rand(140, 620), cy = rand(60, 420);
    const parts: Rock['parts'] = [];
    for (let j = 0, m = randInt(2, 3); j < m; j++) {
      parts.push({ x: cx + rand(-20, 20), y: cy + rand(-15, 15), rx: rand(15, 30), ry: rand(10, 22) });
    }
    rocks.push({ cx, cy, parts, radius: 35 });
  }

  for (let i = 0, n = randInt(6, 8); i < n; i++) {
    seaweeds.push({ x: rand(500, 760), y: rand(280, 470), h: rand(30, 60), offset: rand(0, Math.PI * 2) });
  }

  for (let i = 0; i < 3; i++) {
    crystals.push({ x: rand(20, 150), y: rand(20, 190), h: rand(20, 40), w: rand(6, 12), angle: rand(-0.3, 0.3) });
  }
}

export function drawEnvironment(ctx: CanvasRenderingContext2D, time: number) {
  // Zone tints
  ctx.fillStyle = '#03080f';
  ctx.fillRect(0, 0, 170, 220);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#0a2010';
  ctx.fillRect(480, 260, 300, 220);
  ctx.globalAlpha = 1;

  // Crystals
  for (const cr of crystals) {
    ctx.save();
    ctx.translate(cr.x, cr.y);
    ctx.rotate(cr.angle);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#378ADD';
    ctx.beginPath();
    ctx.moveTo(0, -cr.h);
    ctx.lineTo(-cr.w / 2, 0);
    ctx.lineTo(cr.w / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // Rocks
  for (const rk of rocks) {
    for (const p of rk.parts) {
      ctx.fillStyle = '#0a1820';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(93,202,165,0.1)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }

  // Thermals
  for (const th of thermals) {
    for (let i = 0; i < 3; i++) {
      const ox = Math.sin(time * 2 + i * 1.5) * 6;
      const grad = ctx.createLinearGradient(th.x + ox, th.y, th.x + ox, th.y - 50);
      grad.addColorStop(0, 'rgba(239,159,39,0.3)');
      grad.addColorStop(1, 'rgba(239,159,39,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(th.x + ox + i * 5 - 5, th.y);
      ctx.quadraticCurveTo(th.x + ox + Math.sin(time * 3 + i) * 8 + i * 5 - 5, th.y - 25, th.x + ox + i * 5 - 5, th.y - 50);
      ctx.stroke();
    }
  }

  // Seaweed
  for (const sw of seaweeds) {
    const sway = Math.sin(time + sw.offset) * 3;
    ctx.strokeStyle = 'rgba(99,153,34,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sw.x, sw.y);
    ctx.quadraticCurveTo(sw.x + sway, sw.y - sw.h * 0.6, sw.x + sway * 1.5, sw.y - sw.h);
    ctx.stroke();
    ctx.fillStyle = 'rgba(99,153,34,0.4)';
    ctx.beginPath();
    ctx.ellipse(sw.x + sway * 1.5, sw.y - sw.h, 4, 7, sway * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
}
