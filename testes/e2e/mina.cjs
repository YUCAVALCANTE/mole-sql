// Ponta a ponta do nível avançado (Mina Funda): um navegador joga as missões inteiras, errando antes de acertar, com as soluções do conteúdo.
// Confere também: o que abre em cada estado (novo, no meio, concluído, liberado pelo teste), o curso intacto depois de tudo,
// a volta de onde parou, o rascunho guardado, o resultado ao lado no computador e abaixo no celular, e o inglês.
// Uso: servidor na raiz (python3 -m http.server 8765) e `node testes/e2e/mina.cjs`. SO=amonite,tres-calhas joga só essas.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const BASE = process.env.BASE || 'http://localhost:8765';
const raiz = path.join(__dirname, '..', '..');
const ordem = JSON.parse(fs.readFileSync(path.join(raiz, 'conteudo/laboratorios.json'), 'utf8')).laboratorios.flatMap(l => l.missoes);
const modulo = f => import(pathToFileURL(path.join(raiz, f)).href);
const falhas = [];
const ok = (c, m) => { console.log(`${c ? 'ok   ' : 'FALHA'} ${m}`); if (!c) falhas.push(m); };
const reg = { etapas: { 0: { pista: 1, demo: false, em: 5 } }, transf: { pista: 0, demo: false, em: 6 }, concluida: true, concluidaEm: 7, passo: 0, previsoes: {}, erros: [] };
const estado = (n, extra = {}) => ({ v: 1, ajustes: { idioma: 'pt', som: false }, missoes: Object.fromEntries(ordem.slice(0, n).map(id => [id, reg])), licoes: {}, dias: [100], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: true, liberado: 0, ...extra });

