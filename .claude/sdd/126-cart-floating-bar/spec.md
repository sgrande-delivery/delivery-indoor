# Spec — Sacola como barra flutuante no celular, com a navegação em três abas

**Status:** entregue
**Criada em:** 2026-12-10
**Escopo:** front-end (`feat/indoor-v2`; nenhum contrato novo)
**Issue:** [#126](https://github.com/sgrande-delivery/delivery-indoor/issues/126)

## Contexto

No celular, a navegação inferior da redesign tem quatro abas: Cardápio, Busca, Sacola e Conta (`src/components/shell/shell-tabs.ts:24-29` na `origin/feat/indoor-v2` `081fc35`). A aba Sacola leva à `/cart` e desenha um contador sobre o ícone (`ShellNav.tsx:21-37`, `ShellNavCartIcon.tsx`). Essa escolha veio da decisão pendente 4 da [#20](../20-indoor-v2-foundation/spec.md). Naquele momento o desenho do `delivery-client` ainda tinha a aba Sacola.

O client mudou depois disso. Na [spec 456 de lá](https://github.com/sgrande-delivery/delivery-client/tree/feat/app-v2/.claude/sdd/456-cart-floating-bar-and-four-tab-nav), a sacola deixou de ser aba e virou uma **barra flutuante** sobre o conteúdo, logo acima da navegação. A barra mostra "Ver sacola", a quantidade e o total, e um toque nela abre a sacola (`src/components/cart/CartBar.tsx` e `src/components/shell/ShellCartBar.tsx` na `origin/feat/app-v2` `ceed49a9`). Hoje o app de mesa diverge do client nessa peça, e o cliente que pede pelo celular só vê o que já está na sacola por um número de 9px no ícone de uma aba.

Metade do trabalho já veio no sync do design system. O `cartBarMetrics` (`src/theme/component-tokens.ts:3366`), a variável `--app-cart-bar-block-size` e o `chromeBottomInset` que a soma (`src/theme/chrome-inset.ts:40-49`) estão aqui, iguais aos do client. O toast já sobe por cima da barra (`src/components/ui/Toast.tsx:93`). Ninguém monta a barra, e por isso a variável nunca é publicada.

## Objetivo

No celular, as telas do cardápio (home, busca e categoria) passam a mostrar a barra "Ver sacola" do client sempre que a sacola tem item. Um toque na barra leva à `/cart`. A navegação inferior fica com três abas: **Cardápio, Buscar e Conta**. A `/cart` do celular vira fluxo sem navegação, como no client: o cabeçalho volta ao cardápio, e o rodapé do envio ocupa a borda inferior. O tablet não muda.

## Requisitos funcionais

### A barra da sacola

- **RF-01** — A barra é **um controle só**, uma âncora para a `/cart`, e um toque em qualquer ponto dela abre a sacola. Geometria, cor, tipografia e sombra são as do `CartBar` do client, lidas do `cartBarMetrics`: 54px de altura, raio `controlRadii.lg`, fundo `primary.main` e texto `primary.contrastText` da marca resolvida em runtime.
- **RF-02** — À esquerda fica a caixa do ícone, com o `shopping_bag` preenchido e **sem contador nem badge**. No meio, em duas linhas, vêm "Ver sacola" e a quantidade (`1 item` / `N itens`, a soma das quantidades das linhas, o mesmo número da tela da sacola). À direita fica o total da sacola formatado, que não encolhe nem quebra.
- **RF-03** — A barra **aparece com o primeiro item**, subindo (`riseOffset`, `riseDurationMs` e `riseEasing` do token). Ela some quando a sacola esvazia. Com `prefers-reduced-motion: reduce`, aparece sem animar.
- **RF-04** — Quando a quantidade total **aumenta**, a linha de quantidade faz o pop (`popDurationMs`, `popEasing`) e o total atualiza. O pop vale para o primeiro item e para os seguintes. **Não** vale para a primeira leitura depois de um reload, nem com `prefers-reduced-motion: reduce`.
- **RF-05** — A barra aparece **só nas rotas do cardápio**: `/`, `/search` e `/menu/*`, as mesmas em que o tablet monta a sacola (`isCartDockRoute`, `src/components/cart/dock/cart-dock-routes.ts`). Ela não aparece na Conta (`/board`, `/board/payment`), na `/cart`, na tela "sem mesa" nem no tablet.
- **RF-06** — A barra **não aparece** com a sacola vazia ou com a sacola ainda não lida, o que inclui a primeira leitura que falhou. Também não aparece com a sacola que já virou pedido ou expirou (`isCartUsable`). Nunca existe barra com `0 itens`, e a barra não tem estado vazio.
- **RF-07** — Nome acessível: `Ver sacola, 2 itens, total R$ 28,80`. A mudança de quantidade é anunciada numa região `aria-live="polite"` com o texto que a barra do tablet já anuncia (`Sua sacola, 2 itens, total R$ 28,80`). A região fica montada em toda rota do cardápio, **inclusive sem barra**, porque uma região que nasce junto com o texto fica muda e calaria justamente o 0 → 1.
- **RF-08** — Foco por teclado visível, com o anel do token (`cartBarMetrics.focusRingWidth`, na `secondary` da marca).
- **RF-09** — O conteúdo não fica escondido atrás da barra. Com ela montada, o último item de cada tela do cardápio (o último produto da categoria, o último resultado da busca, a última trilha da home e a sentinela da paginação) continua alcançável por rolagem.
- **RF-10** — O toast aberto com a barra montada fica **acima** dela, com e sem `safe-area-inset-bottom`.

### A navegação do celular

- **RF-11** — A navegação inferior do celular passa a ter **três** abas em colunas iguais: **Cardápio**, **Buscar** e **Conta**, nesta ordem e com a geometria do `BottomNav` de hoje. A aba Sacola sai, e com ela o contador sobre o ícone. O rótulo "Busca" passa a ser "Buscar", o do client.
- **RF-12** — A `/cart` do celular fica **sem** a navegação inferior, como a `/board/payment` (`hidesPhoneNav`). Todos os estados da tela têm saída própria. Com itens, há a seta "Voltar ao cardápio" do cabeçalho. Vazia, há o "Ver o cardápio". Depois do envio, há "Ver conta da mesa" e "Voltar ao cardápio". O que encosta na borda inferior respeita a `safe-area-inset-bottom` (decisão pendente 1).
- **RF-13** — A barra superior do tablet continua com Cardápio e Conta, e a sacola do tablet (coluna em paisagem, barra e painel em retrato) continua como está.

## Regras de negócio

- **RN-01 — No cardápio do celular, a barra é a única porta para a sacola, e por isso ela não é enfeite.** Sem a aba Sacola, nenhuma tela do cardápio leva à `/cart` a não ser pela barra. Um defeito que esconda a barra com item na sacola **tranca o cliente fora do próprio pedido**: não falta um indicador, falta um pedido que não chega à cozinha. Daí as duas consequências. A barra some enquanto a sacola **não foi lida**, e não some porque uma releitura falhou (RN-02). E a aba só sai da navegação depois que a barra estiver montada (ordem das tasks no plan).

- **RN-02 — Sem resposta, sem afirmação; mas uma resposta velha ainda é resposta.** É a RN-456.3 do client, que nasceu da mesma regra que o `useCartItemCount` daqui já segue (`use-cart-item-count.ts:5`). Por estado:
  - **sacola nunca lida** (a sessão carregando, o id ainda não lido do `localStorage` ou a primeira leitura em voo ou em erro): **sem barra**;
  - **sem sacola** (`cart === null`, inclusive a que virou pedido): **sem barra**;
  - **lida, e a releitura falhou**: **a barra fica**, com o último dado. O `useCart` mantém o `query.data` no erro de releitura (`use-cart.ts`), e o portão olha se há `cart` em mãos, **não** `isError`. Quem mostra o erro é a tela da sacola.

- **RN-03 — O total da barra é o do servidor, só formatado.** A barra exibe o `cart.total` (centavos inteiros, contrato do carrinho v2) por `formatCents`, e a quantidade é a soma das quantidades das linhas. _Por quê:_ o CLAUDE.md proíbe calcular total em componente na v2, e o rodapé da sacola e a barra do tablet já leem o mesmo campo (`describe-cart-bar.ts`). Se lessem campos diferentes, a barra e a sacola poderiam divergir diante do cliente.

- **RN-04 — Não há estado de pedido mínimo.** O `CartBar` do client troca de anatomia abaixo do `order_minimum_value`, com uma trilha de progresso e "Faltam R$ X para o pedido mínimo". _Por quê:_ o pedido da mesa entra na conta, sem checkout e sem entrega. Nada na v2 da mesa bloqueia o envio por valor mínimo (`use-send-block.ts` olha a conexão e a cozinha). Trazer o estado mostraria uma trava que o envio não aplica. Quando a tradução do client for feita, esse estado sai, e com ele `Track`, `Fill`, `Caption` e `minimumPaddingBlock`.

- **RN-05 — Na Conta não há barra, porque a Conta já tem a própria barra fixa.** No celular, a conta da mesa ocupa a borda inferior com a barra de ações: pagar, chamar o garçom e "Pedir mais" (`BoardActionBar`). Uma segunda barra flutuante empilharia dois CTAs primários sobre a navegação, numa tela em que o principal é a conta. O "Pedir mais" leva ao cardápio, onde a barra está. O tablet já decide igual: a sacola dele só monta nas rotas do cardápio (`AppShell.tsx:131`).

- **RN-06 — A barra é do celular, e o tablet não ganha uma segunda.** A barra fica dentro do bloco do cromo inferior, que some no tablet por CSS. O tablet em pé já tem a `TabletCartBar`, com outra anatomia, e o deitado já tem a coluna. A região viva da barra do celular também fica no bloco escondido, e região em `display: none` não é anunciada. Assim, o tablet não anuncia a sacola duas vezes.

- **RN-07 — A cor da barra é a da marca, resolvida em runtime.** O fundo é `primary.main`, o texto `primary.contrastText` e a sombra a primária com a opacidade do token, todos por variável de CSS do tema. _Por quê:_ a cor vem do app de mesa (`GET /apps/{id}`) com fallback para o restaurante (`createBranding`). Hardcodar a laranja do desenho quebra toda loja que não é a de teste. A tinta que passa 4,5:1 sobre a primária varia com a marca, e é o `contrastText` que a resolve.

- **RN-08 — A altura da barra é publicada, e não é deduzida.** Quem monta a barra publica a altura medida em `--app-cart-bar-block-size` e **remove** a propriedade quando a barra desmonta. O `chromeBottomInset` soma essa altura com a da navegação, e é por ele que o toast sobe. _Por quê:_ uma barra que some deixando a variável publicada empurraria o toast para cima e deixaria a reserva de rolagem para sempre. A remoção é parte do contrato, e não limpeza opcional. A medida usa `getBoundingClientRect`, que não arredonda.

- **RN-09 — Nenhum alvo de toque abaixo de 44px.** A barra tem 54px de altura, e cada uma das três abas fica mais larga do que eram as quatro. A regra nasceu do tablet compartilhado da mesa e vale para todo formato do app.

- **RN-10 — O primitivo do design system não muda.** O `BottomNav` (`src/components/ui/BottomNav.tsx`) é cópia do client, idêntica até hoje. O `visual` e o `accessibleLabel` do item ficam, porque o client os usa para o avatar da sessão. Sai só quem os usava aqui (`ShellNavCartIcon`). O `CartBar` **não** entra em `src/components/ui/`: no client ele mora na pasta da sacola (RN-456.11 de lá), e aqui também.

## Referência de design

Não há protótipo próprio. A fonte de verdade é o **`CartBar` do `delivery-client`** (`src/components/cart/CartBar.tsx`, `src/components/shell/ShellCartBar.tsx`, `src/components/shell/use-cart-bar.ts`, na `origin/feat/app-v2` `ceed49a9`) e a [spec 456 de lá](https://github.com/sgrande-delivery/delivery-client/tree/feat/app-v2/.claude/sdd/456-cart-floating-bar-and-four-tab-nav). Desses arquivos vêm o layout, a hierarquia, a copy ("Ver sacola", "1 item" / "N itens") e os estados (entrando, com pop, oculta), **menos** o de pedido mínimo (RN-04). O print anexado ao pedido da feature mostra a barra sobre a navegação do client.

Token vem do `cartBarMetrics` que já está em `src/theme/component-tokens.ts:3366`, e cor vem da marca em runtime (RN-07). A implementação é componente do projeto, traduzido do client para os imports e tipos daqui.

## Fora do escopo

- **Tablet.** A `TabletCartBar`, o `CartSheet` e a `CartColumn` não mudam, e a barra superior continua com Cardápio e Conta.
- **A barra na Conta** (RN-05) e em qualquer rota fora do grupo `app/(menu)/`.
- **O estado de pedido mínimo** do client (RN-04).
- **Toast de "item adicionado".** A adição já não abre aviso de sucesso aqui (`CartAddActionProvider` só avisa erro), então a RF-17 do client não tem o que remover. O feedback da adição passa a ser a barra.
- **O primitivo `BottomNav`** e qualquer arquivo de `src/components/ui/` e `src/theme/` (RN-10).
- **A `master`.** A v1 continua com a navegação dela.

## Critérios de aceitação

- [x] No celular, com a sacola vazia, a home, a busca e a categoria mostram só a navegação, com três abas: Cardápio, Buscar e Conta.
- [x] Adicionar o primeiro item pelo detalhe do produto faz a barra subir com "Ver sacola", "1 item" e o total do servidor. Adicionar mais faz a quantidade pulsar e o total atualizar.
- [x] Um toque em qualquer ponto da barra abre a `/cart`, que não tem navegação inferior. Cada estado da sacola (com itens, vazia, enviada) tem um caminho de volta.
- [x] Esvaziar a sacola ou enviar o pedido faz a barra sumir. Depois disso a variável `--app-cart-bar-block-size` não está mais no `documentElement`.
- [x] Na Conta (`/board`), com item na sacola, não há barra.
- [x] O último produto da categoria e o último resultado da busca ficam visíveis acima da barra no fim da rolagem, e a paginação continua carregando.
- [x] Um toast aberto com a barra montada aparece acima dela.
- [x] Recarregar a página com itens na sacola mostra a barra parada, sem pop. Com `prefers-reduced-motion: reduce`, a barra não anima nem na entrada nem no pop.
- [ ] A barra tem as cores da marca de pelo menos duas lojas de teste diferentes, sem laranja fixa. _(Conferida numa loja só: o fundo segue o `--mui-palette-primary-main` dela, e não há hex no componente. Falta a segunda.)_
- [x] O tablet em pé e o deitado ficam iguais a antes: sem a barra do celular e sem anúncio duplicado da sacola.
- [ ] O leitor de tela anuncia a quantidade quando um item entra. _(Não atendido: o texto entra na região viva enquanto o modal do produto deixa o `body` com `aria-hidden`. Já acontecia no tablet e acontece no client. Follow-up na [#127](./tasks/127-phone-cart-bar.md).)_
- [x] `npx tsc --noEmit` e `npx eslint src app scripts` limpos. Não sobra referência a `ShellNavCartIcon`, `shellNavCartBadgeOffset` nem à chave `'cart'` de `ShellTabKey`.

## Decisões pendentes

| #   | Tema                                                   | Recomendação default                                                                                                                                                                                                                                                                                                                                  |
| --- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Safe area na `/cart` do celular sem navegação          | O que é interativo e encosta na borda inferior (o rodapé do envio e as ações da confirmação do envio) leva `max(<token>, env(safe-area-inset-bottom))` no `padding-block-end`, como o `CartSheet` do tablet (`CartSheet.tsx:136`). Até aqui a navegação consumia a safe area por eles. O vazio e o erro da sacola ficam centralizados e não encostam. |
| 2   | Onde fica a reserva de rolagem para a barra            | No `Scroller` do `AppShell` (`padding-block-end: cartBarBlockSize`), como no client (`AppShell.tsx:129` de lá). Fora das rotas da barra a variável não existe e a reserva vale 0, então o contrato "o `<main>` não tem padding" passa a ter essa única exceção, escrita no comentário do shell.                                                       |
| 3   | O `describeCartBar` do tablet serve à barra do celular | Sim. `src/components/cart/dock/describe-cart-bar.ts` já devolve `itemsLabel`, `totalLabel`, `accessibleLabel` ("Ver sacola, …") e `announcement`, a partir da contagem e do `cart.total`. Ele sobe de `dock/` para `src/components/cart/`, porque passa a servir aos dois formatos. Não nasce um segundo módulo de descrição.                         |
