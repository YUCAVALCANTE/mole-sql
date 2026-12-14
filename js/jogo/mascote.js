// Mole.sql: os personagens desenhados em SVG, vivos.
// Mole (toupeira, guia), Luma (vaga-lume arquivista: a luz que lê os registros) e Flint (tatu guardião das câmaras).
// Respiram, piscam, os olhos seguem o ponteiro e reagem: feliz no acerto, pensa no erro, fala nas dicas, cava e comemora.
// Com "reduzir movimento" (do sistema ou do ajuste) as animações param e as reações viram só uma troca de expressão.

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function svgDe(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

// ---------- Mole, a toupeira ----------
export function toupeiraSVG(classe = '') {
  const id = `m${++uid}`;
  return svgDe(`
<svg xmlns="${NS}" viewBox="0 0 240 170" class="personagem mole ${classe}" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="${id}-pelo" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#5b4535"/><stop offset=".65" stop-color="#3b2c22"/><stop offset="1" stop-color="#2a1f18"/></radialGradient>
    <radialGradient id="${id}-luz" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c9" stop-opacity=".95"/><stop offset=".5" stop-color="#e8c487" stop-opacity=".35"/><stop offset="1" stop-color="#e8c487" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse class="m-sombra" cx="120" cy="158" rx="92" ry="9" fill="#000" opacity=".22"/>
  <g class="m-corpo">
    <path class="m-rabo" d="M34 120 q-16 2 -22 -9" fill="none" stroke="#d9907e" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="68" cy="146" rx="18" ry="8" fill="#d9907e"/>
    <path d="M70 146 l-6 6 M76 147 l-3 7 M62 145 l-8 4" stroke="#f7ecd9" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M28 114 C26 74 60 50 106 48 C142 46 166 56 178 72 L184 114 C162 136 114 150 68 146 C44 144 30 130 28 114 Z" fill="url(#${id}-pelo)"/>
    <path d="M46 84 C64 64 102 56 138 60 C114 62 82 70 60 86 C52 92 46 98 42 104 C42 96 43 90 46 84 Z" fill="#7a5d47" opacity=".45"/>
    <path d="M70 136 C96 142 132 138 158 124" fill="none" stroke="#2a1f18" stroke-width="2" opacity=".5" stroke-linecap="round"/>
    <g class="m-pelos" stroke="#6b5140" stroke-width="1.6" stroke-linecap="round" opacity=".6"><path d="M60 70 l4 -5"/><path d="M80 60 l3 -6"/><path d="M100 55 l2 -6"/><path d="M120 54 l1 -6"/></g>
    <g class="m-cabeca">
      <circle cx="170" cy="90" r="35" fill="url(#${id}-pelo)"/>
      <path d="M196 78 C212 80 226 85 231 90 C235 94 232 100 226 101 C214 104 202 105 192 104 Z" fill="#e7a593"/>
      <path d="M206 84 q4 6 0 14 M216 87 q3 4 0 10" stroke="#d48f7c" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>
      <g class="m-focinho"><ellipse cx="229" cy="93" rx="8" ry="7" fill="#c46a5f"/><circle cx="232" cy="90.5" r="2" fill="#f6d5cc"/></g>
      <g class="m-bigode" stroke="#f4ede0" stroke-width="1.3" stroke-linecap="round" opacity=".6" fill="none"><path d="M214 98 q12 4 22 12"/><path d="M212 100 q8 8 14 18"/><path d="M214 88 q12 -4 22 -6"/></g>
      <path class="m-boca" d="M200 106 q6 5 13 1" fill="none" stroke="#e7a593" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="189" cy="100" rx="7" ry="4.5" fill="#e08f7d" opacity=".55"/>
      <g class="m-olho"><circle cx="186" cy="83" r="4.2" fill="#140e0a"/><circle class="m-brilho" cx="187.4" cy="81.6" r="1.4" fill="#fff"/></g>
      <path class="m-sobrancelha" d="M179 74 q7 -4 14 0" fill="none" stroke="#2a1f18" stroke-width="2.2" stroke-linecap="round" opacity="0"/>
      <g class="m-capacete">
        <path d="M140 68 C138 38 194 32 200 66 C182 62 160 62 140 68 Z" fill="#d4a35c"/>
        <path d="M150 55 C156 45 172 42 184 47" fill="none" stroke="#f0cf8f" stroke-width="4" stroke-linecap="round" opacity=".85"/>
        <path d="M134 70 Q170 60 206 68" fill="none" stroke="#9c7440" stroke-width="6" stroke-linecap="round"/>
        <path d="M192 53 l8 -4" stroke="#9c7440" stroke-width="7" stroke-linecap="round"/>
        <circle class="m-halo" cx="203" cy="47" r="26" fill="url(#${id}-luz)"/>
        <circle class="m-lampada" cx="203" cy="47" r="8" fill="#fff3d6" stroke="#9c7440" stroke-width="3"/>
      </g>
    </g>
    <g class="m-garra">
      <ellipse cx="178" cy="125" rx="17" ry="15" transform="rotate(-15 178 125)" fill="#eab4a2"/>
      <g fill="#f7ecd9">
        <path d="M186 111 C190 107 195 105 199 105 C196 108 193 111 190 114 Z"/>
        <path d="M191 117 C196 115 201 115 205 116 C201 118 197 120 193 121 Z"/>
        <path d="M193 124 C198 124 203 125 206 127 C202 128 197 128 193 128 Z"/>
        <path d="M191 131 C195 132 199 135 201 138 C197 137 193 136 189 134 Z"/>
        <path d="M186 136 C189 139 191 143 191 146 C188 144 185 142 183 139 Z"/>
      </g>
      <path d="M168 118 C174 114 182 115 186 120" fill="none" stroke="#d48f7c" stroke-width="2" stroke-linecap="round"/>
    </g>
  </g>
</svg>`);
}

// ---------- Luma, o vaga-lume arquivista ----------
export function lumaSVG(classe = '') {
  const id = `l${++uid}`;
  return svgDe(`
<svg xmlns="${NS}" viewBox="0 0 120 120" class="personagem luma ${classe}" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="${id}-luz" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c4"/><stop offset=".55" stop-color="#f3cf63"/><stop offset="1" stop-color="#d79b2e"/></radialGradient>
    <radialGradient id="${id}-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="l-corpo">
    <circle class="l-halo" cx="44" cy="82" r="34" fill="url(#${id}-halo)"/>
    <g class="l-asas" fill="#e9f1f0" stroke="#9fb3ad" stroke-width="1.4" opacity=".85">
      <g class="l-asa l-asa-a"><ellipse cx="52" cy="40" rx="15" ry="27" transform="rotate(-38 52 40)"/></g>
      <g class="l-asa l-asa-b"><ellipse cx="70" cy="40" rx="13" ry="24" transform="rotate(24 70 40)"/></g>
    </g>
    <ellipse class="l-luz" cx="44" cy="82" rx="20" ry="17" fill="url(#${id}-luz)"/>
    <path d="M34 72 q10 -3 20 2 M31 82 q12 -3 25 2" stroke="#c98a26" stroke-width="1.6" fill="none" opacity=".55"/>
    <ellipse cx="62" cy="66" rx="16" ry="15" fill="#514333"/>
    <path d="M56 80 l-4 10 M66 80 l1 11" stroke="#3b2c22" stroke-width="3" stroke-linecap="round"/>
    <g class="l-cabeca">
      <path class="l-antena" d="M74 38 q-2 -14 -12 -20 M82 40 q4 -14 14 -18" stroke="#3b2c22" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle class="l-ponta" cx="62" cy="18" r="3.4" fill="#f3cf63"/><circle class="l-ponta" cx="96" cy="22" r="3.4" fill="#f3cf63"/>
      <circle cx="80" cy="52" r="18" fill="#6b5545"/>
      <ellipse cx="73" cy="56" rx="4.4" ry="3" fill="#e08f7d" opacity=".55"/>
      <g class="l-olhos"><circle cx="77" cy="49" r="5.2" fill="#fff"/><circle cx="89" cy="49" r="5.2" fill="#fff"/>
        <g class="l-pupilas"><circle cx="78" cy="49.5" r="2.6" fill="#1b130e"/><circle cx="90" cy="49.5" r="2.6" fill="#1b130e"/></g></g>
      <g fill="none" stroke="#C79B58" stroke-width="1.8"><circle cx="77" cy="49" r="7"/><circle cx="89" cy="49" r="7"/><path d="M84 49 h-0.1"/><path d="M70 47 l-5 -2"/></g>
      <path class="l-boca" d="M80 60 q4 3 8 0" fill="none" stroke="#1b130e" stroke-width="1.8" stroke-linecap="round"/>
    </g>
    <g class="l-ficha">
      <rect x="66" y="70" width="30" height="22" rx="3" fill="#F4EDE0" stroke="#A07B54" stroke-width="1.6" transform="rotate(-8 81 81)"/>
      <path d="M71 77 h16 M71 82 h20 M71 87 h12" stroke="#A07B54" stroke-width="1.6" stroke-linecap="round" transform="rotate(-8 81 81)"/>
      <circle cx="68" cy="80" r="3.4" fill="#514333"/><circle cx="94" cy="76" r="3.4" fill="#514333"/>
    </g>
  </g>
</svg>`);
}

// ---------- Flint, o tatu guardião ----------
export function flintSVG(classe = '') {
  const id = `f${++uid}`;
  return svgDe(`
<svg xmlns="${NS}" viewBox="0 0 120 120" class="personagem flint ${classe}" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${id}-casco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a173"/><stop offset="1" stop-color="#8a6644"/></linearGradient>
  </defs>
  <ellipse cx="58" cy="106" rx="44" ry="5" fill="#000" opacity=".2"/>
  <g class="f-corpo">
    <path class="f-rabo" d="M16 86 q-10 4 -12 14" stroke="#8a6644" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M30 100 v6 M50 102 v5 M70 102 v5 M84 98 v7" stroke="#6b4f36" stroke-width="7" stroke-linecap="round"/>
    <path d="M14 92 C14 56 38 38 62 38 C84 38 98 54 100 78 C100 90 94 98 82 100 L26 102 C18 102 14 98 14 92 Z" fill="url(#${id}-casco)" stroke="#6b4f36" stroke-width="2"/>
    <g stroke="#6b4f36" stroke-width="2" fill="none" opacity=".85">
      <path d="M36 44 C30 62 30 84 34 100"/><path d="M50 39 C46 60 46 82 48 101"/><path d="M64 38 C62 60 62 82 64 101"/><path d="M78 42 C78 62 78 82 80 100"/>
    </g>
    <g fill="#f0d9b0" opacity=".55"><circle cx="43" cy="56" r="2"/><circle cx="57" cy="52" r="2"/><circle cx="71" cy="54" r="2"/><circle cx="43" cy="74" r="2"/><circle cx="57" cy="72" r="2"/><circle cx="71" cy="74" r="2"/></g>
    <g class="f-cabeca">
      <path d="M90 62 C100 56 110 60 116 70 C118 74 114 78 110 78 C102 80 94 80 88 78 Z" fill="#d9b48a" stroke="#6b4f36" stroke-width="2"/>
      <ellipse cx="116" cy="72" rx="3" ry="2.6" fill="#6b4f36"/>
      <path class="f-orelha" d="M92 60 C90 48 96 44 100 50 C100 54 98 58 96 61 Z" fill="#d9b48a" stroke="#6b4f36" stroke-width="2"/>
      <g class="f-olho"><circle cx="100" cy="66" r="3.2" fill="#1b130e"/><circle cx="101" cy="65" r="1.1" fill="#fff"/></g>
      <path class="f-sobrancelha" d="M95 60 l9 1" stroke="#6b4f36" stroke-width="2.2" stroke-linecap="round"/>
      <path class="f-boca" d="M104 76 q4 2 8 -1" stroke="#6b4f36" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    </g>
    <g class="f-chave">
      <circle cx="96" cy="94" r="7" fill="none" stroke="#e1b65e" stroke-width="4"/>
      <path d="M96 101 v14 M96 110 h6 M96 115 h5" stroke="#e1b65e" stroke-width="4" stroke-linecap="round"/>
      <circle cx="90" cy="92" r="4.5" fill="#d9b48a" stroke="#6b4f36" stroke-width="1.6"/>
    </g>
  </g>
</svg>`);
}

const FABRICA = { mole: toupeiraSVG, luma: lumaSVG, flint: flintSVG };
export const personagem = (quem, classe) => (FABRICA[quem] || toupeiraSVG)(classe);

// Retrato redondo com o personagem vivo dentro (falas, retornos, mapa)
export function retratoVivo(quem, classe = '') {
  const el = document.createElement('span');
  el.className = `retrato retrato-${quem} ${classe}`.trim();
  el.setAttribute('aria-hidden', 'true');
  el.append(personagem(quem, quem === 'mole' ? 'no-retrato' : ''));
  piscarAoAcaso(el);
  return el;
}

// ---------- reações ----------
const DURACAO = { feliz: 1300, pensa: 1800, fala: 1400, cava: 1600, comemora: 2400, chega: 900 };
export function reagir(el, estado) {
  if (!el) return;
  const alvo = el.classList.contains('personagem') ? el : el.querySelector('.personagem');
  if (!alvo) return;
  Object.keys(DURACAO).forEach(k => alvo.classList.remove(`r-${k}`));
  void alvo.getBoundingClientRect();
  alvo.classList.add(`r-${estado}`);
  clearTimeout(alvo._reacao);
  alvo._reacao = setTimeout(() => alvo.classList.remove(`r-${estado}`), DURACAO[estado] || 1200);
}
export function reagirTodos(estado, raiz = document) {
  raiz.querySelectorAll('.personagem').forEach(p => reagir(p, estado));
}

// Cada personagem pisca num ritmo próprio, para não piscarem todos juntos
function piscarAoAcaso(el) {
  el.style.setProperty('--piscar-atraso', `${(Math.random() * 4).toFixed(2)}s`);
  el.style.setProperty('--piscar-ciclo', `${(4 + Math.random() * 3).toFixed(2)}s`);
}
export function prepararPersonagem(el) { piscarAoAcaso(el); return el; }

// ---------- olhos que seguem o ponteiro ----------
let seguindo = false;
export function olhosSeguemPonteiro() {
  if (seguindo) return;
  seguindo = true;
  let pend = false, px = 0, py = 0;
  addEventListener('pointermove', e => {
    px = e.clientX; py = e.clientY;
    if (pend) return;
    pend = true;
    requestAnimationFrame(() => {
      pend = false;
      if (document.documentElement.classList.contains('sem-movimento')) return;
      document.querySelectorAll('.personagem').forEach(p => {
        const r = p.getBoundingClientRect();
        if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
        const cx = r.left + r.width * 0.75, cy = r.top + r.height * 0.45;
        const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 300);
        p.style.setProperty('--olho-x', `${(dx / d * 1.6 * k).toFixed(2)}px`);
        p.style.setProperty('--olho-y', `${(dy / d * 1.2 * k).toFixed(2)}px`);
      });
    });
  }, { passive: true });
}
