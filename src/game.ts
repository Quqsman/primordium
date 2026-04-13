import type { Creature, Enemy, Food, Traits, Shore, GameScreen } from './types';
import { W, H, rand, randInt, clamp, dist, getDifficulty } from './config';
import { createCreature, createEnemy, createFood } from './entities';
import { generateEnvironment, thermals } from './world';

// ---- Game state (single source of truth) ----
export const game = {
  state: 'MENU' as GameScreen,
  generation: 1,
  dna: 0,
  dnaFloat: 0, // accumulated fractional dna from food
  genTimer: 0,
  genTimeLimit: 90,
  paused: false,

  traits: { speed: 3, size: 1, sense: 1, armor: 0, regen: 0, split: 0, toxin: 0 } as Traits,
  creatures: [] as Creature[],
  enemies: [] as Enemy[],
  foods: [] as Food[],
  shore: null as Shore | null,

  spawnedCount: 0,
  foodEaten: 0,
  consecutiveDeaths: 0,
  eventActive: null as string | null,

  // Notification
  notifText: '',
  notifColor: '#1D9E75',
  notifTimer: 0,

  // Stats for end screen
  stats: { maxGen: 1, maxPop: 0, totalFood: 0 },
};

export function getPhase(gen: number): string {
  if (gen <= 5) return 'Микробы';
  if (gen <= 12) return 'Колония';
  return 'Организм';
}

export function showNotification(text: string, color: string) {
  game.notifText = text;
  game.notifColor = color;
  game.notifTimer = 2.5;
}

export function spawnGeneration() {
  const diff = getDifficulty(game.generation);
  game.genTimeLimit = diff.timeLimit;
  game.genTimer = diff.timeLimit;
  game.foodEaten = 0;
  game.eventActive = null;
  game.creatures = [];
  game.enemies = [];
  game.foods = [];
  game.shore = null;

  generateEnvironment();

  // Spawn player creatures in safe zone (right-bottom)
  const count = Math.min(10, 3 + Math.floor(game.generation / 3));
  game.spawnedCount = count;
  for (let i = 0; i < count; i++) {
    game.creatures.push(createCreature(rand(520, 750), rand(310, 460), game.traits));
  }
  game.stats.maxPop = Math.max(game.stats.maxPop, count);

  // Determine food count & random event
  let foodCount = diff.food;
  if (game.generation >= 3 && Math.random() < 0.1) {
    const events = ['thermal', 'mutant', 'plankton', 'acid'];
    game.eventActive = events[randInt(0, 3)];
    if (game.eventActive === 'plankton') foodCount += 15;
  }

  // Spawn food (30% near thermals, rest across map excluding deep zone)
  for (let i = 0; i < foodCount; i++) {
    let fx: number, fy: number;
    if (i < foodCount * 0.3 && thermals.length > 0) {
      const th = thermals[randInt(0, thermals.length - 1)];
      fx = clamp(th.x + rand(-60, 60), 10, W - 10);
      fy = clamp(th.y + rand(-60, 60), 10, H - 10);
    } else {
      do { fx = rand(20, W - 20); fy = rand(20, H - 20); } while (fx < 160 && fy < 200);
    }
    game.foods.push(createFood(fx, fy));
  }

  // Spawn enemies
  for (let i = 0; i < diff.predators; i++) {
    game.enemies.push(createEnemy(game.generation, 'predator', diff));
  }
  if (diff.boss) {
    game.enemies.push(createEnemy(game.generation, 'boss', diff));
  }

  // Apply random events
  if (game.eventActive === 'mutant') {
    for (const e of game.enemies) e.speed *= 1.4;
    showNotification('☠ Хищники эволюционировали', '#F09595');
  } else if (game.eventActive === 'thermal') {
    const toRemove = Math.floor(game.foods.length * 0.4);
    game.foods.sort((a, b) => {
      const da = Math.min(dist(a, thermals[0]), dist(a, thermals[1]));
      const db = Math.min(dist(b, thermals[0]), dist(b, thermals[1]));
      return da - db;
    });
    game.foods.splice(0, toRemove);
    showNotification('⚡ Термальный взрыв!', '#EF9F27');
  } else if (game.eventActive === 'plankton') {
    showNotification('✦ Планктонный расцвет!', '#639922');
  } else if (game.eventActive === 'acid') {
    for (const c of game.creatures) c.hp = Math.max(1, c.hp - 15);
    showNotification('☢ Кислотный прилив!', '#D4537E');
  }

  // Shore (win zone) for gen 17+
  if (game.generation >= 17) {
    game.shore = { x: W - 15, y: 260, w: 15, h: 220 };
  }
}

export function startGame() {
  game.generation = 1;
  game.dna = 0;
  game.dnaFloat = 0;
  game.paused = false;
  game.consecutiveDeaths = 0;
  game.traits = { speed: 3, size: 1, sense: 1, armor: 0, regen: 0, split: 0, toxin: 0 };
  game.stats = { maxGen: 1, maxPop: 0, totalFood: 0 };
  spawnGeneration();
  game.state = 'PLAYING';
}

export function nextGeneration() {
  game.generation++;
  game.stats.maxGen = Math.max(game.stats.maxGen, game.generation);
  spawnGeneration();
  game.state = 'PLAYING';
}
