// Ponta a ponta do modelo de jogo: a raiz abre a toca, /jogar/ redireciona para ela, o teste "Já sei um pouco"
// libera câmaras (e só até o primeiro erro), as missões abrem em ordem no mapa e o som desliga e fica desligado.
// Uso: servidor na raiz (python3 -m http.server 8765) e `node testes/e2e/toca.cjs`.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const diag = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'conteudo/diagnostico.json'), 'utf8')).mundos;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  const erros = [];
  const falha = m => { throw new Error(m); };
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });

  // /jogar/ (endereço antigo) leva para a raiz, mantendo o caminho dentro do jogo
  await p.goto(`${BASE}/jogar/#/mapa`);
  await p.waitForURL(u => !u.pathname.includes('/jogar/'), { timeout: 5000 });
  if (new URL(p.url()).pathname !== '/') falha('o redirecionamento de /jogar/ não chegou na raiz: ' + p.url());
  if (!p.url().endsWith('#/mapa')) falha('o redirecionamento perdeu o #/mapa');

  // primeira visita: a toca, com falas do Mole e "Começar a jornada" indo direto à primeira lição
  await p.goto(`${BASE}/`);
  await p.waitForSelector('.cena .ator-mole .personagem');
  if (!(await p.locator('a.btn:has-text("Começar a jornada")').getAttribute('href')).startsWith('#/licao/')) falha('"Começar a jornada" não leva à primeira lição');
  if (!(await p.locator('a[href="ementa/"]').count())) falha('sem link para a ementa');

  // "Já sei um pouco": acerta as câmaras 1 e 2, erra a 3 → o teste para ali e libera até a 2
  await p.click('text=Já sei um pouco');
  let respondidas = 0;
  fora: for (const n of Object.keys(diag)) for (const q of diag[n]) {
    await p.waitForSelector('.diagnostico .opcao:not([aria-disabled])');
    const certo = q.opcoes.findIndex(o => o.ok);
    const idx = Number(n) <= 2 ? certo : (certo + 1) % q.opcoes.length;
    await p.locator(`.diagnostico .opcao[data-op="${idx}"]`).click();
    await p.click('.barra-acao button:has-text("Seguir")');
    respondidas++;
    if (idx !== certo) break fora;
  }
  if (respondidas !== 5) falha('esperava parar na primeira pergunta errada (5 respondidas), foram ' + respondidas);
  await p.waitForSelector('h1:has-text("Câmaras de 01 a 02 liberadas")');
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('mole-sql:v1')));
  if (st.liberado !== 2) falha('esperava liberado = 2, veio ' + st.liberado);

  await p.goto(`${BASE}/#/mapa`);
  await p.waitForSelector('.toca-mapa .camara');
  const aberta = async id => (await p.locator(`a.ficha[href="#/missao/${id}"]`).count()) === 1;
  if (!(await aberta('duas-camaras'))) falha('câmara 02 devia estar liberada');
  if (!(await aberta('pedidos-de-marco'))) falha('a primeira missão da câmara 03 devia estar aberta');
  if (await aberta('inventario')) falha('a segunda missão da câmara 03 devia estar trancada');
  if (await p.locator('.camara.soterrada').count()) falha('nenhuma câmara devia continuar soterrada');
  if ((await p.locator('.camara').count()) !== 11) falha('o mapa devia ter as 10 câmaras e o projeto final');
  if ((await p.locator('.camara.projeto .camara-n').textContent()) !== '★') falha('o projeto final devia aparecer com a estrela');
  if (!(await p.locator('.camara.atual .mapa-mole').count())) falha('o Mole devia estar cavando na câmara atual');
  if (!(await p.locator('.tunel path.tunel-oco').getAttribute('d')).includes('C')) falha('o túnel não foi desenhado');

  // som: desliga no topo, fica salvo e aparece desligado na tela focada
  await p.click('#topo .som-botao');
  if ((await p.locator('#topo .som-botao').getAttribute('aria-pressed')) !== 'false') falha('o botão de som não desligou');
  await p.goto(`${BASE}/#/licao/catalogo`); await p.reload();
  await p.waitForSelector('.foco-cab .som-botao');
  if ((await p.locator('.foco-cab .som-botao').getAttribute('aria-pressed')) !== 'false') falha('o som desligado não ficou salvo');
  if (!(await p.locator('.foco-cab .voltar-cf').count())) falha('tela focada sem "< Code Fauna"');
  if (await p.locator('#topo').isVisible()) falha('o topo devia sumir na tela focada');

  console.log('ok: toca, redirecionamento, "Já sei um pouco", travas do mapa e som');
  if (erros.length) { console.error('erros no console:\n' + erros.join('\n')); process.exit(1); }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
