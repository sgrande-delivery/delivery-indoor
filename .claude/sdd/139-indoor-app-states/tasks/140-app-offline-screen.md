# 01 — Tela de fora do ar no lugar do app de mesa, na `master`

**Issue:** [#140](https://github.com/sgrande-delivery/delivery-indoor/issues/140)
**Feature:** [Estado do app de mesa: fora do ar e em testes](../spec.md) — issue #139
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** shipped

## Objetivo

Na `master`, que é o app em produção, o app de mesa passa a respeitar o `online` do recurso de app. Com `online: false`, depois do splash, a tela de fora do ar substitui o app inteiro, em toda rota, com e sem mesa e inclusive com conta aberta. A tela mostra a marca do app e manda chamar o garçom. Com o app no ar, ou quando a leitura do app falha, o app fica idêntico ao de hoje.

## Contexto

**Cobre** RF-01, RF-02, RF-06 e RF-07 e as RN-01, RN-02, RN-03, RN-04, RN-06, RN-08, RN-10 e RN-11 da [spec](../spec.md). "Tirar do ar" é só a flag `online`, e o deploy fica na Vercel: confirmado pelo time em 2026-12-10, no Contexto da spec. Nada aqui mexe em Vercel.

### Estado atual no código (`origin/master` `3775651`)

- `src/types/app.ts:8-9` — o `App` já declara `online: boolean` e `environment: AppEnvironment`, e ninguém os lê.
- `src/services/app.ts` — o `fetchApp(instance)` nunca rejeita. Ele devolve `null` sem `NEXT_PUBLIC_APP_ID`, em erro e no timeout de 5 s (`APP_FETCH_TIMEOUT_MS`).
- `src/branding/branding.ts:12-21` — o `Branding` tem `palette`, `title`, `description`, `logoUrl`, `logoThumbUrl`, `coverDesktopUrl`, `coverMobileUrl` e `siteUrl`. O `createBranding(app, restaurant)` (`:68-82`) é o resolvedor único.
- `src/hooks/useFetchRestaurant.ts:33-37` — o boot lê `/restaurants` e `/apps` em paralelo e despacha `setBranding(createBranding(app, restaurant))` **sempre**. O `restaurantRequest` engole o erro e o `fetchApp` não rejeita, então o `.then` roda mesmo com as duas leituras falhando. O `loading` só cai no `finally` (`:64-67`).
- `src/App.tsx:49` — `const [theme, initialLoading] = useFecthRestaurant();`.
- `src/App.tsx:50-55` — `useFetchBoardMovement`, `useSocketEvents`, `useBoardControlSocket` e `useFetchPromotions` rodam no `App`, em paralelo com o boot.
- `src/App.tsx:138` — `{initialLoading && <InitialLoading />}`. O splash (`src/components/loading/InitialLoading.js:6-17`) é `position: fixed`, `zIndex: 1500`, e cobre tudo até o boot terminar.
- `src/App.tsx:139-150` — a barra de progresso e a árvore `FirebaseProvider` → `MessagingProvider` → `BottomNavigator` + `LocationProvider` → `LayoutHandler` → `Component`. É isso que a tela de fora do ar substitui.
- `pages/_app.tsx` — o `Provider` do Redux fica acima do `App`, então o `App` lê `state.branding` com o `useSelector` de `src/store/redux/selector`.
- O tema é o `createTheme(primary, secondary)` de `src/helpers/createTheme.js`: MUI v4, fonte Poppins, `shape.borderRadius: 0`. A Poppins carrega os pesos 100 a 700 (`pages/_document.tsx:83`). **Não há 800.**
- `pages/index.tsx:12`, `pages/offers.tsx:18`, `pages/menu/index.tsx:14` e `pages/menu/[url].tsx:31` tipam `branding` nas props de página. Os campos novos são booleanos e serializam no `getStaticProps`/`getServerSideProps` sem mudança.

### Decisões que esta task segue

- **O portão é só de tela** (plan, "Decisões arquiteturais"). Os hooks de `src/App.tsx:50-55` continuam como estão. O splash já espera o `/apps`, então não há piscar do app antes da tela.
- **O `Branding` ganha `online` e `testing` aqui.** A task 02 (faixa e selo) só lê `testing`. Os dois entram juntos para o resolvedor mudar uma vez (RN-06).
- **Sem WhatsApp e sem botão de chamar garçom** (RN-04). A saída é o texto do corpo.

### Referência de design

A célula `Início · fora do ar` (e `Início desktop · fora do ar`) da página `Brasa Punch - Estados do App` do [canvas do client](https://claude.ai/code/artifact/00f39abb-79e7-4225-ab1a-18a339df7e41), transcrita na tabela "Fora do ar" da task 181 do client (`delivery-client/.claude/sdd/24-app-v2-migration/tasks/181-app-testing-and-offline-states.md`, seção "A anatomia, transcrita da fonte"). A implementação em código que serve de referência é `delivery-client` `origin/master` `226c7e9f`, `src/components/app-offline/`. O layout, a hierarquia e as medidas valem. A cor e a fonte saem do tema v1 da `master`, porque não há `surface.*` aqui (mapeamento na mudança 2).

### Armadilhas

- **Nada de `@mui/*`, `sx`, `styled()` nem `'use client'`.** O código do client é referência visual, não fonte para colar (CLAUDE.md).
- **`state.branding` é `null` até o boot terminar.** Nesse intervalo o splash cobre a tela. `null` conta como no ar (RN-01).
- **Só `online === false` bloqueia** (RN-02). `app?.online !== false` resolve ausente, `null` e app nulo como no ar.
- **O título quebra onde couber.** O nome do tenant varia, e um `<br>` fixo erraria em todos os outros.

## Mudanças

### 1. O estado do app no resolvedor da marca

`src/branding/branding.ts` (alterado):

```diff
 export interface Branding {
   palette: BrandingPalette;
   title: string | null;
   ...
   siteUrl: string | null;
+  /** `false` só quando o app diz `online: false`; sem app (sem variável, 404, timeout) é `true` (RN-01, RN-02). */
+  online: boolean;
+  /** `true` só com `environment === 'test'`; ausente ou outro valor é produção (RN-02). Lido pela task 02. */
+  testing: boolean;
 }
```

```diff
     siteUrl: resolveSiteUrl(app?.full_subdomain),
+    online: app?.online !== false,
+    testing: app?.environment === 'test',
   };
```

### 2. A tela de fora do ar

`src/components/app-offline/AppOffline.tsx` (novo), em MUI v4 com `makeStyles`. Ela lê `title` e `logoUrl` de `state.branding` e não recebe props.

| Parte | Medida (celular → a partir de 1024 px) | Cor e fonte na `master` |
|---|---|---|
| Raiz | `<main>`, ocupa a janela inteira (`minHeight: '100vh'`), coluna, conteúdo centrado nos dois eixos com `margin: auto`, rolando se o conteúdo passar da altura. `position: relative` para o rodapé | fundo `theme.palette.background.default`, texto `theme.palette.text.primary` |
| Conteúdo | gap 14 → 16, `padding: 40px 32px` → `40px`, `text-align: center` | — |
| Logo | círculo 84 → 96, borda 2 sólida, `overflow: hidden`, `filter: grayscale(1)`, `opacity: .7`, `<img alt="">` em `object-fit: cover`. **Sem `logoUrl`, não monta** | borda `theme.palette.divider`, fundo `theme.palette.background.paper` |
| Selo | `inline-flex`, gap 7, `padding: 6px 12px`, raio pill (999), 11 px, `letter-spacing: .04em`, caixa alta, ponto 8×8 circular decorativo (`aria-hidden`) | fundo `theme.palette.grey[200]`, texto e ponto `theme.palette.text.secondary`, peso 700 |
| Título | `<h1>`, 26 → 36 px, `line-height: 1.1`, margem 0 | `text.primary`, peso 700 |
| Corpo | `<p>`, 14 → 15 px, `line-height: 1.5`, `max-width` 270 → 420, margem 0 | `text.secondary` |
| Rodapé | absoluto, `bottom: 28`, 11 → 12 px, centrado | `text.secondary` |

O degrau é `@media (min-width: 1024px)`, o mesmo do client (`overlayMediaQuery`), e não o `md` de 960 do MUI v4.

A copy é literal, da seção "Copy" da spec:

```ts
const STATUS_LABEL = 'Fora do ar';
const TITLE_SUFFIX = 'está temporariamente fora do ar';
const FALLBACK_TITLE = 'Estamos temporariamente fora do ar';
const BODY = 'Não estamos recebendo pedidos pelo app no momento. Chame o garçom para pedir ou fechar a conta.';
const POWERED_BY = 'powered by SGrande Delivery';
```

O título é `title ? \`${title} ${TITLE_SUFFIX}\` : FALLBACK_TITLE`. O `title` já cai de `app.title` para `restaurant.name` no `createBranding`, e a frase impessoal só aparece sem os dois.

Se o componente passar de ~120 linhas, o logo e o selo podem sair para `AppOfflineLogo.tsx` e `AppOfflineStatus.tsx` na mesma pasta, como no client.

### 3. O portão em `src/App.tsx`

`src/App.tsx` (alterado):

```diff
+import AppOffline from './components/app-offline/AppOffline';
 ...
   const restaurant = useSelector(state => state.restaurant);
+  const branding = useSelector(state => state.branding);
+  // Só o `false` explícito bloqueia; `null` (boot em curso, atrás do splash) é no ar (RN-01).
+  const isAppOffline = branding?.online === false;
 ...
         {initialLoading && <InitialLoading />}
-        {isProgressBarVisible && <LinearProgress color="secondary" className={classes.progressBar} />}
-
-        <FirebaseProvider>
-          ...
-        </FirebaseProvider>
+        {isAppOffline ? (
+          <AppOffline />
+        ) : (
+          <>
+            {isProgressBarVisible && <LinearProgress color="secondary" className={classes.progressBar} />}
+            <FirebaseProvider>
+              ...
+            </FirebaseProvider>
+          </>
+        )}
```

A tela fica dentro do `ThemeProvider` e do `CssBaseline`, para herdar o tema da marca. Os hooks de `:49-55` não mudam.

## Testes

Este repo não tem suíte automatizada. A verificação é manual e reprodutível.

**Estático:**

1. `npx tsc --noEmit` sem erros.
2. `npx eslint src pages --ext .ts,.tsx` sem erro novo em relação à base.
3. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` concluindo as rotas.
4. `git diff origin/master --stat -- src pages` mostra só `src/branding/branding.ts`, `src/App.tsx` e `src/components/app-offline/`.
5. `grep -rn "@mui/\|'use client'\|sx=" src/components/app-offline src/App.tsx` sai vazio.
6. `grep -rni "whatsapp" src/components/app-offline` sai vazio.

**No navegador.** Worktree da `master` com `yarn install` próprio e `next dev` numa porta livre (3462). O `.env.development` aponta para a API local, `NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/`, com restaurante 1 (memória `indoor-v1v2-qa-harness`).

Defina `NEXT_PUBLIC_APP_ID` com um uuid qualquer e controle a resposta do `/apps/**` por `page.route`. A resposta é o JSON do `App` completo (os 17 campos de `src/types/app.ts`) com o `online` e o `title` de cada cenário. Nada no banco muda. Mesa aberta: `88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`. A API local leva perto de 5 s por chamada no Chromium: espere a condição na tela, nunca um tempo fixo.

| Cenário | Esperado |
|---|---|
| `online: false`, `title: "Mesa QA"`, com logo, em `/?session=<aberta>` | Depois do splash, só a tela: logo cinza, `FORA DO AR`, "Mesa QA está temporariamente fora do ar", corpo, rodapé. Sem barra inferior, sem header, sem cardápio |
| O mesmo em `/menu`, `/offers`, `/cart` e `/board?session=<aberta>` | A mesma tela em todas |
| O mesmo sem `session` | A mesma tela |
| `online: false`, `logo_url: null` e restaurante sem imagem (`page.route` no `/restaurants` também) | Sem o círculo, e o resto igual |
| `online: false`, `title: null` e `/restaurants` com `name: ""` | "Estamos temporariamente fora do ar" |
| `online: true`, `environment: 'production'` | O app de hoje. `document.body.textContent.toLowerCase()` não contém `temporariamente fora do ar` (o `innerText` aplica o `text-transform` e não serve) |
| Sem `NEXT_PUBLIC_APP_ID` (reinicie o `next dev` sem ela) | Nenhuma requisição a `/apps/`, e o app de hoje |
| `/apps/**` respondendo 404 | O app de hoje |
| `/apps/**` sem resposta (`route` que nunca responde) | O app abre depois do timeout de 5 s, igual a hoje |

Formatos: 390 × 844 e 1440 × 900. Meça no navegador o respiro entre logo, selo, título e corpo, a largura do corpo (270 e 420) e o rodapé a 28 px da borda. Confira também que o título quebra sem cortar e que nada encosta na borda em 320 px de largura.

**Evidência:** prints dos dois formatos (é tela estática) em `~/workspace/sgrande-delivery/.qa-evidence/139-indoor-app-states/140/`.

## Critérios de aceitação

- [x] Com `online: false`, `/`, `/menu`, `/offers`, `/cart` e `/board` mostram só a tela de fora do ar depois do splash, com e sem `session`, incluindo a mesa com conta aberta.
- [x] A tela tem logo cinza (ausente sem logo), selo `Fora do ar`, título `{title} está temporariamente fora do ar` (ou a frase impessoal), corpo e rodapé literais da spec, e nenhum botão ou link.
- [x] Com `online: true`, sem `NEXT_PUBLIC_APP_ID`, com 404 e com `/apps` sem resposta, o app é o de hoje.
- [x] O `createBranding` resolve `online` e `testing` pela regra do literal (RN-02).
- [x] Os hooks de `src/App.tsx:49-55` não mudaram.
- [x] Os `grep` 5 e 6 saem vazios.
- [x] `npx tsc --noEmit` sem erros, o `eslint` sem erro novo e o `next build` concluindo com as vars de restaurante injetadas.
- [x] Prints de celular e desktop na pasta de evidência, com o respiro medido.

## Fora de escopo

- Faixa, selo e aviso do app em testes: task 02. Ela lê o `testing` que esta task cria.
- Tirar os hooks de mesa e de socket do `App` quando o app está fora do ar (decisão do plan).
- `<title>`, `og:*`, `theme-color` e manifest do servidor (`pages/_document.tsx` e `getStaticProps`).
- Botão de WhatsApp ou de chamar garçom (RN-04).
- A redesign: task 03 (#141).
- Qualquer mudança em Vercel, painel ou API.

## Branch

`task/140-app-offline-screen`, cortada de `origin/master` (`3775651`) em 2026-12-10. Worktree: `.claude/worktrees/task-140-app-offline-screen`, com o `node_modules` ligado ao da worktree `task-114-branding-app-fetch-theme` (mesmas dependências da `master`). Roda em paralelo com a 03.

## Implementação

**Concluída em:** 2026-12-10 (verificação estática; validação no navegador fica para a segunda rodada, depois do review)

### Camadas tocadas

- `src/branding/branding.ts`: `Branding` ganha `online` e `testing`; `createBranding` resolve `app?.online !== false` e `app?.environment === 'test'`.
- `src/components/app-offline/AppOffline.tsx` (novo): MUI v4 com `makeStyles`, lê `title` e `logoUrl` de `state.branding`, sem props.
- `src/App.tsx`: `isAppOffline = branding?.online === false` troca a barra de progresso e a árvore de providers pela `AppOffline`, dentro do `ThemeProvider`/`CssBaseline`. Os hooks de `:49-55` não mudaram.

### Decisões que tomei por conta própria

- Um arquivo só (~125 linhas, os estilos são a maior parte), sem separar `AppOfflineLogo` e `AppOfflineStatus`: o "se passar de ~120" da task é opcional.
- `overflowY: 'auto'` na raiz com `minHeight: '100vh'`, para rolar se o conteúdo passar da altura (a raiz cresce, então a rolagem efetiva é a do documento; o `CssBaseline` da `master` não trava `overflow` no `body`).
- `gap` em flex (a task especifica gap 14/16 e 7); suportado nos navegadores-alvo de um tablet atual.
- `Theme` tipado no `makeStyles` e `font-family` herdado do tema (Poppins, via `CssBaseline`/`body`), sem declarar fonte na tela.

### Resultados

- `npx tsc --noEmit`: sem erros.
- `npx eslint src pages --ext .ts,.tsx`: 0 erros, 2 warnings (`no-non-null-assertion` em `use-board-socket.ts` e `use-client-socket.ts`, arquivos que não toquei).
- `next build` com as vars de restaurante: concluiu as 6 rotas.
- `git diff origin/master --stat -- src pages`: só `src/App.tsx` e `src/branding/branding.ts` (+ a pasta nova `app-offline/`, untracked).
- grep 5 (`@mui/|'use client'|sx=`) e grep 6 (`whatsapp`): vazios.

### O que NÃO foi verificado

- Todo o roteiro de navegador (cenários, 390x844, 1440x900, 320 px, medidas, prints).

### Correções aplicadas em review

Todas em `src/components/app-offline/AppOffline.tsx`, medidas no Chromium com o componente real renderizado pelo JSS do MUI v4 sobre o `global.css`:

- **Raiz: `minHeight: '100vh'` virou `height: '100%'`.** O `global.css` da `master` trava `html`, `body` e `#__next` em `overflow: hidden; height: 100%`, então o documento nunca rola. Com `minHeight`, a raiz crescia além da janela e o `#__next` cortava o excesso: em 390×300, o fim do corpo e o rodapé ficavam fora da tela, sem rolagem possível. No celular com a barra do navegador visível, `100vh` mede a janela sem a barra, e o rodapé a 28 px da raiz ficava abaixo da borda visível. Agora a raiz mede o `#__next`, é o container de rolagem (o `overflowY: 'auto'`, que era inerte, passa a valer), e segue o padrão do `DefaultLayout` e do `IndexLayout` e a referência do client (`blockSize: '100%'`).
- **Logo: `boxSizing: 'content-box'`.** O `CssBaseline` põe tudo em `border-box`, e o círculo media 84 de fora com 80 de imagem. A referência do client usa `content-box` de propósito: 84 (96) de imagem dentro do anel de 2. Medido: 88×88 por fora e 84 de imagem no celular, 100×100 e 96 no desktop.
- **Selo: `lineHeight: 1` e `whiteSpace: 'nowrap'`, e o ponto com `flexShrink: 0`.** Sem isso o selo herdava o `line-height` 1.43 do `body2` e media ~28 px de altura. Com a referência, mede 23 (6 + 11 + 6).

**Para a rodada do navegador:** a checagem "`document.body.innerText` não contém `Fora do ar`" é vazia. O `innerText` aplica o `text-transform`, então o selo sai como `FORA DO AR`, e o título tem `fora do ar` minúsculo. A checagem passaria mesmo com a tela montada. Use a ausência de `main h1`, ou compare `textContent` sem diferenciar maiúsculas.

## Follow-ups identificados em review

- **O comentário do `testing` em `src/branding/branding.ts` cita a task 02** ("Lido pela task 02."). As rules vedam referência a task em comentário. A task 02 deve tirar a frase quando passar a ler o campo.
- **Rodapé sobre o corpo em tela muito baixa.** Abaixo de ~440 px de altura, o rodapé absoluto fica sobre o fim do corpo e rola junto com ele. A geometria é a mesma do client (`insetBlockEnd: 28` num container que rola), então não é regressão do port. Decidir no design se o rodapé vira item do fluxo quando não cabe.

### Validação no navegador

**Concluída em:** 2026-12-10. `next dev -p 3462` na worktree, API local (restaurante 1, mesa `88d619b7-…` aberta), stub de socket, `/apps/**` por `page.route`, Chromium 390×844, 1440×900 e 320×568. Scripts em `~/workspace/sgrande-delivery/.qa-evidence/139-indoor-app-states/scripts/run140.js`; prints em `.../140/`. Em todos os cenários de fora do ar: `main h1` presente quando o splash sai, zero frames do app entre o splash e a tela (observador de `requestAnimationFrame`), zero `a`/`button` na tela.

| Cenário | Resultado | Evidência |
|---|---|---|
| `online: false`, título, logo, `/?session=<aberta>`, 390×844 | só a tela: logo cinza, `FORA DO AR`, título, corpo, rodapé; sem barra inferior | `140-mobile-390.png` |
| Mesmo em 1440×900 | idem, Poppins 700 36 px | `140-desktop-1440.png` |
| Mesmo em 320×568, título longo (6 linhas) | quebra sem cortar, sem rolagem horizontal (`scrollWidth` 320), nada encosta na borda | `140-narrow-320.png` |
| `/menu`, `/offers`, `/cart`, `/board?session=<aberta>` | a mesma tela | medidas idênticas no log |
| `/board` e `/` sem `session` | a mesma tela | idem |
| `logo_url: null` e restaurante sem imagem | sem o círculo, resto igual | `140-nologo-390.png` |
| `title: null` e `/restaurants` com `name: ""` | "Estamos temporariamente fora do ar" | `140-notitle-390.png` |
| `online: true`, `environment: 'production'` | app de hoje; `textContent` sem `temporariamente fora do ar` | sem print |
| Sem `NEXT_PUBLIC_APP_ID` (servidor reiniciado) | 0 requisições a `/apps/`, app de hoje | sem print |
| `/apps/**` 404 | app de hoje | sem print |
| `/apps/**` sem resposta | app abre depois do timeout de 5 s (13 s no total, com as chamadas de ~4 s da API) | sem print |

**Medidas (390 → 1440):**

- Logo: 88×88 por fora, 84 de imagem → 100×100 e 96.
- Respiro logo → selo, selo → título e título → corpo: 14 px, 14 px, 14 px (desktop: 16, 16, 16 pelo `gap`).
- Selo: 23 px de altura (6 + 11 + 6).
- Corpo: 270 px de largura → 420.
- Rodapé: base a 28 px da borda inferior (816 de 844; 872 de 900), 11 → 12 px.
- Fonte: Poppins 700 carregada (`document.fonts.check` verdadeiro).

Nenhum defeito encontrado; nenhum código mudou nesta rodada.

**Não validado:** o desktop 1440 só em `/?session=<aberta>`; os demais cenários foram medidos em 390. Nenhum print dos cenários "no ar", por serem o app de hoje.

### Ajuste depois da validação (orquestrador, 2026-12-10)

- **`text-wrap: balance` no título e no corpo** (`AppOffline.tsx`). Os prints da validação deixavam uma palavra sozinha na última linha: "conta." no corpo, a partir de 1024 px, e "do ar" no título do celular. O nome do tenant varia, então um `<br>` fixo erraria. O `csstype` 2.6 do `@material-ui/styles` não conhece `textWrap`, mas o índice livre do `CreateCSSProperties` aceita a chave, e o JSS emite `text-wrap: balance`. Navegador sem suporte quebra como antes.
- **Remedido** em 390×844 e 1440×900, com título curto e longo (`139-balance.mjs`): `text-wrap` computado `balance`, corpo em 3 linhas equilibradas, título em 3, 5, 1 e 2 linhas, e as larguras de 270 e 420 mantidas. Prints: `.qa-evidence/139-indoor-app-states/140/balance-*.png`.
- `npx tsc --noEmit`, `eslint` dos arquivos tocados, `prettier --check` e `next build` (6 rotas) passaram de novo depois do ajuste.
