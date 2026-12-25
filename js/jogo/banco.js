// Mole.sql: SQLite de verdade no navegador (sql.js, WebAssembly), num Web Worker.
// Rodar fora da página garante que uma consulta pesada nunca trava a tela: passou do tempo, o worker
// é encerrado e recriado com o banco da missão.

import { semComentarios, lerTransacoes } from './logica.js';

const ARQ_WORKER = new URL('../vendor/sqljs/worker.sql-wasm.js', import.meta.url);
const LIMITE_MS = 4000;

export class Banco {
  constructor() { this.w = null; this.seq = 0; this.esperando = new Map(); this.esquema = ''; this.sujo = false; this.#zerarTransacoes(); }

  // O que já foi feito com transações desde a última vez que o banco foi aberto.
  #zerarTransacoes() { this.transacoes = { soltas: false, blocos: 0, escreveu: false }; }

  #iniciar() {
    this.w = new Worker(ARQ_WORKER);
    this.w.onmessage = ({ data }) => {
      const p = this.esperando.get(data.id);
      if (!p) return;
      this.esperando.delete(data.id); clearTimeout(p.t);
      data.error ? p.falha(new Error(data.error)) : p.ok(data);
    };
    this.w.onerror = e => { e.preventDefault?.(); };
  }

  #pedir(msg) {
    if (!this.w) this.#iniciar();
    const id = ++this.seq;
    return new Promise((ok, falha) => {
      const t = setTimeout(() => {
        // passou do tempo: encerra o worker e avisa todos os pedidos que estavam com ele,
        // para nenhum ficar esperando uma resposta que não vem mais
        this.w?.terminate(); this.w = null;
        this.#falharTodos(new Error('tempo'));
      }, LIMITE_MS);
      this.esperando.set(id, { ok, falha, t });
      this.w.postMessage({ id, ...msg });
    });
  }

  #falharTodos(erro) {
    for (const p of this.esperando.values()) { clearTimeout(p.t); p.falha(erro); }
    this.esperando.clear();
  }

  // Abre um banco novo com o esquema da missão (tabelas e dados).
  async abrir(esquema) {
    this.esquema = esquema; this.sujo = false; this.#zerarTransacoes();
    await this.#pedir({ action: 'open' });
    if (esquema) await this.#pedir({ action: 'exec', sql: esquema });
  }

  async restaurar() { await this.abrir(this.esquema); }

  // Há uma transação aberta? O SQLite recusa um BEGIN dentro de outro; se aceitar, desfaz na hora.
  async transacaoAberta() {
    try { await this.#pedir({ action: 'exec', sql: 'BEGIN' }); } catch (e) { return /within a transaction/i.test(e.message); }
    await this.#pedir({ action: 'exec', sql: 'ROLLBACK' });
    return false;
  }

  async #totalMudancas() {
    const { results } = await this.#pedir({ action: 'exec', sql: 'SELECT total_changes()' });
    return results[0].values[0][0];
  }

  // Executa o comando de uma etapa e anota se as escritas foram feitas dentro de uma transação.
  async executarEtapa(sql) {
    const aberta = await this.transacaoAberta(), antes = await this.#totalMudancas();
    const tr = this.transacoes, lido = lerTransacoes(sql, { aberta, escreveu: tr.escreveu });
    const r = await this.executar(sql);
    if (r.erro === 'tempo') return r; // o banco foi reaberto do zero
    const mudou = await this.#totalMudancas() > antes;
    tr.soltas ||= lido.soltas && mudou;
    if (r.ok) { tr.blocos += lido.blocos; tr.escreveu = lido.escreveu; }
    else tr.escreveu = (tr.escreveu && aberta) || mudou;
    return r;
  }

  // Executa o que a pessoa escreveu. Devolve { ok, resultado, erro }.
  // resultado é o último conjunto de linhas devolvido (ou null quando nenhum comando devolve linhas).
  async executar(sql) {
    if (!/^\s*(select|with|pragma|explain)\b/i.test(sql.replace(/--[^\n]*\n?/g, ''))) this.sujo = true;
    try {
      const { results } = await this.#pedir({ action: 'exec', sql });
      if (results.length) return { ok: true, resultado: results[results.length - 1] };
      // O sql.js não devolve nada quando um SELECT acha zero linhas: aqui isso vira um resultado vazio,
      // para não confundir com um comando que não devolve linhas (INSERT, CREATE…).
      const ultimo = semComentarios(sql).split(';').map(x => x.trim()).filter(Boolean).pop() || '';
      return { ok: true, resultado: /^(select|with|values|pragma)\b/i.test(ultimo) ? { columns: null, values: [] } : null };
    } catch (e) {
      if (e.message === 'tempo') { await this.abrir(this.esquema).catch(() => {}); }
      return { ok: false, erro: e.message };
    }
  }

  // Roda um comando com parâmetros (:nome) e devolve todos os conjuntos de linhas. Usado pela Mina Funda (js/mina/corretor.js),
  // que separa o roteiro em comandos e reabre o banco quando precisa.
  async comando(sql, params) {
    try { return { ok: true, resultados: (await this.#pedir({ action: 'exec', sql, params })).results }; }
    catch (e) { return { ok: false, erro: e.message }; }
  }

  // Lista as tabelas com colunas, chaves e linhas, para o painel das câmaras.
  async inspecionar() {
    const nomes = await this.executar("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid");
    if (!nomes.ok || !nomes.resultado) return [];
    const tabelas = [];
    for (const [nome] of nomes.resultado.values) {
      const q = n => n.replace(/"/g, '""');
      const [cols, fks, linhas] = await Promise.all([
        this.#pedir({ action: 'exec', sql: `SELECT name, type, pk, "notnull" FROM pragma_table_info('${q(nome)}') ORDER BY cid` }),
        this.#pedir({ action: 'exec', sql: `SELECT "from", "table", "to" FROM pragma_foreign_key_list('${q(nome)}')` }),
        this.#pedir({ action: 'exec', sql: `SELECT * FROM "${q(nome)}" LIMIT 60` }),
      ].map(p => p.catch(() => ({ results: [] }))));
      const fkMap = Object.fromEntries((fks.results[0]?.values || []).map(([de, tab, para]) => [de, `${tab}.${para || 'id'}`]));
      tabelas.push({
        nome,
        colunas: (cols.results[0]?.values || []).map(([n, tipo, pk, nn]) => ({ nome: n, tipo: tipo || '', pk: pk > 0, notnull: !!nn, fk: fkMap[n] || null })),
        resultado: linhas.results[0] || { columns: (cols.results[0]?.values || []).map(c => c[0]), values: [] },
      });
    }
    return tabelas;
  }

  encerrar() { this.w?.terminate(); this.w = null; this.#falharTodos(new Error('encerrado')); }
}
