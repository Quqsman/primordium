import { initDOM, ctx } from './config';
import { game } from './game';
import { openEvolution } from './ui';
import { updateNotification } from './ui';
import { showMenu } from './ui';
import { setupInput } from './input';
import { updatePhysics } from './physics';
import { updateParticles } from './particles';
import { emitParticles } from './particles';
import { renderFrame } from './render';
import { rand, W } from './config';

// Initialize DOM references
initDOM();

// Setup all input handlers
setupInput();

// Game loop
let lastTime = 0;
let gameTime = 0;

function loop(timestamp: number) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  // --- UPDATE ---
  if (game.state === 'PLAYING' && !game.paused) {
    gameTime += dt;
    game.genTimer -= dt;

    updatePhysics(dt);
    updateParticles(dt);

    // All creatures dead → game over
    if (game.creatures.length === 0 && game.state === 'PLAYING') {
      game.consecutiveDeaths++;
      game.state = 'GAME_OVER';
    }

    // Timer expired → evolution
    if (game.state === 'PLAYING' && game.genTimer <= 0) {
      const alive = game.creatures.length;
      if (alive === 0) {
        game.consecutiveDeaths++;
        game.state = 'GAME_OVER';
      } else {
        game.consecutiveDeaths = 0;
        game.dna += alive * 2;
        game.dna += game.dnaFloat;
        game.dnaFloat = 0;
        game.dna += Math.floor((alive / game.spawnedCount) * 5);
        openEvolution();
      }
    }
  } else if (game.state === 'MENU' || game.state === 'EVOLUTION') {
    gameTime += dt;
    updateParticles(dt);
  } else if (game.state === 'GAME_OVER' || game.state === 'WIN') {
    gameTime += dt;
    updateParticles(dt);
    if (game.state === 'WIN' && Math.random() < 0.15) {
      emitParticles(rand(100, W - 100), rand(50, 380), 5, '#FAC775', 3, 1);
    }
  }

  // Notification timer
  updateNotification(dt);

  // --- RENDER ---
  renderFrame(ctx, gameTime);

  requestAnimationFrame(loop);
}

// Start
showMenu();
requestAnimationFrame(loop);
