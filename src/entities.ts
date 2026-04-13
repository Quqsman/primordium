import type { Creature, Enemy, Food, Traits, Rock, Difficulty } from './types';
import { rand, randInt, dist, nextId, W, H } from './config';

// ==========================================================
// CREATURE
// ==========================================================

export function createCreature(x: number, y: number, traits: Traits): Creature {
  const r = 8 + traits.size * 3;
  return {
    id: nextId(), x, y,
    vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3),
    r,
    speed: 0.8 + traits.speed * 0.25,
    senseRadius: 40 + traits.sense * 20,
    hp: 30 + traits.armor * 10,
    maxHp: 30 + traits.armor * 10,
    energy: 100, age: 0,
    state: 'idle',
    flagellaAngle: rand(0, Math.PI * 2),
    traits: { ...traits },
  };
}

/**
 * Per-frame AI decision tree. Key: velocity is SET (not tiny increment).
 * This matches the spec where flee/chase give clear directional motion.
 */
export function updateCreatureAI(
  c: Creature, enemies: Enemy[], foods: Food[], rocks: Rock[], dt: number,
) {
  c.age += dt;
  c.flagellaAngle += dt * 3;

  // Regen
  if (c.traits.regen > 0) {
    c.hp = Math.min(c.maxHp, c.hp + c.traits.regen * 0.8 * dt);
  }

  // Energy drain from movement
  const vel = Math.abs(c.vx) + Math.abs(c.vy);
  c.energy -= vel * c.speed * 0.8 * dt;
  if (c.energy <= 0) {
    c.energy = 0;
    c.hp -= 5 * dt; // starvation damage
  }
  if (c.hp <= 0) { c.state = 'dead'; return; }

  // --- Decision tree (check top to bottom, execute first match) ---

  // 1. Enemy nearby? → FLEE (SET velocity away, magnitude 1.5)
  let nearEnemy: Enemy | null = null;
  let nearEDist = Infinity;
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const d = dist(c, e);
    if (d < c.senseRadius && d < nearEDist) { nearEDist = d; nearEnemy = e; }
  }
  if (nearEnemy) {
    c.state = 'fleeing';
    const dx = c.x - nearEnemy.x, dy = c.y - nearEnemy.y;
    const len = Math.hypot(dx, dy) || 1;
    c.vx = (dx / len) * 1.5;
    c.vy = (dy / len) * 1.5;
    return;
  }

  // 2. Low HP + rock nearby? → HIDE (SET velocity toward rock)
  if (c.hp < c.maxHp * 0.3) {
    let nearRock: Rock | null = null;
    let nearRDist = Infinity;
    for (const rk of rocks) {
      const d = dist(c, { x: rk.cx, y: rk.cy });
      if (d < 120 && d < nearRDist) { nearRDist = d; nearRock = rk; }
    }
    if (nearRock) {
      c.state = 'hiding';
      const dx = nearRock.cx - c.x, dy = nearRock.cy - c.y;
      const len = Math.hypot(dx, dy) || 1;
      c.vx = (dx / len) * 0.8;
      c.vy = (dy / len) * 0.8;
      return;
    }
  }

  // 3. Food nearby? → MOVE toward it (SET velocity, magnitude 1.0)
  let nearFood: Food | null = null;
  let nearFDist = Infinity;
  for (const f of foods) {
    const d = dist(c, f);
    if (d < c.senseRadius && d < nearFDist) { nearFDist = d; nearFood = f; }
  }
  if (nearFood) {
    c.state = 'moving';
    const dx = nearFood.x - c.x, dy = nearFood.y - c.y;
    const len = Math.hypot(dx, dy) || 1;
    c.vx = dx / len;
    c.vy = dy / len;
    return;
  }

  // 4. Idle — random drift (ADD small random, clamp to 1.0)
  c.state = 'idle';
  c.vx += rand(-0.15, 0.15);
  c.vy += rand(-0.15, 0.15);
  const spd = Math.hypot(c.vx, c.vy);
  if (spd > 1) { c.vx /= spd; c.vy /= spd; }
}