(async () => {
  const { AVANCADAS } = await modulo('conteudo/avancado/indice.js');
  const { separar } = await modulo('js/mina/corretor.js');
  const b = await chromium.launch();
  const erros = [];
  const pagina = async (st, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, locale: 'pt-BR', reducedMotion: 'reduce', ...opts });
    await ctx.route(/\/code-fauna\/js\/(vendor\/|certificado)/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' })); // o ajudante e o QR do certificado vêm do hub
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
    await p.addInitScript(s => { if (!localStorage.getItem('mole-sql:v1')) localStorage.setItem('mole-sql:v1', s); }, JSON.stringify(st));
    return p;
  };
  const guardado = p => p.evaluate(() => JSON.parse(localStorage.getItem('mole-sql:v1')));

  // 1. O que abre em cada estado
  const abertasEm = async (st) => { const p = await pagina(st); await p.goto(`${BASE}/#/mina`); await p.waitForSelector('.galeria'); const l = await p.locator('.galeria:not(.fechada)').evaluateAll(x => x.map(e => e.id.replace('galeria-', ''))); const aviso = await p.locator('.galeria.fechada .galeria-estado').first().textContent().catch(() => ''); await p.context().close(); return [l, aviso]; };
  const [zero, aviso] = await abertasEm(estado(0)); ok(zero.length === 0 && /Abre quando você concluir/.test(aviso), `novo: tudo fechado, com o que falta (“${aviso.trim()}”)`);
  const [fim] = await abertasEm(estado(ordem.length)); ok(fim.length === AVANCADAS.length, 'curso concluído: tudo aberto');
  const [lib] = await abertasEm(estado(0, { liberado: 5 })); ok(lib.length === AVANCADAS.filter(a => a.mundo <= 5).length, `liberado até a câmara 05 pelo teste de nível: ${lib.length} abertas`);
  { const p = await pagina(estado(0)); await p.goto(`${BASE}/#/mapa`); await p.waitForSelector('.mapa-mina'); ok(await p.locator('.mapa-mina a[href="#/mina"]').count() === 1, 'a boca do poço aparece no mapa de quem começou agora'); await p.context().close(); }

  // 2. Joga as missões
  const p = await pagina(estado(ordem.length));
  await p.goto(`${BASE}/`); await p.waitForSelector('.linha-mina');
  const antes = await guardado(p), placar = await p.locator('.placar').textContent();
  const so = process.env.SO?.split(',');
  const executar = async (sql, espera) => { await p.fill('.editor', sql); await p.click('.barra-acao .btn:has-text("Executar")'); await p.waitForSelector(`.retorno-area ${espera}`, { timeout: 30000 }); };
  for (const a of AVANCADAS.filter(x => !so || so.includes(x.id))) {
    const def = (await modulo(`conteudo/avancado/${a.id}.js`)).default;
    let i = -1;
    try {
      await p.goto(`${BASE}/#/mina`); await p.click(`#galeria-${a.id} a`);
      await p.waitForSelector('.mina-aula');
      const tabelas = async () => p.locator('.exemplo-saida table').count();
      await p.click('text=Executar o exemplo');
      if (separar(def.aula.exemplo.sql.pt || def.aula.exemplo.sql).length) await p.waitForFunction(() => !document.querySelector('.mina-aula .btn[disabled]'));
      if (/SELECT|EXPLAIN/i.test(def.aula.exemplo.sql.pt || def.aula.exemplo.sql)) ok(await tabelas() > 0, `${a.id}: o exemplo roda`);
      await p.click('.barra-acao .primario');
      for (i = 0; i < def.etapas.length; i++) {
        const et = def.etapas[i];
        await p.waitForSelector(`.passos li:nth-child(${i + 2})[aria-current="step"]`);
        if (et.tipo === 'escolha') {
          for (const [k, o] of et.opcoes.entries()) if (!o.ok) { await p.click(`.opcao[data-op="${k}"]`); await p.waitForSelector('.retorno-nao'); }
          await p.click(`.opcao[data-op="${et.opcoes.findIndex(o => o.ok)}"]`);
        } else {
          await p.waitForSelector('.mina-tabelas .camara-tab');
          const errada = et.erros?.[0];
          await executar(errada ? errada.sql : 'SELECT 1', '.retorno-nao, .retorno-area .retorno-quase');
          await p.waitForSelector('.barra-acao .btn:has-text("Executar"):not([disabled])');
          await executar(et.solucao || et.gabarito, '.retorno-ok');
        }
        await p.waitForSelector('.retorno-ok');
        await p.click(`.barra-acao .btn:has-text("${i === def.etapas.length - 1 ? 'Concluir a missão' : 'Seguir'}")`);
      }
      await p.waitForSelector('.mina-fim');
      ok(true, `${a.id}: ${def.etapas.length} exercícios, errando e acertando`);
    } catch (e) { ok(false, `${a.id}, exercício ${i + 1}: ${e.message.split('\n')[0]} · ${(await p.locator('.retorno-area').textContent().catch(() => '')).slice(0, 200)}`); }
  }
  if (!so) {
    ok(await p.locator('.mina-fim .conq-nova-item').count() === 1, 'com todas, o selo do nível avançado');
    await p.goto(`${BASE}/#/mina`); await p.waitForSelector('.galeria.feita');
    ok(await p.locator('.galeria.feita').count() === AVANCADAS.length && /^15 de 15/.test((await p.locator('.mina-n').textContent()).trim()), 'o poço inteiro iluminado');
  }
  const depois = await guardado(p), doCurso = ({ missoes, licoes, meta, revisao, revisoes, liberado, ultima }) => JSON.stringify([missoes, licoes, meta, revisao, revisoes, liberado, ultima]);
  ok(doCurso(antes) === doCurso(depois) && JSON.stringify(antes.ajustes.idioma) === JSON.stringify(depois.ajustes.idioma), 'o progresso do curso não mudou em nada');
  await p.goto(`${BASE}/#/`); await p.waitForSelector('.placar');
  const xp = s => s.match(/XP\s*\d+/)?.[0]; ok(!!xp(placar) && xp(placar) === xp(await p.locator('.placar').textContent()), `XP igual (${xp(placar)})`);
  await p.goto(`${BASE}/#/certificado`); await p.waitForSelector('.certificado'); ok(!/avançad|mina funda/i.test(await p.locator('.certificado').textContent()), 'certificado igual, sem o avançado');
  await p.context().close();

  // 3. Voltar de onde parou, com o rascunho; computador com o resultado ao lado; soluções e dicas
  {
    const q = await pagina(estado(0)); await q.goto(`${BASE}/#/mina/amonite`); await q.click('.barra-acao .primario'); await q.waitForSelector('.mina-tabelas .camara-tab');
    await q.fill('.editor', 'SELECT nome FROM salas -- meu rascunho'); await q.reload(); await q.waitForSelector('.mina-tabelas .camara-tab');
    ok((await q.inputValue('.editor')).includes('meu rascunho'), 'volta ao mesmo exercício, com o rascunho');
    const [e, r] = [await q.locator('.editor').boundingBox(), await q.locator('.mina-res').boundingBox()];
    ok(r.x > e.x + e.width - 1, 'no computador, o resultado fica ao lado do editor');
    for (let k = 0; k < 3; k++) await q.click('.pistas > .btn');
    await q.click('text=Copiar para o editor'); await q.keyboard.press('Control+Enter'); await q.waitForSelector('.retorno-ok');
    ok((await guardado(q)).avancado.amonite.etapas[0].demo === true, 'dicas, solução copiada e Ctrl + Enter; fica marcado que a solução foi aberta');
    await q.setViewportSize({ width: 390, height: 844 }); await q.waitForTimeout(200);
    const [e2, r2] = [await q.locator('.editor').boundingBox(), await q.locator('.mina-res').boundingBox()];
    ok(r2.y > e2.y + e2.height && Math.abs(r2.x - e2.x) < 30, 'estreitando a tela, o resultado desce para baixo do editor sem perder nada');
    ok((await q.locator('.mina-res table').count()) > 0, 'o resultado continua na tela');
    await q.context().close();
  }

  // larguras intermediárias: o menu ganhou um link e não pode empurrar a página para o lado
  {
    const q = await pagina(estado(8)); const passam = [];
    for (const w of [320, 390, 701, 768, 820, 900, 1024, 1440]) for (const u of ['', '#/mapa', '#/mina', '#/mina/amonite']) {
      await q.setViewportSize({ width: w, height: 900 }); await q.goto(`${BASE}/${u}`); await q.waitForSelector(u === '#/mina' ? '.galeria' : u === '#/mina/amonite' ? '.mina-aula' : u ? '.mapa-mina' : '.linha-mina');
      const sobra = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (sobra > 0) passam.push(`${w}px ${u || '#/'} (${sobra})`);
    }
    ok(!passam.length, `nenhuma rolagem lateral de 320 a 1440 px ${passam.join(', ')}`);
    await q.context().close();
  }

  // 4. Inglês, no celular
  {
    const st = estado(ordem.length); st.ajustes.idioma = 'en';
    const q = await pagina(st, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await q.goto(`${BASE}/#/mina`); await q.waitForSelector('.galeria.aberta');
    ok(/The Deep Mine/.test(await q.locator('h1').textContent()), 'o poço em inglês');
    ok(await q.locator('#topo .menu a[href="#/mina"]').isVisible(), 'no celular, a Mina está no menu do alto');
    const alto = await q.evaluate(() => document.documentElement.scrollHeight); ok(alto < 4600, `o poço cabe em menos rolagem no celular (${alto} px)`);
    await q.goto(`${BASE}/#/mina/ganchos-vazios`); await q.waitForSelector('.mina-aula'); const texto = await q.locator('.mina-aula').innerText();
    ok(!/\b(você|não|porque|então|também)\b/i.test(texto), 'a lição em inglês não tem português');
    await q.click('.barra-acao .primario'); await q.waitForSelector('.mina-tabelas .camara-tab');
    const et = (await modulo('conteudo/avancado/ganchos-vazios.js')).default.etapas[0];
    await q.fill('.editor', et.solucao || et.gabarito); await q.tap('.barra-acao .primario'); await q.waitForSelector('.retorno-ok');
    const barra = await q.locator('.barra-acao').evaluate(e => ({ alto: e.offsetHeight, linhas: new Set([...e.children].filter(b => b.offsetHeight).map(b => b.offsetTop)).size, n: [...e.children].filter(b => b.offsetHeight).length }));
    ok(barra.n === 2 && barra.linhas === 1 && barra.alto <= 90, `no celular, depois de acertar, a barra tem 2 botões numa linha só (${barra.alto} px)`);
    ok(await q.locator('.rever').isVisible() && await q.locator('.mina-tabelas .sentido').count() > 0 && await q.locator('.glossas').count() === 1, 'em inglês, cada nome em português traz o sentido');
    const camadas = await q.evaluate(() => { const e = document.querySelector('.editor'), c = document.querySelector('.editor-copia'); return [c.innerText.replace(/\n$/, '').length > 0, Math.abs(c.offsetHeight - e.offsetHeight), e.scrollHeight - e.offsetHeight, c.children.length - e.value.split('\n').length]; });
    ok(camadas[0] && camadas.slice(1).every(x => x === 0), 'as cores e os números de linha acompanham o texto do editor');
    ok(/Correct|Right/i.test(await q.locator('.retorno-ok').textContent()), 'corrige em inglês, no toque');
    await q.context().close();
  }
  ok(erros.length === 0, `sem erros no navegador ${[...new Set(erros)].slice(0, 5).join(' | ')}`);
  await b.close();
  if (falhas.length) { console.error(`${falhas.length} falha(s)`); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
