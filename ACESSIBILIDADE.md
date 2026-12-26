# Acessibilidade do Mole.sql

Este arquivo registra o que já foi conferido, o que foi corrigido e o que ainda falta. Ele **não é uma declaração de conformidade** com a WCAG: é o registro de uma auditoria automática e de conferências à mão, no mesmo padrão do Silk.web.

## Auditoria automática de 13/12/2026

**Como foi feita:** axe-core 4.14 no Chromium (Playwright), com as regras WCAG 2.0, 2.1 e 2.2 A/AA e as boas práticas do axe. Rodou em três tamanhos: computador (1280 × 900), celular emulado (iPhone 13) e tela estreita de 320 px. Além do axe, o teste confere a rolagem horizontal (reflow, WCAG 1.4.10) e os alvos de toque menores que 24 px (WCAG 2.5.8; links no meio do texto são exceção). O script está em `testes/e2e/acessibilidade.cjs` e roda no GitHub a cada envio e a cada pull request (job "ponta-a-ponta"). O teste roda sem rede externa (sem Supabase e sem CDN), como quem joga sem conta.

**Telas auditadas (13/12):** página inicial (ementa, hoje em /ementa/), uma aula (`aulas/select-e-null/`), "antes de começar", mapa, mapa com alto contraste, lição, missão, revisão e certificado.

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

## Redesenho da toca, 14/12/2026

O jogo passou a abrir na raiz, com a cena da toca, o mapa em corte de terra, a tela focada e o teste "Já sei um pouco". A auditoria passou a cobrir 12 telas: ementa, aula, toca na primeira visita, toca de volta, mapa completo, mapa no meio do caminho (com fichas trancadas), mapa com alto contraste, "Já sei um pouco", lição, missão, revisão e certificado.

| Problema | Critério | Correção |
|---|---|---|
| Links do rodapé novo (Ementa, Privacidade, Termos) contados como alvos menores que 24 px | 2.5.8 | O rodapé voltou a ser um parágrafo de texto: são links no meio de uma frase (exceção do critério). |
| Em 320 px, a vitrine de conquistas no mapa rolava 19 px para o lado | 1.4.10 | A grade das conquistas usa colunas de no máximo 100% da largura. |
| No celular, o topo do jogo ficava largo demais com o botão de som | 1.4.10 | Em telas até 520 px, o som fica nos ajustes e na tela focada. |

**Resultado:** 0 problemas nas 12 telas, nos três tamanhos (36 combinações).

Mundos 05 a 10 e projeto final (dezembro de 2026): o teste roda de novo com as 19 missões no mapa, as 13 conquistas e a câmara do projeto final (a estrela tem texto escondido "Projeto final" para leitores de tela). Resultado: 0 problemas nas mesmas 36 combinações.

Cuidados do redesenho:

- Os personagens da cena são botões com nome ("Cutucar o Mole", "Cutucar a Luma", "Cutucar o Flint"); os desenhos são decorativos (`aria-hidden`).
- Missões trancadas não são links: aparecem como ficha com "Trancada" e, para leitor de tela, qual missão abre a próxima.
- A câmara atual diz "(você está aqui)" para leitor de tela; a profundidade e o túnel são decoração.
- O botão de som tem `aria-pressed` e o mesmo estado no topo, nos ajustes e na tela focada.
- Com "reduzir movimento" (sistema ou ajuste), param a respiração, o piscar, o túnel, os confetes e as reações; os olhos deixam de seguir o ponteiro.

Nível avançado, a Mina Funda (dezembro de 2026): 19 telas próprias (início, mapa, poço fechado e aberto, alto contraste, texto maior, lição, consulta certa e errada, escolha, plano, duas sessões, texto digitado, provas, fim e aula estática), nos três tamanhos. Resultado: 0 problemas nas 57 combinações. Cuidados:

- O poço é uma lista ordenada de galerias; o desenho é decorativo e cada estado (fechada, aberta, em andamento, iluminada) está escrito. Galeria fechada não é link e diz o que falta para abrir.
- O retorno é anunciado (`aria-live`), as provas dizem "passou" ou "não passou" em texto, e a ordem do foco acompanha a da tela: ao estreitar a janela, o resultado desce para baixo do editor sem perder o foco.
- O editor é uma `textarea` comum. As cores do SQL e os números de linha ficam numa cópia atrás dela, escondida do leitor de tela e do modo de cores forçadas do sistema.
- Tab sai do editor (não insere espaços); Ctrl + Enter executa.
- O teste de foco coberto passou a olhar o que está de fato por cima no ponto (`elementFromPoint`), porque a coluna fixa do resultado passa por baixo da barra de botões.

## O que ainda falta

1. Leitor de tela de verdade (NVDA, VoiceOver, TalkBack), principalmente o editor de SQL e as tabelas de resultado.
2. Teste com pessoas, incluindo quem usa só teclado ou ampliação de tela.
3. Celular real: o teste usa emulação.

## Como rodar

```
python3 -m http.server 8765
npm i --no-save playwright axe-core
node testes/e2e/acessibilidade.cjs
TELAS=mina node testes/e2e/acessibilidade.cjs   # nível avançado
```
