# 128 — Navegação de três abas e sacola sem navegação no celular

**Issue:** [#128](https://github.com/sgrande-delivery/delivery-indoor/issues/128)
**Feature:** [Sacola como barra flutuante no celular, com a navegação em três abas](../spec.md) — issue #126
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 127
**Status:** shipped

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
- **Safe area (decisão pendente 1 da spec):** sem a navegação, o rodapé do envio (`CartScreen.tsx:35`) e as ações da confirmação (`OrderSentPanel.tsx:62`) passam a encostar na borda. O `CartPanel` não muda. O vazio é centralizado (`CartPanel.tsx:55-61`). O erro de leitura não é: o "tentar novamente" do `ErrorPage` fica preso ao pé do painel. Mas ele fica a 26 + 16 = 42px da borda (`errorPageMetrics.actions.paddingBlockEnd` + `cartScreenMetrics.paddingBlockEnd`), acima dos 34 do iPhone, o que foi medido no navegador.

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

- [x] A navegação do celular tem exatamente três abas, Cardápio, Buscar e Conta, sem contador em nenhuma.
- [x] A aba ativa é Cardápio em `/` e `/menu/*`, Buscar em `/search` e Conta em `/board`.
- [x] A `/cart` do celular não tem navegação inferior em nenhum estado (com itens, vazia, em erro, enviada), e todo estado tem saída.
- [x] Com `safe-area-inset-bottom`, o CTA de envio e as ações da confirmação ficam acima dela. Sem safe area, o espaçamento é o de antes.
- [x] O tablet não muda: barra superior com Cardápio e Conta, e a sacola em coluna e em painel como antes.
- [x] `ShellNavCartIcon.tsx` não existe, e `shellNavCartBadgeOffset` não existe em `src/`.
- [x] `src/components/ui/` e `src/theme/` sem diff.
- [x] `npx tsc --noEmit` sem erros, e `npx eslint src app scripts` sem erros novos.
- [x] `npx next build` concluindo com as vars de restaurante injetadas.

## Fora de escopo

- A barra flutuante em si: montagem, altura, pulso e rotas. É da [#127](./127-phone-cart-bar.md), e esta task não a altera.
- O `BottomNav` de `src/components/ui/` e seus tipos (RN-10).
- Safe area na `/board/payment`, que já era sem navegação antes desta feature.
- Renomear rota, constante (`CART_ROUTE`, `SEARCH_ROUTE`) ou o título da tela de busca.
- A `master`.

## Branch

`task/128-phone-nav-three-tabs`, cortada de `task/127-phone-cart-bar` (`b7f75f8`, PR #132 ainda aberto) em 2026-12-10. O PR desta task vai contra a `task/127-phone-cart-bar`.

## Implementação

**Concluída em:** 2026-12-10

### Camadas tocadas

- `src/components/shell/shell-tabs.ts`: `ShellTabKey` sem `'cart'`, aba Sacola removida, rótulo `'Buscar'`, `CART_ROUTE` resolve `'menu'` nos dois formatos, `hidesPhoneNav` cobre `CART_ROUTE`.
- `src/components/shell/ShellNav.tsx`: sem contador; itens calculados uma vez no módulo.
- `src/components/shell/ShellNavCartIcon.tsx`: apagado (`git rm`).
- `src/components/shell/shell-metrics.ts`: sai `shellNavCartBadgeOffset` e o import de `@/theme`, que ficou órfão.
- `src/components/cart/CartScreen.tsx` (`Footer`) e `src/components/cart/sent/OrderSentPanel.tsx` (`Actions`): `paddingBlockEnd` com `max(<token>px, env(safe-area-inset-bottom))`.

### Decisões que tomei por conta própria

- Nenhuma além do pedido. `AppShell.tsx`, `ShellCartBar.tsx`, `src/components/ui/` e `src/theme/` não foram tocados.
- Depois do review, as duas correções abaixo tocaram `use-cart.ts` e `AppShell.tsx` (ver "Correções aplicadas depois do review").

### Como testar

Roteiro da seção `## Testes`, passos 1 a 9.

### Verificação

- `npx tsc --noEmit`, `npx eslint src app scripts` e `prettier --check` limpos. O `grep -rn "ShellNavCartIcon\|shellNavCartBadgeOffset\|'Sacola'" src` volta vazio, e `git diff -- src/components/ui src/theme` também.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-… npx next build`: as 12 rotas.
- **No navegador** (Playwright + Chromium 148, celular 390 × 844, API local na 8095, mesa `26665a93-…`, rotas `/cart` simuladas pela sacola em memória, porque a API local devolve 500 no `POST /cart`). O roteiro dos passos 1 a 9 deu **30/30**:
  - três abas de 127 × 55, de larguras iguais e sem contador. A ativa é Cardápio em `/` e `/menu?category=4`, Buscar em `/search` e Conta em `/board`;
  - a `/cart` não tem navegação com itens, vazia, nem enviada, e cada estado tem saída que funciona;
  - com safe area de 34 (`Emulation.setSafeAreaInsetsOverride`), o CTA de envio e o "Voltar ao cardápio" da confirmação terminam em 810 de 844, e o rodapé reserva 34. Sem safe area, o rodapé fica com os 18 do token;
  - no tablet em pé e no deitado, a barra superior continua com Cardápio e Conta.
- O roteiro da #127 rodou de novo sobre esta branch e deu **29/29**: altura da barra e variável, pop, reserva de rolagem, toast acima da barra, `/board` sem reserva, cor da marca, foco, movimento reduzido, safe area e tablet.
- O erro de leitura da `/cart` (`GET /cart/{id}` falhando) não tem navegação, e o "tentar novamente" fica a 42px da borda, com e sem safe area.
- Evidência: `/tmp/qa-127/128-tres-abas-sacola-sem-navegacao.mp4` (21 s), prints em `/tmp/qa-127/shots-128/`.

### O que NÃO foi verificado

- Um iPhone de verdade: a safe area é a emulada pelo Chromium.
- O `POST /cart` e o checkout reais: a API local não cria sacola (migration pendente, ver "Aprendizados" no plan).

### Correções aplicadas em review

- `src/components/shell/shell-tabs.ts:60-63`: o JSDoc do `hidesPhoneNav` tinha 152 colunas numa linha só (o `printWidth` é 120, e o Prettier não quebra comentário). Agora são três linhas. O texto também mudou: "o rodapé da página ocupa a borda" não vale na sacola vazia nem no erro de leitura, que não têm rodapé. No lugar dele, o comentário diz a consequência que vale em todo estado: quem encosta na borda inferior passa a responder pela safe area que a navegação consumia.

### Correções aplicadas depois do review

- **Sacola fora do cache depois de 5 minutos na Conta (alta).** Resolvido com `gcTime: Infinity` na query de `useCart` (`src/components/cart/use-cart.ts`). A chave é por id de sacola, e quem descarta a sacola enviada ou expirada é o `removeQueries` explícito do envio. Medido com o relógio do Playwright (`page.clock.install()` e `fastForward('06:00')`): sacola com 1 item, 6 minutos na Conta, `GET /cart/{id}` passando a falhar, toque em Cardápio. Com a correção, a barra está lá em 400 ms com "1 item, R$ 17,30". Para conferir que o teste distingue, rodei o mesmo roteiro com a linha comentada, e a barra não voltou (0 e 0, depois de 4 s).
- **Toast sem âncora na `/cart` dentro da safe area (média).** Resolvido no `AppShell`, e não no `useSendOrder`, como o review sugeria. A variável do cromo passa a ser `max(<altura medida>px, env(safe-area-inset-bottom))`. Com a navegação visível, nada muda, porque a altura medida já contém a safe area. Com o cromo escondido (a `/cart` e a `/board/payment` do celular, o tablet, "sem mesa"), todo toast sem âncora passa a respeitar a safe area, e não só os dois do envio. Medido na `/cart` com safe area de 34: os avisos `cart_already_checked_out` e `cart_not_found` terminam em 800, ou 10px acima dos 34. Antes terminavam em 834. Sem safe area, em 834, como antes. No iPad sem botão de início, o mesmo `max()` tira os toasts do tablet de cima do indicador.
- **Justificativa do `CartPanel` (baixa).** Medido: o "tentar novamente" fica a 42px da borda. O código não muda, e o texto do plan e desta task foi corrigido.
- `ShellNav.tsx`: `items` virou `phoneItems`.

## Follow-ups identificados em review

- **[resolvido] [alta] A sacola é descartada do cache depois de 5 minutos na Conta, e na volta ao cardápio a barra precisa de uma primeira leitura.** Antes desta task, o `ShellNav` chamava `useCartItemCount()` e ficava montado em toda rota menos a `/board/payment`, inclusive no tablet, escondido por CSS. Era o observador permanente da query da sacola. Com ele fora, ninguém observa a sacola na `/board`: a barra e a sacola do tablet só montam nas rotas do cardápio. O React Query remove a entrada depois do `gcTime` padrão, que é de 5 minutos no cliente. Cenário: o cliente monta a segunda rodada, abre a Conta e fica lá mais de 5 minutos, comendo. Ao tocar em "Pedir mais", a sacola volta a ser "nunca lida" (RN-02), e a barra só aparece quando a leitura volta. Se essa leitura falhar (`retry: 2`), a barra não aparece, e sem a aba Sacola o cardápio do celular fica sem nenhuma porta para a `/cart` (RN-01). O `ShellCartBar` continua montado entre as rotas do cardápio, e `refetchOnReconnect`/`refetchOnWindowFocus` estão desligados. Por isso ela não se recupera nem com a rede de volta: só saindo para a Conta e voltando, ou recarregando. No tablet deitado, o efeito visível é a `CartColumn` voltar ao esqueleto. Saída sugerida: `gcTime: Infinity` na query de `useCart`. A chave é por id de sacola, e o envio e a expiração já fazem `removeQueries` explícito. Recomendo resolver nesta branch, antes do PR, porque o efeito nasce do diff desta task.
- **[resolvido] [média] Os toasts de envio sem âncora descem para 10px da borda na `/cart` do celular, sem safe area.** Com `hidesPhoneNav` valendo na `/cart`, o `ChromeBlock` fica em `display: none` e publica `--app-chrome-bottom-inset: 0px`. O `env()` do `chromeBottomInset` só vive no fallback, que não entra porque a variável existe. Os avisos `already-sent` e `cart-expired` (`use-send-order.ts:155` e `:164`) não passam `anchorRef`, então o `VIEWPORT_BOTTOM` resolve para 10px. No iPhone, com inset de 34, a parte de baixo do aviso "Ver conta da mesa" cai na faixa do indicador de início. Antes, o aviso ficava 10px acima da navegação. A `/board/payment` já evita isso ancorando todo toast (`payment-toast.ts`). Saída sugerida: `useSendOrder` recebe `anchorRef`, como o `useCartActions({ anchorRef })`, e o `CartScreen`, a `CartColumn` e o `CartSheet` passam a âncora que já têm. O `ANCHOR_FLOOR` do `Toast` já soma a safe area.
- **[resolvido] [baixa] A justificativa para o `CartPanel` ficar sem safe area não vale para o erro de leitura.** A task e o plan dizem que o painel mostra "o vazio ou o erro centralizados (`CartPanel.tsx:55-61`)". Só o vazio é centralizado: o `isCentered` é o `isEmpty`, que é falso com `cart === undefined`. O `CartLoadError` do celular é o `RouteErrorState` → `ErrorPage`, cujas `Actions` têm `marginBlockStart: 'auto'`, então o "tentar novamente" fica preso ao pé do painel. O corte se sustenta pelos números: a base do botão fica a 26 (`errorPageMetrics.actions.paddingBlockEnd`) + 16 (`cartScreenMetrics.paddingBlockEnd`) = 42px da borda, acima dos 34 do iPhone. Mas é uma folga de 8px, que nenhum dos dois tokens sabe que garante. Confirmar no navegador (iPhone emulado, `GET /cart/{id}` bloqueado) e corrigir o texto do plan.
