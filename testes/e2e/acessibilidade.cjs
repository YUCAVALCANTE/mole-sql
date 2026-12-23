// Acessibilidade automática (axe-core, regras WCAG 2.0 a 2.2 A/AA e boas práticas) nas telas principais, claras e com alto contraste,
// no computador, num celular (390 px) e numa tela de 320 px. Confere também rolagem lateral (WCAG 1.4.10) e alvos de toque
// menores que 24 px (WCAG 2.5.8; links no meio do texto são exceção). Falha com qualquer violação. Não substitui o teste com leitor de tela e com pessoas.
// Uso: npm i --no-save axe-core playwright; servidor em 8765; node testes/e2e/acessibilidade.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.env.BASE || 'http://localhost:8765';
const raiz = path.join(__dirname, '..', '..');
const ids = JSON.parse(fs.readFileSync(path.join(raiz, 'conteudo/laboratorios.json'), 'utf8')).laboratorios.flatMap(l => l.missoes);
const slug = JSON.parse(fs.readFileSync(path.join(raiz, `conteudo/missoes/${ids[0]}.json`), 'utf8')).seo.slug;

const hoje = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const feito = Object.fromEntries(ids.map(id => [id, { etapas: { 0: { pista: 0, demo: false, em: 1 } }, transf: { pista: 0, demo: false, em: 1 }, concluida: true, concluidaEm: Date.now() - 3 * 86400000, passo: 0, previsoes: {}, erros: [] }]));
const estado = (extra = {}) => JSON.stringify({ v: 1, ajustes: { idioma: 'pt', ...extra }, missoes: feito, licoes: {}, dias: [hoje - 1], meta: { porSemana: 3 }, revisao: {}, revisoes: [], antesVisto: true });

// Só a primeira missão concluída: as outras ficam trancadas no mapa.
const meio = () => JSON.stringify({ v: 1, ajustes: { idioma: 'pt' }, missoes: { [ids[0]]: feito[ids[0]] }, licoes: {}, dias: [hoje], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: true });

const telas = [
  { nome: 'ementa', url: '/ementa/', espera: '#ementa' },
  { nome: 'aula', url: `/aulas/${slug}/`, espera: 'h1' },
  { nome: 'toca, primeira visita', url: '/', espera: '.inicio-cartao .balao-mole' },
  { nome: 'toca, de volta', url: '/', espera: '.inicio-cartao .placar', st: estado() },
  { nome: 'mapa', url: '/#/mapa', espera: '.conquistas', st: estado() },
  { nome: 'mapa no meio do caminho', url: '/#/mapa', espera: '.ficha.trancada', st: meio() },
  { nome: 'mapa com alto contraste', url: '/#/mapa', espera: '.conquistas', st: estado({ contraste: true }) },
  { nome: 'já sei um pouco', url: '/#/diagnostico', espera: '.diagnostico .opcao' },
  { nome: 'lição', url: `/#/licao/${ids[0]}`, espera: '.licao' },
  { nome: 'missão', url: `/#/missao/${ids[2]}`, espera: '.painel-camaras .camara-tab', st: estado() },
  { nome: 'revisão', url: '/#/revisao', espera: '[data-item]', st: estado() },
  { nome: 'certificado', url: '/#/certificado', espera: '.certificado', st: estado() },
];

(async () => {
  const b = await chromium.launch();
  let graves = 0;
  const MODOS = [['computador', { viewport: { width: 1280, height: 900 } }], ['celular', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['320 px', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }]].filter(([m]) => !process.env.MODO || m === process.env.MODO); // MODO=celular roda só um tamanho
  for (const [modo, opts] of MODOS) for (const tela of telas) {
    const ctx = await b.newContext({ ...opts, locale: 'pt-BR', reducedMotion: 'reduce', bypassCSP: true });
    const p = await ctx.newPage();
    if (tela.st) await p.addInitScript(s => localStorage.setItem('mole-sql:v1', s), tela.st);
    await p.goto(BASE + tela.url);
    await p.waitForSelector(tela.espera);
    await p.waitForTimeout(700);
    await p.addScriptTag({ content: AXE });
    // O topo e a barra presos na tela passam por cima do conteúdo enquanto a página rola: para medir alvo e contraste, ficam no lugar deles.
    const r = await p.evaluate(async () => {
      const presas = [...document.querySelectorAll('body *')].filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position));
      presas.forEach(e => { e.style.position = 'static'; });
      const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
      presas.forEach(e => { e.style.position = ''; });
      return res;
    });
    const v = r.violations;
    const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sobra > 0) v.push({ impact: 'serious', id: 'rolagem-horizontal', help: `a página rola ${sobra}px para o lado`, nodes: [] });
    // Foco à vista (WCAG 2.4.11): o que recebe foco não pode ficar atrás do topo nem do botão preso embaixo.
    const cobertos = await p.evaluate(() => {
      const presas = [...document.querySelectorAll('body *')].filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position) && getComputedStyle(e).pointerEvents !== 'none' && e.getBoundingClientRect().height > 0);
      const out = [];
      document.documentElement.style.scrollBehavior = 'auto';
      for (const e of document.querySelectorAll('main a[href], main button, main input, main select, main textarea, main summary, main [tabindex="0"]')) {
        if (e.disabled || !e.getClientRects().length) continue;
        e.focus();
        if (document.activeElement !== e) continue;
        const q = e.getBoundingClientRect(), m = q.top + q.height / 2, x = q.left + q.width / 2;
        if (presas.some(b => { const k = b.getBoundingClientRect(); return !b.contains(e) && !e.contains(b) && m > k.top && m < k.bottom && x > k.left && x < k.right; })) out.push((e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30));
      }
      return out;
    });
    if (cobertos.length) v.push({ impact: 'serious', id: 'foco-coberto', help: cobertos.join(' | '), nodes: [] });
    const peq = await p.evaluate(() => [...document.querySelectorAll('button,a,summary,input,select,[role=button],[role=tab]')].filter(e => { const q = e.getBoundingClientRect(); return q.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (q.width < 24 || q.height < 24) && !e.closest('p, li, td, dd, figcaption') && !(e.tagName === 'INPUT' && e.closest('label')); }).map(e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)));
    if (peq.length) v.push({ impact: 'serious', id: 'alvo-menor-que-24px', help: peq.join(' | '), nodes: [] });
    graves += v.length;
    console.log(`${v.length ? 'FALHA' : 'ok   '} [${modo}] ${tela.nome}${v.length ? '' : ` (${r.passes.length} regras ok)`}`);
    v.forEach(x => console.log(`      ${x.impact} ${x.id}: ${x.help}\n        ${x.nodes.slice(0, 4).map(n => n.target.join(' ') + ' :: ' + (n.any[0]?.message || '')).join('\n        ')}`));
    await ctx.close();
  }
  await b.close();
  if (graves) { console.error(`${graves} violação(ões)`); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
