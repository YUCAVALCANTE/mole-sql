// Mole.sql: gera as páginas estáticas de SEO a partir do conteúdo das missões (padrão docs/seo-dos-jogos.md do hub).
//  - aulas/<slug>/index.html: uma aula por missão, com a ideia, o exemplo resolvido, o que se pratica e o botão de jogar;
//    e uma por missão do nível avançado (conteudo/avancado/), com a explicação inteira;
//  - o bloco de dados estruturados Course e a lista de aulas da raiz (o jogo) e a lista de aulas da ementa (entre marcadores seo:);
//  - sitemap.xml do jogo.
// Uso: node ferramentas/gerar-paginas.mjs            (gera)
//      node ferramentas/gerar-paginas.mjs --verificar (o CI falha se algo estiver desatualizado)
// Rode de novo sempre que mudar o conteúdo de uma missão ou a lista de laboratórios.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://yucavalcante.com/mole-sql/';
const HOJE = process.env.DATA_SITEMAP || '2026-12-12';
const HOJE_AVANCADO = process.env.DATA_SITEMAP || '2026-12-25';
const verificar = process.argv.includes('--verificar');

const ler = p => JSON.parse(fs.readFileSync(path.join(RAIZ, p), 'utf8'));
// Tempo do curso (o que o certificado atesta, igual a CF.cargaHoraria('sql') no hub) e, separada, a estimativa do nível avançado.
const HORAS_CURSO = 8, HORAS_AVANCADO = 10;
const MUNDOS = ler('conteudo/mundos.json').mundos;
const labs = ler('conteudo/laboratorios.json').laboratorios;
const missoes = Object.fromEntries(labs.flatMap(l => l.missoes).map(id => [id, ler(`conteudo/missoes/${id}.json`)]));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bi = (o, tag = 'span', attrs = '') => `<${tag}${attrs} data-pt="${esc(o.pt)}" data-en="${esc(o.en)}">${esc(o.pt)}</${tag}>`;
const ordem = labs.flatMap(l => l.missoes);
const labDe = id => labs.find(l => l.missoes.includes(id));

