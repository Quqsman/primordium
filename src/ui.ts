import type { Mutation, Rect, Traits } from './types';
import { W, H, TRAIT_MAX, container } from './config';
import { game, getPhase, nextGeneration, showNotification, startGame } from './game';
import { drawCreature } from './entities';
import { emitParticles } from './particles';
import { playSound, ensureAudio } from './audio';

// =============================================
// EVOLUTION SCREEN
// =============================================
let evoSelected: number[] = [];
let evoMutations: Mutation[] = [];
let evoBtnSkip: Rect | null = null;
let evoBtnApply: Rect | null = null;

function getAvailableMutations(): Mutation[] {
  const gen = game.generation;
  const t = game.traits;
  const muts: Mutation[] = [];
  const mk = (name: string, trait: keyof Traits, desc: string, cost: number, icon: string, amount = 1) =>
    ({ name, trait, desc, cost, icon, amount, _rect: null });

  if (t.speed < TRAIT_MAX.speed) muts.push(mk('Турбожгутик', 'speed', '+1 скорость', 2, 'speed'));
  if (t.armor < TRAIT_MAX.armor) muts.push(mk('Клет. стенка', 'armor', '+1 броня', 3, 'armor'));
  if (t.sense < TRAIT_MAX.sense) muts.push(mk('Хеморецептор', 'sense', '+1 сенсоры', 2, 'sense'));
  if (t.split < TRAIT_MAX.split) muts.push(mk('Деление', 'split', '+1 деление', 6, 'split'));
  if (gen >= 6) {
    if (t.regen < TRAIT_MAX.regen) muts.push(mk('Регенерация', 'regen', '+1 реген', 4, 'regen'));
    if (t.toxin < TRAIT_MAX.toxin) muts.push(mk('Токсин', 'toxin', '+1 токсин', 5, 'toxin'));
    if (t.size < TRAIT_MAX.size) muts.push(mk('Увеличение', 'size', '+1 размер', 3, 'size'));
  }
  if (gen >= 13) {
    if (t.armor + 2 <= TRAIT_MAX.armor) muts.push(mk('Панцирь', 'armor', '+2 броня', 8, 'armor', 2));
    if (t.toxin + 2 <= TRAIT_MAX.toxin) muts.push(mk('Жало', 'toxin', '+2 токсин', 7, 'toxin', 2));
    if (t.split + 2 <= TRAIT_MAX.split) muts.push(mk('Колония', 'split', '+2 деление', 10, 'split', 2));
  }
  return muts;
}

export function openEvolution() {
  game.state = 'EVOLUTION';
  evoSelected = [];
  evoMutations = getAvailableMutations();
  evoBtnSkip = null;
  evoBtnApply = null;
  playSound('evolve');
}

function selectedCost(): number {
  let c = 0;
  for (const idx of evoSelected) c += evoMutations[idx].cost;
  return c;
}

