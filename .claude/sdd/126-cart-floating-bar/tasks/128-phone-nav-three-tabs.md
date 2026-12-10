# 128 — Navegação de três abas e sacola sem navegação no celular

**Issue:** [#128](https://github.com/sgrande-delivery/delivery-indoor/issues/128)
**Feature:** [Sacola como barra flutuante no celular, com a navegação em três abas](../spec.md) — issue #126
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 127
**Status:** pendente

## Objetivo

A navegação inferior do celular passa a ter três abas: **Cardápio, Buscar e Conta**. A aba Sacola sai, e com ela o contador sobre o ícone. No cardápio, a porta da sacola passa a ser a barra flutuante da [#127](./127-phone-cart-bar.md). A `/cart` do celular vira fluxo sem navegação, como no client e como a `/board/payment`. O CTA de envio e as ações da confirmação ficam acima do indicador de início do iPhone.

## Contexto

As referências são da `origin/feat/indoor-v2` `081fc35`. Esta task parte da branch da #127, e as linhas do `AppShell` podem ter andado alguns números lá.

- **Cobre** as RF-11 a RF-13 e as RN-01, RN-09 e RN-10 da [spec](../spec.md), além da decisão pendente 1 (safe area).
- **Depende da #127 por regra de negócio** (RN-01): sem a barra montada, tirar a aba deixaria o cardápio do celular sem nenhum caminho para a sacola. Conferir no navegador que a barra da #127 está lá antes de começar.
- **Estado atual:**
  - `ShellTabKey = 'menu' | 'search' | 'cart' | 'board'` (`src/components/shell/shell-tabs.ts:11`), com `shellTabs` em `:24-29`. A Busca tem o rótulo `'Busca'` (`:26`) e a Sacola está em `:27`;
  - o `resolveActiveTab` devolve `'cart'` na `/cart` do celular (`:50-52`), e o `hidesPhoneNav` só cobre a `/board/payment` (`:61-64`);
  - o `ShellNav` (`src/components/shell/ShellNav.tsx:16-44`) lê `useCartItemCount` e, só para a aba `'cart'`, monta o `visual` com `ShellNavCartIcon` e o `accessibleLabel` com a contagem;
  - `ShellNavCartIcon.tsx` existe só para isso, e o `shellNavCartBadgeOffset` (`src/components/shell/shell-metrics.ts:38-42`) também;
  - o tablet filtra as abas por `TABLET_TAB_KEYS = ['menu', 'board']` (`shell-tabs.ts:31`), então nem a Sacola nem a Busca aparecem lá;
  - todos os estados da `/cart` do celular já têm saída: a seta "Voltar ao cardápio" (`CartHeader.tsx`), o "Ver o cardápio" no vazio (`CartEmpty.tsx:25`) e o "Ver conta da mesa" e "Voltar ao cardápio" na confirmação (`OrderSentPanel.tsx:84-88`).
- **O primitivo `BottomNav` não muda** (RN-10). O `visual` e o `accessibleLabel` de `BottomNavItem` ficam, porque o client os usa. Sai só quem os usava aqui.
- **Safe area (decisão pendente 1 da spec):** sem a navegação, o rodapé do envio (`CartScreen.tsx:35`) e as ações da confirmação (`OrderSentPanel.tsx:62`) passam a encostar na borda. O `CartPanel` não muda: sem rodapé, ele mostra o vazio ou o erro centralizados (`CartPanel.tsx:55-61`), e nada interativo encosta.

## Mudanças

### 1. Três abas, e a sacola como fluxo sem navegação

`src/components/shell/shell-tabs.ts` (alterado):

```diff
-export type ShellTabKey = 'menu' | 'search' | 'cart' | 'board';
+export type ShellTabKey = 'menu' | 'search' | 'board';
```

```diff
   { key: 'menu', label: 'Cardápio', icon: 'restaurant_menu', href: HOME_ROUTE, isAvailable: true },
-  { key: 'search', label: 'Busca', icon: 'search', href: SEARCH_ROUTE, isAvailable: true },
-  { key: 'cart', label: 'Sacola', icon: 'shopping_bag', href: CART_ROUTE, isAvailable: true },
+  { key: 'search', label: 'Buscar', icon: 'search', href: SEARCH_ROUTE, isAvailable: true },
   { key: 'board', label: 'Conta', icon: 'receipt_long', href: BOARD_ROUTE, isAvailable: true },
```

- O ramo de `CART_ROUTE` em `resolveActiveTab` passa a devolver `'menu'` nos dois formatos. No tablet já era assim, e no celular o valor não é lido, porque a navegação não monta na `/cart`.
- `hidesPhoneNav` passa a valer também para `CART_ROUTE`. O comentário diz as duas razões: a página de pagamento é o fluxo inteiro, e a sacola é fluxo, com saída própria em todo estado. Nas duas, o rodapé da página ocupa a borda.

### 2. `ShellNav` sem o caso da Sacola

`src/components/shell/ShellNav.tsx` (alterado): saem `useCartItemCount`, `formatItemCount`, o ramo `'cart'` de `buildItem` e o import do `ShellNavCartIcon`. Cada aba vira `{ icon, label, href: tab.isAvailable ? tab.href : undefined }`. Como os itens não dependem mais de estado, eles podem ser calculados uma vez no módulo, ao lado do `phoneTabs`.

### 3. O contador da aba sai do código

- `src/components/shell/ShellNavCartIcon.tsx` é **apagado** (`git rm`).
- `src/components/shell/shell-metrics.ts` (alterado): sai o `shellNavCartBadgeOffset` (`:38-42`), com o comentário dele e o import de `badgeMetrics` e `bottomNavMetrics`, se ninguém mais no arquivo os usar.

### 4. Safe area na `/cart` do celular

- `src/components/cart/CartScreen.tsx` (alterado), no `Footer`:

```diff
-  paddingBlockEnd: cartFooterMetrics.paddingBlockEnd,
+  paddingBlockEnd: `max(${cartFooterMetrics.paddingBlockEnd}px, env(safe-area-inset-bottom))`,
```

- `src/components/cart/sent/OrderSentPanel.tsx` (alterado), no `Actions`, o mesmo `max()` sobre `sentMetrics.panel.actionsPaddingBlockEnd`.

Nenhum token muda. O `max()` é montado no `styled`, como em `CartSheet.tsx:136`.

## Testes

Este repo não tem suíte automatizada. A verificação é manual e reprodutível: a API local na `127.0.0.1:8095` (restaurante 1, `uses_v2_orders = 1`, com mesa aberta), o `next dev` com `NEXT_PUBLIC_API`, `NEXT_PUBLIC_RESTAURANT_ID` e `NEXT_PUBLIC_RESTAURANT_UUID` por env, e o Playwright com o Chromium do sistema (`/usr/bin/chromium-browser`).

- `npx next typegen` numa árvore limpa, depois `npx tsc --noEmit` sem erros.
- `npx eslint src app scripts` sem erros novos contra a baseline.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` concluindo.
- `grep -rn "ShellNavCartIcon\|shellNavCartBadgeOffset\|'Sacola'" src` volta vazio, e o `tsc` garante que nenhum código usa `'cart'` como `ShellTabKey`.
- **Roteiro no navegador (celular 390 × 844, `/?session=<uuid>`):**
  1. A navegação tem três abas em colunas iguais: Cardápio, Buscar e Conta. Cada uma mede pelo menos 44px de altura e de largura.
  2. A aba ativa: Cardápio em `/` e em `/menu/<categoria>`, Buscar em `/search` e Conta em `/board`.
  3. Com item na sacola, a barra da #127 está no cardápio. Um toque nela abre a `/cart` **sem** navegação inferior.
  4. Na `/cart` com itens, a seta volta ao cardápio, e o CTA de envio fica no pé da tela.
  5. Esvazie a sacola. O vazio aparece centralizado, e o "Ver o cardápio" volta.
  6. Monte e envie um pedido. A confirmação tem "Ver conta da mesa" e "Voltar ao cardápio", e os dois levam aonde dizem, com a navegação de volta.
  7. Emule o iPhone (com `safe-area-inset-bottom` de 34). O CTA de envio e as ações da confirmação ficam acima do indicador. Meça a distância da base do botão à borda: pelo menos 34.
  8. Sem safe area (390 × 844 sem emulação), o rodapé fica com os 18 do token, igual a antes.
  9. No tablet em pé e no deitado, a barra superior continua com Cardápio e Conta, a `/cart` abre como antes e a sacola do tablet não muda.
- **Evidência:** vídeo MP4 do fluxo do celular (passos 1 a 6) e print do passo 7 no iPhone emulado.

## Critérios de aceitação

- [ ] A navegação do celular tem exatamente três abas, Cardápio, Buscar e Conta, sem contador em nenhuma.
- [ ] A aba ativa é Cardápio em `/` e `/menu/*`, Buscar em `/search` e Conta em `/board`.
- [ ] A `/cart` do celular não tem navegação inferior em nenhum estado (com itens, vazia, em erro, enviada), e todo estado tem saída.
- [ ] Com `safe-area-inset-bottom`, o CTA de envio e as ações da confirmação ficam acima dela. Sem safe area, o espaçamento é o de antes.
- [ ] O tablet não muda: barra superior com Cardápio e Conta, e a sacola em coluna e em painel como antes.
- [ ] `ShellNavCartIcon.tsx` não existe, e `shellNavCartBadgeOffset` não existe em `src/`.
- [ ] `src/components/ui/` e `src/theme/` sem diff.
- [ ] `npx tsc --noEmit` sem erros, e `npx eslint src app scripts` sem erros novos.
- [ ] `npx next build` concluindo com as vars de restaurante injetadas.

## Fora de escopo

- A barra flutuante em si: montagem, altura, pulso e rotas. É da [#127](./127-phone-cart-bar.md), e esta task não a altera.
- O `BottomNav` de `src/components/ui/` e seus tipos (RN-10).
- Safe area na `/board/payment`, que já era sem navegação antes desta feature.
- Renomear rota, constante (`CART_ROUTE`, `SEARCH_ROUTE`) ou o título da tela de busca.
- A `master`.

## Branch

`task/128-phone-nav-three-tabs`, base sugerida: `task/127-phone-cart-bar` (a #127 ainda não estará mergeada).
