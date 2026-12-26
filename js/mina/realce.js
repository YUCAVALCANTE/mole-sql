// Mole.sql, Mina Funda: cores do SQL. A mesma leitura serve para os exemplos e para o editor.
// Aqui nada decide se o SQL está certo: é só pintura, e o que não for reconhecido fica na cor do texto.
import { h } from '../jogo/ui.js';

const PALAVRAS = new Set(('ABORT ADD AFTER ALL ALTER ALWAYS AND AS ASC BEFORE BEGIN BETWEEN BY CASCADE CASE CAST CHECK COLUMN COMMIT CONFLICT CONSTRAINT CREATE CROSS CURRENT DEFAULT DELETE DESC DISTINCT DO DROP EACH ELSE END ESCAPE EXCEPT EXCLUDE EXISTS EXPLAIN '
  + 'FILTER FOLLOWING FOR FOREIGN FROM FULL GENERATED GLOB GRANT GROUP HAVING IMMEDIATE IN INDEX INNER INSERT INSTEAD INTERSECT INTO IS JOIN KEY LEFT LIKE LIMIT MATERIALIZED NEW NOT NOTHING NULL NULLS OF OFFSET OLD ON OR ORDER OUTER OVER PARTITION PLAN PRAGMA PRECEDING PRIMARY '
  + 'QUERY RAISE RANGE RECURSIVE REFERENCES RENAME REPLACE RETURNING REVOKE RIGHT ROLLBACK ROW ROWS SELECT SET STORED STRICT TABLE TEMP TEMPORARY THEN TO TRANSACTION TRIGGER UNBOUNDED UNION UNIQUE UPDATE USING VALUES VIEW VIRTUAL WHEN WHERE WINDOW WITH '
  + 'INTEGER INT TEXT REAL BLOB NUMERIC').split(' '));
const RE = /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*'?)|(:[A-Za-z_]\w*)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_À-ÿ][\wÀ-ÿ]*)/g;

export function pedacos(sql) {
  const saida = []; let ultimo = 0;
  const por = (classe, texto) => { const u = saida[saida.length - 1]; if (u && u[0] === classe) u[1] += texto; else if (texto) saida.push([classe, texto]); };
  for (const m of String(sql).matchAll(RE)) {
    por('', sql.slice(ultimo, m.index));
    const seguinte = sql.slice(m.index + m[0].length, m.index + m[0].length + 1);
    por(m[1] ? 'cm' : m[2] ? 'tx' : m[3] ? 'pr' : m[4] ? 'nu' : PALAVRAS.has(m[0].toUpperCase()) ? 'kw' : seguinte.startsWith('(') ? 'fn' : '', m[0]);
    ultimo = m.index + m[0].length;
  }
  por('', sql.slice(ultimo));
  return saida;
}

const no = ([classe, texto]) => classe ? h('span', { class: classe }, texto) : document.createTextNode(texto);
export const codigo = sql => h('pre', { class: 'codigo' }, h('code', {}, pedacos(String(sql)).map(no)));

// Uma linha do texto em cada <div>: é o que mantém o número ao lado da linha certa quando ela quebra.
export function linhasPintadas(sql) {
  const linhas = [[]];
  for (const [classe, texto] of pedacos(sql)) texto.split('\n').forEach((parte, k) => { if (k) linhas.push([]); if (parte) linhas[linhas.length - 1].push([classe, parte]); });
  return linhas.map(l => h('div', { class: 'ln' }, l.map(no)));
}
