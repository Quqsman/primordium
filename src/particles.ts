import type { Particle, BioLight } from './types';
import { rand, W, H } from './config';

export const particles: Particle[] = [];

export function emitParticles(
  x: number, y: number, count: number, color: string,
  spd: number, life: number, dirBias?: { x: number; y: number },
) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = rand(0.5, 1) * spd;
    particles.push({
      x, y,
      vx: Math.cos(a) * s + (dirBias?.x ?? 0),
      vy: Math.sin(a) * s + (dirBias?.y ?? 0),
      r: rand(1.5, 3.5), color, alpha: 1, life, maxLife: life,
    });
  }
}

export function updateParticles(dt: number) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt * 60;
    p.y += p.vy * dt * 60;
    p.life -= dt;
    p.alpha = Math.max(0, p.life / p.maxLife);
    p.r *= 0.995;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D) {
  for (const p of particles) {
    ctx.globalAlpha = p.alpha * 0.8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// --- Bioluminescence ---
export const bioLights: BioLight[] = [];
const BIO_COLORS = ['#5DCAA5', '#9FE1CB', '#378ADD'];
for (let i = 0; i < 35; i++) {
  bioLights.push({
    x: rand(10, W - 10), y: rand(10, H - 10),
    r: rand(1, 2.5), color: BIO_COLORS[i % 3],
    phase: rand(0, Math.PI * 2),
  });
}

export function drawBioLights(ctx: CanvasRenderingContext2D, time: number) {
  for (const b of bioLights) {
    const a = 0.1 + Math.sin(time * 1.5 + b.phase) * 0.3;
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
