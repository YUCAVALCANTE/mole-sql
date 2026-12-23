// Mole.sql: os personagens desenhados em SVG, vivos.
// Mole (toupeira, guia), Luma (vaga-lume arquivista: a luz que lê os registros) e Flint (tatu-galinha, nove cintas, guardião das câmaras).
// Traço de livro ilustrado, igual às pinturas da toca: nanquim por fora, guache por dentro.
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
    <radialGradient id="${id}-luz" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c9" stop-opacity=".95"/><stop offset=".5" stop-color="#e8c487" stop-opacity=".35"/><stop offset="1" stop-color="#e8c487" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse class="m-sombra" cx="118" cy="159" rx="96" ry="7" fill="#1E1510" opacity=".3"/>
  <g class="m-corpo" stroke-linecap="round" stroke-linejoin="round">
    <path class="m-rabo" d="M32 118C20 114 13 104 12 92C20 98 30 102 40 106Z" fill="#6A6070" stroke="#1E1510" stroke-width="2.4"/>
    <path d="M58 142C48 146 42 152 40 158H84C90 152 88 144 80 141Z" fill="#E7A08E" stroke="#1E1510" stroke-width="2.4"/><path d="M46 156l-7 2M56 157l-5 3M67 157l-3 3" stroke="#F7ECD9" stroke-width="3"/>
    <path d="M28 126C20 92 46 66 88 58C122 51 158 54 180 68C194 78 198 100 188 118C174 138 128 151 86 149C54 148 32 142 28 126Z" fill="#514958" stroke="#1E1510" stroke-width="2.8"/>
    <path d="M40 104C50 78 84 64 126 62C148 61 160 64 170 70C132 68 86 78 62 96C52 104 46 112 44 122C39 117 38 111 40 104Z" fill="#7D7386"/>
    <path d="M34 128C44 146 92 150 130 142C158 136 178 126 186 116C184 132 142 149 90 149C56 148 36 142 34 128Z" fill="#37303D"/>
    <g class="m-pelos" fill="none" stroke="#A79CAF" stroke-width="1.7" opacity=".85"><path d="M58 88l8 -7M70 80l8 -6M84 74l9 -5M99 69l9 -4M66 96l8 -7M80 88l9 -6M96 82l9 -5M113 77l9 -3M128 70l9 -2"/></g>
    <g fill="none" stroke="#1E1510" stroke-width="1.5" opacity=".55"><path d="M62 134l9 -5M76 138l9 -6M91 139l9 -6M106 138l9 -6M121 135l9 -6M54 126l8 -5M70 126l8 -5M86 128l8 -6M102 127l8 -6"/></g>
    <g class="m-cabeca">
      <path d="M150 60C176 58 196 70 206 88L200 116C184 128 162 128 150 118C140 106 140 76 150 60Z" fill="#514958"/>
      <path d="M152 60C176 58 196 70 206 88M200 116C190 124 178 127 168 126" fill="none" stroke="#1E1510" stroke-width="2.8"/>
      <path d="M160 68C178 68 190 76 198 88C186 80 174 77 160 78Z" fill="#7D7386"/>
      <path d="M196 84C208 84 224 90 233 97C239 102 237 110 230 111C218 114 206 117 194 117C188 106 189 94 196 84Z" fill="#EBA592" stroke="#1E1510" stroke-width="2.6"/>
      <path d="M198 89C208 89 220 93 229 99C216 97 206 97 196 99Z" fill="#F8CDBD"/>
      <path d="M207 91q4 6 1 13M215 94q3 5 1 10" stroke="#B9634F" stroke-width="1.6" fill="none"/>
      <g class="m-focinho"><path d="M226 95C234 94 240 100 239 106C238 112 230 114 226 110C222 106 222 98 226 95Z" fill="#C9584C" stroke="#1E1510" stroke-width="2.4"/><circle cx="233" cy="100" r="2.1" fill="#FBE0D6"/></g>
      <g class="m-bigode" stroke="#F4EDE0" stroke-width="1.5" opacity=".9" fill="none"><path d="M212 108q12 4 20 14"/><path d="M208 110q7 8 11 19"/><path d="M212 90q10 -8 22 -10"/></g>
      <path class="m-boca" d="M198 115q8 5 17 -1" fill="none" stroke="#1E1510" stroke-width="2.2"/>
      <g class="m-olho"><circle cx="187" cy="90" r="4.6" fill="#120C09"/><circle class="m-brilho" cx="188.600" cy="88.400" r="1.600" fill="#fff"/></g>
      <path class="m-sobrancelha" d="M180 81q7 -4 14 1" fill="none" stroke="#1E1510" stroke-width="2.6" opacity="0"/>
      <g class="m-capacete">
        <path d="M143 70C141 40 192 34 201 70C184 63 160 63 143 70Z" fill="#E0A84A" stroke="#1E1510" stroke-width="2.6"/>
        <path d="M152 58C158 47 174 44 186 50C174 50 162 54 156 62Z" fill="#F9DB94"/><path d="M174 41C180 47 182 55 182 64" fill="none" stroke="#A8712C" stroke-width="2.200"/>
        <path d="M135 74Q170 60 209 72L208 78Q170 67 137 80Z" fill="#C98A34" stroke="#1E1510" stroke-width="2.400"/>
        <circle class="m-halo" cx="206" cy="52" r="26" fill="url(#${id}-luz)"/>
        <path d="M190 50h9v11h-7z" fill="#8A5F3A" stroke="#1E1510" stroke-width="2.200"/>
        <circle class="m-lampada" cx="205" cy="54" r="8.500" fill="#FFF3CE" stroke="#1E1510" stroke-width="2.600"/>
      </g>
      <path d="M148 116C156 126 172 130 184 126L180 137C166 140 150 134 143 123Z" fill="#B4573A" stroke="#1E1510" stroke-width="2.400"/>
    </g>
    <path d="M148 128C142 136 134 146 122 150L112 140C124 136 134 128 138 118Z" fill="#B4573A" stroke="#1E1510" stroke-width="2.400"/>
    <g class="m-garra">
      <path d="M152 122C150 110 164 104 176 108C190 112 196 124 191 135C186 146 168 148 158 140C154 136 152 130 152 122Z" fill="#EBA592" stroke="#1E1510" stroke-width="2.600"/>
      <path d="M160 116C168 110 180 113 185 121C176 116 168 117 162 123Z" fill="#F8CDBD"/>
      <g fill="#FBF1DC" stroke="#1E1510" stroke-width="2"><path d="M178 110C186 102 196 99 203 100C200 107 193 113 185 117Z"/><path d="M187 118C196 113 206 113 212 116C207 122 198 125 190 125Z"/><path d="M191 127C200 125 209 128 214 133C207 137 198 137 190 134Z"/><path d="M188 135C196 136 203 142 206 148C198 149 189 146 183 141Z"/><path d="M180 142C187 145 191 151 191 157C184 156 177 151 173 145Z"/></g>
      <path d="M165 130q5 5 12 4" fill="none" stroke="#B9634F" stroke-width="2"/>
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
  <g class="l-corpo" stroke-linecap="round" stroke-linejoin="round">
    <circle class="l-halo" cx="34" cy="80" r="34" fill="url(#${id}-halo)"/>
    <g class="l-asas" fill="#E4EFE8" stroke="#1E1510" stroke-width="1.7">
      <g class="l-asa l-asa-a"><path d="M68 56C54 36 30 24 14 28C14 44 38 60 64 64Z" opacity=".82"/><path d="M64 60C48 48 34 40 20 34M58 59C46 54 36 50 26 46" fill="none" stroke-width="1" opacity=".6"/></g>
      <g class="l-asa l-asa-b"><path d="M72 54C66 30 52 10 36 6C32 22 46 44 66 60Z" opacity=".9"/><path d="M69 56C60 38 50 24 40 14M66 58C56 46 48 36 40 28" fill="none" stroke-width="1" opacity=".6"/></g>
    </g>
    <path class="l-luz" d="M54 66C40 64 24 70 17 82C14 90 20 97 30 96C42 95 54 88 60 80Z" fill="url(#${id}-luz)" stroke="#1E1510" stroke-width="2.200"/>
    <path d="M28 73C26 80 28 89 33 95M39 68C37 76 40 86 45 91" stroke="#B26A1C" stroke-width="1.800" fill="none"/>
    <path d="M22 80C26 75 32 72 38 71" stroke="#FFFBE0" stroke-width="2.600" fill="none"/>
    <path d="M54 66C62 58 74 56 82 60C86 68 82 78 72 82C64 86 56 84 52 80Z" fill="#5A3D35" stroke="#1E1510" stroke-width="2.200"/>
    <path d="M60 83l-5 10l-6 2M68 84l0 10l-5 4" stroke="#1E1510" stroke-width="2.600" fill="none"/>
    <path d="M70 55C58 46 50 30 52 18C66 20 80 34 84 50Z" fill="#4A3440" stroke="#1E1510" stroke-width="2.200"/><path d="M53 20C64 26 76 38 81 50" stroke="#E0A84A" stroke-width="2.600" fill="none"/>
    <g class="l-cabeca">
      <path class="l-antena" d="M96 48C98 34 106 26 116 24M90 46C88 34 92 22 100 14" stroke="#1E1510" stroke-width="2.400" fill="none"/>
      <circle cx="93" cy="60" r="14" fill="#6B4A3E" stroke="#1E1510" stroke-width="2.200"/>
      <path d="M72 62C70 46 82 38 95 42C102 44 105 50 104 54C94 51 82 54 72 62Z" fill="#D9694F" stroke="#1E1510" stroke-width="2.200"/><path d="M82 52C84 46 92 45 96 48" fill="none" stroke="#F6B49A" stroke-width="2.400"/>
      <g class="l-olhos"><circle cx="93" cy="60" r="5.600" fill="#FFF9EC" stroke="#1E1510" stroke-width="1.600"/><circle cx="103" cy="60" r="4.800" fill="#FFF9EC" stroke="#1E1510" stroke-width="1.600"/>
        <g class="l-pupilas"><circle cx="94.500" cy="60.500" r="2.600" fill="#1b130e"/><circle cx="104" cy="60.500" r="2.300" fill="#1b130e"/></g></g>
      <path class="l-boca" d="M95 69q4 3 8 0" fill="none" stroke="#1E1510" stroke-width="2"/>
    </g>
    <g class="l-ficha">
      <path d="M72 80l31 -5l4 23l-31 5z" fill="#F4EDE0" stroke="#1E1510" stroke-width="2.200"/>
      <path d="M78 85l19 -3M79 90l22 -3.500M80 95l14 -2" stroke="#8A5F3A" stroke-width="1.800"/>
      <path d="M78 76l-3 9M97 74l7 7" stroke="#1E1510" stroke-width="3"/>
    </g>
  </g>
