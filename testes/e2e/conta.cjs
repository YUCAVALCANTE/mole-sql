// Ponta a ponta da conta opcional, das métricas e do certificado, com o Supabase simulado (nenhuma requisição real sai daqui).
// 1) Quem não entra não faz nenhuma requisição para fora (e no localhost as métricas ficam desligadas).
// 2) "Entrar" mostra só os provedores ligados e manda para o login com PKCE, voltando para a raiz (o jogo).
// 3) Com uma sessão guardada (como a de outro jogo), o progresso da nuvem é juntado ao local e enviado de volta.
// 4) Com o curso completo, o certificado é emitido com código e QR (ajudante do hub simulado).
// 5) Sair limpa o progresso deste navegador.
// Uso: python3 -m http.server 8765 e depois node testes/e2e/conta.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const JOGO = `${BASE}/`;
const SB = 'https://mssudkzjvzbbdnlwnxso.supabase.co';
const CHAVE = 'sb-mssudkzjvzbbdnlwnxso-auth-token';
const raiz = path.join(__dirname, '..', '..');
const ids = JSON.parse(fs.readFileSync(path.join(raiz, 'conteudo/laboratorios.json'), 'utf8')).laboratorios.flatMap(l => l.missoes);
const FOTOS = process.env.FOTOS;
const falhas = [];
const ok = (c, msg) => { console.log(c ? 'ok   ' : 'FALHA', msg); if (!c) falhas.push(msg); };

const AJUDANTE = `window.CodeFaunaCertificado = {
  cargaHoraria: function (j) { return j === 'sql' ? 2 : null; },
  qrSvg: function (c) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#000"/></svg>'; },
  emitir: function (sb, jogo, nome) { window.__emitido = { jogo: jogo, nome: nome };
    return Promise.resolve({ codigo: 'CF-MSQ-7K3Q-92XM', url: 'https://yucavalcante.com/code-fauna/validar/?c=CF-MSQ-7K3Q-92XM', nome: nome, emitido_em: '2026-12-12T12:00:00Z' }); }
};`;

