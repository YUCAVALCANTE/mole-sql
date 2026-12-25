// Pinta a Mina Funda (nível avançado) em img/mina/*.webp: catorze galerias, o salão, o poço, a gaiola, a boca e a rocha.
// Uso: node ferramentas/arte/gerar_mina.cjs [nome]   (precisa do Playwright instalado na máquina, não no jogo)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'img', 'mina');
const dois = n => String(n).padStart(2, '0');
const LISTA = [...Array.from({ length: 14 }, (_, i) => [`galeria-${dois(i + 1)}`, `Mina.galeria(${i + 1}, 1.6)`, 0.82]), ['salao', 'Mina.salao(1.4)', 0.82], ['boca', 'Mina.boca(1.3)', 0.82],
  ['poco', 'Mina.poco(1.4)', 0.8], ['gaiola', 'Mina.gaiola(2)', 0.85], ['rocha-1', 'Mina.rocha(1, 1)', 0.7], ['rocha-2', 'Mina.rocha(2, 1)', 0.7]];
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(SAIDA, { recursive: true });
  const alvo = LISTA.filter(([n]) => !process.argv[2] || n.startsWith(process.argv[2]));
  await Promise.all([0, 1].map(async w => {
    const p = await b.newPage();
    for (const f of ['guache.js', 'mina.js']) await p.addScriptTag({ path: path.join(__dirname, f) });
    for (const [n, f, q] of alvo.filter((_, i) => i % 2 === w)) {
      const url = await p.evaluate(`${f}.toDataURL('image/webp', ${q})`);
      fs.writeFileSync(path.join(SAIDA, `${n}.webp`), Buffer.from(url.split(',')[1], 'base64'));
    }
  }));
  await b.close(); console.log(`${alvo.length} pinturas em ${SAIDA}`);
})();
