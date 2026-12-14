// Mole.sql: sons curtos das ações, sintetizados com Web Audio (nenhum arquivo baixado).
// Só tocam depois do primeiro clique da pessoa e podem ser desligados nos ajustes (fica salvo).
import * as E from './estado.js';

let ctx = null, liberado = false;
const ligado = () => E.estado().ajustes.som !== false;

export function liberarSom() {
  if (liberado) return;
  liberado = true;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
addEventListener('pointerdown', liberarSom, { once: true, capture: true });
addEventListener('keydown', liberarSom, { once: true, capture: true });

function nota(freq, ini, dur, { tipo = 'sine', vol = 0.16, ate = null } = {}) {
  const t0 = ctx.currentTime + ini;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t0);
  if (ate) o.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

// Terra caindo: ruído filtrado, curto
function terra(ini = 0, dur = 0.22, vol = 0.22) {
  const t0 = ctx.currentTime + ini;
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
}

const SONS = {
  clique: () => nota(660, 0, 0.06, { tipo: 'triangle', vol: 0.08 }),
  ok: () => { nota(523, 0, 0.14, { tipo: 'triangle' }); nota(784, 0.09, 0.22, { tipo: 'triangle' }); },
  erro: () => { nota(220, 0, 0.18, { tipo: 'sine', vol: 0.14, ate: 165 }); },
  pista: () => { nota(880, 0, 0.08, { tipo: 'sine', vol: 0.08 }); nota(1175, 0.07, 0.12, { tipo: 'sine', vol: 0.07 }); },
  cavar: () => { terra(0, 0.16, 0.18); terra(0.18, 0.14, 0.14); },
  fim: () => { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.11, 0.3, { tipo: 'triangle', vol: 0.14 })); terra(0.5, 0.25, 0.12); },
  conquista: () => { [784, 988, 1319].forEach((f, i) => nota(f, i * 0.09, 0.35, { tipo: 'sine', vol: 0.12 })); },
};

export function som(nome) {
  if (!ligado() || !liberado || !ctx) return;
  try { if (ctx.state === 'suspended') ctx.resume(); SONS[nome]?.(); } catch { /* sem áudio, sem problema */ }
}
export const somLigado = ligado;
