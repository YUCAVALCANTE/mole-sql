// Verificação sem dependências: roda com `node testes/verificar.mjs`.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(raiz, 'ementa', 'index.html'), 'utf8');
const falhas = [];
const checar = (ok, msg) => { if (!ok) falhas.push(msg); };

// 1. Todo texto em português tem versão em inglês, e vice-versa.
const pt = (html.match(/data-pt="/g) || []).length;
const en = (html.match(/data-en="/g) || []).length;
checar(pt === en, `textos PT (${pt}) e EN (${en}) não batem`);
for (const m of html.matchAll(/<[^>]+>/g)) {
  const tag = m[0];
  if (tag.includes('data-pt=') !== tag.includes('data-en=')) falhas.push(`tag sem par de idioma: ${tag.slice(0, 80)}`);
  if (tag.includes('data-pt-aria=') !== tag.includes('data-en-aria=')) falhas.push(`aria sem par de idioma: ${tag.slice(0, 80)}`);
}

// 2. A ementa tem os 10 mundos do GDD, no mapa e na tabela.
const mundos = ['Archive', 'Chambers', 'Search', 'Relations', 'Aggregate', 'Deep Query', 'Blueprint', 'Integrity', 'Index', 'Beyond SQL'];
checar((html.match(/class="camara camara-/g) || []).length === 10, 'o mapa não tem 10 câmaras');
for (const m of mundos) checar(html.includes(`<th scope="row" lang="en">${m}</th>`), `tabela sem o mundo ${m}`);

// 3. Arquivos locais citados existem.
for (const m of html.matchAll(/(?:href|src)="([^"#:?]+)(?:\?[^"]*)?"/g)) {
  const caminho = m[1];
  if (caminho.startsWith('/') || caminho === '../') continue;
  checar(existsSync(join(raiz, 'ementa', caminho)), `arquivo citado não existe: ${caminho}`);
}
// 3b. A raiz abre o jogo e /jogar/ só redireciona para ela; os arquivos citados pela raiz existem.
const jogo = readFileSync(join(raiz, 'index.html'), 'utf8');
checar(jogo.includes('js/jogo/app.js'), 'a raiz não abre o jogo');
checar(readFileSync(join(raiz, 'jogar', 'index.html'), 'utf8').includes('redireciona.js'), '/jogar/ não redireciona para a raiz');
for (const m of jogo.matchAll(/(?:href|src)="([^"#:?]+)(?:\?[^"]*)?"/g)) {
  if (m[1].startsWith('/')) continue;
  checar(existsSync(join(raiz, m[1])), `arquivo citado pela raiz não existe: ${m[1]}`);
}

// 4. Manifest válido e ícones presentes.
const manifest = JSON.parse(readFileSync(join(raiz, 'manifest.webmanifest'), 'utf8'));
for (const i of manifest.icons) checar(existsSync(join(raiz, i.src)), `ícone ausente: ${i.src}`);

// 5. IDs únicos.
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
checar(repetidos.length === 0, `ids repetidos: ${repetidos.join(', ')}`);

if (falhas.length) { console.error('Falhas:\n- ' + falhas.join('\n- ')); process.exit(1); }
console.log(`ok: ${pt} textos bilíngues, 10 mundos, ${ids.length} ids únicos`);
