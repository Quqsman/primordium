import { W, H, canvas, container, dist } from './config';
import { game } from './game';
import { openEvolution, handleEvolutionClick, handleGameOverClick, showMenu } from './ui';
import { toggleMute, ensureAudio } from './audio';

function getCanvasPos(ev: MouseEvent | TouchEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  let cx: number, cy: number;
  if ('touches' in ev && ev.touches.length > 0) {
    cx = ev.touches[0].clientX;
    cy = ev.touches[0].clientY;
  } else {
    cx = (ev as MouseEvent).clientX;
    cy = (ev as MouseEvent).clientY;
  }
  return { x: (cx - rect.left) * scaleX, y: (cy - rect.top) * scaleY };
}

function handleClick(ev: MouseEvent | TouchEvent) {
  const pos = getCanvasPos(ev);

  if (game.state === 'EVOLUTION') {
    handleEvolutionClick(pos);
    return;
  }

  if (game.state === 'GAME_OVER' || game.state === 'WIN') {
    handleGameOverClick(pos);
    return;
  }

  if (game.state === 'PLAYING' && !game.paused) {
    // Tooltip on creature click
    const tooltipEl = document.getElementById('tooltip')! as HTMLElement;
    let found = false;
    for (const c of game.creatures) {
      if (dist(pos, c) < c.r + 8) {
        const contRect = container.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        const sx = (c.x / W) * canvasRect.width + canvasRect.left - contRect.left;
        const sy = (c.y / H) * canvasRect.height + canvasRect.top - contRect.top;
        const stateNames: Record<string, string> = {
          idle: 'Покой', moving: 'Движение', fleeing: 'Бегство', hiding: 'Укрытие',
        };
        tooltipEl.style.display = 'block';
        tooltipEl.style.left = (sx + 15) + 'px';
        tooltipEl.style.top = (sy - 20) + 'px';
        tooltipEl.innerHTML =
          'HP: ' + Math.floor(c.hp) + '/' + c.maxHp +
          '<br>Энергия: ' + Math.floor(c.energy) +
          '<br>' + (stateNames[c.state] || c.state);
        found = true;
        setTimeout(() => { tooltipEl.style.display = 'none'; }, 2500);
        break;
      }
    }
    if (!found) tooltipEl.style.display = 'none';
  }
}

function triggerEarlyEvolution() {
  if (game.state === 'PLAYING' && !game.paused && game.dna >= 2 && game.creatures.length > 0) {
    game.dna += game.creatures.length;
    game.dna += game.dnaFloat;
    game.dnaFloat = 0;
    openEvolution();
  }
}

export function setupInput() {
  // Canvas click
  canvas.addEventListener('click', (ev) => {
    container.focus();
    handleClick(ev);
  });

  // Touch
  canvas.addEventListener('touchstart', (ev) => {
    ev.preventDefault();
    container.focus();
    handleClick(ev);
  }, { passive: false });

  // Keyboard (on document to work even without explicit focus)
  document.addEventListener('keydown', (ev) => {
    const key = ev.code;

    // Space — pause
    if (key === 'Space' || ev.key === ' ') {
      ev.preventDefault();
      if (game.state === 'PLAYING') game.paused = !game.paused;
      return;
    }

    // E — early evolution (also handle Russian "у")
    if (key === 'KeyE' || ev.key === 'e' || ev.key === 'E' || ev.key === 'у' || ev.key === 'У') {
      triggerEarlyEvolution();
      return;
    }

    // R — restart (also handle Russian "к")
    if (key === 'KeyR' || ev.key === 'r' || ev.key === 'R' || ev.key === 'к' || ev.key === 'К') {
      if (game.state === 'GAME_OVER' || game.state === 'WIN') showMenu();
      return;
    }

    // M — mute (also handle Russian "ь")
    if (key === 'KeyM' || ev.key === 'm' || ev.key === 'M' || ev.key === 'ь' || ev.key === 'Ь') {
      toggleMute();
      return;
    }
  });

  // Evolution button in HUD
  document.getElementById('btn-evo')!.addEventListener('click', (ev) => {
    ev.stopPropagation();
    try { ensureAudio(); } catch (_) {}
    triggerEarlyEvolution();
  });

  // Keep focus on container
  container.addEventListener('click', () => container.focus());
}
