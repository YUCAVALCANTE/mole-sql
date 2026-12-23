// Ponta a ponta: um navegador joga todas as missões até o fim com as respostas do próprio conteúdo.
// Uso: servidor na raiz (python3 -m http.server 8765) e `node testes/e2e/missoes.cjs`.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const raiz = path.join(__dirname, '..', '..');
const labs = JSON.parse(fs.readFileSync(path.join(raiz, 'conteudo/laboratorios.json'), 'utf8')).laboratorios;
const ids = labs.flatMap(l => l.missoes);
const FOTOS = process.env.FOTOS;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 900 }, locale: 'pt-BR' });
  const erros = [];
  let onde = '';
  // se travar, diz onde parou e o que o navegador reclamou até ali
  global.diag = () => ({ onde, erros });
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  const foto = async n => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, n + '.png'), fullPage: true }); };

  await p.goto(`${BASE}/`);
  await p.waitForSelector('h1:has-text("A toca do Mole")'); await p.waitForTimeout(500);
  await foto('01-toca');
  await p.click('text=Próxima fala');
  await p.click('text=Começar a jornada');
  await p.waitForSelector('.licao');
  await p.click('text=Executar o exemplo');
  await p.waitForSelector('.exemplo-saida table');
  await foto('02-licao');

  for (const [n, id] of ids.entries()) {
    const def = JSON.parse(fs.readFileSync(path.join(raiz, `conteudo/missoes/${id}.json`), 'utf8'));
    await p.goto(`${BASE}/#/licao/${id}`);
    await p.click('text=Começar a missão');
    await p.waitForSelector('.painel-camaras .camara-tab');
    const etapas = [...def.etapas, def.transferencia];
    for (const [i, et] of etapas.entries()) {
      // espera a etapa nova entrar na tela, para não mexer na anterior
      await p.waitForSelector(`.passos li:nth-child(${i + 1})[aria-current="step"]`);
      onde = `${id}, etapa ${i + 1} (${et.tipo})`;
      if (et.tipo === 'escolha') {
        const erradaIdx = et.opcoes.findIndex(o => !o.ok);
        await p.locator(`.opcao[data-op="${erradaIdx}"]`).click();
        await p.waitForSelector('.retorno-nao');
        await p.locator(`.opcao[data-op="${et.opcoes.findIndex(o => o.ok)}"]`).click();
      } else {
        if (et.previsao) {
          await p.fill(`#prev-${i}`, String(et.previsao.resposta));
          await p.click('text=Registrar previsão');
        }
        // primeiro uma consulta errada, para ver o retorno explicado
        await p.fill('textarea.editor', 'SELECT * FROM tabela_que_nao_existe;');
        await p.click('button:has-text("Executar")');
        await p.waitForSelector('.retorno-nao');
        await p.fill('textarea.editor', et.gabarito);
        await p.click('button:has-text("Executar")');
      }
      await p.waitForSelector('.retorno-ok', { timeout: 8000 }); await p.waitForTimeout(400);
      if (n === 0 && i === etapas.length - 1) await foto('03-missao');
      await p.click('button:has-text("Seguir")');
    }
    await p.waitForSelector('.resultado h2');
    if (id === 'catalogo' && !(await p.locator('.resultado.fim-de-mundo').count())) throw new Error('faltou a comemoração da câmara 01 escavada');
    if (n === 0) await foto('04-resultado');
    console.log(`ok: ${id}`);
  }
  await p.goto(`${BASE}/#/mapa`);
  await p.waitForSelector('.missao-link.concluida'); await p.waitForTimeout(800);
  if (await p.locator('.ficha.trancada').count()) throw new Error('missão trancada depois de concluir tudo');
  if ((await p.locator('.camara.feita').count()) !== 11) throw new Error('as 10 câmaras e o projeto final deviam estar escavados');
  await foto('05-mapa');
  await p.goto(`${BASE}/#/`);
  await p.waitForSelector('.inicio-cartao .placar');
  await foto('06-toca-de-volta');
  if (erros.length) { console.error('erros no console:\n' + erros.join('\n')); process.exit(1); }
  await b.close();
})().catch(e => { console.error(e); const d = global.diag?.(); if (d) console.error('parou em:', d.onde, '\nerros no console:', d.erros.join('\n') || 'nenhum'); process.exit(1); });