function applyEvolution() {
  if (selectedCost() > game.dna) return;
  for (const idx of evoSelected) {
    const m = evoMutations[idx];
    (game.traits as any)[m.trait] = Math.min(TRAIT_MAX[m.trait], game.traits[m.trait] + m.amount);
    game.dna -= m.cost;
  }
  emitParticles(W / 2, H / 2, 20, '#FAC775', 3, 1.2);
  nextGeneration();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawMutIcon(ctx: CanvasRenderingContext2D, x: number, y: number, type: string) {
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = 1.5; ctx.strokeStyle = ctx.fillStyle;
  if (type === 'speed') {
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
    ctx.moveTo(4, -4); ctx.lineTo(8, 0); ctx.lineTo(4, 4); ctx.stroke();
  } else if (type === 'armor') {
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.stroke();
  } else if (type === 'sense') {
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'split') {
    ctx.beginPath(); ctx.arc(-4, 0, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(4, 0, 5, 0, Math.PI * 2); ctx.stroke();
  } else if (type === 'regen') {
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 8);
    ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke();
  } else if (type === 'toxin') {
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.4;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (type === 'size') {
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawEvolutionScreen(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = 'rgba(6,13,26,0.88)';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5DCAA5';
  ctx.font = 'bold 20px "Courier New",monospace';
  ctx.fillText('Эволюция — Поколение ' + game.generation, W / 2, 40);
  ctx.font = '12px "Courier New",monospace';
  ctx.fillStyle = 'rgba(159,225,203,0.6)';
  ctx.fillText('Выживших: ' + game.creatures.length + ' · Доступно ДНК: ' + Math.floor(game.dna), W / 2, 60);

  // Creature preview
  const pr = {
    id: 999, x: W / 2, y: 110, r: 14 + game.traits.size * 3,
    vx: 0, vy: 0, speed: 1, senseRadius: 60,
    state: 'idle' as const, flagellaAngle: time * 2,
    hp: 100, maxHp: 100, energy: 100, age: 0,
    traits: game.traits,
  };
  drawCreature(ctx, pr, time, game.generation);

  // Mutation cards
  const cardW = 140, cardH = 100, gap = 12;
  const cols = Math.min(4, evoMutations.length || 1);
  const totalW = cols * cardW + (cols - 1) * gap;
  const startX = (W - totalW) / 2;
  const rows = Math.ceil(evoMutations.length / 4) || 1;
  const cost = selectedCost();

  for (let i = 0; i < evoMutations.length; i++) {
    const m = evoMutations[i];
    const col = i % 4, row = Math.floor(i / 4);
    const cx = startX + col * (cardW + gap);
    const cy = 160 + row * (cardH + gap);
    m._rect = { x: cx, y: cy, w: cardW, h: cardH };

    const selected = evoSelected.includes(i);
    const canAfford = selected || (cost + m.cost <= game.dna);

    ctx.fillStyle = selected ? '#0c2a1e' : '#071a10';
    ctx.strokeStyle = selected ? '#378ADD' : canAfford ? 'rgba(29,158,117,0.5)' : 'rgba(29,158,117,0.2)';
    ctx.lineWidth = selected ? 1.5 : 0.5;
    roundRect(ctx, cx, cy, cardW, cardH, 8);

    ctx.fillStyle = selected ? '#378ADD' : '#1D9E75';
    drawMutIcon(ctx, cx + cardW / 2, cy + 28, m.icon);

    ctx.fillStyle = canAfford ? '#5DCAA5' : 'rgba(93,202,165,0.3)';
    ctx.font = '12px "Courier New",monospace'; ctx.textAlign = 'center';
    ctx.fillText(m.name, cx + cardW / 2, cy + 56);

    ctx.fillStyle = 'rgba(159,225,203,0.5)'; ctx.font = '10px "Courier New",monospace';
    ctx.fillText(m.desc, cx + cardW / 2, cy + 72);

    ctx.fillStyle = canAfford ? '#EF9F27' : 'rgba(239,159,39,0.3)';
    ctx.fillText(m.cost + ' ДНК', cx + cardW / 2, cy + 90);
  }

  // Buttons
  const btnY = 170 + rows * (cardH + gap) + 10;
  const hasSelected = evoSelected.length > 0;

  evoBtnSkip = { x: W / 2 - 120, y: btnY, w: 100, h: 32 };
  ctx.fillStyle = 'rgba(29,158,117,0.1)'; ctx.strokeStyle = '#5DCAA5'; ctx.lineWidth = 0.5;
  roundRect(ctx, evoBtnSkip.x, evoBtnSkip.y, 100, 32, 6);
  ctx.fillStyle = '#5DCAA5'; ctx.font = '12px "Courier New",monospace'; ctx.textAlign = 'center';
  ctx.fillText('Пропустить', W / 2 - 70, btnY + 20);

  evoBtnApply = { x: W / 2 + 20, y: btnY, w: 100, h: 32 };
  ctx.fillStyle = hasSelected ? 'rgba(29,158,117,0.25)' : 'rgba(29,158,117,0.05)';
  ctx.strokeStyle = hasSelected ? '#9FE1CB' : 'rgba(93,202,165,0.3)'; ctx.lineWidth = 0.5;
  roundRect(ctx, evoBtnApply.x, evoBtnApply.y, 100, 32, 6);
  ctx.fillStyle = hasSelected ? '#9FE1CB' : 'rgba(93,202,165,0.3)';
  ctx.fillText('Применить', W / 2 + 70, btnY + 20);

  if (game.consecutiveDeaths >= 3) {
    ctx.fillStyle = 'rgba(239,159,39,0.7)'; ctx.font = '11px "Courier New",monospace'; ctx.textAlign = 'center';
    ctx.fillText('Совет: улучшите скорость и сенсоры', W / 2, btnY + 55);
  }
}

function hitRect(pos: { x: number; y: number }, r: Rect | null): boolean {
  return !!r && pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h;
}

export function handleEvolutionClick(pos: { x: number; y: number }) {
  // Cards
  for (let i = 0; i < evoMutations.length; i++) {
    const m = evoMutations[i];
    if (hitRect(pos, m._rect)) {
      if (evoSelected.includes(i)) {
        evoSelected = evoSelected.filter(x => x !== i);
      } else {
        if (selectedCost() + m.cost <= game.dna) evoSelected.push(i);
      }
      return;
    }
  }
  if (hitRect(pos, evoBtnSkip)) { nextGeneration(); return; }
  if (hitRect(pos, evoBtnApply) && evoSelected.length > 0) { applyEvolution(); return; }
}

// =============================================
// GAME OVER / WIN SCREEN
// =============================================
let restartBtn: Rect | null = null;

export function drawGameOver(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = 'rgba(6,13,26,0.9)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';

  if (game.state === 'WIN') {
    ctx.fillStyle = '#FAC775'; ctx.font = 'bold 24px "Courier New",monospace';
    ctx.fillText('ЭВОЛЮЦИЯ ЗАВЕРШЕНА', W / 2, H / 2 - 60);
    ctx.fillStyle = 'rgba(250,199,117,0.6)'; ctx.font = '13px "Courier New",monospace';
    ctx.fillText('Ваш вид вышел на сушу!', W / 2, H / 2 - 30);
  } else {
    ctx.fillStyle = '#F09595'; ctx.font = 'bold 24px "Courier New",monospace';
    ctx.fillText('ВИД ВЫМЕР', W / 2, H / 2 - 60);
  }

  ctx.fillStyle = 'rgba(159,225,203,0.6)'; ctx.font = '12px "Courier New",monospace';
  ctx.fillText('Поколение: ' + game.stats.maxGen, W / 2, H / 2);
  ctx.fillText('Макс. особей: ' + game.stats.maxPop, W / 2, H / 2 + 20);
  ctx.fillText('Всего еды: ' + game.stats.totalFood, W / 2, H / 2 + 40);

  restartBtn = { x: W / 2 - 60, y: H / 2 + 60, w: 120, h: 34 };
  ctx.fillStyle = 'rgba(29,158,117,0.2)'; ctx.strokeStyle = '#5DCAA5'; ctx.lineWidth = 0.5;
  roundRect(ctx, restartBtn.x, restartBtn.y, 120, 34, 6);
  ctx.fillStyle = '#5DCAA5'; ctx.font = '12px "Courier New",monospace'; ctx.textAlign = 'center';
  ctx.fillText('Заново', W / 2, H / 2 + 81);
}

export function handleGameOverClick(pos: { x: number; y: number }): boolean {
  if (hitRect(pos, restartBtn)) {
    showMenu();
    return true;
  }
  return false;
}

// =============================================
// MENU
// =============================================
const menuOverlay = () => document.getElementById('menu-overlay')!;

export function showMenu() {
  game.state = 'MENU';
  restartBtn = null;
  const ov = menuOverlay();
  ov.innerHTML = `
    <div style="margin-top:200px">
      <button class="menu-btn primary" id="btn-start">Начать игру</button>
      <button class="menu-btn" id="btn-about">Об игре</button>
    </div>`;
  ov.classList.add('active');
  setTimeout(() => {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      try { ensureAudio(); } catch (_) {}
      const ov = menuOverlay();
      ov.classList.remove('active');
      ov.innerHTML = '';
      startGame();
      container.focus();
    });
    document.getElementById('btn-about')?.addEventListener('click', showAbout);
  }, 0);
}

function showAbout() {
  const ov = menuOverlay();
  ov.innerHTML = `
    <div style="color:#5DCAA5;text-align:center;max-width:500px;padding:20px;margin-top:100px">
      <h3 style="color:#1D9E75;margin-bottom:12px">Об игре</h3>
      <p style="font-size:12px;line-height:1.7;opacity:0.7">
        Primordium — эволюционный симулятор. Управляйте генетическим кодом своего вида:
        существа живут и охотятся автономно, а вы между поколениями выбираете мутации.
        Цель — провести вид от микроба до организма, способного выйти на сушу.
      </p>
      <p style="font-size:11px;margin-top:10px;opacity:0.5">
        Пробел — пауза · E — эволюция · M — звук · R — рестарт
      </p>
      <button class="menu-btn" id="btn-back" style="margin-top:16px">← Назад</button>
    </div>`;
  setTimeout(() => {
    document.getElementById('btn-back')?.addEventListener('click', showMenu);
  }, 0);
}

// =============================================
// HUD
// =============================================
export function updateHUD() {
  document.getElementById('h-gen')!.textContent = String(game.generation);
  document.getElementById('h-dna')!.textContent = String(Math.floor(game.dna));
  document.getElementById('h-food')!.textContent = String(game.foods.length);
  document.getElementById('h-pop')!.textContent = game.creatures.length + '/' + game.spawnedCount;
  document.getElementById('h-phase')!.textContent = getPhase(game.generation);

  const pct = game.genTimeLimit > 0 ? (game.genTimer / game.genTimeLimit * 100) : 0;
  const tb = document.getElementById('timer-bar')! as HTMLElement;
  tb.style.width = pct + '%';
  tb.style.background = pct > 50 ? '#1D9E75' : pct > 20 ? '#EF9F27' : '#F09595';

  document.getElementById('bar-speed')!.style.width = (game.traits.speed / 10 * 100) + '%';
  document.getElementById('bar-size')!.style.width = (game.traits.size / 8 * 100) + '%';
  document.getElementById('bar-sense')!.style.width = (game.traits.sense / 8 * 100) + '%';
  document.getElementById('bar-armor')!.style.width = (game.traits.armor / 8 * 100) + '%';

  const btn = document.getElementById('btn-evo')! as HTMLElement;
  btn.style.display = (game.state === 'PLAYING' && game.dna >= 2) ? 'block' : 'none';
}

// =============================================
// NOTIFICATION
// =============================================
export function updateNotification(dt: number) {
  const el = document.getElementById('notification')! as HTMLElement;
  if (game.notifTimer > 0) {
    el.textContent = game.notifText;
    el.style.borderColor = game.notifColor;
    el.style.color = game.notifColor;
    el.style.opacity = '1';
    game.notifTimer -= dt;
    if (game.notifTimer <= 0) el.style.opacity = '0';
  }
}