(async () => {
  const b = await chromium.launch();
  const local = { v: 1, ajustes: { idioma: 'pt' }, missoes: { catalogo: { etapas: { 0: { pista: 0, demo: false, em: 1 } }, transf: null, concluida: false, passo: 1, previsoes: {}, erros: [] } }, licoes: { catalogo: true }, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: true };

  // 1 e 2
  {
    const ctx = await b.newContext({ locale: 'pt-BR' }); const p = await ctx.newPage(); const fora = []; const erros = [];
    p.on('pageerror', e => erros.push(e.message));
    p.on('request', r => { if (!r.url().startsWith(BASE)) fora.push(r.url()); });
    await ctx.route(SB + '/**', r => {
      const u = r.request().url();
      if (u.includes('/auth/v1/settings')) return r.fulfill({ json: { external: { google: true, github: true, azure: false } } });
      if (u.includes('/auth/v1/authorize')) return r.fulfill({ status: 200, contentType: 'text/html', body: '<p>login simulado</p>' });
      return r.fulfill({ status: 404, body: '' });
    });
    await p.addInitScript(s => { if (!localStorage.getItem('mole-sql:v1')) localStorage.setItem('mole-sql:v1', s); }, JSON.stringify(local));
    await p.goto(JOGO + '#/missao/catalogo');
    await p.waitForSelector('.painel-camaras .camara-tab'); await p.waitForTimeout(800);
    await p.goto(JOGO + '#/mapa'); await p.waitForTimeout(800);
    ok(fora.length === 0, `sem conta: nenhuma requisição para fora (${fora.length})`);
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await p.getByRole('button', { name: 'Entrar com GitHub' }).waitFor({ timeout: 5000 });
    ok(await p.getByRole('button', { name: 'Entrar com Google' }).count() === 1, 'mostra Google');
    ok(await p.getByRole('button', { name: 'Entrar com Microsoft' }).count() === 0, 'esconde provedor desligado');
    if (FOTOS) await p.screenshot({ path: path.join(FOTOS, 'c1-entrar.png') });
    await Promise.all([p.waitForURL(/authorize/, { timeout: 8000 }), p.getByRole('button', { name: 'Entrar com GitHub' }).click()]);
    const u = new URL(p.url());
    ok(u.searchParams.get('provider') === 'github', 'vai para o login do GitHub');
    ok(u.searchParams.get('redirect_to') === JOGO, 'volta para a página do jogo: ' + u.searchParams.get('redirect_to'));
    ok(!!u.searchParams.get('code_challenge'), 'usa PKCE');
    ok(erros.length === 0, 'sem erros de página ' + erros.join(' | '));
    await ctx.close();
  }

  // 3, 4 e 5
  {
    const ctx = await b.newContext({ locale: 'pt-BR' }); const p = await ctx.newPage(); const enviados = []; const erros = [];
    p.on('pageerror', e => erros.push(e.message));
    const user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'pessoa@exemplo.org', app_metadata: { provider: 'github' }, user_metadata: { full_name: 'Marina Teste' }, created_at: '2026-01-01T00:00:00Z' };
    const sessao = { access_token: 'x.y.z', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user };
    // a nuvem tem as outras cinco missões concluídas; com a do aparelho, o curso fecha
    const missoesNuvem = Object.fromEntries(ids.filter(id => id !== 'catalogo').map(id => [id, { etapas: { 0: { pista: 0, demo: false, em: 5 } }, transf: { pista: 0, demo: false, em: 6 }, concluida: true, concluidaEm: Date.now() - 86400000, passo: 0, previsoes: {}, erros: [] }]));
    const nuvem = { v: 1, missoes: missoesNuvem, licoes: {}, dias: [], meta: { porSemana: 3 }, revisao: {}, revisoes: [], antesVisto: true };
    const localFeito = { ...local, missoes: { catalogo: { etapas: { 0: { pista: 0, demo: false, em: 1 } }, transf: { pista: 1, demo: false, em: 2 }, concluida: true, concluidaEm: Date.now(), passo: 0, previsoes: {}, erros: [] } } };
    await ctx.route(SB + '/**', async r => {
      const q = r.request(); const u = q.url();
      if (u.includes('/rest/v1/progresso_sql') && q.method() === 'GET') return r.fulfill({ json: { dados: nuvem } });
      if (u.includes('/rest/v1/progresso_sql') && q.method() === 'POST') { enviados.push(JSON.parse(q.postData())); return r.fulfill({ status: 201, body: '' }); }
      if (u.includes('/auth/v1/user')) return r.fulfill({ json: user });
      if (u.includes('/auth/v1/logout')) return r.fulfill({ status: 204, body: '' });
      return r.fulfill({ status: 404, body: '' });
    });
    await ctx.route(BASE + '/code-fauna/js/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: r.request().url().includes('qrcode') ? '' : AJUDANTE }));
    await p.addInitScript(([s, k, ses]) => { if (!localStorage.getItem('mole-sql:v1')) { localStorage.setItem('mole-sql:v1', s); localStorage.setItem(k, ses); } }, [JSON.stringify(localFeito), CHAVE, JSON.stringify(sessao)]);
    await p.goto(JOGO + '#/mapa');
    await p.getByRole('button', { name: 'Conta de Marina Teste' }).waitFor({ timeout: 8000 });
    await p.waitForTimeout(1500);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('mole-sql:v1')));
    ok(Object.values(st.missoes).filter(m => m.concluida).length === ids.length, 'juntou o progresso local e o da nuvem');
    ok(st.meta.porSemana === 3, 'trouxe a meta semanal da nuvem');
    const ultimo = enviados.at(-1)?.dados;
    ok(ultimo && ultimo.missoes.catalogo?.concluida && !('ajustes' in ultimo), 'enviou o progresso junto, sem os ajustes do aparelho');

    await p.waitForSelector('.cert-cta');
    await p.click('.cert-cta');
    await p.waitForSelector('.certificado');
    await p.fill('#cert-nome', 'Marina T. Silva');
    await p.click('button:has-text("Emitir com código")');
    await p.waitForSelector('.cert-codigo');
    ok((await p.textContent('.cert-codigo')) === 'CF-MSQ-7K3Q-92XM', 'mostra o código emitido');
    ok((await p.evaluate(() => window.__emitido)).jogo === 'sql', 'emite pelo jogo sql');
    ok((await p.textContent('.cert-nome')) === 'Marina T. Silva', 'nome do certificado é o digitado');
    ok(await p.locator('.cert-qr svg').count() === 1, 'mostra o QR code');
    ok((await p.textContent('.cert-carga')).includes('2 h'), 'mostra a carga horária do hub');
    if (FOTOS) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(FOTOS, 'c2-certificado.png'), fullPage: true }); }

    await p.getByRole('button', { name: 'Conta de Marina Teste' }).click();
    await p.getByText('Conectado como').waitFor();
    await p.getByRole('button', { name: 'Sair', exact: true }).click();
    await p.getByRole('button', { name: 'Entrar', exact: true }).waitFor({ timeout: 5000 });
    const st2 = await p.evaluate(() => JSON.parse(localStorage.getItem('mole-sql:v1')));
    ok(Object.keys(st2.missoes).length === 0, 'sair limpa o progresso deste navegador');
    ok(erros.length === 0, 'sem erros de página ' + erros.join(' | '));
    await ctx.close();
  }
  await b.close();
  if (falhas.length) { console.error(`${falhas.length} falha(s)`); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
