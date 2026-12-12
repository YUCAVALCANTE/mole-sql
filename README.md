# Mole.sql

> **Dig deeper. Find answers.**

Jogo gratuito e open source da [Code Fauna](https://yucavalcante.com/code-fauna/) para aprender bancos de dados e SQL. Uma comunidade subterrânea conserva registros em câmaras conectadas; ao lado da toupeira Mole, você recupera informações perdidas, organiza acervos e cria relações confiáveis entre registros.

*A free, open source Code Fauna game for learning databases and SQL, in Portuguese and English.*

## Situação

Em desenvolvimento. Por enquanto o site apresenta a ementa (10 mundos em 4 atos). O primeiro protótipo terá três laboratórios: tabelas e chaves, filtros e ordenação, e JOINs com cardinalidade, com SQL de verdade rodando no navegador.

## Ementa

| # | Mundo | Competência |
|---|-------|-------------|
| 01 | Archive | Dados, registros, tipos e valores ausentes |
| 02 | Chambers | Tabelas, chaves primárias e estrangeiras |
| 03 | Search | SELECT, WHERE, ORDER BY e projeção |
| 04 | Relations | JOINs, cardinalidade e correspondências |
| 05 | Aggregate | GROUP BY, agregações e HAVING |
| 06 | Deep Query | Subqueries, CTEs e funções de janela |
| 07 | Blueprint | Modelagem e normalização |
| 08 | Integrity | Transações, ACID e concorrência |
| 09 | Index | Índices e planos de consulta |
| 10 | Beyond SQL | Modelos não relacionais e busca vetorial |

A referência oficial é o GDD do Mole.sql, no repositório [code-fauna](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/mole-sql.md).

## Estrutura

```
index.html            página da ementa (textos PT/EN em data-pt / data-en)
404.html              página de erro
css/estilo.css        visual: paleta do GDD, cena subterrânea e animações
js/i18n.js            título, descrição e textos gerados por script
js/site.js            idioma, pausa de animações, terminal, profundímetro, mapa/tabela
img/                  favicon, ícones e imagem de compartilhamento
manifest.webmanifest  instalação como app
testes/verificar.mjs  verificação usada no CI
```

## Rodar localmente

Não há build. Abra `index.html` no navegador ou sirva a pasta:

```sh
python3 -m http.server 8000
node testes/verificar.mjs
```

## Acessibilidade

Modo tabela equivalente ao mapa, navegação por teclado com foco visível, textos alternativos, botão para pausar animações e respeito a `prefers-reduced-motion`. Nenhuma informação depende só de cor.

## Publicação

GitHub Pages, branch `main`, pasta raiz, em `https://yucavalcante.com/mole-sql/`.

## Licenças

O Mole.sql é gratuito e open source, e quer continuar assim ([decisão 0009 da Code Fauna](https://github.com/YUCAVALCANTE/code-fauna/blob/main/decisoes/0009-licencas-da-colecao.md)):

- **Código** (página, scripts e testes): [AGPL-3.0](LICENSE). Quem copiar ou modificar, mesmo só hospedando num site, precisa manter o código aberto sob a mesma licença.
- **Conteúdo** (ementa, missões, textos, personagens e arte): [CC BY-NC-SA 4.0](LICENSE-CONTEUDO). Pode usar em aulas e projetos sem fins lucrativos, citando a fonte; não pode vender.
- **Nomes e logos**: não são abertos. Veja a [política de marca](https://github.com/YUCAVALCANTE/code-fauna/blob/main/MARCA.md).

As fontes Inter Tight e JetBrains Mono são carregadas do Google Fonts sob a SIL Open Font License.
