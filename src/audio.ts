let audioCtx: AudioContext | null = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; }

export function ensureAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
}

export function playSound(type: 'eat' | 'hit' | 'die' | 'evolve') {
  if (muted || !audioCtx) return;
  try {
    const c = audioCtx, t = c.currentTime;
    const osc = c.createOscillator(), g = c.createGain();
    osc.connect(g); g.connect(c.destination);

    if (type === 'eat') {
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.1);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.start(t); osc.stop(t + 0.15);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.15);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.start(t); osc.stop(t + 0.2);
    } else if (type === 'die') {
      osc.frequency.setValueAtTime(600, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.4);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.start(t); osc.stop(t + 0.45);
    } else if (type === 'evolve') {
      osc.frequency.setValueAtTime(330, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.2);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.start(t); osc.stop(t + 0.5);
      const o2 = c.createOscillator(), g2 = c.createGain();
      o2.connect(g2); g2.connect(c.destination);
      o2.frequency.setValueAtTime(440, t + 0.05);
      o2.frequency.exponentialRampToValueAtTime(880, t + 0.3);
      g2.gain.setValueAtTime(0.05, t + 0.05);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o2.start(t + 0.05); o2.stop(t + 0.5);
    }
  } catch (_) { /* ignore audio errors */ }
}
