// O gesto de quem espera: se a pessoa fica um bom tempo sem mexer na tela, o bicho dá um oi e volta a ficar quieto.
// Um gesto curto, sem som, com intervalo cada vez maior e no máximo três por tela. Não aparece para quem pede menos movimento,
// com a aba escondida, com uma janela aberta por cima nem enquanto a pessoa digita, clica ou rola.
import { L } from './i18n.js';

const SINAIS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'], DURA = 2600, VEZES = 3;
const parado = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('sem-movimento');
const aVista = el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < innerHeight - 60; }; // fora da tela, ninguém veria

// O bicho atento: inclina o corpo para a opção que a pessoa marca e fica ocupado enquanto o código roda. Uma vez só e sem som.
let quemEsta = () => null, olhou = 0;
const gesto = (id, b, quadros, tempo) => {
  if (!b?.animate || parado() || document.hidden) return null;
  const a = b.animate(quadros, { composite: 'add', ...tempo }); // soma com o que o bicho já estiver fazendo
  a.id = id; return a;
};
function olhar(alvo) {
  const b = quemEsta(); if (!b || performance.now() - olhou < 250) return; // um clique no rótulo também avisa a caixinha: conta uma vez só
  olhou = performance.now();
  const r = b.getBoundingClientRect(), o = alvo.getBoundingClientRect(), lado = o.left + o.width / 2 < r.left + r.width / 2 ? -1 : 1;
  const rotate = `${lado * (4 + Math.min(4, Math.max(0, (o.top - r.top) / 120)))}deg`; // quanto mais embaixo está a opção, mais ele se inclina
  gesto('olha', b, [{ rotate: '0deg' }, { rotate, offset: 0.22 }, { rotate, offset: 0.68 }, { rotate: '0deg' }], { duration: 1100, easing: 'ease-in-out' });
}
const deOpcao = e => !e.target.closest?.('dialog, [role=dialog]');
document.addEventListener('change', e => { if (e.target.matches?.('input[type=radio], input[type=checkbox]') && deOpcao(e)) olhar(e.target.closest('label') || e.target); });
document.addEventListener('click', e => { const o = e.target.closest?.('button.opcao, [role=radio], [role=option]'); if (o && deOpcao(e)) olhar(o); });

export function gestoDeEspera(el, livre = () => true, acenar = null) {
  const bicho = (el.matches('.fala') ? el : el.querySelector('.fala'))?.firstElementChild || el; // só o bicho se mexe, o balão com o texto fica parado
  quemEsta = () => (bicho.isConnected && aVista(bicho) ? bicho : null);
  let feitos = 0, tempo = null, ultimo = 0;
  const base = window.ESPERA_MS || 45000; // os testes encurtam a espera
  const marcar = () => { clearTimeout(tempo); if (feitos < VEZES) tempo = setTimeout(vez, base * 2 ** feitos); else soltar(); };
  const soltar = () => { clearTimeout(tempo); SINAIS.forEach(s => removeEventListener(s, mexeu, true)); };
  const mexeu = () => { if (!el.isConnected) { soltar(); return; } if (Date.now() - ultimo < 500) return; ultimo = Date.now(); marcar(); };
  function vez() {
    if (!el.isConnected) { soltar(); return; }
    if (document.hidden || parado() || document.querySelector('dialog[open]') || !livre() || !aVista(el)) { marcar(); return; }
    feitos++;
    const oi = document.createElement('span'); oi.className = 'oi'; oi.setAttribute('aria-hidden', 'true'); oi.textContent = L('Oi!', 'Hi!');
    el.append(oi); el.classList.add('acena'); acenar?.();
    setTimeout(() => { oi.remove(); el.classList.remove('acena'); }, DURA);
    marcar();
  }
  SINAIS.forEach(s => addEventListener(s, mexeu, { passive: true, capture: true }));
  marcar();
}
