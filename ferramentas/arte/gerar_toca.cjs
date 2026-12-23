// Pinta a abertura, as onze câmaras e as quatro camadas de terra em img/toca/*.webp.
// Uso: node ferramentas/arte/gerar_toca.cjs [nome]   (precisa do Playwright instalado na máquina, não no jogo)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const SAIDA = path.join(__dirname, '..', '..', 'img', 'toca');
const LISTA = [['abertura', 'Toca.abertura(1.5)', 0.82], ['superficie', 'Toca.superficie(1.5)', 0.82], ['tabua', 'Toca.tabua(1)', 0.75], ...Array.from({ length: 11 }, (_, i) => [`camara-${String(i + 1).padStart(2, '0')}`, `Toca.sala(${i + 1}, 1.5)`, 0.84]), ...[1, 2, 3, 4].map(n => [`solo-${n}`, `Toca.solo(${n}, 1)`, 0.7])];
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(SAIDA, { recursive: true });
  const alvo = LISTA.filter(([n]) => !process.argv[2] || n.startsWith(process.argv[2]));
  await Promise.all([0, 1, 2].map(async w => {
    const p = await b.newPage(); await p.addScriptTag({ path: path.join(__dirname, 'guache.js') });
    for (const [n, f, q] of alvo.filter((_, i) => i % 3 === w)) {
      const url = await p.evaluate(`${f}.toDataURL('image/webp', ${q})`);
      fs.writeFileSync(path.join(SAIDA, `${n}.webp`), Buffer.from(url.split(',')[1], 'base64'));
    }
  }));
  await b.close(); console.log(`${alvo.length} pinturas em img/toca/`);
})();
