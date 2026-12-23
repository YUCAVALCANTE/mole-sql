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

// A pintura (terra, árvore, túneis e a sala do arquivo) está em img/toca/abertura.webp,
// feita por ferramentas/arte/guache.js. Aqui ficam só as partes que se mexem e o lugar de cada personagem.
export function cenaToca() {
  return svgDe(`
<svg xmlns="${NS}" class="cena-svg" viewBox="0 0 1200 660" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs><radialGradient id="c-lampada"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".55"/><stop offset=".4" stop-color="#e8c487" stop-opacity=".2"/><stop offset="1" stop-color="#e8c487" stop-opacity="0"/></radialGradient></defs>
  <image href="img/toca/abertura.webp" width="1200" height="660"/>
  <g class="c-estrelas" fill="#fff6dc"><circle cx="90" cy="26" r="1.8"/><circle cx="330" cy="44" r="1.5"/><circle cx="470" cy="20" r="1.8"/><circle cx="860" cy="34" r="1.5"/><circle cx="960" cy="22" r="1.8"/><circle cx="1140" cy="48" r="1.5"/></g>
  <circle class="c-luz" cx="650" cy="356" r="150" fill="url(#c-lampada)"/>
  <g class="c-terra" fill="#c7ab82"><circle cx="560" cy="360" r="2.4"/><circle cx="566" cy="352" r="1.8"/><circle cx="762" cy="372" r="2.2"/></g>
  <!-- onde cada personagem fica (os personagens vivos são posicionados por cima destas âncoras) -->
  <rect class="ancora" data-ator="mole" x="286" y="376" width="300" height="212" fill="none"/>
  <rect class="ancora" data-ator="luma" x="716" y="322" width="118" height="118" fill="none"/>
  <rect class="ancora" data-ator="flint" x="826" y="456" width="128" height="128" fill="none"/>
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
  if (entrada) { const r = entrada.getBoundingClientRect(); pts.push({ x: r.left - caixa.left + r.width / 2, y: r.top - caixa.top, fim: r.top - caixa.top, cavado: true }); }
  mapa.querySelectorAll('.camara-forma').forEach(el => {
    const r = el.getBoundingClientRect();
    pts.push({ x: r.left - caixa.left + r.width / 2, y: r.top - caixa.top + r.height * 0.3, fim: r.bottom - caixa.top - r.height * 0.3, cavado: el.closest('.camara').dataset.cavado === 'sim' });
  });
  // sai do chão de uma câmara e entra pelo teto da seguinte
  let lado = 1;
  const curva = (p, b) => { const a = { x: p.x, y: p.fim }; const my = (a.y + b.y) / 2;
    if (w < 600) { const v = w * 0.62 * (lado = -lado); return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${(a.x + v).toFixed(1)} ${(a.y * 0.6 + b.y * 0.4).toFixed(1)} ${(b.x - v).toFixed(1)} ${(a.y * 0.2 + b.y * 0.8).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`; } // no celular o túnel serpenteia
    return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${a.x.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`; };
  let feito = '', falta = '';
  for (let i = 1; i < pts.length; i++) {
    const d = curva(pts[i - 1], pts[i]);
    if (pts[i].cavado) feito += d + ' '; else falta += d + ' ';
  }
  svg.replaceChildren(
    caminho(feito, 'tunel-borda'), caminho(feito, 'tunel-oco'),
    caminho(falta, 'tunel-falta'), torroes(feito));
}
// torrões de terra dos dois lados do túnel, sempre nos mesmos lugares
function torroes(d) {
  const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'torroes');
  if (!d) return g;
  let s = 11;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  d.trim().split(/(?=M)/).forEach(trecho => {
    const p = caminho(trecho, ''); const total = p.getTotalLength();
    for (let k = 0; k < total; k += 17) {
      const a = p.getPointAtLength(k), b = p.getPointAtLength(Math.min(total, k + 2)), ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      for (const lado of [-1, 1]) {
        const e = document.createElementNS(NS, 'ellipse'), raio = 6 + r() * 7, longe = lado * (22 + r() * 5);
        e.setAttribute('cx', (a.x + Math.cos(ang) * longe).toFixed(1)); e.setAttribute('cy', (a.y + Math.sin(ang) * longe).toFixed(1));
        e.setAttribute('rx', raio.toFixed(1)); e.setAttribute('ry', (raio * 0.72).toFixed(1)); e.setAttribute('class', `torrao-${Math.floor(r() * 4)}`);
        g.append(e);
      }
      // pegadas do Mole no chão do túnel, um passo de cada lado
      if (k % 34 === 0) {
        const e = document.createElementNS(NS, 'ellipse'), lado = k % 68 ? 6 : -6;
        e.setAttribute('cx', (a.x + Math.cos(ang) * lado).toFixed(1)); e.setAttribute('cy', (a.y + Math.sin(ang) * lado).toFixed(1));
        e.setAttribute('rx', 4.2); e.setAttribute('ry', 2.4); e.setAttribute('class', 'pegada');
        e.setAttribute('transform', `rotate(${(ang * 180 / Math.PI - 90).toFixed(0)} ${e.getAttribute('cx')} ${e.getAttribute('cy')})`);
        g.append(e);
      }
    }
  });
  return g;
}
function caminho(d, classe) {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d || 'M0 0'); p.setAttribute('class', classe); p.setAttribute('fill', 'none');
  return p;
}
