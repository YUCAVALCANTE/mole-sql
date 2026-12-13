# Acessibilidade do Mole.sql

Este arquivo registra o que já foi conferido, o que foi corrigido e o que ainda falta. Ele **não é uma declaração de conformidade** com a WCAG: é o registro de uma auditoria automática e de conferências à mão, no mesmo padrão do Silk.web.

## Auditoria automática de 13/12/2026

**Como foi feita:** axe-core 4.14 no Chromium (Playwright), com as regras WCAG 2.0, 2.1 e 2.2 A/AA e as boas práticas do axe. Rodou em três tamanhos: computador (1280 × 900), celular emulado (iPhone 13) e tela estreita de 320 px. Além do axe, o teste confere a rolagem horizontal (reflow, WCAG 1.4.10) e os alvos de toque menores que 24 px (WCAG 2.5.8; links no meio do texto são exceção). O script está em `testes/e2e/acessibilidade.cjs` e roda no GitHub a cada envio e a cada pull request (job "ponta-a-ponta"). O teste roda sem rede externa (sem Supabase e sem CDN), como quem joga sem conta.

**Telas auditadas:** página inicial (ementa), uma aula (`aulas/select-e-null/`), "antes de começar", mapa, mapa com alto contraste, lição, missão, revisão e certificado.

### O que foi encontrado e corrigido

Antes das correções: 19 apontamentos somando as telas e os três tamanhos.

| Problema | Critério | Correção |
|---|---|---|
| Em 320 px, o topo (Code Fauna, marca, idioma, ajustes) passava até 47 px da borda: a página rolava para o lado e o botão EN ficava fora da tela, sobre fundo branco (contraste 1,16:1) | 1.4.10, 1.4.3 | Em telas estreitas, o topo quebra em duas linhas (na página inicial, nas aulas e no jogo). |
| Nas aulas, o link "Mole.sql" da trilha de navegação tinha menos de 24 px | 2.5.8 | Altura mínima de 24 px. |
| Nas aulas, o bloco de código com rolagem lateral não recebia foco pelo teclado | 2.1.1 | O bloco `<pre>` recebe foco; mudança no gerador `ferramentas/gerar-paginas.mjs` e aulas regeradas. |
| O teste antigo só olhava WCAG 2.1, só no computador e só falhava com violações graves | (processo) | Agora inclui WCAG 2.2 e boas práticas, roda no computador, no celular e em 320 px, confere rolagem lateral e alvos de 24 px e falha com qualquer violação. |

**Resultado depois das correções:** 0 problemas em todas as telas, nos três tamanhos.

### Conferido à mão

- Teclado: o jogo funciona por teclado, com foco visível.
- Movimento: as animações respeitam "reduzir movimento" do sistema e o botão "Pausar animações".
- Alto contraste: o jogo tem modo de alto contraste, auditado junto.

## O que ainda falta

1. Leitor de tela de verdade (NVDA, VoiceOver, TalkBack), principalmente o editor de SQL e as tabelas de resultado.
2. Teste com pessoas, incluindo quem usa só teclado ou ampliação de tela.
3. Celular real: o teste usa emulação.
4. Som: o jogo ainda não tem efeitos sonoros (o padrão da Code Fauna prevê sons desligáveis).

## Como rodar

```
python3 -m http.server 8765
npm i --no-save playwright axe-core
node testes/e2e/acessibilidade.cjs
```
