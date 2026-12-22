# Auditoria de UI/UX do Mole.sql

Revisão de 14/12/2026, feita no redesenho "a toca". A régua é o modelo de experiência da Code Fauna (Coral.py e Silk.web): o endereço do jogo abre o jogo, a tela inicial é um lugar vivo com o mascote, o mapa é um lugar e não uma lista de cartões, e a lição acontece numa tela focada, um passo por vez.

## Antes

- A raiz abria a ementa; o jogo ficava em `/jogar/`.
- A primeira tela do jogo era um texto de instruções ("Antes de começar") com duas listas.
- O mapa era uma pilha de cartões genéricos, um por laboratório, sem relação com o tema (túneis, câmaras, subsolo).
- Luma e Flint eram ícones (um livro e uma chave), não personagens.
- Não havia sons, nível de escavador nem sequência de dias.
- As missões podiam ser abertas em qualquer ordem e não havia o teste "Já sei um pouco".

## Depois

| Item do modelo | Como ficou no Mole.sql |
|---|---|
| Raiz = jogo | `/mole-sql/` abre a toca; a ementa foi para `/ementa/`; `/jogar/` redireciona (mantendo `#/…`). |
| Cena viva na tela inicial | Corte de terra: superfície à noite, raízes, pedras, uma minhoca que passeia e a câmara do arquivo, com estante de fichas, lampião e mesa. Mole, Luma e Flint ficam ali, vivos, e reagem quando cutucados. |
| Entrada = jogar logo | Na primeira visita, três falas curtas do Mole e "Começar a jornada" direto para a primeira lição. Nada de tela de instruções. |
| Placar | XP, nível de escavador (Aprendiz de túnel → Mestre das câmaras, com barra até o próximo) e sequência de dias. |
| Mapa como lugar | Cada mundo é uma câmara a uma profundidade (−2 m a −22 m), agrupada nos quatro atos do GDD, cada ato numa camada de solo mais escura. Um túnel desenhado a partir da posição real das câmaras liga a superfície às câmaras abertas; o resto aparece pontilhado. O Mole cava na câmara atual. Missões são fichas de arquivo; câmaras sem conteúdo aparecem soterradas. |
| Todos os mundos no mapa | As 10 câmaras e o projeto final (câmara com estrela, −22 m) aparecem, todas com missões. Até a câmara 04 ser aberta, 05 a 10 apareciam como "Em breve: ainda soterrada"; o estado continua no código para conteúdo futuro. |
| Ordem e "Já sei um pouco" | Missões abrem em ordem. O teste tem 8 perguntas (2 por câmara) e libera câmaras inteiras até o primeiro erro. |
| Tela focada | Lição, missão, revisão e teste sem o topo do site: "< Code Fauna", ✕ para o mapa, barra de progresso (na missão, uma fatia por etapa), botão de som e botão principal preso embaixo (Executar, Seguir, Próxima missão). |
| Mascote que reage | Acertar: o personagem pula e sorri. Errar: franze a testa e balança a cabeça. Pista: fala. Fim de câmara: o Mole comemora com confetes e mostra o que a pessoa aprendeu. |
| Sons desligáveis | Clique, acerto, erro, pista, terra caindo e fanfarra, sintetizados no navegador; só depois do primeiro clique; botão de som e ajuste. |
| Idioma | Lê e grava a chave comum `code-fauna-idioma`. |

## Personagens

O GDD define os papéis (Mole guia, Luma arquivista, Flint guardião), mas não as espécies de Luma e Flint. O redesenho propõe Luma como **vaga-lume** (a luz que lê os registros no escuro) e Flint como **tatu** (o casco é a armadura de quem guarda as chaves das câmaras). Os três são SVG feitos à mão no próprio código (`js/jogo/mascote.js`), sem imagens externas.

## Telas conferidas

Computador (1280 px), celular (390 px) e 320 px: toca na primeira visita e de volta, mapa no começo, no meio e completo, "Já sei um pouco", lição, missão, comemoração de câmara, revisão e certificado. Acessibilidade em [ACESSIBILIDADE.md](ACESSIBILIDADE.md).

## Próximos passos sugeridos

- Teste com pessoas que nunca viram SQL, olhando se o túnel e as fichas deixam claro "onde estou e o que vem depois".
- Uma câmara própria para cada mundo novo (05 em diante) quando o conteúdo existir: objetos diferentes na cena de cada câmara.
- Sons ambiente opcionais (terra, gotas) na toca.
