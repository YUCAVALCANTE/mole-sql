// Ponta a ponta das métricas anônimas (Supabase simulado). Roda em 127.0.0.2, porque no localhost elas ficam desligadas.
// Confere: os eventos saem com jogo = 'sql', sem o SQL digitado; com o ajuste desligado ou com "Não rastrear", nada sai.
const { chromium } = require('playwright');
const PORTA = new URL(process.env.BASE || 'http://localhost:8765').port || '8765';
const JOGO = `http://127.0.0.2:${PORTA}/jogar/`;
const SB = 'https://mssudkzjvzbbdnlwnxso.supabase.co';
const falhas = [];
const ok = (c, msg) => { console.log(c ? 'ok   ' : 'FALHA', msg); if (!c) falhas.push(msg); };
const st = metricas => JSON.stringify({ v: 1, ajustes: { idioma: 'pt', metricas }, missoes: {}, licoes: { catalogo: true }, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: true });

async function sessao(b, { metricas = true, dnt = false } = {}) {
  const ctx = await b.newContext({ locale: 'pt-BR', extraHTTPHeaders: dnt ? { DNT: '1' } : {} });
  const p = await ctx.newPage();
  const eventos = [];
  await ctx.route(SB + '/**', r => {
    if (r.request().url().includes('/rest/v1/eventos')) eventos.push(...JSON.parse(r.request().postData()));
    return r.fulfill({ status: 201, body: '' });
  });
  await p.addInitScript(([s, d]) => {
    localStorage.setItem('mole-sql:v1', s);
    if (d) Object.defineProperty(navigator, 'doNotTrack', { get: () => '1' });
  }, [st(metricas), dnt]);
  await p.goto(JOGO + '#/missao/catalogo');
  await p.waitForSelector('.painel-camaras .camara-tab');
  await p.waitForSelector('.opcao');
  await p.locator('.opcao').first().click();
  await p.waitForTimeout(300);
  // força o envio como quando a pessoa sai da página
  await p.evaluate(() => dispatchEvent(new Event('pagehide')));
  await p.waitForTimeout(800);
  await ctx.close();
  return eventos;
}

(async () => {
  const b = await chromium.launch();
  const ev = await sessao(b);
  ok(ev.length >= 2, `eventos enviados (${ev.length})`);
  ok(ev.every(e => e.jogo === 'sql'), 'todos com jogo = sql');
  ok(ev.some(e => e.tipo === 'inicio') && ev.some(e => e.tipo === 'licao_inicio' && e.licao === 'catalogo'), 'início do jogo e da missão');
  ok(ev.some(e => e.tipo === 'resposta' && e.exercicio === 'catalogo.1'), 'resposta da etapa 1');
  ok(ev.every(e => Object.keys(e).every(k => ['jogo', 'tipo', 'idioma', 'licao', 'exercicio', 'acertou', 'detalhe'].includes(k))), 'nenhum campo além dos da tabela');
  ok((await sessao(b, { metricas: false })).length === 0, 'com o ajuste desligado, nada sai');
  ok((await sessao(b, { dnt: true })).length === 0, 'com Não rastrear, nada sai');
  await b.close();
  if (falhas.length) { console.error(`${falhas.length} falha(s)`); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
