# 03 — Tela de fora do ar no lugar do app de mesa, na redesign

**Issue:** [#141](https://github.com/sgrande-delivery/delivery-indoor/issues/141)
**Feature:** [Estado do app de mesa: fora do ar e em testes](../spec.md) — issue #139
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** shipped

## Objetivo

Na redesign (`feat/indoor-v2`), o app de mesa passa a respeitar o `online` do recurso de app. Com `online: false`, a tela de fora do ar substitui o app inteiro, em toda rota, com e sem mesa e inclusive com conta aberta. A sessão da mesa e o socket `/board` desmontam. A tela é o port do `AppOffline` do client, sem WhatsApp e com o texto mandando chamar o garçom. Com o app no ar, ou quando a leitura do app falha, nada muda.

## Contexto

**Cobre** RF-01, RF-02, RF-06 e RF-07 e as RN-01, RN-02, RN-03, RN-04, RN-06, RN-08, RN-10 e RN-11 da [spec](../spec.md), na stack v2. Independe das tasks da `master`. "Tirar do ar" é só a flag `online`, e o deploy fica na Vercel (confirmado pelo time em 2026-12-10).

### Estado atual no código (`origin/feat/indoor-v2` `c4ac408`)

- `src/types/app.ts:10-11` — o `App` já declara `online` e `environment`, e ninguém os lê.
- `src/services/app.ts` — o `fetchApp()` nunca rejeita: devolve `null` sem `NEXT_PUBLIC_APP_ID`, em erro e no timeout de 5 s.
- `src/hooks/use-app.ts` — o `useApp()` usa `staleTime: Infinity` e cai no cache quando a releitura volta `null`.
- `src/hooks/use-branding.ts` — o `useBranding()` devolve `null` até `/restaurants` e `/apps` resolverem, e depois `createBranding(app, restaurant)`.
- `src/branding/branding.ts:12-20` — o `Branding` tem `palette`, `paletteSource`, `title`, `description`, `logoThumbUrl`, `coverDesktopUrl` e `coverMobileUrl`. Não tem `logoUrl`.
  - `createBranding` está em `:44-61`.
  - `defaultBranding` está em `:71`.
  - A #117 deixou `online` e `testing` de fora "porque nenhuma superfície da v2 os lê" (`../../112-indoor-app-branding/tasks/117-v2-app-branding.md:114`).
- `src/App.tsx:30-52` — a árvore é `QueryClientProvider` → `RestaurantStateListener` → `ThemeProvider` (`:32`) → `RestaurantBrandStyles` (`:33`) → `ToastProvider` → `ConnectivityProvider` (`:35`) → `BoardSessionProvider` (`:36`) → `BoardRealtime` (`:37`) → `PersonProvider` → `BoardPaymentProvider` → `BoardChargeProvider` → `AppShell` (`:41`) + `PaymentStepHost`.
- `src/providers/connectivity/ConnectivityProvider.tsx` — na volta da conexão, o `markOnline` refaz as queries ativas, incluindo o `/apps` (RF-07).
- `src/theme/component-tokens.ts:5357-5401` — o `appOfflineMetrics` já está vendorado, com a parte `whatsapp`, que não será usada. `overlayMediaQuery` (`src/theme/breakpoints.ts:24`), `fontFamilies` e `pxToRem` (`src/theme/tokens.ts`) saem de `@/theme`.
- `next.config.ts:4-5` — o `next/image` só aceita `s3.sa-east-1.amazonaws.com/sg-delivery/**`. O `HomeHeader` já usa `next/image` com o `logoThumbUrl` da marca (`src/components/menu/HomeHeader.tsx:4,60`), então a restrição é a mesma de hoje.
- O `global.css` deixa `html` e `body` em `height: 100%` e `overflow: hidden` (`:9-10`). A raiz da tela mede `100%` e rola por dentro, como no client.
- A v2 não tem `PLATFORM_PRODUCT_NAME`. O ID de analytics da plataforma é uma constante local em `app/layout.tsx:14`.
- O sandbox de estados está em `app/sandbox/estados/_components/StatesSandbox.tsx`. Ele só existe fora de produção (`app/sandbox/estados/page.tsx`, `notFound()` com `NODE_ENV === 'production'`).

### Decisões que esta task segue

- **O portão fica entre o `ConnectivityProvider` e o `BoardSessionProvider`** (plan, "Decisões arquiteturais"). Fora do ar, a sessão, o `BoardRealtime` e o `AppShell` desmontam, e o socket `/board` fecha pelo cleanup que já existe. O `ConnectivityProvider` continua montado, então a releitura na volta da conexão relê o `/apps` e a tela acompanha.
- **O portão não espera o app** (decisão pendente 2 da spec, default). Com `useBranding()` ainda `null`, a árvore monta como hoje. A troca acontece quando a marca resolve com `online: false`.
- **O `Branding` ganha `online` e `testing` aqui.** A task 04 só lê `testing`.
- **Sem WhatsApp e sem botão de chamar garçom** (RN-04). O `ConnectedWaiterCallButton` depende da sessão e do socket, que o portão desmonta.

### Referência de design

A célula `Início · fora do ar` e a `Início desktop · fora do ar` da página `Brasa Punch - Estados do App` do [canvas do client](https://claude.ai/code/artifact/00f39abb-79e7-4225-ab1a-18a339df7e41), já transcritas em código no `delivery-client` `origin/master` `226c7e9f`, em `src/components/app-offline/`: `AppOffline.tsx`, `AppOfflineLogo.tsx` e `AppOfflineStatus.tsx`. O layout, a hierarquia e as medidas valem, pelo `appOfflineMetrics`. Muda o que a spec diz: sem WhatsApp e com a copy da mesa.

No tablet em pé (820) a tela usa as medidas do celular, e no deitado (1180) usa as do degrau de 1024. Ela ocupa o aparelho inteiro nos três formatos, sem `TableTopBar` e sem navegação.

### Armadilhas

- **`theme.vars.palette`, nunca `theme.palette`**, porque o modo escuro vale nesta tela também.
- **Não editar `src/theme/` nem `src/components/ui/`.** São cópia do client (RN-08). A tela fica em `src/components/app-offline/`.
- **O `useBranding()` daqui devolve `Branding | null`**, e o do client devolve `Branding`. O portão só renderiza a tela com a marca resolvida, e passa `title` e `logoUrl` como props. A tela não chama o hook.
- **O logo é o `logoThumbUrl`.** A v2 não tem `logoUrl`, e a miniatura serve no círculo de 84 a 96 px.
- **Só `online === false` bloqueia** (RN-02).
- **Chave do Emotion com `@media`.** O `overlayMediaQuery` não traz o prefixo: use `` `@media ${overlayMediaQuery}` ``, como o client.

## Mudanças

### 1. O estado do app no resolvedor da marca

`src/branding/branding.ts` (alterado):

```diff
 export interface Branding {
   ...
   coverMobileUrl: string | null;
+  /** `false` só quando o app diz `online: false`; sem app (sem variável, 404, timeout) é `true` (RN-01, RN-02). */
+  online: boolean;
+  /** `true` só com `environment === 'test'`; ausente ou outro valor é produção (RN-02). Lido pela task 04. */
+  testing: boolean;
 }
```

```diff
     coverMobileUrl: firstText(app?.cover_mobile_url, restaurant?.mobile_cover?.imageUrl),
+    online: app?.online !== false,
+    testing: app?.environment === 'test',
   };
```

`defaultBranding` passa a ter `online: true` e `testing: false` sem mudança de código.

### 2. A constante da plataforma

`src/branding/platform.ts` (novo), só com o que esta task usa:

```ts
export const PLATFORM_NAME = 'SGrande';
export const PLATFORM_PRODUCT_NAME = `${PLATFORM_NAME} Delivery`;
```

O comentário de lá fala de conta de plataforma e não vem junto. Fica uma linha dizendo que é a assinatura do `powered by`.

### 3. A tela de fora do ar, portada

`src/components/app-offline/AppOffline.tsx`, `AppOfflineLogo.tsx` e `AppOfflineStatus.tsx` (novos), portados de `delivery-client` `origin/master` `226c7e9f`:

```bash
git -C ../delivery-client show origin/master:src/components/app-offline/AppOffline.tsx
```

O que muda no port:

- `AppOfflineProps` passa a ser `{ title: string | null; logoUrl: string | null }`. Saem o `useBranding()`, o `whatsappHref` e o `whatsappLabel`.
- `AppOfflineWhatsApp.tsx` não vem, nem o import do `WhatsAppGlyph`.
- A copy é a da spec:

  ```ts
  const TITLE_SUFFIX = 'está temporariamente fora do ar';
  const FALLBACK_TITLE = 'Estamos temporariamente fora do ar';
  const BODY = 'Não estamos recebendo pedidos pelo app no momento. Chame o garçom para pedir ou fechar a conta.';
  const POWERED_BY = `powered by ${PLATFORM_PRODUCT_NAME}`;
  ```

  e `LABEL = 'Fora do ar'` no `AppOfflineStatus`.
- O comentário do componente reescreve a parte do client ("o telefone chega do `app/layout.tsx`", "`force-dynamic`"). Aqui a tela monta no portão do `App`, e o estado vale a cada carregamento e na volta da conexão.

O resto vem como está:

- `Root` em `<main>`, com `blockSize: 100%` e `overflowY: auto`;
- `Content` com `margin: auto`;
- `Title` em `<h1>` display;
- `Body` com `maxInlineSize`;
- `Footer` absoluto;
- logo em `next/image` `fill`, `alt=""`, `grayscale(1)` e `opacity`, que não monta sem URL;
- selo neutro com ponto `aria-hidden`.

### 4. O portão

`src/components/app-offline/AppOfflineGate.tsx` (novo):

```tsx
'use client';

const AppOfflineGate: React.FC<PropsWithChildren> = ({ children }) => {
  const branding = useBranding();

  // Só o `false` explícito bloqueia. `null` é marca ainda resolvendo: a árvore monta como hoje (decisão pendente 2).
  if (branding?.online === false) {
    return <AppOffline title={branding.title} logoUrl={branding.logoThumbUrl} />;
  }

  return children;
};
```

`src/App.tsx` (alterado):

```diff
           <ConnectivityProvider>
-            <BoardSessionProvider>
-              ...
-            </BoardSessionProvider>
+            <AppOfflineGate>
+              <BoardSessionProvider>
+                ...
+              </BoardSessionProvider>
+            </AppOfflineGate>
           </ConnectivityProvider>
```

### 5. O specimen no sandbox

`app/sandbox/estados/_components/StatesSandbox.tsx` (alterado). Entra uma seção `App fora do ar` com a `AppOffline` dentro de uma moldura de altura fixa (por exemplo 640 px, como a `TallPhoneFrame` do `AppStatesPanel` do client), para não tomar a página. Ela tem três variações: com título e logo, sem logo e sem título. É o que permite olhar a tela sem mexer no banco.

## Testes

Este repo não tem suíte automatizada. A verificação é manual e reprodutível.

**Estático:**

1. `npx next typegen` e depois `npx tsc --noEmit` sem erros.
2. `npx eslint src app scripts` sem erro novo.
3. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` concluindo.
4. `git diff origin/feat/indoor-v2 --stat -- src/theme src/components/ui` sai vazio.
5. `grep -rni "whatsapp" src/components/app-offline` sai vazio.

**No navegador.** `next dev -p 3461` no checkout, com a API local (`NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/`, restaurante 1; memória `indoor-v1v2-qa-harness`), `NEXT_PUBLIC_APP_ID` com um uuid qualquer e o `/apps/**` controlado por `page.route` com o JSON completo do `App`. Mesa aberta: `88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`. Espere condições na tela, nunca um tempo fixo: a API local leva perto de 5 s por chamada no Chromium.

| Cenário | Esperado |
|---|---|
| `online: false`, com título e logo, em `/?session=<aberta>` | A tela de fora do ar sozinha: sem `TableTopBar`, sem navegação, sem sacola |
| O mesmo em `/menu`, `/search`, `/cart`, `/board` e `/board/payment` | A mesma tela |
| O mesmo sem `session` | A mesma tela, e não a "Mesa não identificada" |
| Depois da troca para a tela | O WebSocket do `/board` aberto antes fecha (`page.on('websocket')` → `close`), e nenhuma requisição nova a `/boardMovements` sai |
| Sem logo / sem título (`/restaurants` também por `page.route`) | Sem círculo / "Estamos temporariamente fora do ar" |
| `online: true`, `environment: 'production'` | O app de hoje: `document.body.textContent.toLowerCase()` não contém `temporariamente fora do ar` (não use `innerText`, que aplica o `text-transform`, nem `main h1`, que o cardápio também tem) |
| Sem `NEXT_PUBLIC_APP_ID`, `/apps` 404 e `/apps` sem resposta | O app de hoje |
| Reconexão: carga com `online: true` → `context.setOffline(true)` → `/apps` passa a responder `online: false` → `setOffline(false)` | O `/apps` é relido e a tela de fora do ar entra |
| O inverso: carga com `online: false` → offline → `/apps` com `online: true` → online | O app volta, com a sessão remontada |
| Modo escuro (`prefers-color-scheme: dark`) | Fundo e textos do esquema escuro |
| `/sandbox/estados` | As três variações do specimen |

Formatos: celular 390 × 844, tablet em pé 820 × 1180 e tablet deitado 1180 × 820. Meça no navegador o respiro entre logo, selo, título e corpo, a largura do corpo (270 e 420) e o rodapé a 28 px da borda. Confira que o título quebra sem cortar.

**Evidência:** prints dos três formatos e do escuro (é tela estática) e um MP4 curto da troca na reconexão (é fluxo), em `~/workspace/sgrande-delivery/.qa-evidence/139-indoor-app-states/141/`.

## Critérios de aceitação

- [x] Com `online: false`, o cardápio, a busca, a sacola, a conta e o pagamento mostram só a tela de fora do ar, com e sem `session` e com conta aberta, nos três formatos.
- [x] Depois da troca, o socket `/board` fecha e nenhuma requisição nova de movimentação sai.
- [x] A tela tem o logo cinza (ausente sem logo), o selo, o título com o `title` (ou a frase impessoal), o corpo e o rodapé literais da spec, sem botão nem link.
- [x] Com `online: true`, sem `NEXT_PUBLIC_APP_ID`, com 404 e com `/apps` sem resposta, o app é o de hoje.
- [x] A volta da conexão relê o `/apps` e troca o estado nos dois sentidos.
- [x] O `createBranding` resolve `online` e `testing` pela regra do literal (RN-02).
- [x] Nada mudou em `src/theme/` nem em `src/components/ui/`, e o `grep` 5 sai vazio.
- [x] O specimen aparece em `/sandbox/estados`.
- [x] `npx tsc --noEmit` sem erros, o `eslint` sem erro novo e o `next build` concluindo com as vars de restaurante injetadas.
- [x] Prints e MP4 na pasta de evidência, com o respiro medido.

## Fora de escopo

- Faixa, selo e aviso do app em testes: task 04. Ela lê o `testing` que esta task cria.
- Esperar o `/apps` antes de montar a mesa (decisão pendente 2).
- Botão de WhatsApp ou de chamar garçom (RN-04).
- A `master`: task 01 (#140).
- Qualquer mudança em Vercel, painel ou API.

## Branch

`task/141-v2-app-offline-screen`, cortada de `origin/feat/indoor-v2` em 2026-12-10, no `03a28a7` (merge da #134), e avançada antes do ship para `1c6c720` (merge da #138), sem sobreposição de arquivo. Roda no checkout principal, em paralelo com a 01.

## Implementação

**Concluída em:** 2026-12-10 (verificação estática; navegador pendente para a segunda rodada)

### Arquivos tocados

- `src/branding/branding.ts` — `Branding` ganha `online` e `testing`, resolvidos em `createBranding`.
- `src/branding/platform.ts` (novo) — `PLATFORM_NAME`, `PLATFORM_PRODUCT_NAME`.
- `src/components/app-offline/AppOffline.tsx`, `AppOfflineLogo.tsx`, `AppOfflineStatus.tsx` (novos) — port do client, props `{ title, logoUrl }`, sem WhatsApp, copy da spec.
- `src/components/app-offline/AppOfflineGate.tsx` (novo) — portão.
- `src/App.tsx` — portão entre `ConnectivityProvider` e `BoardSessionProvider`.
- `app/sandbox/estados/_components/StatesSandbox.tsx` — seção `App fora do ar` com três variações em moldura de 640 px.

### Decisões que tomei por conta própria

- O logo do specimen é um data URI SVG, porque o `next/image` só aceita o bucket S3 da marca e o sandbox não deve depender de rede. O `next/image` não otimiza data URI e não exige `remotePatterns` para ele.
- O portão importa `useBranding` de `@/hooks/use-branding` e devolve `<>{children}</>` (o tipo `React.FC` não aceita `children` solto).
- Molduras do specimen com `maxInlineSize: 420`, lado a lado em `Row` com wrap.

### Verificação

- `npx next typegen` + `npx tsc --noEmit`: sem erros.
- `npx eslint src app scripts`: sem erros e sem warnings novos (só o aviso de versão do React do plugin).
- `next build` com as vars de restaurante: concluiu (`.next` apagado antes).
- `git diff origin/feat/indoor-v2 --stat -- src/theme src/components/ui`: vazio.
- `grep -rni whatsapp src/components/app-offline`: vazio.

### O que NÃO foi verificado

- Todo o roteiro de navegador (rotas, socket fechando, reconexão, escuro, formatos, medidas, evidência).

### Correções aplicadas em review

Só comentário. Com elas, o `AppOfflineLogo` e o `AppOfflineStatus` deixam de ser cópias byte a byte do client, mas a diferença fica só nessas linhas.

- `AppOffline.tsx:21` — sai o "como o `ScreenFrame`": o componente só existe no client.
- `AppOfflineLogo.tsx:43` — `(RN-07)` vira `(RF-02)`. A RN-07 do client é "não desenhar estado sem dado", e a RN-07 desta spec é "sem tempo real". Quem diz que o logo não monta sem URL aqui é a RF-02.
- `AppOfflineStatus.tsx:39` — "nenhuma das cinco variantes" vira "nenhuma das variantes": o `Badge` tem seis (`discount`, `offer`, `status`, `count`, `accent` e `chrome`), aqui e no client.

## Follow-ups identificados em review

- **(baixa) Toast `Conexão restabelecida` por cima da tela de fora do ar.** O `ToastProvider` e o `ConnectivityProvider` ficam acima do portão, de propósito (RF-07), e o `markOnline` mostra o toast de 4 s em toda volta da conexão. Na tela de fora do ar, ele aparece no pé, na altura do `powered by`, e ela não mostrou o "sem conexão" antes. A frase é verdadeira, e não há dano. Falta decidir, depois do roteiro de navegador, se o toast deve ser suprimido quando o portão está fechado.

### Validação no navegador

Ambiente: `next dev -p 3461` no checkout, API local (8095), stub de socket (3463), `/apps/**` por `page.route`. Evidência em `~/workspace/sgrande-delivery/.qa-evidence/139-indoor-app-states/141/`, scripts `141-*.mjs` em `.../scripts/`. Nenhum defeito achado, nenhum código alterado nesta rodada.

| Cenário | Resultado | Evidência |
|---|---|---|
| `online: false` em `/`, `/menu`, `/search`, `/cart`, `/board`, `/board/payment`, com `session` | A tela sozinha nas 6: `h1` "Brasa Punch está temporariamente fora do ar", 0 `button/a/nav/input`, sem "mesa não identificada" | `141-result-routes.json` (saída do script `141-run.mjs routes`) |
| O mesmo sem `session` | Mesma tela nas 6 rotas | idem |
| Socket depois da troca | O namespace `/board` desconecta no instante da troca (stub: `client namespace disconnect`, 0,1 s depois do `subscribe_channel`). O WebSocket do browser **não fecha**: o Manager é compartilhado com o `/client` (`RestaurantStateListener`, acima do portão), e o `/client` segue vivo. Zero requisição a `/boardMovements` depois da troca | log do stub; `141-run.mjs socket` |
| Sem logo | 0 `img`, sem círculo | `brand-sem-logo-390.png` |
| Sem título (app e restaurante) | "Estamos temporariamente fora do ar" | `brand-sem-titulo-390.png` |
| `online: true` / `environment: production` | Sem "fora do ar" no `body` | `141-run.mjs states` |
| `/apps` 404, sem resposta (hang, 5 s), abortado | App de hoje, sem "fora do ar" | idem |
| Sem `NEXT_PUBLIC_APP_ID` | App de hoje, 0 requisição a `/apps`, aviso no console | `141-novar.mjs` |
| Reconexão, no ar para fora do ar | O `/apps` é relido (1 para 2 requisições) e a tela entra; o toast aparece | `reconexao-fora-do-ar.mp4`, `reconnect-toast-390.png` |
| Reconexão, fora do ar para no ar | A tela sai, a sessão remonta: 1 `/boardMovements` novo e `connect /board` no stub | log do stub |
| Escuro | Fundo `rgb(31,7,3)`, título `rgb(245,241,239)`, corpo `rgb(172,162,159)` | `offline-dark-390x844.png` |
| `/sandbox/estados` | As 3 variações; console sem warning do `next/image` | `sandbox-estados-1280.png` |

Medidas (todas iguais nos dois títulos, o curto e o longo):

| Formato | Degrau | Logo | Respiro logo, selo, título, corpo | Corpo | Título | Rodapé da borda |
|---|---|---|---|---|---|---|
| 390 x 844 | celular | 84 + anel 2 | 14 / 14 / 14 | 270 | 26 px, 3 linhas (longo: 5) | 28 |
| 820 x 1180 | celular | 84 + anel 2 | 14 / 14 / 14 | 270 | 26 px, 1 linha (longo: 2) | 28 |
| 1180 x 820 | 1024 | 96 + anel 2 | 16 / 16 / 16 | 420 | 36 px, 1 linha (longo: 2) | 28 |

O título longo ("Churrascaria e Pizzaria Brasa Punch do Centro Histórico está temporariamente fora do ar") quebra sem cortar nem rolar na horizontal, e o rodapé não encosta no corpo, nos três formatos. Prints: `offline-normal-*.png` e `offline-longo-*.png` (`390x844`, `820x1180`, `1180x820`).

**Toast "Conexão restabelecida" por cima da tela (follow-up):** não cobre o `powered by` em nenhum formato. Contêiner do toast x texto do rodapé (topo-base em px): 390x844, toast 712-761 e rodapé 799-816; 820x1180, toast 1048-1097 e rodapé 1137-1151; 1180x820, toast 670-719 e rodapé 775-790. O toast fica 38 a 40 px acima do rodapé. Sem dano; a decisão de suprimi-lo fica com o follow-up.

### O que NÃO foi validado

- Sem MP4 do sentido inverso, só do no ar para fora do ar.
- O `next start`/build de produção não foi aberto no navegador; só o `next dev`.
- Mesa com sessão inválida (uuid inexistente) não foi exercitada; `session` ausente e válida, sim.
- O logo real vindo do bucket S3 não foi exercitado (rede): os testes usam data URI.

### Ajuste depois da validação (orquestrador, 2026-12-10)

- **`text-wrap: balance` no `Title` e no `Body`** (`AppOffline.tsx`). Os prints deixavam uma palavra sozinha na última linha: "conta." no corpo do tablet deitado e "ar" no título do celular. O nome do tenant varia, então um `<br>` fixo erraria. É a única divergência visual do port em relação ao client além do que a spec manda, e a `master` (#140) leva o mesmo ajuste.
- **Remedido** em 390×844 e 1180×820, com título curto e longo (`139-balance.mjs`): `text-wrap` computado `balance`, corpo em 3 linhas equilibradas, e as larguras de 270 e 420 mantidas. Prints: `.qa-evidence/139-indoor-app-states/141/balance-*.png`.
- `typegen` + `tsc`, `eslint` dos arquivos tocados, `prettier --check` e `next build` (12 páginas) passaram de novo depois do ajuste.