export function drawCreature(ctx: CanvasRenderingContext2D, c: Creature, time: number, generation: number) {
  const phase = generation >= 13 ? 3 : generation >= 6 ? 2 : 1;
  const idleR = c.r + Math.sin(time * 2 + c.id) * 1.5;
  const r = c.state === 'idle' ? idleR : c.r;

  ctx.save();
  ctx.translate(c.x, c.y);

  // Body
  if (phase === 3) {
    ctx.fillStyle = 'rgba(15,110,86,0.6)';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5DCAA5'; ctx.lineWidth = 1; ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      ctx.strokeStyle = 'rgba(93,202,165,0.5)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 1.3, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a) * r * 1.8, Math.sin(a) * r * 1.4);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(15,110,86,0.6)';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5DCAA5'; ctx.lineWidth = 1; ctx.stroke();
  }

  // Colony extra cell
  if (phase >= 2) {
    ctx.fillStyle = 'rgba(15,110,86,0.5)';
    ctx.beginPath(); ctx.arc(r * 0.8, 0, r * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5DCAA5'; ctx.lineWidth = 0.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(93,202,165,0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(r * 0.2, 0); ctx.lineTo(r * 0.5, 0); ctx.stroke();
  }

  // Eyes
  ctx.fillStyle = '#9FE1CB';
  ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.2, r * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(r * 0.3, -r * 0.2, r * 0.18, 0, Math.PI * 2); ctx.fill();

  // Flagella
  const fCount = phase === 3 ? 3 : 2;
  for (let fi = 0; fi < fCount; fi++) {
    const baseA = Math.PI + fi * 0.6 - 0.3 * (fCount - 1) * 0.5;
    const swing = Math.sin(time * 3 + c.flagellaAngle + fi) * 8;
    const sx = Math.cos(baseA) * r, sy = Math.sin(baseA) * r;
    const ex = Math.cos(baseA) * r * 1.6, ey = Math.sin(baseA) * r * 1.6;
    ctx.strokeStyle = 'rgba(93,202,165,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + (ex - sx) * 0.5 + swing * 0.3, sy + (ey - sy) * 0.5, ex, ey);
    ctx.stroke();
  }

  // HP bar
  if (c.hp < c.maxHp) {
    const bw = r * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-bw / 2, -r - 8, bw, 3);
    const ratio = c.hp / c.maxHp;
    ctx.fillStyle = ratio > 0.5 ? '#1D9E75' : ratio > 0.25 ? '#EF9F27' : '#F09595';
    ctx.fillRect(-bw / 2, -r - 8, bw * Math.max(0, ratio), 3);
  }

  ctx.restore();
}

// ==========================================================
// ENEMY
// ==========================================================

export function createEnemy(gen: number, type: 'predator' | 'boss', diff: Difficulty): Enemy {
  const isBoss = type === 'boss';
  const baseR = 12 + gen * 1.5;
  const r = isBoss ? Math.min(baseR, 28) * 2.5 : Math.min(baseR, 28);
  const hp = isBoss ? diff.bossHp : diff.predHp;

  // Spawn: deep zone or edges
  let x: number, y: number;
  if (isBoss) {
    x = rand(20, 100); y = rand(20, 100);
  } else {
    const side = randInt(0, 3);
    if (side === 0) { x = rand(10, 150); y = rand(10, 200); }
    else if (side === 1) { x = rand(10, 50); y = rand(10, H - 10); }
    else if (side === 2) { x = rand(10, W - 10); y = rand(10, 50); }
    else { x = rand(W - 50, W - 10); y = rand(10, 200); }
  }

  return {
    id: nextId(), x, y, vx: 0, vy: 0,
    r, speed: isBoss ? 1.0 : 1.5 + gen * 0.12,
    hp, maxHp: hp,
    damage: diff.predDmg,
    senseRadius: isBoss ? 120 : 80,
    patrolTarget: { x: rand(50, W - 50), y: rand(50, H - 50) },
    state: 'patrol',
    type: isBoss ? 'boss' : (gen >= 6 && Math.random() < 0.3 ? 'virus' : 'predator'),
  };
}