const { AVANCADAS } = await import('../conteudo/avancado/indice.js');
const avancadas = {};
for (const a of AVANCADAS) avancadas[a.id] = (await import(`../conteudo/avancado/${a.id}.js`)).default;
// Texto com `código`, **negrito** e *termo em inglês*; js/aula.js refaz o mesmo ao trocar de idioma.
const rico = s => esc(s).replace(/`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s][^*]*)\*/g, (_, c, b, i) => (c ? `<code>${c}</code>` : b ? `<strong>${rico2(b)}</strong>` : `<em lang="en">${i}</em>`));
const rico2 = s => s.replace(/`([^`]+)`/g, '<code>$1</code>');
const biRico = (o, tag = 'p') => `<${tag} data-rico data-pt="${esc(o.pt)}" data-en="${esc(o.en)}">${rico(o.pt)}</${tag}>`;

const pendencias = [];
function gravar(rel, conteudo) {
  const alvo = path.join(RAIZ, rel);
  const atual = fs.existsSync(alvo) ? fs.readFileSync(alvo, 'utf8') : null;
  if (atual === conteudo) return;
  if (verificar) { pendencias.push(rel); return; }
  fs.mkdirSync(path.dirname(alvo), { recursive: true });
  fs.writeFileSync(alvo, conteudo);
  console.log('gerado:', rel);
}
function trocarEntre(texto, marca, novo) {
  const ini = `<!-- seo:${marca} -->`, fim = `<!-- /seo:${marca} -->`;
  const a = texto.indexOf(ini), b = texto.indexOf(fim);
  if (a < 0 || b < 0) throw new Error(`marcadores seo:${marca} não encontrados`);
  return texto.slice(0, a + ini.length) + '\n' + novo + '\n' + texto.slice(b);
}

// Moldura comum das páginas de aula. v = versão do css e do script (as avançadas precisam do texto rico, v=2).
function pagina({ s, ld, url, fonte, corpo, v = 1 }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https://*.goatcounter.com; connect-src 'self' https://*.goatcounter.com; object-src 'none'; base-uri 'self'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Gerado por ferramentas/gerar-paginas.mjs a partir de ${fonte}. Não edite à mão. -->
<title>${esc(s.titulo.pt)} · Mole.sql</title>
<meta name="description" content="${esc(s.descricao.pt)}">
<meta name="theme-color" content="#2a2119">
<link rel="canonical" href="${url}">
<link rel="icon" href="../../img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../../img/apple-touch-icon.png">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Code Fauna">
<meta property="og:title" content="${esc(s.titulo.pt)} · Mole.sql">
<meta property="og:description" content="${esc(s.descricao.pt)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="pt_BR">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="../../css/fontes.css">
<link rel="stylesheet" href="../../css/aula.css?v=${v}">
<script type="application/ld+json">
${JSON.stringify(ld, null, 2)}
</script>
<script src="/code-fauna/js/medicao.js" defer></script>
</head>
<body>
<a class="pular" href="#conteudo" data-pt="Pular para o conteúdo" data-en="Skip to content">Pular para o conteúdo</a>
<header class="topo">
  <div class="envelope topo-linha">
    <a class="voltar-cf" href="/code-fauna/"><span aria-hidden="true">&lt;</span> Code Fauna</a>
    <a class="marca" href="../../"><img src="../../img/favicon.svg" alt="" width="34" height="34"><span>Mole<b>.sql</b></span></a>
    <div class="idioma" role="group" aria-label="Idioma / Language"><button type="button" data-lang="pt" aria-pressed="true">PT</button><button type="button" data-lang="en" aria-pressed="false">EN</button></div>
  </div>
</header>
<main id="conteudo" class="envelope aula">
${corpo}</main>
<footer class="rodape">
  <div class="envelope"><p><a href="/code-fauna/">Code Fauna</a> · ${bi({ pt: 'Mole.sql é gratuito e open source.', en: 'Mole.sql is free and open source.' })} <a href="https://github.com/YUCAVALCANTE/mole-sql">GitHub</a></p>
  <p><a href="/code-fauna/privacidade/">${bi({ pt: 'Privacidade', en: 'Privacy' })}</a> · <a href="/code-fauna/termos/">${bi({ pt: 'Termos de uso', en: 'Terms of use' })}</a></p></div>
</footer>
<script src="../../js/aula.js?v=${v}"></script>
</body>
</html>
`;
}

// ---------- uma página por missão ----------
function paginaAula(id) {
  const m = missoes[id], lab = labDe(id), s = m.seo;
  const url = `${SITE}aulas/${s.slug}/`;
  const i = ordem.indexOf(id);
  const ant = missoes[ordem[i - 1]], prox = missoes[ordem[i + 1]];
  const etapas = [...m.etapas, m.transferencia].map((e, k) => {
    const texto = e.tipo === 'escolha' ? e.pergunta : e.pedido;
    const rot = k === m.etapas.length ? { pt: 'Transferência', en: 'Transfer' } : { pt: `Etapa ${k + 1}`, en: `Step ${k + 1}` };
    return `        <li>${bi(rot, 'b')} ${bi(texto)}</li>`;
  }).join('\n');
  const tabelas = Object.entries(m.tabelas || {}).map(([nome, d]) => `        <li><code>${esc(nome)}</code>: ${bi(d)}</li>`).join('\n');
  const ld = {
    '@context': 'https://schema.org', '@type': 'LearningResource',
    name: s.titulo.pt, description: s.descricao.pt, url, inLanguage: ['pt-BR', 'en'], isAccessibleForFree: true,
    educationalLevel: 'Iniciante', learningResourceType: 'Exercício interativo', teaches: s.titulo.pt.split(' em SQL')[0],
    image: `${SITE}img/og.png`,
    isPartOf: { '@type': 'Course', name: 'Curso de SQL grátis e jogando · Mole.sql', url: SITE, provider: { '@type': 'Organization', name: 'Code Fauna', url: 'https://yucavalcante.com/code-fauna/' } },
  };
  return pagina({ s, ld, url, fonte: `conteudo/missoes/${id}.json`, corpo: `  <nav class="trilha" aria-label="Trilha"><a href="../../">Mole.sql</a> › ${bi({ pt: `Laboratório ${lab.numero}`, en: `Lab ${lab.numero}` })}: ${bi(lab.nome)}</nav>
  <h1 data-pt="${esc(s.titulo.pt)}" data-en="${esc(s.titulo.en)}">${esc(s.titulo.pt)}</h1>
  <p class="lead" data-pt="${esc(s.descricao.pt)}" data-en="${esc(s.descricao.en)}">${esc(s.descricao.pt)}</p>
  <p class="cta"><a class="botao" href="../../#/licao/${id}">▶ ${bi({ pt: `Jogar a missão “${m.titulo.pt}”`, en: `Play the mission “${m.titulo.en}”` })}</a></p>
  <p class="nota">${bi({ pt: 'Grátis, sem instalar nada e com a primeira missão sem conta: o banco de dados roda no seu navegador.', en: 'Free, nothing to install, and the first mission needs no account: the database runs in your browser.' })}</p>

  <section aria-labelledby="t-ideia">
    <h2 id="t-ideia">${bi({ pt: 'A ideia', en: 'The idea' })}</h2>
    <p>${bi(m.licao.ideia)}</p>
  </section>
  <section aria-labelledby="t-exemplo">
    <h2 id="t-exemplo">${bi({ pt: 'Exemplo resolvido', en: 'Worked example' })}</h2>
    <pre tabindex="0"><code>${esc(m.licao.exemplo.sql)}</code></pre>
    <p>${bi(m.licao.exemplo.explicacao)}</p>
  </section>
  <section aria-labelledby="t-pratica">
    <h2 id="t-pratica">${bi({ pt: 'O que você pratica na missão', en: 'What you practise in the mission' })}</h2>
    <p>${bi(m.abertura)}</p>
    <ol class="etapas">
${etapas}
    </ol>
    <p>${bi({ pt: 'Cada consulta é corrigida pelo resultado: vale qualquer solução que traga as linhas certas. Antes de rodar, você prevê quantas linhas vão voltar; as pistas vêm em três degraus e cada erro é explicado em português.', en: 'Every query is checked by its result: any solution that returns the right rows counts. Before running, you predict how many rows will come back; hints come in three steps and every error is explained.' })}</p>
  </section>
  <section aria-labelledby="t-tabelas">
    <h2 id="t-tabelas">${bi({ pt: 'Tabelas da missão', en: 'Tables in this mission' })}</h2>
    <ul>
${tabelas}
    </ul>
  </section>
  <p class="cta"><a class="botao" href="../../#/licao/${id}">▶ ${bi({ pt: 'Jogar agora', en: 'Play now' })}</a></p>
  <nav class="vizinhas" aria-label="${esc('Outras aulas')}">
    ${ant ? `<a href="../${ant.seo.slug}/">← ${bi(ant.seo.titulo)}</a>` : '<span></span>'}
    ${prox ? `<a href="../${prox.seo.slug}/">${bi(prox.seo.titulo)} →</a>` : `<a href="../../ementa/#ementa">${bi({ pt: 'Ver a ementa completa →', en: 'See the full syllabus →' })}</a>`}
  </nav>
` });
}

// ---------- uma página por missão do nível avançado ----------
function paginaMina(a, i) {
  const m = avancadas[a.id], s = m.seo, url = `${SITE}aulas/${s.slug}/`;
  const ant = AVANCADAS[i - 1], prox = AVANCADAS[i + 1];
  const ld = {
    '@context': 'https://schema.org', '@type': 'LearningResource',
    name: s.titulo.pt, description: s.descricao.pt, url, inLanguage: ['pt-BR', 'en'], isAccessibleForFree: true,
    educationalLevel: 'Avançado', learningResourceType: 'Exercício interativo', teaches: s.titulo.pt,
    image: `${SITE}img/og.png`,
    isPartOf: { '@type': 'Course', name: 'Curso de SQL grátis e jogando · Mole.sql', url: SITE, provider: { '@type': 'Organization', name: 'Code Fauna', url: 'https://yucavalcante.com/code-fauna/' } },
  };
  const sql = x => `    <pre tabindex="0">${typeof x === 'string' ? `<code>${esc(x)}</code>` : bi(x, 'code')}</pre>`;
  const secoes = m.aula.secoes.map((x, k) => [`  <section aria-labelledby="t-s${k + 1}">`, `    <h2 id="t-s${k + 1}">${bi(x.titulo)}</h2>`,
    ...x.texto.map(p => '    ' + biRico(p)), ...(x.sql ? [sql(x.sql)] : []), '  </section>'].join('\n')).join('\n');
  const partes = m.etapas.map((e, k) => `        <li>${bi({ pt: `Exercício ${k + 1}`, en: `Exercise ${k + 1}` }, 'b')} ${biRico(e.tipo === 'escolha' ? e.pergunta : e.pedido, 'span')}</li>`).join('\n');
  const tabelas = Object.entries(m.tabelas).map(([nome, d]) => `        <li><code>${esc(nome)}</code>: ${biRico(d, 'span')}</li>`).join('\n');
  const corpo = `  <nav class="trilha" aria-label="Trilha"><a href="../../">Mole.sql</a> › <a href="../../#/mina">${bi({ pt: 'Mina Funda', en: 'The Deep Mine' })}</a>: ${bi({ pt: 'nível avançado', en: 'advanced level' })}</nav>
  <h1 data-pt="${esc(s.titulo.pt)}" data-en="${esc(s.titulo.en)}">${esc(s.titulo.pt)}</h1>
  <p class="lead" data-pt="${esc(s.descricao.pt)}" data-en="${esc(s.descricao.en)}">${esc(s.descricao.pt)}</p>
  <p class="cta"><a class="botao" href="../../#/mina/${a.id}">▶ ${bi({ pt: `Abrir a galeria “${m.titulo.pt}”`, en: `Open the gallery “${m.titulo.en}”` })}</a></p>
  <p class="nota">${bi(a.projeto ? { pt: 'Nível avançado, grátis com a sua conta. Na mina, este salão abre com o projeto final do curso; por aqui você entra direto.', en: 'Advanced level, free with your account. In the mine, this hall opens with the course\'s final project; from here you go straight in.' }
    : { pt: `Nível avançado, grátis com a sua conta. Na mina, esta galeria abre com a câmara “${MUNDOS[a.mundo - 1].nome.pt}”; por aqui você entra direto.`, en: `Advanced level, free with your account. In the mine, this gallery opens with the “${MUNDOS[a.mundo - 1].nome.en}” chamber; from here you go straight in.` })}</p>
  ${biRico(m.caso)}
${secoes}
  <section aria-labelledby="t-exemplo">
    <h2 id="t-exemplo">${bi({ pt: 'Exemplo resolvido', en: 'Worked example' })}</h2>
${sql(m.aula.exemplo.sql)}
    ${biRico(m.aula.exemplo.texto)}
  </section>
  <section aria-labelledby="t-bancos">
    <h2 id="t-bancos">${bi({ pt: 'Em outros bancos', en: 'In other databases' })}</h2>
    ${biRico(m.aula.bancos)}
  </section>
  <section aria-labelledby="t-trabalho">
    <h2 id="t-trabalho">${bi({ pt: 'No trabalho', en: 'At work' })}</h2>
    ${biRico(m.aula.trabalho)}
  </section>
  <section aria-labelledby="t-pratica">
    <h2 id="t-pratica">${bi({ pt: 'O que você pratica', en: 'What you practise' })}</h2>
    <ol class="etapas">
${partes}
    </ol>
    <p>${bi({ pt: 'O seu SQL roda num banco de verdade, no navegador, e é julgado pelo que faz: também em bancos com outros dados. Qualquer solução certa vale.', en: 'Your SQL runs on a real database in the browser and is judged by what it does, on databases with other data too. Any correct solution counts.' })}</p>
  </section>
  <section aria-labelledby="t-tabelas">
    <h2 id="t-tabelas">${bi({ pt: 'Tabelas', en: 'Tables' })}</h2>
    <ul>
${tabelas}
    </ul>
  </section>
  <p class="cta"><a class="botao" href="../../#/mina/${a.id}">▶ ${bi({ pt: 'Praticar agora', en: 'Practise now' })}</a></p>
  <nav class="vizinhas" aria-label="${esc('Outras aulas')}">
    ${ant ? `<a href="../${avancadas[ant.id].seo.slug}/">← ${bi(avancadas[ant.id].seo.titulo)}</a>` : '<span></span>'}
    ${prox ? `<a href="../${avancadas[prox.id].seo.slug}/">${bi(avancadas[prox.id].seo.titulo)} →</a>` : `<a href="../../ementa/#avancado">${bi({ pt: 'Ver a ementa completa →', en: 'See the full syllabus →' })}</a>`}
  </nav>
`;
  return pagina({ s, ld, url, fonte: `conteudo/avancado/${a.id}.js`, corpo, v: 2 });
}

// ---------- página inicial: dados estruturados e lista de aulas ----------
function blocoLd() {
  const ld = {
    '@context': 'https://schema.org', '@type': 'Course',
    name: 'Curso de SQL grátis e jogando · Mole.sql',
    description: 'Aprenda SQL e bancos de dados do zero jogando: dez câmaras e um projeto final, do primeiro SELECT a transações, índices e busca vetorial, com um banco de dados de verdade no navegador.',
    url: SITE, inLanguage: ['pt-BR', 'en'], isAccessibleForFree: true, educationalLevel: 'Iniciante',
    teaches: ['SQL', 'bancos de dados relacionais', 'SELECT', 'WHERE', 'ORDER BY', 'JOIN', 'GROUP BY', 'chaves primárias e estrangeiras'],
    image: `${SITE}img/og.png`,
    provider: { '@type': 'Organization', name: 'Code Fauna', url: 'https://yucavalcante.com/code-fauna/' },
    author: { '@type': 'Person', name: 'Yury Cavalcante', url: 'https://yucavalcante.com/' },
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'BRL', category: 'Free' },
    // A primeira é o curso que o certificado atesta; a segunda é o nível avançado, opcional e fora dessa conta.
    hasCourseInstance: [
      { '@type': 'CourseInstance', name: 'Curso (19 missões)', courseMode: 'Online', courseWorkload: `PT${HORAS_CURSO}H` },
      { '@type': 'CourseInstance', name: `Nível avançado opcional (${AVANCADAS.length} missões)`, courseMode: 'Online', courseWorkload: `PT${HORAS_AVANCADO}H` },
    ],
    syllabusSections: [...labs.map(l => ({ '@type': 'Syllabus', name: `Laboratório ${l.numero}: ${l.nome.pt}`, description: l.missoes.map(id => missoes[id].seo.titulo.pt.split(': ')[0]).join('; ') })),
      { '@type': 'Syllabus', name: 'Nível avançado (opcional): Mina Funda', description: AVANCADAS.map(a => avancadas[a.id].seo.titulo.pt).join('; ') }],
  };
  return `<script type="application/ld+json">\n${JSON.stringify(ld, null, 2)}\n</script>`;
}
function blocoAulas(pre = '') {
  return labs.map(l => `      <li>${bi(l.nome, 'b')}<span class="aulas-lab">${l.missoes.map(id => `<a href="${pre}aulas/${missoes[id].seo.slug}/" data-pt="${esc(missoes[id].seo.titulo.pt.split(': ')[0])}" data-en="${esc(missoes[id].seo.titulo.en.split(': ')[0])}">${esc(missoes[id].seo.titulo.pt.split(': ')[0])}</a>`).join('')}</span></li>`).join('\n');
}

function blocoAvancadas(pre = '') {
  return AVANCADAS.map(a => { const s = avancadas[a.id].seo; return `      <li><a href="${pre}aulas/${s.slug}/" data-pt="${esc(s.titulo.pt)}" data-en="${esc(s.titulo.en)}">${esc(s.titulo.pt)}</a> ${bi(a.resumo)}</li>`; }).join('\n');
}

function sitemap() {
  const urls = [
    `  <url>\n    <loc>${SITE}</loc>\n    <xhtml:link rel="alternate" hreflang="pt-BR" href="${SITE}"/>\n    <lastmod>${HOJE}</lastmod>\n  </url>`,
    `  <url>\n    <loc>${SITE}ementa/</loc>\n    <xhtml:link rel="alternate" hreflang="pt-BR" href="${SITE}ementa/"/>\n    <lastmod>${HOJE}</lastmod>\n  </url>`,
    ...ordem.map(id => `  <url>\n    <loc>${SITE}aulas/${missoes[id].seo.slug}/</loc>\n    <lastmod>${HOJE}</lastmod>\n  </url>`),
    ...AVANCADAS.map(a => `  <url>\n    <loc>${SITE}aulas/${avancadas[a.id].seo.slug}/</loc>\n    <lastmod>${HOJE_AVANCADO}</lastmod>\n  </url>`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

for (const id of ordem) gravar(`aulas/${missoes[id].seo.slug}/index.html`, paginaAula(id));
const slugs = [...ordem.map(id => missoes[id]), ...Object.values(avancadas)].map(m => m.seo.slug);
if (new Set(slugs).size !== slugs.length) throw new Error('slug de aula repetido');
AVANCADAS.forEach((a, i) => gravar(`aulas/${avancadas[a.id].seo.slug}/index.html`, paginaMina(a, i)));
// Raiz = o jogo (dados estruturados do curso + lista estática de aulas); /ementa/ = a ementa com a lista de aulas.
let inicio = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
inicio = trocarEntre(inicio, 'ld', blocoLd());
inicio = trocarEntre(inicio, 'aulas', blocoAulas());
inicio = trocarEntre(inicio, 'avancadas', blocoAvancadas());
gravar('index.html', inicio);
let ementa = fs.readFileSync(path.join(RAIZ, 'ementa/index.html'), 'utf8');
ementa = trocarEntre(ementa, 'aulas', blocoAulas('../'));
ementa = trocarEntre(ementa, 'avancadas', blocoAvancadas('../'));
gravar('ementa/index.html', ementa);
gravar('sitemap.xml', sitemap());

if (verificar) {
  if (pendencias.length) { console.error('Páginas desatualizadas; rode node ferramentas/gerar-paginas.mjs:\n  ' + pendencias.join('\n  ')); process.exit(1); }
  console.log(`ok: ${ordem.length} aulas e ${AVANCADAS.length} avançadas, página inicial e sitemap em dia`);
}
