# Plan — Sacola como barra flutuante no celular, com a navegação em três abas

**Spec:** [spec.md](./spec.md)
**Issue da feature:** [#126](https://github.com/sgrande-delivery/delivery-indoor/issues/126)
**Branch de trabalho:** uma por task (`task/<id>-<slug>`), cortada da `feat/indoor-v2`. Nada aqui vai para a `master` antes do corte da redesign.

## Abordagem técnica

As referências de linha são da `origin/feat/indoor-v2` `081fc35` e, no client, da `origin/feat/app-v2` `ceed49a9`.

### O que já existe e é reaproveitado

- **Tokens e variável de altura.** O `cartBarMetrics` (`src/theme/component-tokens.ts:3366`) é igual ao do client e traz geometria, tipografia, sombra, entrada (`rise*`), pop (`pop*`) e o embrulho (`wrapperPadding*`). Em `src/theme/chrome-inset.ts:40-49` (idêntico ao do client) ficam `CART_BAR_BLOCK_SIZE_VAR`, `cartBarBlockSize` e o `chromeBottomInset`, que já soma a barra. O `Toast` já posiciona o viewport por ele (`src/components/ui/Toast.tsx:93`), e é por isso que a RF-10 sai de graça quando a altura for publicada.
- **Descrição da barra.** `describeCartBar(itemCount, totalCents)` (`src/components/cart/dock/describe-cart-bar.ts`) devolve `itemCount`, `itemsLabel`, `totalLabel`, `accessibleLabel` ("Ver sacola, …") e `announcement` ("Sua sacola, …"). O total é o `cart.total` do servidor, por `formatCents` (RN-03). Os importadores são `TabletCartDock.tsx:9`, `TabletCartBar.tsx:9` e `CartSheet.tsx:25`.
- **Sacola.** `useCart()` (`src/components/cart/use-cart.ts`) devolve `cart` em três estados: `undefined` (não lida), `null` (sem sacola, ou a que virou pedido ou expirou, por `isCartUsable`) e `Cart`. Ele mantém `query.data` quando uma releitura falha. `useCartItemCount()` (`use-cart-item-count.ts`) soma as quantidades no mesmo critério. São esses dois estados que a RN-02 precisa, sem hook novo de leitura.
- **Rotas do cardápio.** `isCartDockRoute(pathname)` (`src/components/cart/dock/cart-dock-routes.ts`) cobre `/`, `/search` e `/menu/*`, o grupo `app/(menu)/`. O `AppShell` já deriva `showsCartDock = showChrome && isCartDockRoute(pathname)` (`src/components/shell/AppShell.tsx:131`).
- **Cromo do celular.** O `ChromeBlock` (`AppShell.tsx:98-106`, montado em `:203-205`) já é medido e publica `CHROME_BOTTOM_INSET_VAR` (`:151-174`). Ele some no tablet e na tela "sem mesa" por CSS, e some na `/board/payment` por `hidesPhoneNav` (`shell-tabs.ts:62`).
- **Abas.** `shellTabs` (`shell-tabs.ts:24-29`) serve aos dois formatos: o celular usa todas, e o tablet filtra por `TABLET_TAB_KEYS = ['menu', 'board']` (`:31`). O `ShellNav` (`ShellNav.tsx:21-44`) monta o item de cada aba, e só a `'cart'` ganha `visual` (`ShellNavCartIcon`) e `accessibleLabel`.

### O que vem do client, e o que muda na tradução

| Client (`feat/app-v2`)                  | Aqui                                    | O que muda                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/cart/CartBar.tsx`       | `src/components/cart/CartBar.tsx`       | Sai o estado de pedido mínimo (RN-04): `hasMinimum`, `TitleRow`, `Track`, `Fill`, `Caption` como linha do mínimo. A prop `view: CartBarView` vira `summary: CartBarSummary`, o tipo que já existe aqui. O resto (a âncora única, `IconBox`, `Label`, `Items` com o pop, `Total`, o foco na `secondary`, o corte de `prefers-reduced-motion`) vem como está.                                                                                 |
| `src/components/cart/cart-bar.ts`       | **não vem**                             | O `describeCartBar` daqui já cobre o que sobra sem o mínimo. Só o `STILL_PULSE_KEY` é trazido, para o módulo de descrição (decisão pendente 3 da spec).                                                                                                                                                                                                                                                                                     |
| `src/components/shell/use-cart-bar.ts`  | `src/components/shell/use-cart-bar.ts`  | Lê `useCart()` daqui, que não tem `needsLoginToReadCart` (não há login) nem `configs` de mínimo. A máquina do pulso (`lastKnownCount`, `pulseKey`, o ajuste de estado no render) vem como está, inclusive o comentário de por que `lastKnownCount` não zera. O primeiro item daqui passa pelo mesmo caminho de lá: o `cart` vai de `null` (0 conhecido) a `undefined`, quando o id entra no storage e a query troca de chave, e depois a 1. |
| `src/components/shell/ShellCartBar.tsx` | `src/components/shell/ShellCartBar.tsx` | A região viva anuncia `summary.announcement`, o texto do tablet (RF-07), em vez do `itemsLabel`. O `href` é o `CART_ROUTE` de `@/routes/app-routes`.                                                                                                                                                                                                                                                                                        |

### Task 01 — a barra flutuante no cromo do celular

- **`describe-cart-bar.ts` sobe de `cart/dock/` para `cart/`** e passa a exportar `STILL_PULSE_KEY = 0`. Os três importadores do tablet são atualizados no mesmo commit. A função não muda de assinatura.
- **`src/components/cart/CartBar.tsx` (novo).** A apresentação pura, conforme a tabela acima. Fica fora de `src/components/ui/` (RN-10). Cores por `theme.vars.palette.primary.*` e `secondary.main` (RN-07), sem hex.
- **`src/components/shell/use-cart-bar.ts` (novo).** Devolve `{ summary: CartBarSummary | null; pulseKey: number }`. `summary` é `null` quando `cart` não é `Cart` ou a soma das quantidades é 0 (RF-06, RN-02). O portão olha se há `cart` em mãos, nunca `isError`.
- **`src/components/shell/ShellCartBar.tsx` (novo).** O `Wrapper` com `position: absolute; inset-block-end: 100%; inset-inline: 0`, o padding do token e o `rise`. O publicador da altura (`ResizeObserver` + `getBoundingClientRect`) remove a propriedade no cleanup (RN-08). A `VisuallyHidden role="status" aria-live="polite"` fica **fora** do condicional da barra.
- **`AppShell.tsx`.**
  - O `ChromeBlock` ganha `position: 'relative'`, que é a âncora do `Wrapper`.
  - Dentro dele, antes do `ShellNav`: `{showsCartDock && <ShellCartBar />}`. É a mesma condição da sacola do tablet (RF-05, RN-05). Como o bloco já some no tablet e na "sem mesa", a barra some junto (RN-06).
  - O `Scroller` ganha `paddingBlockEnd: cartBarBlockSize` (decisão pendente 2). O comentário de contrato do topo (`AppShell.tsx:20-28`) passa a dizer que o `<main>` não tem padding **exceto** a reserva da barra, que vale 0 fora das rotas dela.
- **`cart-dock-routes.ts`.** O comentário passa a dizer que a função decide a sacola do tablet **e** a barra do celular. O nome fica: renomear tocaria os importadores do tablet sem mudar o comportamento.
- **Ao fim desta task, a aba Sacola ainda existe.** O celular fica com a barra e a aba, um estado redundante, mas que não quebra nada. Quem tira a aba é a 02 (RN-01).
- **Medir no navegador, antes de dar por pronto:** a altura publicada contra o `getBoundingClientRect` da barra, a variável ausente depois de esvaziar a sacola, o último produto de uma categoria longa visível acima da barra, a paginação disparando no fim, e um toast de erro de adição acima da barra. Tudo isso no celular com e sem safe area (o emulador do iPhone dá `env(safe-area-inset-bottom)`). O tablet em pé e o deitado são conferidos sem mudança.

### Task 02 — navegação de três abas e a sacola sem navegação

- **`shell-tabs.ts`.**
  - `ShellTabKey` perde `'cart'`, e `shellTabs` perde a linha da Sacola. A Busca passa a ter o rótulo `'Buscar'` (RF-11). O `TABLET_TAB_KEYS` não muda.
  - O ramo de `CART_ROUTE` em `resolveActiveTab` (`:50-52`) passa a devolver `'menu'` nos dois formatos. O tablet já fazia isso, e no celular o valor não é lido, porque a navegação não monta na `/cart`.
  - `hidesPhoneNav` passa a valer também para `CART_ROUTE`, e o comentário diz por quê: a sacola é fluxo, e o rodapé do envio ocupa a borda (RF-12).
- **`ShellNav.tsx`.** Sai o ramo da Sacola em `buildItem`, e com ele `useCartItemCount`, `formatItemCount` e o import do `ShellNavCartIcon`. Cada aba vira `{ icon, label, href }`.
- **`ShellNavCartIcon.tsx` é apagado**, e `shellNavCartBadgeOffset` sai de `shell-metrics.ts:38-42`, junto com os imports que só ele usava (`badgeMetrics`, `bottomNavMetrics`). O `BottomNav` não muda (RN-10).
- **Safe area na `/cart` do celular (decisão pendente 1).** Recebem `max(<token>px, env(safe-area-inset-bottom))` no `padding-block-end`:
  - o `Footer` do `CartScreen` (`CartScreen.tsx:35`, `cartFooterMetrics.paddingBlockEnd`);
  - as ações do `OrderSentPanel` (`OrderSentPanel.tsx:62`), que é só do celular.

  O `CartPanel` fica como está. Sem o rodapé, o vazio fica centralizado pelos `::before`/`::after` (`CartPanel.tsx:55-61`). O erro de leitura não fica: o "tentar novamente" do `ErrorPage` vai para o pé do painel, mas a 26 + 16 = 42px da borda, acima dos 34 do iPhone (medido na 02). Somar a safe area nele também empurraria a lista com itens, que tem o rodapé embaixo. Nenhum token muda: o `max()` é montado no `styled`, como no `CartSheet.tsx:136`.

- **Medir no navegador:** a navegação com as três abas e a aba ativa certa em `/`, `/search`, `/menu/<categoria>` e `/board`. A `/cart` sem navegação nos três estados (com itens, vazia, enviada), com o CTA e as ações acima do indicador de início do iPhone. E o `grep` do último critério de aceitação da spec vazio.

## Decisões arquiteturais

- **Duas tasks, e a barra antes da aba sair.** A 01 entrega a barra montada e verificável no navegador, com a aba ainda lá. A 02 tira a aba. Na ordem inversa, entre as duas, o cardápio do celular ficaria sem nenhuma porta para a sacola (RN-01). A peça pura não vira task sozinha porque, sem montagem, não há o que conferir na tela.
- **Tradução do client, com os nomes de lá.** `CartBar`, `ShellCartBar` e `useCartBar` mantêm nome, pasta e estrutura do client. O diff contra o client mostra só o que é da mesa: sem mínimo, sem login e o anúncio do tablet. É o mesmo critério do `MenuHero` e do `HomeHeader` da [#123](../123-menu-home-hero/plan.md).
- **A barra só monta nas rotas do cardápio, pela mesma função do tablet.** Ter uma lista de rotas por formato abriria espaço para a barra do celular e a sacola do tablet divergirem. Com uma função só, rota nova no grupo `app/(menu)/` ganha as duas de uma vez (RN-05).
- **A reserva de rolagem fica no `Scroller`, e não em cada tela.** Toda tela do cardápio no celular rola no `Scroller` do shell (`useMenuScreenScroller`, `src/components/menu/menu-scroller.ts:22-27`). A home em erro e em skeleton não passa pelo `MenuScreenLayout` (`MenuHomeScreen.tsx:55-60`), e por isso uma reserva no layout deixaria esses estados de fora. No `Scroller`, um lugar só cobre as três telas em todos os estados. As telas que preenchem o `<main>` com `block-size: 100%` (a Conta, a sacola) não montam a barra, então ali a variável não existe e a reserva vale 0.

## Tasks

| #   | Task                                                       | Issue                                                                  | Arquivo                                                            | Depende de | Status  |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------- | ------- |
| 01  | A barra flutuante da sacola no cromo do celular            | [#127](https://github.com/sgrande-delivery/delivery-indoor/issues/127) | [127-phone-cart-bar.md](./tasks/127-phone-cart-bar.md)             | —          | shipped |
| 02  | Navegação de três abas e a sacola sem navegação no celular | [#128](https://github.com/sgrande-delivery/delivery-indoor/issues/128) | [128-phone-nav-three-tabs.md](./tasks/128-phone-nav-three-tabs.md) | 01         | shipped |

Status: `a especificar` → `pendente` → `executada` → `shipped`.

## Ordem de execução

Uma onda por task, em sequência: **01 → 02**. A 02 depende da 01 por regra de negócio, e não só por código. A aba Sacola só pode sair quando a barra já for a porta da sacola no cardápio (RN-01). Por isso as duas não rodam em paralelo, mesmo em worktrees separadas.

## Aprendizados que valem para as próximas tasks

- **Variável de CSS que depende da rota se publica em efeito de layout.** A navegação do App Router é transição, e o cleanup de um `useEffect` roda depois do paint. Com a barra publicada por `useEffect`, a `/board` pintava um quadro com a reserva de 64px da rota anterior. Isso vale para qualquer publicação no `documentElement` que precise sumir junto com a rota.
- **O modal do produto cala as regiões vivas da página.** Enquanto o detalhe está aberto e durante a transição de saída, o MUI deixa o resto do `body` com `aria-hidden="true"`. Texto que entra numa região `aria-live` nesse intervalo não é anunciado. A árvore de acessibilidade do DevTools dá falso positivo, porque mostra o texto depois. Meça com `region.closest('[aria-hidden="true"]')` no instante da mutação.
- **Há duas `nav[aria-label="Navegação principal"]` no DOM:** a da barra do tablet, em `display: none` no celular, e a do celular. Teste que mede a navegação precisa pegar a visível.
- **No `next dev`, o selo "Issues" do Next fica em cima da aba da esquerda da navegação do celular** e intercepta o clique. No Playwright, esconda o `nextjs-portal` por CSS num `addInitScript`.
- **A API local não cria sacola hoje (500 no `POST /cart`).** O banco compartilhado tem a migration `alter_table_carts_add_order_id` pendente, e o checkout da `delivery-api` está na branch de outra sessão. A 127 foi validada com as rotas `/cart` simuladas no Playwright, com uma sacola v2 em memória e o preço do catálogo real (`/tmp/qa-127/fake-cart.js`), e com o resto contra a API real. Não aplique migration no banco compartilhado sem combinar.
- **Tirar um hook de um componente que monta em toda rota pode mudar quanto tempo um dado vive no cache.** O `ShellNav` lia a contagem da sacola e era o único observador dela na Conta. Sem ele, a sacola saía do cache depois do `gcTime` padrão de 5 minutos. A query da sacola agora tem `gcTime: Infinity`. Para testar expiração de cache sem esperar, use `page.clock.install()` antes do `goto` e `page.clock.fastForward('06:00')` no Playwright.
- **Elemento em `display: none` mede 0, e uma variável publicada com 0 anula o fallback `env()` de quem a lê.** O `chromeBottomInset` só cai na safe area quando a variável não existe. Por isso o `AppShell` publica a altura do cromo como `max(<medida>px, env(safe-area-inset-bottom))`.
