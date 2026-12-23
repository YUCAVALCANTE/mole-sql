// Ponta a ponta: revisão espaçada, meta semanal e conquistas.
// Semeia um progresso com as missões concluídas há três dias e faz a revisão do dia inteira.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const raiz = path.join(__dirname, '..', '..');
const labs = JSON.parse(fs.readFileSync(path.join(raiz, 'conteudo/laboratorios.json'), 'utf8')).laboratorios;
const ids = labs.flatMap(l => l.missoes);
const defs = Object.fromEntries(ids.map(id => [id, JSON.parse(fs.readFileSync(path.join(raiz, `conteudo/missoes/${id}.json`), 'utf8'))]));
const FOTOS = process.env.FOTOS;
const falha = msg => { throw new Error(msg); };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 900 }, locale: 'pt-BR' });
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  const foto = async n => { if (FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(FOTOS, n + '.png'), fullPage: true }); } };

  const hoje = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const ha3 = Date.now() - 3 * 86400000;
  const missoes = {};
  for (const id of ids) {
    const d = defs[id];
    const etapas = Object.fromEntries(d.etapas.map((_, i) => [i, { pista: 0, demo: false, em: ha3 }]));
    const previsoes = {};
    [...d.etapas, d.transferencia].forEach((e, i) => { if (e.previsao) previsoes[i] = e.previsao.resposta; });
    missoes[id] = { etapas, transf: { pista: 0, demo: false, em: ha3 }, concluida: true, concluidaEm: ha3, passo: 0, previsoes, erros: [] };
  }
  const st = { v: 1, ajustes: { idioma: 'pt' }, missoes, licoes: {}, dias: [hoje - 3, hoje - 2], meta: { porSemana: 0 }, revisao: {}, revisoes: [hoje - 2, hoje - 1], antesVisto: true };
  await p.goto(`${BASE}/`);
  await p.evaluate(s => localStorage.setItem('mole-sql:v1', s), JSON.stringify(st));
  await p.goto(`${BASE}/#/mapa`); await p.reload();
  await p.waitForSelector('.revisao-cartao');
  if (!(await p.textContent('.revisao-cartao')).includes('5 perguntas para hoje')) falha('cartão da revisão não mostra 5 perguntas');
  // todas as conquistas menos uma já valem com este progresso; falta a de revisão
  const nConq = await p.locator('.conq').count();
  if ((await p.locator('.conq.ganha').count()) !== nConq - 1) falha(`esperava ${nConq - 1} conquistas ganhas`);
  await p.selectOption('#meta-semana', '3');
  await p.waitForSelector('.meta-pontos i');
  await foto('r1-mapa');

  await p.click('text=Começar a revisão');
  let vistos = 0;
  while (true) {
    const el = await p.waitForSelector('[data-item], .resultado h2');
    const item = await el.getAttribute('data-item');
    if (!item) break;
    const [tipo, mid, iStr] = item.split(':');
    const d = defs[mid];
    if (tipo === 'conf' || tipo === 'esc') {
      const opcoes = tipo === 'conf' ? d.licao.confira.opcoes : [...d.etapas, d.transferencia][Number(iStr)].opcoes;
      await p.locator(`.opcao[data-op="${opcoes.findIndex(o => o.ok)}"]`).click();
    } else {
      const et = [...d.etapas, d.transferencia][Number(iStr)];
      await p.waitForSelector('.painel-camaras .camara-tab');
      await p.fill('textarea.editor', 'SELECT 1 FROM nada;');
      await p.click('button:has-text("Executar")');
      await p.waitForSelector('.retorno-nao');
      if (vistos === 1) await foto('r2-consulta');
      await p.fill('textarea.editor', et.gabarito);
      await p.click('button:has-text("Executar")');
    }
    await p.waitForSelector('.retorno-ok');
    vistos++;
    await p.click('button:has-text("Próxima pergunta"), button:has-text("Ver como foi")');
    await p.waitForFunction(old => !document.querySelector(`[data-item="${old}"]`), item);
  }
  if (vistos !== 5) falha(`esperava 5 perguntas, vieram ${vistos}`);
  if (!(await p.textContent('.resultado')).includes('De memória: 5 de 5')) falha('placar da revisão errado');
  await p.waitForSelector('.conq-nova-item:has-text("Memória de túnel")');
  await foto('r3-fim');

  const salvo = await p.evaluate(() => JSON.parse(localStorage.getItem('mole-sql:v1')));
  if (Object.keys(salvo.revisao).length !== 5 || !Object.values(salvo.revisao).every(r => r.b === 1 && r.t === hoje)) falha('caixas de Leitner não foram gravadas');
  if (salvo.meta.porSemana !== 3 || !salvo.revisoes.includes(hoje)) falha('meta ou dia de revisão não gravados');

  await p.goto(`${BASE}/#/mapa`); await p.reload();
  await p.waitForSelector('.revisao-cartao');
  if ((await p.locator('.conq.ganha').count()) !== nConq) falha(`esperava ${nConq} conquistas ganhas`);
  console.log('ok: revisão, meta semanal e conquistas');
  if (erros.length) { console.error('erros no console:\n' + erros.join('\n')); process.exit(1); }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
