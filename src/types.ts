export interface Traits {
  speed: number;
  size: number;
  sense: number;
  armor: number;
  regen: number;
  split: number;
  toxin: number;
}

export interface Creature {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  speed: number;
  senseRadius: number;
  hp: number;
  maxHp: number;
  energy: number;
  age: number;
  state: 'idle' | 'moving' | 'fleeing' | 'hiding' | 'dead' | string;
  flagellaAngle: number;
  traits: Traits;
}

export interface Enemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  speed: number;
  hp: number;
  maxHp: number;
  damage: number;
  senseRadius: number;
  patrolTarget: { x: number; y: number };
  state: 'patrol' | 'chase' | 'attack';
  type: 'predator' | 'virus' | 'boss';
}

export interface Food {
  id: number;
  x: number;
  y: number;
  r: number;
  value: number;
  type: 'plankton' | 'algae' | 'mineral';
  pulse: number;
}

export interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  r: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface Rock {
  cx: number; cy: number;
  parts: { x: number; y: number; rx: number; ry: number }[];
  radius: number;
}

export interface Thermal { x: number; y: number; }
export interface Seaweed { x: number; y: number; h: number; offset: number; }
export interface Crystal { x: number; y: number; h: number; w: number; angle: number; }
export interface BioLight { x: number; y: number; r: number; color: string; phase: number; }

export interface Shore { x: number; y: number; w: number; h: number; }

export interface Rect { x: number; y: number; w: number; h: number; }

export interface Mutation {
  name: string;
  trait: keyof Traits;
  desc: string;
  cost: number;
  icon: string;
  amount: number;
  _rect: Rect | null;
}

export interface Difficulty {
  food: number;
  predators: number;
  predHp: number;
  predDmg: number;
  timeLimit: number;
  phase: string;
  boss: boolean;
  bossHp: number;
}

export type GameScreen = 'MENU' | 'PLAYING' | 'EVOLUTION' | 'GAME_OVER' | 'WIN';
