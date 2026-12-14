// Mole.sql: os lugares do jogo, desenhados em SVG.
// cenaToca(): a tela inicial, um corte de terra com a superfície em cima, raízes, pedras e,
// lá embaixo, a câmara do arquivo onde Mole, Luma e Flint trabalham (os personagens ficam por cima, vivos).
// desenharTunel(): o túnel do mapa, recalculado a partir da posição real de cada câmara.

const NS = 'http://www.w3.org/2000/svg';
function svgDe(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

// Pedrinhas espalhadas sempre no mesmo lugar (sem Math.random, para a cena não mudar a cada visita)
function pedras(n, x0, x1, y0, y1, semente, cores) {
  let s = semente, out = '';
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), rx = 3 + r() * 9, ry = rx * (0.55 + r() * 0.3);
    out += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${cores[i % cores.length]}" transform="rotate(${(r() * 50 - 25).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }
  return out;
}

export function cenaToca() {
  return svgDe(`
<svg xmlns="${NS}" class="cena-svg" viewBox="0 0 1200 660" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="c-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d3a3c"/><stop offset="1" stop-color="#7d6a4c"/></linearGradient>
    <linearGradient id="c-solo1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e5641"/><stop offset="1" stop-color="#5c4836"/></linearGradient>
    <linearGradient id="c-solo2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#514333"/><stop offset="1" stop-color="#43372a"/></linearGradient>
    <linearGradient id="c-solo3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3026"/><stop offset="1" stop-color="#2a2119"/></linearGradient>
    <radialGradient id="c-camara" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#7a5e3f"/><stop offset=".45" stop-color="#4f3e2d"/><stop offset="1" stop-color="#2e241b"/></radialGradient>
    <radialGradient id="c-lampada" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".75"/><stop offset=".4" stop-color="#e8c487" stop-opacity=".25"/><stop offset="1" stop-color="#e8c487" stop-opacity="0"/></radialGradient>
    <pattern id="c-grao" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="4" cy="6" r="1.1" fill="#000" opacity=".18"/><circle cx="16" cy="15" r=".9" fill="#fff" opacity=".07"/><circle cx="10" cy="21" r=".8" fill="#000" opacity=".14"/></pattern>
  </defs>

  <!-- superfície -->
  <rect width="1200" height="120" fill="url(#c-ceu)"/>
  <g class="c-estrelas" fill="#f4ede0"><circle cx="90" cy="26" r="1.6"/><circle cx="260" cy="48" r="1.2"/><circle cx="420" cy="20" r="1.4"/><circle cx="760" cy="34" r="1.2"/><circle cx="980" cy="22" r="1.6"/><circle cx="1120" cy="52" r="1.1"/></g>
  <circle cx="1040" cy="52" r="20" fill="#f4e6c4" opacity=".9"/><circle cx="1032" cy="46" r="20" fill="#3a4441" opacity=".0"/>
  <path d="M0 112 Q150 98 300 108 T600 104 T900 110 T1200 104 V140 H0 Z" fill="#71856A"/>
  <g stroke="#8fa486" stroke-width="3" stroke-linecap="round" fill="none" class="c-capim">
    <path d="M60 110 l-4 -16 M66 110 l2 -18 M72 110 l6 -14"/><path d="M340 106 l-3 -14 M346 106 l3 -17 M352 106 l7 -12"/>
    <path d="M700 106 l-5 -15 M706 106 l1 -19 M712 106 l6 -13"/><path d="M1080 104 l-4 -14 M1086 104 l2 -17"/>
  </g>
  <g class="c-flor"><path d="M520 106 v-22" stroke="#8fa486" stroke-width="3"/><circle cx="520" cy="80" r="7" fill="#e8c487"/><circle cx="520" cy="80" r="3" fill="#a0603d"/></g>
  <g class="c-flor c-flor2"><path d="M880 108 v-18" stroke="#8fa486" stroke-width="3"/><circle cx="880" cy="88" r="6" fill="#e7a593"/><circle cx="880" cy="88" r="2.6" fill="#f4ede0"/></g>
  <!-- montinho de terra da entrada -->
  <path d="M150 112 C170 74 250 70 272 112 Z" fill="#7a5f47"/><path d="M168 104 C186 84 232 82 252 102" stroke="#93755a" stroke-width="5" fill="none" stroke-linecap="round"/>

  <!-- camadas de solo -->
  <path d="M0 128 Q200 118 420 130 T820 126 T1200 132 V660 H0 Z" fill="url(#c-solo1)"/>
  <path d="M0 250 Q240 232 480 248 T900 240 T1200 252 V660 H0 Z" fill="url(#c-solo2)"/>
  <path d="M0 400 Q260 384 520 398 T980 390 T1200 402 V660 H0 Z" fill="url(#c-solo3)"/>
  <rect y="120" width="1200" height="540" fill="url(#c-grao)"/>
  <g>${pedras(26, 10, 1190, 140, 240, 7, ['#866a50', '#5e4a38', '#9a7e60'])}</g>
  <g>${pedras(22, 10, 1190, 262, 390, 21, ['#6b5641', '#463a2c', '#7c6550'])}</g>
  <g>${pedras(20, 10, 1190, 410, 590, 43, ['#4d3f31', '#33291f', '#5c4a39'])}</g>

  <!-- raízes descendo da grama -->
  <g class="c-raizes" stroke="#9c7a56" stroke-linecap="round" fill="none" opacity=".75">
    <path d="M70 118 C76 160 58 190 68 236 M68 180 c-14 10 -18 22 -20 34" stroke-width="4"/>
    <path d="M346 112 C352 150 336 178 344 214 M344 160 c12 8 16 18 18 30" stroke-width="3.5"/>
    <path d="M706 112 C700 156 720 186 712 230 c-4 22 6 40 2 58" stroke-width="4"/>
    <path d="M1084 110 C1090 150 1072 176 1080 222" stroke-width="3.5"/>
  </g>

  <!-- fóssil de concha e uma minhoca que passeia -->
  <g transform="translate(1010 470)" opacity=".55" fill="none" stroke="#b39674" stroke-width="2"><path d="M0 0 a12 12 0 1 1 12 12 a18 18 0 1 1 -18 -18 a26 26 0 1 1 26 26"/></g>
  <g class="c-minhoca"><path d="M960 196 c10 -8 20 8 30 0 s20 8 30 0" stroke="#d9907e" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="1021" cy="195" r="1.6" fill="#2a2119"/></g>

  <!-- túnel da entrada até a câmara -->
  <path d="M211 112 C214 170 260 214 330 250 C390 280 410 320 430 352" stroke="#241c15" stroke-width="44" fill="none" stroke-linecap="round"/>
  <path d="M211 112 C214 170 260 214 330 250 C390 280 410 320 430 352" stroke="#3a2e23" stroke-width="30" fill="none" stroke-linecap="round"/>
  <!-- segundo túnel, em direção às câmaras mais fundas -->
  <path d="M960 470 C1030 500 1080 540 1140 600" stroke="#241c15" stroke-width="40" fill="none" stroke-linecap="round"/>
  <path d="M960 470 C1030 500 1080 540 1140 600" stroke="#3a2e23" stroke-width="26" fill="none" stroke-linecap="round" stroke-dasharray="2 14"/>

  <!-- câmara do arquivo -->
  <path d="M250 560 C230 470 290 360 420 330 C540 300 700 296 820 318 C950 342 1000 430 990 520 C985 556 960 580 920 586 L300 590 C270 588 254 578 250 560 Z" fill="#1d1712"/>
  <path d="M266 556 C250 474 304 372 424 344 C540 316 700 312 816 332 C936 354 980 434 972 516 C968 548 948 568 914 572 L304 576 C280 574 270 566 266 556 Z" fill="url(#c-camara)"/>
  <!-- raízes que atravessam o teto -->
  <g stroke="#a8865f" stroke-linecap="round" fill="none"><path d="M560 318 c2 16 -6 26 -2 42" stroke-width="3"/><path d="M740 316 c-4 12 4 22 0 36 c-2 8 2 14 0 20" stroke-width="3"/></g>
  <!-- lampião pendurado -->
  <g class="c-lampiao"><path d="M650 312 v40" stroke="#6b4f36" stroke-width="3"/><circle class="c-luz" cx="650" cy="372" r="120" fill="url(#c-lampada)"/><path d="M638 352 h24 l-4 30 h-16 Z" fill="#d4a35c" stroke="#6b4f36" stroke-width="3"/><circle cx="650" cy="368" r="7" fill="#fff3d6"/></g>
  <!-- estantes do arquivo -->
  <g class="c-estante">
    <rect x="470" y="386" width="250" height="150" rx="6" fill="#5a4330" stroke="#3a2a1d" stroke-width="4"/>
    <path d="M474 436 h242 M474 486 h242" stroke="#3a2a1d" stroke-width="5"/>
    <g fill="#e9dcc3" stroke="#a07b54" stroke-width="1.5">
      <rect x="482" y="398" width="34" height="34" rx="3"/><rect x="522" y="404" width="28" height="28" rx="3" fill="#c79b58"/><rect x="556" y="398" width="34" height="34" rx="3"/><rect x="596" y="400" width="40" height="32" rx="3" fill="#71856a"/><rect x="642" y="398" width="30" height="34" rx="3"/><rect x="678" y="404" width="32" height="28" rx="3" fill="#c79b58"/>
      <rect x="482" y="448" width="44" height="34" rx="3" fill="#a07b54"/><rect x="532" y="452" width="30" height="30" rx="3"/><rect x="568" y="448" width="34" height="34" rx="3"/><rect x="608" y="452" width="28" height="30" rx="3" fill="#71856a"/><rect x="642" y="448" width="34" height="34" rx="3"/><rect x="682" y="452" width="28" height="30" rx="3"/>
      <rect x="482" y="498" width="30" height="34" rx="3"/><rect x="518" y="500" width="40" height="32" rx="3" fill="#c79b58"/><rect x="564" y="498" width="34" height="34" rx="3"/><rect x="604" y="502" width="30" height="30" rx="3"/><rect x="640" y="498" width="34" height="34" rx="3" fill="#a07b54"/><rect x="680" y="500" width="30" height="32" rx="3"/>
    </g>
    <g fill="#7d5d3b"><circle cx="499" cy="415" r="2.4"/><circle cx="573" cy="415" r="2.4"/><circle cx="657" cy="415" r="2.4"/><circle cx="550" cy="465" r="2.4"/><circle cx="585" cy="465" r="2.4"/><circle cx="659" cy="465" r="2.4"/><circle cx="497" cy="515" r="2.4"/><circle cx="581" cy="515" r="2.4"/><circle cx="619" cy="517" r="2.4"/></g>
  </g>
  <!-- mesa com fichas -->
  <g class="c-mesa"><rect x="750" y="500" width="150" height="14" rx="4" fill="#7a5a3b"/><path d="M764 514 v56 M886 514 v56" stroke="#5a4330" stroke-width="8" stroke-linecap="round"/>
    <g transform="rotate(-6 800 492)"><rect x="770" y="480" width="50" height="22" rx="2" fill="#f4ede0"/><path d="M776 488 h36 M776 494 h26" stroke="#a07b54" stroke-width="2"/></g>
    <g transform="rotate(5 850 490)"><rect x="828" y="478" width="50" height="22" rx="2" fill="#efe2c9"/><path d="M834 486 h34 M834 492 h22" stroke="#a07b54" stroke-width="2"/></g>
  </g>
  <!-- chão da câmara -->
  <path d="M290 574 C420 560 800 560 940 572" stroke="#5f4a37" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
  <!-- terra caindo do teto -->
  <g class="c-terra" fill="#b39674"><circle cx="560" cy="360" r="2.4"/><circle cx="566" cy="352" r="1.8"/><circle cx="742" cy="372" r="2.2"/></g>
  <!-- onde cada personagem fica (os personagens vivos são posicionados por cima destas âncoras) -->
  <rect class="ancora" data-ator="mole" x="286" y="372" width="300" height="212" fill="none"/>
  <rect class="ancora" data-ator="luma" x="716" y="318" width="112" height="112" fill="none"/>
  <rect class="ancora" data-ator="flint" x="842" y="452" width="124" height="124" fill="none"/>
</svg>`);
}

// Põe cada personagem (botão .ator-<nome>) exatamente sobre a âncora dele, qualquer que seja o recorte da cena.
export function posicionarAtores(cena) {
  const base = cena.getBoundingClientRect();
  cena.querySelectorAll('.ancora').forEach(a => {
    const ator = cena.querySelector(`.ator-${a.dataset.ator}`);
    if (!ator) return;
    const r = a.getBoundingClientRect();
    ator.style.left = `${(r.left - base.left).toFixed(1)}px`;
    ator.style.top = `${(r.top - base.top).toFixed(1)}px`;
    ator.style.width = `${r.width.toFixed(1)}px`;
    ator.style.height = `${r.height.toFixed(1)}px`;
  });
}

// ---------- túnel do mapa ----------
// Liga o montinho da superfície ao centro de cada câmara, numa curva que serpenteia.
// Até a câmara atual, túnel escavado; dali para baixo, só a marca pontilhada do que falta cavar.
export function desenharTunel(mapa) {
  const svg = mapa.querySelector('.tunel');
  if (!svg) return;
  const caixa = mapa.getBoundingClientRect();
  const w = Math.round(caixa.width), hgt = Math.round(mapa.scrollHeight);
  if (!w || !hgt) return;
  svg.setAttribute('viewBox', `0 0 ${w} ${hgt}`);
  svg.setAttribute('width', w); svg.setAttribute('height', hgt);
  const entrada = mapa.querySelector('.superficie-entrada');
  const pts = [];
  if (entrada) { const r = entrada.getBoundingClientRect(); pts.push({ x: r.left - caixa.left + r.width / 2, y: r.bottom - caixa.top - 6, cavado: true }); }
  mapa.querySelectorAll('.camara-forma').forEach(el => {
    const r = el.getBoundingClientRect();
    pts.push({ x: r.left - caixa.left + r.width / 2, y: r.top - caixa.top + Math.min(70, r.height / 2), cavado: el.closest('.camara').dataset.cavado === 'sim' });
  });
  const curva = (a, b) => { const my = (a.y + b.y) / 2; return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${a.x.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`; };
  let feito = '', falta = '';
  for (let i = 1; i < pts.length; i++) {
    const d = curva(pts[i - 1], pts[i]);
    if (pts[i].cavado) feito += d + ' '; else falta += d + ' ';
  }
  svg.replaceChildren(
    caminho(feito, 'tunel-borda'), caminho(feito, 'tunel-oco'), caminho(feito, 'tunel-pegadas'),
    caminho(falta, 'tunel-falta'));
}
function caminho(d, classe) {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d || 'M0 0'); p.setAttribute('class', classe); p.setAttribute('fill', 'none');
  return p;
}

// Pedras que cobrem as câmaras ainda não escavadas
export function rochas() {
  return svgDe(`
<svg xmlns="${NS}" class="rochas" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <path d="M0 120 L0 70 C20 50 44 58 60 40 C80 18 110 30 128 24 C150 16 170 34 196 28 C222 22 240 44 262 40 C284 36 300 56 300 70 L300 120 Z" fill="#4a3d30"/>
  <path d="M30 120 C40 92 70 84 92 96 C110 74 150 76 166 98 C186 82 222 88 236 104 C252 96 280 104 290 120 Z" fill="#5a4a3a"/>
  <g fill="#6b5846"><ellipse cx="84" cy="66" rx="22" ry="12"/><ellipse cx="200" cy="58" rx="26" ry="13"/><ellipse cx="146" cy="96" rx="20" ry="10"/></g>
  <g stroke="#2a2119" stroke-width="2" fill="none" opacity=".5"><path d="M70 62 l12 6 M190 54 l18 4 M138 92 l14 6"/></g>
</svg>`);
}
