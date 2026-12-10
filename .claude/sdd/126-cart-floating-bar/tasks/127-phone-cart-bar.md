# 127 — Barra flutuante da sacola no cromo do celular

**Issue:** [#127](https://github.com/sgrande-delivery/delivery-indoor/issues/127)
**Feature:** [Sacola como barra flutuante no celular, com a navegação em três abas](../spec.md) — issue #126
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** shipped

## Objetivo

No celular, as telas do cardápio (`/`, `/search` e `/menu/*`) passam a mostrar a barra flutuante "Ver sacola" do `delivery-client` sempre que a sacola tem item. A barra fica sobre o conteúdo, logo acima da navegação, e um toque nela leva à `/cart`. Ela entra com o primeiro item, pulsa a quantidade quando um item entra e some ao esvaziar. A aba Sacola **continua** na navegação, e quem a tira é a [#128](./128-phone-nav-three-tabs.md).

## Contexto

As referências são da `origin/feat/indoor-v2` `081fc35` e, no client, da `origin/feat/app-v2` `ceed49a9`.

- **Cobre** as RF-01 a RF-10 e as RN-01 a RN-08 e RN-10 da [spec](../spec.md), além das decisões pendentes 2 (reserva no `Scroller`) e 3 (o `describeCartBar` daqui serve à barra).
- **O que já existe:**
  - `cartBarMetrics` em `src/theme/component-tokens.ts:3366`, igual ao do client;
  - `CART_BAR_BLOCK_SIZE_VAR`, `cartBarBlockSize` e `chromeBottomInset` em `src/theme/chrome-inset.ts:40-49`, idênticos aos do client. O `Toast` já posiciona o viewport pelo `chromeBottomInset` (`src/components/ui/Toast.tsx:93`). Ninguém publica a variável hoje, e por isso ela vale `0px`;
  - `describeCartBar(itemCount, totalCents)` em `src/components/cart/dock/describe-cart-bar.ts`, com `itemsLabel`, `totalLabel`, `accessibleLabel` ("Ver sacola, …") e `announcement` ("Sua sacola, …"), importado por `TabletCartDock.tsx:9`, `TabletCartBar.tsx:9` e `CartSheet.tsx:25`;
  - `useCart()` (`src/components/cart/use-cart.ts`) com `cart: Cart | null | undefined`, que mantém `query.data` quando a releitura falha;
  - `isCartDockRoute` (`src/components/cart/dock/cart-dock-routes.ts`) e o `showsCartDock` do `AppShell` (`src/components/shell/AppShell.tsx:131`).
- **Fonte no client** (`git -C ~/workspace/sgrande-delivery/delivery-client show origin/feat/app-v2:<caminho>`): `src/components/cart/CartBar.tsx`, `src/components/shell/ShellCartBar.tsx`, `src/components/shell/use-cart-bar.ts` e, para a reserva, o `Scroller` em `src/components/shell/AppShell.tsx:126-129`. **Traduzir, não colar.** Lá existe login (`needsLoginToReadCart`), pedido mínimo (`configs`, `isBelowMinimumValue`) e `@/routes/cart-routes`, e nada disso existe aqui.
- **Referência de design:** o `CartBar` do client é a fonte de layout, hierarquia, copy e estados (spec, "Referência de design"). O token é o `cartBarMetrics` e a cor é a da marca em runtime (RN-07). Carregar a skill `modelo-de-design` antes de codar.
- **Ao fim desta task, a aba Sacola ainda existe.** O celular fica com a barra **e** a aba, de propósito. É redundante, mas nada quebra. Não mexer em `shell-tabs.ts`, `ShellNav.tsx` nem `ShellNavCartIcon.tsx`.
- **Armadilhas:**
  - a região `aria-live` precisa estar no DOM **antes** do texto chegar. Ela fica fora do condicional da barra, senão o 0 → 1 sai mudo (RF-07);
  - a variável publicada **sai** no cleanup do efeito (RN-08). Uma barra que some e deixa a variável valendo empurra o toast e mantém a reserva de rolagem;
  - nenhum componente do app tem `z-index` hoje (`grep -rn zIndex src/components` fora de `ui/` volta vazio). A barra fica por cima do conteúdo pela ordem do DOM, porque o `ChromeBlock` vem depois do `Scroller`. Não acrescentar `z-index` sem um caso medido.

## Mudanças

### 1. `describe-cart-bar.ts` sobe para `src/components/cart/` e ganha `STILL_PULSE_KEY`

`src/components/cart/dock/describe-cart-bar.ts` → `src/components/cart/describe-cart-bar.ts` (movido, `git mv`):

```ts
/** `pulseKey` neste valor significa "não anime": a barra aparece parada. */
export const STILL_PULSE_KEY = 0;
```

A assinatura de `describeCartBar` e o tipo `CartBarSummary` não mudam. Os três importadores do tablet passam a importar de `'../describe-cart-bar'`:

```diff
-import { describeCartBar } from './describe-cart-bar';
+import { describeCartBar } from '../describe-cart-bar';
```

(`TabletCartDock.tsx:9`; o mesmo vale para o `CartBarSummary` em `TabletCartBar.tsx:9` e `CartSheet.tsx:25`.)

### 2. `CartBar` — a apresentação pura

`src/components/cart/CartBar.tsx` (novo). É a tradução do `CartBar` do client **sem o estado de pedido mínimo** (RN-04):

```ts
export interface CartBarProps {
  summary: CartBarSummary;
  href: string;
  /** Muda a cada aumento de quantidade; remonta a linha de quantidade para repetir o pop. */
  pulseKey?: number;
  linkComponent?: React.ElementType;
}
```

- `Root` é o `ButtonBase` com `href` e `LinkComponent`, uma âncora só (RF-01), com `aria-label={summary.accessibleLabel}`. Geometria pelo `cartBarMetrics`: `blockSize`, `radius`, `paddingInlineStart`, `paddingInlineEnd` e `gap`. Fundo `theme.vars.palette.primary.main`, texto `primary.contrastText` e sombra `` `${cartBarMetrics.shadow} rgba(${theme.vars.palette.primary.mainChannel} / ${cartBarMetrics.shadowOpacity})` ``. Foco: `outline` de `cartBarMetrics.focusRingWidth` na `secondary.main`, com `focusRing.offset` (RF-08).
- `IconBox` com `aria-hidden`: `iconBoxSize`, `iconBoxRadius` e o fundo `` rgba(${primary.contrastTextChannel} / ${iconBoxWashOpacity}) ``, com `<Icon name="shopping_bag" fill size={cartBarMetrics.iconSize} />`. **Sem badge** (RF-02).
- `Body`, em coluna com `gap: rowGap`: o `Label` "Ver sacola" (display, `labelFontSize`/`labelFontWeight`) e os `Items`, com `key={pulseKey}` e `isPulsing={pulseKey > STILL_PULSE_KEY}`, mostrando `summary.itemsLabel`.
- `Total` com `summary.totalLabel` (display, `totalFontSize`/`totalFontWeight`, `flexShrink: 0`, `whiteSpace: 'nowrap'`).
- O `keyframes` `pop` e o corte de `@media (prefers-reduced-motion: reduce)` vêm como estão (RF-04).
- **Não vêm:** `hasMinimum`, `TitleRow`, `Track`, `Fill`, o `Caption` como linha do mínimo e o uso de `minimumPaddingBlock`/`minimumRowGap`. A `Items` deixa de estender o `Caption` e passa a ter o próprio estilo (`itemsFontSize`/`itemsFontWeight`).
- Fica em `src/components/cart/`, **não** em `src/components/ui/` (RN-10). Nenhum hex no arquivo.

### 3. `useCartBar` — o estado da barra e a máquina do pulso

`src/components/shell/use-cart-bar.ts` (novo):

```ts
export interface CartBarState {
  summary: CartBarSummary | null;
  pulseKey: number;
}

export function useCartBar(): CartBarState
```

- Lê `const { cart } = useCart()`. A contagem só é conhecida quando `cart` não é `undefined`. Com `cart === null` ela é `0`, e com `Cart` é a soma de `item.quantity`.
- `summary` é `null` quando `cart` não é `Cart` ou a contagem é `0` (RF-06, RN-02). Fora isso, é `describeCartBar(count, cart.total)`. O portão olha se há `cart` em mãos, **nunca** `isError` (RN-02).
- A máquina do pulso vem do client como está: `lastKnownCount` e `pulseKey` em `useState`, com os dois ajustes **durante o render**. A chave volta a `STILL_PULSE_KEY` quando a contagem fica desconhecida, e sobe quando a contagem conhecida passa a um valor maior que o último conhecido. Trazer também o comentário de por que `lastKnownCount` **não** zera. Aqui o caminho do primeiro item é o mesmo de lá: `cart` vai de `null` (0, conhecido) a `undefined` (o id entra no `localStorage` e a query troca de chave) e depois a `1`, o que dá o pop do primeiro item (RF-04).
- Recarregar com itens dá `undefined` → `N` com `lastKnownCount === undefined`, e por isso a barra aparece parada (RF-04).

### 4. `ShellCartBar` — a barra ligada ao estado, com a altura publicada

`src/components/shell/ShellCartBar.tsx` (novo), tradução do `ShellCartBar` do client:

- `Wrapper` com `position: 'absolute'`, `insetBlockEnd: '100%'`, `insetInline: 0`, `paddingInline: cartBarMetrics.wrapperPaddingInline`, `paddingBlockEnd: cartBarMetrics.wrapperPaddingBlockEnd` e a animação `rise` (`riseOffset`, `riseDurationMs`, `riseEasing`), com o corte de `prefers-reduced-motion` (RF-03).
- Um efeito dependente de `isMounted = summary !== null` mede o `Wrapper` com `ResizeObserver` + `getBoundingClientRect().height` e publica `CART_BAR_BLOCK_SIZE_VAR` no `document.documentElement`. No cleanup, ele desconecta o observer **e** chama `removeProperty` (RN-08).
- Render:

```tsx
<>
  {summary !== null && (
    <Wrapper ref={wrapperRef}>
      <CartBar summary={summary} href={CART_ROUTE} linkComponent={Link} pulseKey={pulseKey} />
    </Wrapper>
  )}
  <VisuallyHidden role="status" aria-live="polite">
    {summary?.announcement ?? ''}
  </VisuallyHidden>
</>
```

O `CART_ROUTE` vem de `@/routes/app-routes`. O anúncio é o `announcement` do tablet, e não o `itemsLabel` do client (RF-07).

### 5. `AppShell` monta a barra e reserva a rolagem

`src/components/shell/AppShell.tsx` (alterado):

- O `ChromeBlock` (`:98-106`) ganha `position: 'relative'`, a âncora do `Wrapper`.
- Dentro do `ChromeBlock` (`:203-205`), **antes** do `ShellNav`:

```diff
 <ChromeBlock ref={setChromeBlock} isHidden={!showChrome || hidesPhoneNav(pathname)}>
+  {showsCartDock && <ShellCartBar />}
   {showChrome && !hidesPhoneNav(pathname) && <ShellNav activeTab={resolveActiveTab(pathname, 'phone')} />}
 </ChromeBlock>
```

  O `showsCartDock` (`:131`) é a condição da sacola do tablet: há mesa (ou ela está carregando) e a rota é do cardápio (RF-05, RN-05). O bloco some no tablet por CSS e leva a barra e a região viva junto (RN-06).
- O `Scroller` (`:82-92`) ganha `paddingBlockEnd: cartBarBlockSize` (RF-09, decisão pendente 2). Fora das rotas da barra, a variável não existe e a reserva vale 0.
- O comentário de contrato (`:24-28`) troca "**não tem padding**" por: não tem padding, **exceto** a reserva da barra da sacola, que só vale nas rotas do cardápio do celular.

### 6. O comentário de `isCartDockRoute`

`src/components/cart/dock/cart-dock-routes.ts` (alterado): o comentário passa a dizer que a função decide a sacola do tablet **e** a barra do celular, e que uma rota nova no grupo `app/(menu)/` que não entrar ali perde as duas. O nome da função fica.

## Testes

Este repo não tem suíte automatizada. A verificação é manual e reprodutível: a API local na `127.0.0.1:8095` (restaurante 1, `uses_v2_orders = 1`, com mesa aberta), o `next dev` com `NEXT_PUBLIC_API`, `NEXT_PUBLIC_RESTAURANT_ID` e `NEXT_PUBLIC_RESTAURANT_UUID` por env, e o Playwright com o Chromium do sistema (`/usr/bin/chromium-browser`).

- `npx next typegen` numa árvore limpa, depois `npx tsc --noEmit` sem erros.
- `npx eslint src app scripts` sem erros novos contra a baseline da `feat/indoor-v2`.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` concluindo.
- **Roteiro no navegador (celular 390 × 844, com uma movimentação aberta em `/?session=<uuid>`):**
  1. Com a sacola vazia, a home não tem barra. No DevTools, `getComputedStyle(document.documentElement).getPropertyValue('--app-cart-bar-block-size')` dá vazio.
  2. Abra um produto e adicione. A barra sobe com "Ver sacola", "1 item" e o total, e a quantidade faz o pop. A variável vale a altura medida da barra (54 + 10 de embrulho = 64).
  3. Adicione outro produto. A linha vira "2 itens", faz o pop, e o total muda para o mesmo valor do rodapé da `/cart`.
  4. Recarregue. A barra aparece parada, sem pop.
  5. Vá a `/search` e a `/menu/<categoria>` (de uma categoria longa). A barra está lá, e o último produto e a sentinela da paginação ficam acima dela no fim da rolagem. Meça com `getBoundingClientRect`: a base do último card fica acima do topo da barra.
  6. Toque na barra. Abre a `/cart`, sem barra.
  7. Vá à Conta (`/board`). Não há barra, e a barra de ações da conta fica como antes.
  8. Na `/cart`, esvazie a sacola e volte ao cardápio. Não há barra, e a variável sumiu do `documentElement`.
  9. Force um toast com a barra montada (por exemplo, o de erro de adição com a rede derrubada no DevTools). O toast fica acima da barra.
  10. Emule o iPhone (com `safe-area-inset-bottom`) e repita os passos 2 e 5.
  11. Com `prefers-reduced-motion: reduce` (DevTools → Rendering), a barra aparece e atualiza sem animar.
  12. Com o leitor de tela ou a árvore de acessibilidade do DevTools, a região `status` recebe "Sua sacola, 1 item, total …" quando o primeiro item entra.
  13. Abra em duas marcas de teste diferentes. A barra usa a primária de cada uma, sem laranja fixa.
  14. No tablet em pé (820 × 1180) e no deitado (1180 × 820), nada muda: sem a barra do celular, a `TabletCartBar` e a coluna como antes, e um anúncio só.
- **Medir o respiro** no navegador, e não só pelo token: a distância da barra à navegação (`wrapperPaddingBlockEnd`, 10) e às bordas laterais (`wrapperPaddingInline`, 10).
- **Evidência:** vídeo MP4 do fluxo do celular (passos 1 a 8) e print do tablet.

## Critérios de aceitação

- [x] Nas rotas `/`, `/search` e `/menu/*` do celular, com item na sacola, a barra aparece sobre o conteúdo, logo acima da navegação, com o ícone sem badge, "Ver sacola", `N item(ns)` e o total do servidor formatado.
- [x] A barra é uma âncora única para a `/cart`, com o nome acessível `Ver sacola, N itens, total R$ X`, e o foco por teclado mostra o anel na `secondary`.
- [x] O primeiro item faz a barra subir, e cada aumento de quantidade faz o pop. O reload com itens não faz o pop (o `rise` da entrada roda, como no client, e a RF-04 só tira o pop). Com `prefers-reduced-motion: reduce`, nada anima.
- [x] Sacola vazia, ainda não lida, enviada ou expirada: sem barra. Uma releitura que falha com a sacola já lida não esconde a barra.
- [x] Na `/board`, na `/board/payment`, na `/cart`, na tela "sem mesa" e no tablet, não há barra do celular.
- [x] Com a barra montada, `--app-cart-bar-block-size` vale a altura medida dela. Sem barra, a propriedade não existe no `documentElement`. No tablet com itens ela vale `0px`, porque a barra monta dentro do bloco em `display: none`, e não tem efeito.
- [x] O último produto da categoria e o último resultado da busca ficam alcançáveis acima da barra, e a paginação continua.
- [x] O toast aberto com a barra montada aparece acima dela, com e sem safe area.
- [ ] A região `aria-live` anuncia "Sua sacola, 1 item, total …" no primeiro item. **Não cumprido, medido**: o texto entra na região enquanto ela está sob o `aria-hidden` do modal do produto (ver "Follow-ups"). A barra do tablet tem o mesmo problema desde antes.
- [x] A aba Sacola continua na navegação, sem mudança.
- [x] `src/components/ui/` e `src/theme/` sem diff.
- [x] `npx tsc --noEmit` sem erros, e `npx eslint src app scripts` sem erros novos.
- [x] `npx next build` concluindo com as vars de restaurante injetadas.

## Fora de escopo

- Tirar a aba Sacola, renomear "Busca" para "Buscar", apagar o `ShellNavCartIcon` e tirar a navegação da `/cart`: é a [#128](./128-phone-nav-three-tabs.md).
- O estado de pedido mínimo do client (RN-04).
- A `TabletCartBar`, o `CartSheet` e a `CartColumn`, exceto o import movido na mudança 1.
- Renomear `isCartDockRoute`.
- Qualquer mudança em `src/components/ui/` (`BottomNav`, `Toast`) ou em `src/theme/` (RN-10).
- Toast de "item adicionado" (spec, "Fora do escopo").

## Branch

`task/127-phone-cart-bar`, cortada de `origin/feat/indoor-v2` (`081fc35`) em 2026-12-10.

## Implementação

**Concluída em:** 2026-12-10, com validação no navegador e `next build`.

### Camadas tocadas

- Criados: `src/components/cart/CartBar.tsx`, `src/components/shell/use-cart-bar.ts`, `src/components/shell/ShellCartBar.tsx`.
- Movido com `git mv`: `src/components/cart/dock/describe-cart-bar.ts` para `src/components/cart/describe-cart-bar.ts`, com `STILL_PULSE_KEY = 0`. Imports atualizados em `TabletCartDock.tsx`, `TabletCartBar.tsx` e `CartSheet.tsx`.
- Alterados: `src/components/shell/AppShell.tsx` (`ChromeBlock` relativo, `ShellCartBar` antes do `ShellNav`, `paddingBlockEnd: cartBarBlockSize` no `Scroller`, comentário de contrato) e `src/components/cart/dock/cart-dock-routes.ts` (comentário).
- Sem diff em `src/components/ui/`, `src/theme/`, `shell-tabs.ts`, `ShellNav.tsx` e `ShellNavCartIcon.tsx`.

### Contratos consumidos

- Nenhum endpoint novo. Lê `useCart()` (`Cart | null | undefined`), `useCartItemCount()` e `cart.total` (centavos, formatado por `describeCartBar`).

### Decisões tomadas na execução

- `Items` ganhou estilo próprio (`itemsFontSize`/`itemsFontWeight`), sem o `Caption`.
- `RootTypeMap.props` virou `object`, já que `hasMinimum` saiu, no padrão de `CartHeader.tsx`.
- Os comentários do client foram enxugados: sem referência a RN, issue ou número de task.
- **A contagem vem do `useCartItemCount()`**, e não de um `reduce` próprio. É a mesma fonte do `TabletCartDock`, então as duas barras não divergem.
- **O publicador da altura é `useLayoutEffect`, e não o `useEffect` do client.** Medido quadro a quadro: com `useEffect`, a navegação do cardápio para a `/board` pintava um quadro (~23 ms) com a reserva de 64 px ainda aplicada, porque a navegação do Next é transição e o cleanup passivo roda depois do paint. Com efeito de layout, a reserva sai no mesmo commit (0 quadros). O App Router usa o React 19 do Next, e o SSR não dá aviso.

### Correções aplicadas em review

- `ShellCartBar.tsx`: o `wrapper!` do `publish` virou `const block = wrapper`, o padrão do client e do publicador do próprio `AppShell`. Era a única non-null assertion do repo.
- `ShellCartBar.tsx`: o comentário da região viva passou de "por toda a vida do cromo" para "em toda rota do cardápio".
- `use-cart-bar.ts`: "a barra é a única porta para a sacola" ganhou o "no cardápio do celular".
- `AppShell.tsx`: a linha de contrato de 209 colunas foi quebrada no recuo do bloco.
- `CartSheet.tsx`, `TabletCartBar.tsx`, `TabletCartDock.tsx`: o import de `../describe-cart-bar` foi para o grupo `../`, em ordem alfabética.

### Verificação

- `npx tsc --noEmit`: exit 0. `npx eslint src app scripts`: exit 0. `prettier --check` nos arquivos tocados: limpo.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-… npx next build`: concluído, 12 rotas.
- **Navegador (Playwright + Chromium do sistema, `next dev` contra a API local na 8095, mesa 005 `26665a93-…`).** As rotas `/cart` foram **simuladas no Playwright**, com uma sacola v2 em memória e preço e nome do catálogo real. O `POST /cart` da API local dá 500: o código da branch em que o checkout da `delivery-api` está (`feat/2092-…`, de outra sessão) espera `carts.order_id`, e a migration `2026_12_08_100000_alter_table_carts_add_order_id` está pendente no banco compartilhado, junto com outras. Restaurante, mesa, cardápio, busca e conta vieram da API real.
- Passaram, medidos:
  - sem barra com a sacola vazia, e a variável ausente;
  - a barra com 54 px, a 10 px da navegação e a 10 px das bordas, e a variável igual à altura do embrulho (64 px);
  - "Ver sacola", "1 item", total e nenhum badge, com o pop no primeiro e no segundo item e sem pop no reload;
  - na categoria longa, o último card (584) fica acima do topo da barra (707), com a reserva de 64 px e a rolagem no fim;
  - a barra na busca; sem barra e reserva 0 na conta e na `/cart`; o toque leva à `/cart`, e o total da barra é igual ao da sacola;
  - o toast de erro de adição fica acima da barra (697 contra 707);
  - a cor da barra segue a `--mui-palette-primary-main` (trocada em runtime para `rgb(20, 120, 200)`, a barra acompanha);
  - o anel de foco por teclado: `3px solid` na `secondary` (`#E0A82E`), com offset de 2 px;
  - com `prefers-reduced-motion: reduce`, sem `rise` nem pop;
  - com safe area de 34 px (`Emulation.setSafeAreaInsetsOverride`), a navegação cresce para 97 px e a barra segue 10 px acima dela;
  - depois de esvaziar, sem barra e sem a variável;
  - no tablet em pé, sem a barra do celular, a `TabletCartBar` como antes e um anúncio só; no tablet deitado, sem a barra do celular e a reserva 0.
- **Não passou:** o anúncio na região viva (critério 9), ver "Follow-ups".
- **Não verificado:** leitor de tela real (VoiceOver ou TalkBack) e duas lojas de verdade com marcas diferentes. A cor foi provada pela variável do tema, e não por um segundo restaurante.
- **Evidência:** `127-barra-sacola-celular.mp4` (42 s, fluxo do celular: vazia → primeiro item → segundo → categoria → busca → conta → sacola → limpar), mais os prints do tablet em pé e deitado, da safe area e do foco, em `/tmp/qa-127/`.

## Follow-ups identificados em review

- **A região viva da sacola não anuncia a adição (celular e tablet em pé). Medido.** A única porta de adição no cardápio é o detalhe do produto, um `Modal` do MUI 9.5. Ele põe `aria-hidden="true"` no resto do `body` e, com o `closeAfterTransition` do `Overlay`, só tira a marca depois da transição de saída. O `add` espera a releitura da sacola antes do `onClose()`. No navegador, no instante em que "Sua sacola, 1 item, …" entra na região, `region.closest('[aria-hidden="true"]')` não é `null`, nas duas regiões (celular e tablet). O leitor de tela não anuncia nó escondido. É preexistente no tablet e igual no client. A decisão (adiar o texto até o modal fechar, ou anunciar de outro lugar) é de spec e vale para os dois formatos.
- Resolvido nesta execução: a contagem duplicada (agora pelo `useCartItemCount`), o quadro do rodapé ao sair do cardápio (agora `useLayoutEffect`) e a redação do critério 3 (alinhada à RF-04).