/** Enemy AI: patrol → chase → attack */
export function updateEnemyAI(e: Enemy, creatures: Creature[], dt: number) {
  let target: Creature | null = null;
  let tDist = Infinity;
  for (const c of creatures) {
    if (c.state === 'dead') continue;
    const d = dist(e, c);
    if (d < e.senseRadius && d < tDist) { tDist = d; target = c; }
  }

  if (target && tDist < target.r + e.r + 2) {
    e.state = 'attack';
    target.hp -= e.damage * dt;
    if (target.traits.toxin > 0) e.hp -= target.traits.toxin * 3 * dt;
    if (target.hp <= 0) target.state = 'dead';
  } else if (target) {
    e.state = 'chase';
    const dx = target.x - e.x, dy = target.y - e.y;
    const len = Math.hypot(dx, dy) || 1;
    e.vx = (dx / len) * e.speed;
    e.vy = (dy / len) * e.speed;
  } else {
    e.state = 'patrol';
    const dx = e.patrolTarget.x - e.x, dy = e.patrolTarget.y - e.y;
    const len = Math.hypot(dx, dy) || 1;
    if (len < 20) e.patrolTarget = { x: rand(30, W - 30), y: rand(30, H - 30) };
    e.vx = (dx / len) * e.speed * 0.5;
    e.vy = (dy / len) * e.speed * 0.5;
  }
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  ctx.save(); ctx.translate(e.x, e.y);

  if (e.type === 'virus') {
    ctx.fillStyle = 'rgba(59,10,42,0.8)';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.strokeStyle = '#ED93B1'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.stroke();
    }
  } else if (e.type === 'boss') {
    ctx.fillStyle = 'rgba(107,15,15,0.7)';
    ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#F09595'; ctx.lineWidth = 1; ctx.stroke();
    ctx.save(); ctx.rotate(time * 0.5);
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = 'rgba(186,117,23,0.3)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, e.r + 8, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(186,117,23,0.15)';
    ctx.beginPath(); ctx.arc(0, 0, e.r + 16, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
    ctx.fillStyle = '#F7C1C1';
    ctx.beginPath(); ctx.arc(-e.r * 0.25, -e.r * 0.15, e.r * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(e.r * 0.25, -e.r * 0.15, e.r * 0.12, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(107,15,15,0.7)';
    ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#F09595'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#F7C1C1';
    ctx.beginPath(); ctx.arc(-e.r * 0.3, -e.r * 0.2, e.r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(e.r * 0.3, -e.r * 0.2, e.r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(240,149,149,0.7)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -3; i <= 3; i++) {
      const tx = i * e.r / 4;
      ctx.moveTo(tx, e.r * 0.7);
      ctx.lineTo(tx + e.r / 8, e.r * 1.1);
      ctx.lineTo(tx + e.r / 4, e.r * 0.7);
    }
    ctx.stroke();
  }

  // HP bar
  if (e.hp < e.maxHp) {
    const bw = e.r * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-bw / 2, -e.r - 8, bw, 3);
    ctx.fillStyle = '#F09595';
    ctx.fillRect(-bw / 2, -e.r - 8, bw * Math.max(0, e.hp / e.maxHp), 3);
  }
  ctx.restore();
}

// ==========================================================
// FOOD
// ==========================================================

export function createFood(x: number, y: number): Food {
  const types: Food['type'][] = ['plankton', 'algae', 'mineral'];
  return {
    id: nextId(), x, y,
    r: rand(3, 6), value: randInt(1, 3),
    type: types[randInt(0, 2)],
    pulse: rand(0, Math.PI * 2),
  };
}

export function drawFood(ctx: CanvasRenderingContext2D, f: Food, time: number) {
  const pr = f.r + Math.sin(time * 4 + f.pulse);
  const color = f.type === 'plankton' ? '#EF9F27' : f.type === 'algae' ? '#639922' : '#378ADD';
  ctx.globalAlpha = 0.1; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(f.x, f.y, pr * 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(f.x, f.y, pr, 0, Math.PI * 2); ctx.fill();
}
