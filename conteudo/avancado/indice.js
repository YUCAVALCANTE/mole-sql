// Lista leve da Mina Funda (nível avançado): o mapa e o início leem só este arquivo; cada missão é carregada quando abre.
// mundo = câmara do curso que abre a galeria. Trocar um id apaga o progresso de quem já fez aquela missão.
import { t } from './_base.js';

export const AVANCADAS = [
  { id: 'quadro-movel', mundo: 6, etapas: 5, titulo: t("O quadro que corre a parede", "The frame that slides along the wall"), resumo: t("Médias móveis, acumulados e a linha de antes, com funções de janela.", "Moving averages, running totals and the previous row, with window functions.") },
  { id: 'amonite', mundo: 6, etapas: 5, titulo: t("A amonite", "The ammonite"), resumo: t("CTE recursiva: descer hierarquias, somar no caminho e não girar em círculo.", "Recursive CTEs: walk down hierarchies, add up on the way and avoid loops.") },
  { id: 'ganchos-vazios', mundo: 4, etapas: 4, titulo: t("Os ganchos vazios", "The empty hooks"), resumo: t("Achar o que não existe, e a armadilha do NOT IN com NULL.", "Finding what isn't there, and the NOT IN trap with NULL.") },
  { id: 'tres-calhas', mundo: 5, etapas: 5, titulo: t("As três calhas", "The three chutes"), resumo: t("Agregação condicional: um painel inteiro numa passada só.", "Conditional aggregation: a whole dashboard in a single pass.") },
  { id: 'lanternas-acesas', mundo: 6, etapas: 5, titulo: t("As lanternas acesas", "The lit lanterns"), resumo: t("Ilhas, buracos e sessões em sequências de dias e horas.", "Islands, gaps and sessions in runs of days and hours.") },
  { id: 'cristais-gemeos', mundo: 7, etapas: 5, titulo: t("Os cristais gêmeos", "The twin crystals"), resumo: t("Fundir cadastros repetidos sem perder o histórico, e trancar a porta.", "Merging duplicate records without losing history, and locking the door.") },
  { id: 'pecas-no-molde', mundo: 7, etapas: 5, titulo: t("Peças no molde", "Pieces in the mould"), resumo: t("Modelagem e regras que o próprio banco faz cumprir.", "Modelling, and rules the database itself enforces.") },
  { id: 'desvio-direto', mundo: 9, etapas: 5, titulo: t("O desvio direto", "The direct passage"), resumo: t("Índices composto, de cobertura e parcial, provados pelo plano.", "Composite, covering and partial indexes, proven by the plan.") },
  { id: 'um-trilho-so', mundo: 8, etapas: 5, titulo: t("Um trilho só", "A single track"), resumo: t("Duas sessões na mesma linha: atualização perdida, versão e trava.", "Two sessions on one row: the lost update, versions and locks.") },
  { id: 'trocar-escoras', mundo: 7, etapas: 5, titulo: t("Trocar as escoras", "Replacing the props"), resumo: t("Mudar uma tabela em uso: expandir, copiar, reconstruir, retirar.", "Changing a table in use: expand, copy, rebuild, contract.") },
  { id: 'janela-de-vidro', mundo: 5, etapas: 5, titulo: t("A janela de vidro", "The glass window"), resumo: t("Views que escondem e resumem, e resumo guardado com gatilhos.", "Views that hide and summarise, and a stored summary with triggers.") },
  { id: 'papel-na-fresta', mundo: 10, etapas: 5, titulo: t("O papel na fresta", "The note in the crack"), resumo: t("Injeção de SQL por dentro, e a consulta que não cai nela.", "SQL injection from the inside, and the query that resists it.") },
  { id: 'chave-certa', mundo: 10, etapas: 4, titulo: t("Só a chave certa", "Only the right key"), resumo: t("Permissão mínima: papéis, herança, auditoria, GRANT e REVOKE.", "Least privilege: roles, inheritance, auditing, GRANT and REVOKE.") },
  { id: 'maquina-emperrada', mundo: 9, etapas: 4, titulo: t("A máquina emperrada", "The jammed machine"), resumo: t("Consultas certas e lentas: ler o plano e reescrever.", "Correct but slow queries: read the plan and rewrite.") },
  { id: 'a-obra-grande', mundo: 11, etapas: 5, projeto: true, titulo: t("A obra grande", "The great work"), resumo: t("Projeto aberto: do livro sujo a um banco com regras e painel.", "Open project: from a messy ledger to a database with rules and a dashboard.") },
];
AVANCADAS.forEach((a, i) => { a.n = i + 1; a.imagem = a.projeto ? 'salao' : `galeria-${String(i + 1).padStart(2, '0')}`; });
export const N_AVANCADAS = AVANCADAS.length;
export const daAvancada = id => AVANCADAS.find(a => a.id === id);
