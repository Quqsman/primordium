import { W, H, dist } from './config';
import { game } from './game';
import { createCreature, updateCreatureAI, updateEnemyAI } from './entities';
import { rocks } from './world';
import { emitParticles } from './particles';
import { playSound } from './audio';
import { rand } from './config';

export function updatePhysics(dt: number) {
  // --- Update creatures ---
  for (let i = game.creatures.length - 1; i >= 0; i--) {
    const c = game.creatures[i];

    // Remove dead
    if (c.state === 'dead') {
      emitParticles(c.x, c.y, 12, '#5DCAA5', 2.5, 0.8, { x: 0, y: -0.5 });
      playSound('die');
      game.creatures.splice(i, 1);
      continue;
    }

    // AI decision (sets vx/vy)
    updateCreatureAI(c, game.enemies, game.foods, rocks, dt);

    // Check if AI killed the creature (starvation)
    if (c.state === 'dead') {
      emitParticles(c.x, c.y, 12, '#5DCAA5', 2.5, 0.8, { x: 0, y: -0.5 });
      playSound('die');
      game.creatures.splice(i, 1);
      continue;
    }

    // Position update (dt-scaled)
    c.x += c.vx * c.speed * dt * 60;
    c.y += c.vy * c.speed * dt * 60;

    // Velocity damping (dt-corrected)
    const damp = Math.pow(0.97, dt * 60);
    c.vx *= damp;
    c.vy *= damp;

    // Boundary reflection
    if (c.x < c.r) { c.x = c.r; c.vx *= -0.8; }
    if (c.x > W - c.r) { c.x = W - c.r; c.vx *= -0.8; }
    if (c.y < c.r) { c.y = c.r; c.vy *= -0.8; }
    if (c.y > H - c.r) { c.y = H - c.r; c.vy *= -0.8; }

    // Food collision
    for (let j = game.foods.length - 1; j >= 0; j--) {
      const f = game.foods[j];
      if (dist(c, f) < c.r + f.r) {
        c.energy = Math.min(100, c.energy + 20 + f.value * 5);
        c.hp = Math.min(c.maxHp, c.hp + f.value * 2);
        game.dnaFloat += f.value * 0.5;
        game.foodEaten++;
        game.stats.totalFood++;
        const color = f.type === 'plankton' ? '#EF9F27' : f.type === 'algae' ? '#639922' : '#378ADD';
        emitParticles(f.x, f.y, 6, color, 1.5, 0.4);
        playSound('eat');
        game.foods.splice(j, 1);

        // Split chance
        if (c.traits.split > 0 && Math.random() < c.traits.split * 0.08) {
          const nc = createCreature(c.x + rand(-10, 10), c.y + rand(-10, 10), c.traits);
          nc.hp = c.hp * 0.5;
          nc.energy = c.energy * 0.5;
          game.creatures.push(nc);
          emitParticles(c.x, c.y, 4, '#9FE1CB', 1.5, 0.4);
        }
      }
    }

    // Shore collision (win condition)
    if (game.shore && c.x + c.r >= game.shore.x && c.y >= game.shore.y && c.y <= game.shore.y + game.shore.h) {
      game.state = 'WIN';
      playSound('evolve');
      emitParticles(c.x, c.y, 20, '#FAC775', 3, 1.2);
      return;
    }
  }

  // --- Update enemies ---
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    if (e.hp <= 0) {
      emitParticles(e.x, e.y, 10, '#F09595', 2, 0.6);
      game.enemies.splice(i, 1);
      continue;
    }

    updateEnemyAI(e, game.creatures, dt);

    e.x += e.vx * dt * 60;
    e.y += e.vy * dt * 60;
    if (e.x < e.r) { e.x = e.r; e.vx *= -1; }
    if (e.x > W - e.r) { e.x = W - e.r; e.vx *= -1; }
    if (e.y < e.r) { e.y = e.r; e.vy *= -1; }
    if (e.y > H - e.r) { e.y = H - e.r; e.vy *= -1; }
  }

  // Track stats
  game.stats.maxPop = Math.max(game.stats.maxPop, game.creatures.length);
}
