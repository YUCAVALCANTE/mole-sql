// Etapas de transação: dados certos não bastam. Confere que escrita solta, transação aberta e setor errado
// não passam, e que as duas saídas certas da transferência passam.
// Uso: servidor na raiz (python3 -m http.server 8765) e `node testes/e2e/transacoes.cjs`.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const def = JSON.parse(fs.readFileSync(path.join(__dirname, '../../conteudo/missoes/operacao-interrompida.json'), 'utf8'));
const TIRA = "UPDATE depositos SET saldo = saldo - 10 WHERE nome = 'Norte';";
const POE = "UPDATE depositos SET saldo = saldo + 10 WHERE nome = 'Sul';";

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  const falhas = [];
  p.on('pageerror', e => falhas.push(e.message));
  const rodar = async (sql, espera, nome, texto) => {
    // tira o retorno anterior, para esperar pelo novo
    await p.click('button:has-text("Restaurar o banco")');
    await p.waitForSelector('.retorno-info');
    for (const parte of [].concat(sql)) {
      await p.evaluate(() => document.querySelectorAll('.retorno').forEach(x => x.remove()));
      await p.fill('textarea.editor', parte);
      await p.click('button:has-text("Executar")');
      await p.waitForSelector('.retorno');
    }
    const el = p.locator('.retorno').first();
    const classe = await el.getAttribute('class'), dito = await el.innerText();
    if (!classe.includes(`retorno-${espera}`) || (texto && !dito.includes(texto))) falhas.push(`${nome}: esperava ${espera}, veio "${classe}": ${dito}`);
    else console.log(`ok: ${nome}`);
  };
  const seguir = async n => { await p.click('button:has-text("Seguir")'); await p.waitForSelector(`.passos li:nth-child(${n})[aria-current="step"]`); };
  const escolher = async (et, n) => { await p.locator(`.opcao[data-op="${et.opcoes.findIndex(o => o.ok)}"]`).click(); await p.waitForSelector('.retorno-ok'); await seguir(n); };
  const chegarNaTransferencia = async () => {
    await escolher(def.etapas[0], 2);
    if (!chegarNaTransferencia.foi) {
      await rodar(`${TIRA} ${POE}`, 'quase', 'dois UPDATE soltos', 'transação só');
      await rodar(`BEGIN; ${TIRA} ${POE}`, 'quase', 'transação sem COMMIT', 'COMMIT;');
      await rodar(`BEGIN; ${TIRA} COMMIT; BEGIN; ${POE} COMMIT;`, 'quase', 'duas transações', 'transação só');
      await rodar(`BEGIN; ${TIRA} UPDATE depositos SET saldo = saldo + 10 WHERE nome = 'Leste'; COMMIT;`, 'nao', 'setor errado');
      chegarNaTransferencia.foi = true;
      await rodar([`BEGIN; ${TIRA} ${POE}`, 'COMMIT;'], 'ok', 'transação em dois envios');
    } else await rodar(def.etapas[1].gabarito, 'ok', 'gabarito');
    await seguir(3);
    await rodar(def.etapas[2].gabarito, 'ok', 'limite do CHECK');
    await seguir(4);
    await escolher(def.etapas[3], 5);
  };

  for (const [sql, nome] of [[`${POE} COMMIT;`, 'transferência completada'], ['ROLLBACK;', 'transferência desfeita']]) {
    await p.goto(`${BASE}/`);
    await p.evaluate(() => localStorage.clear());
    await p.goto(`${BASE}/#/licao/operacao-interrompida`);
    await p.reload();
    await p.click('text=Começar a missão');
    await p.waitForSelector('.passos li:nth-child(1)[aria-current="step"]');
    await chegarNaTransferencia();
    await rodar("UPDATE depositos SET saldo = saldo + 10 WHERE nome = 'Leste'; COMMIT;", 'nao', 'soma 95 com o setor errado');
    await rodar(POE, 'quase', 'transferência sem COMMIT', 'COMMIT;');
    await rodar(sql, 'ok', nome);
  }
  await b.close();
  if (falhas.length) { console.error(falhas.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