</svg>`);
}

// ---------- Flint, o tatu guardião ----------
export function flintSVG(classe = '') {
  const id = `f${++uid}`;
  return svgDe(`
<svg xmlns="${NS}" viewBox="0 0 120 120" class="personagem flint ${classe}" aria-hidden="true" focusable="false">
  <ellipse cx="60" cy="108" rx="52" ry="4.500" fill="#1E1510" opacity=".28"/>
  <g class="f-corpo" stroke-linecap="round" stroke-linejoin="round">
    <path class="f-rabo" d="M20 80C10 84 4 94 2 107C10 104 20 98 27 92Z" fill="#B98D5F" stroke="#1E1510" stroke-width="2.200"/><path d="M14 86l5 9M8 94l4 7" stroke="#1E1510" stroke-width="1.500"/>
    <path d="M28 94l-3 12h12l2 -10M74 94l1 12h12l-3 -13" fill="#9A7049" stroke="#1E1510" stroke-width="2.200"/><path d="M26 107l-2 1M31 107v1M76 107v1M81 107v1M86 107l1 1" stroke="#F7ECD9" stroke-width="2.600"/>
    <path d="M16 92C10 58 32 36 58 36C78 36 92 52 92 82C92 92 88 98 80 98H26C20 98 17 96 16 92Z" fill="#C89A66" stroke="#1E1510" stroke-width="2.400"/>
    <path d="M20 76C22 54 38 42 58 41C68 41 76 46 82 56C70 48 50 48 38 58C30 65 27 74 28 88C22 88 19 82 20 76Z" fill="#E6C08C"/>
    <g stroke="#1E1510" stroke-width="1.700" fill="none"><path d="M36 43C30 58 30 80 34 98"/><path d="M41 40C36 56 36 80 39 98"/><path d="M46 38C42 56 42 80 44 98"/><path d="M51 37C48 56 48 80 50 98"/><path d="M57 36C55 56 55 80 56 98"/><path d="M62 36C61 56 61 80 62 98"/><path d="M67 38C67 58 67 80 68 98"/></g>
    <g fill="none" stroke="#7A5232" stroke-width="1.600"><path d="M21 66l3 -3l3 3l-3 3zM20 78l3 -3l3 3l-3 3zM26 56l3 -3l2 4l-3 3zM74 52l3 -3l3 3l-3 3zM76 64l3 -3l3 3l-3 3zM75 77l3 -3l3 3l-3 3zM84 71l2 -3l3 3l-2 3zM82 86l3 -3l3 3l-3 3z"/></g>
    <g fill="#8A5F3A"><circle cx="38.500" cy="70" r="1.300"/><circle cx="43.500" cy="64" r="1.300"/><circle cx="48.500" cy="70" r="1.300"/><circle cx="54" cy="64" r="1.300"/><circle cx="59.500" cy="70" r="1.300"/><circle cx="64.500" cy="64" r="1.300"/><circle cx="43" cy="84" r="1.300"/><circle cx="54" cy="84" r="1.300"/><circle cx="64.500" cy="84" r="1.300"/></g>
    <g class="f-cabeca">
      <path class="f-orelha" d="M91 58C86 46 87 36 92 33C98 37 99 48 97 58Z" fill="#E7A98F" stroke="#1E1510" stroke-width="2.200"/><path d="M98 58C97 46 101 37 106 36C109 42 107 52 103 60Z" fill="#D98F76" stroke="#1E1510" stroke-width="2.200"/>
      <path d="M84 70C86 58 98 54 105 60C110 66 114 74 119 82C121 87 117 91 112 89C102 88 92 88 86 84C83 80 83 75 84 70Z" fill="#D9AE7C" stroke="#1E1510" stroke-width="2.300"/>
      <path d="M90 66C96 60 103 62 106 68C100 66 94 68 90 72Z" fill="#F3D5A4"/>
      <path d="M115 81C120 82 121 88 116 89C112 89 111 83 115 81Z" fill="#7A3F35" stroke="#1E1510" stroke-width="1.700"/>
      <g class="f-olho"><circle cx="100" cy="72" r="3.500" fill="#120C09"/><circle cx="101.200" cy="70.800" r="1.200" fill="#fff"/></g>
      <path class="f-sobrancelha" d="M94 66l9 0" stroke="#1E1510" stroke-width="2.400"/>
      <path class="f-boca" d="M102 85q5 2 9 0" stroke="#1E1510" stroke-width="1.900" fill="none"/>
    </g>
    <g class="f-chave">
      <circle cx="97" cy="96" r="6.500" fill="none" stroke="#1E1510" stroke-width="7"/><path d="M97 103v13M97 111h6M97 116h5" stroke="#1E1510" stroke-width="7"/>
      <circle cx="97" cy="96" r="6.500" fill="none" stroke="#F0BE55" stroke-width="3.400"/><path d="M97 103v13M97 111h6M97 116h5" stroke="#F0BE55" stroke-width="3.400"/>
      <path d="M84 92C86 88 92 88 94 92C94 97 88 99 85 97Z" fill="#D9AE7C" stroke="#1E1510" stroke-width="2"/>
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
