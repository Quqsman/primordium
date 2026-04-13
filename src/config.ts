import type { Difficulty } from './types';

export const W = 780;
export const H = 480;

// --- DOM refs (initialized by initDOM) ---
export let canvas: HTMLCanvasElement;
export let ctx: CanvasRenderingContext2D;
export let container: HTMLElement;

export function initDOM() {
  canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  ctx = canvas.getContext('2d')!;
  container = document.getElementById('game-container') as HTMLElement;
  container.focus();
}

// --- Utils ---
export function rand(a: number, b: number) { return a + Math.random() * (b - a); }
export function randInt(a: number, b: number) { return Math.floor(rand(a, b + 1)); }
export function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
export function clamp(v: number, mn: number, mx: number) { return Math.max(mn, Math.min(mx, v)); }

let _uid = 0;
export function nextId() { return ++_uid; }

// --- Difficulty table ---
export function getDifficulty(gen: number): Difficulty {
  if (gen <= 2) return { food: 30, predators: 0, predHp: 0,   predDmg: 0,  timeLimit: 90, phase: 'Микробы',  boss: false, bossHp: 0 };
  if (gen <= 5) return { food: 24, predators: 1, predHp: 40,  predDmg: 8,  timeLimit: 75, phase: 'Микробы',  boss: false, bossHp: 0 };
  if (gen <= 8) return { food: 20, predators: 2, predHp: 60,  predDmg: 10, timeLimit: 70, phase: 'Колония',  boss: false, bossHp: 0 };
  if (gen <= 12) return { food: 18, predators: 3, predHp: 80, predDmg: 12, timeLimit: 65, phase: 'Колония',  boss: false, bossHp: 0 };
  if (gen <= 16) return { food: 15, predators: 3, predHp: 120, predDmg: 15, timeLimit: 60, phase: 'Организм', boss: true, bossHp: 300 };
  return { food: 12, predators: 4, predHp: 150, predDmg: 18, timeLimit: 55, phase: 'Организм', boss: true, bossHp: 400 };
}

export const TRAIT_MAX: Record<string, number> = {
  speed: 10, size: 8, sense: 8, armor: 8, regen: 5, split: 3, toxin: 3,
};
