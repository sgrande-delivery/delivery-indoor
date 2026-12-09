# 117 — Marca do app na redesign: cores, barra do tablet, conta e carrinho

**Issue:** [#117](https://github.com/sgrande-delivery/delivery-indoor/issues/117)
**Feature:** [Marca do app de mesa vinda do próprio app](../spec.md) — issue #112
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** shipped

## Objetivo

A redesign passa a ler a marca do app de mesa, `GET /apps/{NEXT_PUBLIC_APP_ID}`, com o restaurante como fallback campo a campo, como o `delivery-client` faz. As cores da folha de marca, o logo e o nome da barra do tablet e o nome da conta, do carrinho e do pagamento saem de um resolvedor só, `createBranding(app, restaurant)`, servido por um `useBranding()` que espera as duas leituras antes de pintar. Sem esta task, o corte da `feat/indoor-v2` para a `master` devolve a marca ao restaurante sem erro nenhum, e desfaz o que as tasks 01 a 03 (#114 a #116) entregam na `master`.

## Contexto

### Estado atual (`origin/feat/indoor-v2` `2ae54ab`)

- **A leitura do restaurante.** `fetchRestaurant()` faz `GET /restaurants` sem `try/catch` (`src/services/restaurant.ts:4-8`), e `useRestaurant()` o põe no React Query com `restaurantQueryKey = ['restaurant']` e `staleTime: Infinity` (`src/hooks/use-restaurant.ts:7-11`). É a única leitura de `/restaurants` da v2. Duas coisas a invalidam no meio da carga: o socket da cozinha (`src/hooks/use-restaurant-state-socket.ts:34`) e o envio do pedido (`src/components/cart/use-send-order.ts:145-148`).
- **O resolvedor.** `src/branding/branding.ts` é o port reduzido da task #34. Ele tem `BrandingSource = 'restaurant' | 'default'` (`:4`), `Branding` só com `palette` e `paletteSource` (`:11-14`), `firstColor` privada (`:16-18`), `createBranding(restaurant)` (`:28-36`), `resolveTenantPrimaryColor` (`:38-44`) e `defaultBranding` (`:46`). A fonte `'app'` saiu no port (task #34, `20-indoor-v2-foundation/tasks/34-theme-provider-runtime-brand.md:65`).
- **A cor fora de hex já cai no padrão.** `firstColor` filtra por `isHexColor` (`src/theme/palette.ts:26-28`, regex em `:18`), e `createBrandPalette` (`:135-140`) cai em `DEFAULT_PRIMARY_COLOR` / `DEFAULT_SECONDARY_COLOR` (`:15-16`), uma cor independente da outra. Isso vale desde a #34. Por isso a decisão pendente 3 da spec **não muda nada na v2** para a cor do restaurante. A pré-checagem das 8 lojas manuais é da #114, na `master`.
- **O `api`.** A instância é criada em `src/services/api.ts:5-8` com `baseURL: NEXT_PUBLIC_API` e `headers: { ...restaurantHeaders }`. O `restaurantHeaders` é um **objeto constante** com `x-restaurant-id: NEXT_PUBLIC_RESTAURANT_UUID` (`src/services/restaurant-header.ts:12-14`), e não a função `restaurantHeaders(restaurantId)` do client. A instância não toca `window` nem `localStorage`.
- **Os tratadores globais de erro.**
  - O `api` **tem** interceptor de resposta: `api.ts:10-13` → `apiErrorInterceptor` (`src/services/api-error-interceptor.ts:36-39`). Ele faz `console.error('[api] request failed: <status> <url>')` e rejeita de novo. Esse interceptor **vê** a falha de `/apps/{id}`, porque roda antes do `catch` do `fetchApp`. Ele só loga, e não mostra tela nem toast.
  - O `QueryClient` **não tem** tratador global: `src/App.tsx:18-24` só define `refetchOnWindowFocus: false`, `refetchOnReconnect: false` e `retry: 2`, sem `QueryCache`/`onError`.
  - O `ClientErrorReporter` (`app/layout.tsx:48`) escuta só `error` e `unhandledrejection` da janela (`src/components/error/client-error-reporter.tsx:46-61`).

  Como o `fetchApp` nunca rejeita, a query do app termina sempre em `success`. Nenhum desses caminhos vê uma query com erro, o `retry: 2` nunca dispara, e nada chega ao `/api/log`. O que sai no console numa falha são duas linhas: a do interceptor e a do próprio `fetchApp`.
- **A folha de marca.** `RestaurantBrandStyles` (`src/providers/theme/RestaurantBrandStyles.tsx:9-26`) monta as variáveis com `createBranding(restaurant ?? null)` (`:13`). Ele é o **primeiro filho** do `ThemeProvider` (`src/App.tsx:32-33`), acima da sessão e de qualquer portão, para a tela "sem mesa" e os estados de erro saírem com a marca (armadilha da #34).
- **Metadado de servidor.** Não existe na v2: `app/layout.tsx:16` só declara o favicon da plataforma, e não há `generateMetadata`. Por isso `og:*`, `<title>`, `theme-color` e manifest não são desta task (decisão pendente 1 da spec: só `master`).
- **Capa e descrição.** A v2 não tem superfície de capa nem de descrição da loja. Os `grep` 5 e 6 de Testes não acham `restaurant.cover`, `mobile_cover` nem `restaurant.description` em `src/` e `app/`.
- **`.env.production` da v2** tem só `NEXT_PUBLIC_API` e `NEXT_PUBLIC_SOCKET`. A `NEXT_PUBLIC_FIREBASE_APP_ID` que a RN-06 cita existe só no da `master`, porque a #39 tirou o Firebase daqui. Nenhuma variável com `APP_ID` existe hoje em `src/`, `app/` ou nos `.env*` desta branch.

### Inventário das leituras de marca (conferido nesta worktree)

O plan lista os pontos 14 a 18. O `grep` 6 de Testes achou mais quatro, todos o **nome** da loja exibido nas telas de pagamento da conta (19 a 22). A spec os cobre pelo critério "nenhum ponto mostra logo, capa, cor ou nome do restaurante" e pela RF-06 ("o nome mostrado como marca vem de `title`"). O "`<nome>` está fechado" da `master`, que a RF-06 já põe no `title`, é o mesmo uso da loja como sujeito que "Opções online habilitadas pela `<nome>`" tem aqui.

| # | Ponto | Lê hoje | Passa a ler |
|---|---|---|---|
| 14 | `src/providers/theme/RestaurantBrandStyles.tsx:10-13` | `createBranding(restaurant)`: as cores | `useBranding() ?? defaultBranding` |
| 15 | `src/components/shell/AppShell.tsx:125,145-150` → `TableTopBar.tsx:140-141` | `image.imageThumbUrl ?? image.imageUrl`, `name` e `restaurant.isPending` | `branding.logoThumbUrl`, `branding.title` e `branding === null` |
| 16 | `src/components/board/BoardHeader.tsx:57,64` | `name`, no subtítulo "nome · Mesa N" (`board-copy.ts:16-18`) | `branding.title` |
| 17 | `src/components/cart/CartTableRow.tsx:66,73` | `name`, em "Mesa N · nome" | `branding.title` |
| 18 | `app/sandbox/_components/BrandPanel.tsx:6,101-102,111` | a fonte das cores e as cores cruas do restaurante | a fonte resolvida das três origens (mudança 11) |
| 19 | `src/components/board-payment/card/PhoneCardStep.tsx:54,56` | `name`, no subtítulo "nome · Mesa N" do passo do cartão no celular (`pix-copy.ts:10-14`) | `branding.title` |
| 20 | `src/components/board-payment/card/CardPanel.tsx:17,30` | `name`, no mesmo subtítulo, no painel do tablet | `branding.title` |
| 21 | `src/components/board-payment/options/PaymentMethodSection.tsx:54-56` | `name`, em "Opções online habilitadas pela `<nome>`" (`board-payment-copy.ts:13-14`) | `branding.title` |
| 22 | `src/components/board-payment/steps/charge-step.ts:77,93` | `name`, no `storeName` que `PhoneChargeStep.tsx:61` e `PaymentPanel.tsx:29` mostram no subtítulo da espera | `branding.title` |

**Ficam no restaurante, porque não são marca:** `src/components/cart/use-send-block.ts:23,29` (`is_kitchen_open`) e `src/components/cart/CartFooter.tsx:62,122` (se o restaurante já foi lido, para não repetir o aviso de cozinha fechada).

**Não lê marca, mas parece que lê:**
- `ErrorPage` tem a prop `brand` (`src/components/error/ErrorPage.tsx:18-21,171`), que veio do client. **Nenhum chamador a passa** (`RouteErrorState.tsx:56`, `app/global-error.tsx:44`, `app/not-found.tsx:10`).
- As imagens de produto (`BoardItemThumb.tsx:44`, `CartItemThumb`, `ProductCard`) são do catálogo.

### O contrato

`GET {NEXT_PUBLIC_API}apps/{NEXT_PUBLIC_APP_ID}`, com `x-restaurant-id: <UUID da loja>`.

- **Rota.** Na `delivery-api` @ `daa9c8372`, `app/Modules/RestaurantApp/routes/client-routes.php:10`, atrás só do `RestaurantMiddleware` (`:8`). O `ShowAppController` passa o id e a loja do middleware ao `ShowClientAppUseCase`, que busca por id e confere `restaurant_id`.
- **Saída: `ClientAppOutput`**, com 17 campos na ordem de declaração:

```
id: string                      kind: 'delivery' | 'mesa'          online: boolean
environment: 'production' | 'test'                                version: number
title, description, primary_color, secondary_color,
logo_url, cover_desktop_url, cover_mobile_url, splash_url: string | null
icon_background, splash_background: 'auto' | 'white' | 'light' | 'dark'   (nunca null; padrão 'auto')
path: string | null             full_subdomain: string | null      ('<sub>.<apex>', sem esquema)
```

- **Erro.** App de outra loja, inexistente ou com id malformado: **404** `{"error":"app not found","status_code":404,"detail":[],"internal_code":"app_not_found"}`. Sem o header, o middleware responde 404 `restaurant not found`.
- **Medido.**
  - Na fonte (`ClientAppOutput.php:12-44`, `ShowClientAppUseCase.php:28-37`, enums `AppKindEnum`, `AppEnvironmentEnum` e `AppBrandBackgroundEnum`).
  - Na resposta da API local (porta 8095, 2026-12-08), com a loja 1 e o app `delivery` dela: os 17 campos, `icon_background: "auto"` e `logo_url` no S3 da biblioteca de imagens (`https://s3.sa-east-1.amazonaws.com/sg-delivery/upload/images/…`). O 404 também foi medido, com o app de outra loja e com um id que não é UUID.

  **Bate com o plan, e não há divergência de contrato.** A única diferença é de **tipo**, não de rota: o `App` do client declara `icon_background` e `splash_background` como `AppBrandBackground | null`, e a API nunca os manda nulos. Aqui o tipo segue a API (mudança 1).

### Requisitos cobertos

- **RF-01** (a parte do navegador: uma leitura por carga), **RF-02**, **RF-03** e **RF-08**.
- **RF-04**, no único logo da v2, que é a barra do tablet. **RF-06**, no nome. A v2 não tem descrição na tela.
- **RN-01** a **RN-04**, **RN-06** a **RN-12**.
- **RN-05:** o build inlina só o **id**, e a marca é lida a cada carga.

### Referência de design

Não há protótipo: nenhuma tela muda de layout, copy ou estado (spec, "Referência de design"). A anatomia da barra continua a de `design-system/components/TableTopBar/README.md:5`: logo de 36 (`shell-metrics.ts:21-22`, raio 11, `object-fit: cover` em `TableTopBar.tsx:55-61`) e nome em display 15/800. O logo do app ocupa a mesma caixa (RN-12): uma proporção diferente é recortada, e não muda o layout.

### Enquanto a marca não resolveu

`useBranding()` devolve `null` até as duas queries saírem de `pending`. Cada consumidor faz o que já faz hoje enquanto `useRestaurant()` carrega, só que por mais tempo: até a mais lenta das duas, e não até o `/restaurants`.

| Consumidor | Enquanto `null` (igual a hoje com o restaurante `pending`) | Resolvida sem nada (restaurante com erro e sem app) |
|---|---|---|
| Folha de marca (14) | `defaultBranding`: `#FF5A1F` e as superfícies estáticas, o mesmo CSS do SSR | `createBranding(null, null)`, igual ao padrão |
| Barra do tablet (15) | skeleton de logo e de nome (`TableTopBar.tsx:131-137`) | quadrado neutro, sem nome (`:140-141`), como hoje com o restaurante em erro |
| Conta, celular (16) | "Mesa N", sem nome | "Mesa N" |
| Carrinho (17) | "Mesa N", sem nome | "Mesa N" |
| Pagamento (19, 20, 22) | "Mesa N" no subtítulo | "Mesa N" |
| Pagamento, nota (21) | "Opções online habilitadas pela loja" | o mesmo |
| Sandbox (18) | "marca: pendente", amostras do padrão | "marca: resolvida", origens "default do design" |

O `/restaurants` com falha leva os `retry: 2` do `QueryClient` até sair de `pending`. Nesse intervalo a marca do app espera também, mesmo já lida. É o custo da RN-09, e é aceito.

### Decisões

1. **`fetchApp` resolve `null` e nunca rejeita** (decisão arquitetural do plan). Por isso a query do app não tem retry. Uma falha transitória de `/apps/{id}` vale para a carga inteira, que sai com a marca do restaurante, como no client. Recarregar tenta de novo.
2. **`useApp` não tem `enabled`.** A query roda sempre, e sem a variável o `fetchApp` devolve `null` **sem requisição**. A RN-07 pede que ela não dependa da mesa, e uma query desabilitada fica em `pending` para sempre no React Query 5 (armadilha abaixo).
3. **`useBranding(): Branding | null`.**
   - `null` quer dizer "ainda não dá para pintar".
   - Resolvido quer dizer `!restaurant.isPending && !app.isPending`. A do app conta como terminada também quando "falha", porque ela devolve `null` com `status: 'success'`.
   - A marca usa `restaurant.data ?? null` em qualquer status. Uma releitura que falha (`status: 'error'` com `data` preservado) não derruba a marca para o padrão.
4. **O `Branding` da v2 continua reduzido** ao que a v2 desenha: `palette`, `paletteSource`, `title` e `logoThumbUrl`.
   - **Não vêm** `app`, `description`, `coverDesktopUrl`, `coverMobileUrl`, `splashUrl`, `iconBackground`, `splashBackground`, `siteUrl`, `online` e `testing`, porque nenhuma superfície da v2 os lê.
   - Quando uma superfície nova precisar de algum deles, o campo vem do client com o mesmo nome e a mesma regra.
   - O sandbox lê o app cru pelo `useApp()`, não pelo `Branding`.
5. **O logo da v2 é `logoThumbUrl`, não `logoUrl`:** `logo_url` do app → `image.imageThumbUrl` → `image.imageUrl` da loja. É o que `AppShell.tsx:148` faz hoje para o slot de 36px.
   - **O nome é o mesmo da `master`** (task #114), onde `logoThumbUrl` é o campo só do indoor e `logoUrl` guarda a regra do client (`logo_url` → `image.imageUrl`, sem miniatura). Chamar de `logoUrl` uma regra diferente da do client quebraria a RN-11: o sync com o client deixaria de ser diff de campos. A v2 não desenha o logo cheio, então não traz `logoUrl`; quando uma superfície precisar, ele vem do client com a regra de lá.
   - O `logo_url` do app é a imagem cheia, porque a API não manda miniatura do app.
   - A `firstText` troca o `??` de hoje por "texto não vazio". Uma miniatura `""` cai para a imagem cheia, e não vira `<img src="">` (RN-03).
   - A prop `logoUrl` do `TableTopBar` mantém o nome; muda só o que o `AppShell` passa nela.
6. **Todo nome de loja exibido vem de `branding.title`**, inclusive os pontos 19 a 22. Os nomes locais (`storeName` em `ChargeStep`, o parâmetro de `describeBoardSubtitle` e de `pixCopy.storeLine`) ficam como estão. Muda só a origem.
7. **`RestaurantBrandStyles` mantém o nome**, porque a RF-08 da spec o cita assim. Muda o que ele lê.
8. **Cor fora de hex cai no padrão** (decisão pendente 3, default, já que o PR da spec mergeou sem comentário). Na v2 isso já é assim para o restaurante (Estado atual). Para o app, a API valida hex na gravação, e o `isHexColor` cobre o que vier de outra origem, como uma fixture de teste.
9. **O sandbox não lê campo de marca do restaurante.** Ele descreve cada origem passando-a sozinha pelo resolvedor: `createBranding(app, null)` e `createBranding(null, restaurant)`. Assim o `grep` da RN-04 fecha sem exceção em `app/` (mudança 11).

### Armadilhas

- **`process.env.NEXT_PUBLIC_APP_ID` lido literalmente**, nunca desestruturado nem por `process.env[nome]`. Só a forma literal é inlinada no bundle do navegador. Qualquer outra vira `undefined` no cliente, e a marca cai no restaurante **sem erro**. O valor entra no build: trocar o id no projeto Vercel exige novo deploy, mas trocar a marca no app não exige (RN-05).
- **Não pôr `NEXT_PUBLIC_APP_ID` no `.env.production`** (RN-06): toda loja pediria o mesmo app e receberia 404.
- **Query desabilitada é `pending` para sempre.** `enabled: Boolean(appId)` parece economizar, mas deixa `useBranding()` em `null` eterno nos 8 projetos sem a variável: a barra fica em skeleton e a cor no padrão.
- **`isPending`, não `isFetching` nem `isLoading`.** O socket da cozinha e o envio do pedido invalidam o restaurante no meio da carga. Esperar `isFetching` voltaria a marca para `null`, e a barra para o skeleton, a cada mudança da cozinha.
- **Do `fetchApp` do client não vêm o `cache()` do React**, que é do App Router no servidor, **nem o `{ headers: restaurantHeaders(restaurantId) }`**. Aqui o `restaurantHeaders` é objeto, não função (o `tsc` acusa), e o header já vem da instância.
- **Comentário do client não vem junto.** O `App` do client documenta `AppEnvironment` com a RN-07 e a api#679 de lá. A review da #40 já tirou comentários assim de um port.
- **O logo continua `<img>`, não `next/image`.** O `next.config.ts:5` só libera `s3.sa-east-1.amazonaws.com/sg-delivery/**`, e o `logo_url` é texto livre da API. Hoje ele está nesse bucket, mas nada garante isso.
- **A folha de marca continua o primeiro filho do `ThemeProvider`** (`App.tsx:33`). O `useBranding()` não depende da sessão, então a tela "sem mesa" sai com a marca do app (RN-07).
- **`src/theme/` e `src/components/ui/` não se editam.** O `isHexColor` e o `createBrandPalette` são importados de `src/theme/palette`, como hoje.

## Mudanças

### 1. O tipo do app

`src/types/app.ts` (novo). Port de `src/types/app.ts` do client @ `226c7e9f` (`:1-33`), com os 17 campos. O tipo descreve a rota inteira, mesmo os campos que a v2 não lê (rule `busca-de-dados`, "Tipos"):

```ts
export type AppKind = 'delivery' | 'mesa';

export type AppEnvironment = 'test' | 'production';

export type AppBrandBackground = 'auto' | 'white' | 'light' | 'dark';

export interface App {
  id: string;
  kind: AppKind;
  online: boolean;
  environment: AppEnvironment;
  version: number;
  title: string | null;
  description: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  logo_url: string | null;
  cover_desktop_url: string | null;
  cover_mobile_url: string | null;
  splash_url: string | null;
  icon_background: AppBrandBackground;
  splash_background: AppBrandBackground;
  path: string | null;
  full_subdomain: string | null;
}
```

Duas diferenças em relação ao client, ambas a favor do contrato:
- `icon_background` e `splash_background` sem `| null`, porque a API nunca os manda nulos.
- `AppBrandBackground` como união literal, sem a constante `appBrandBackgrounds`. Lá ela serve ao `resolveBrandBackground`, que aqui não vem.

### 2. A leitura do app

`src/services/app.ts` (novo). Tradução de `src/services/server/app.ts` do client @ `226c7e9f` (`:6-32`), sem parâmetro e sobre o `api` de `src/services/api.ts`:

```ts
import { isAxiosError } from 'axios';
import { api } from 'src/services/api';
import { App } from 'src/types/app';

function describeError(error: unknown): string;   // como o client: "status <n>, <message>" ou "status sem resposta, …"

export async function fetchApp(): Promise<App | null> {
  const appId = process.env.NEXT_PUBLIC_APP_ID;

  if (!appId) {
    console.warn('branding: NEXT_PUBLIC_APP_ID não definida, a marca cai no fallback do restaurante');
    return null;
  }

  try {
    const response = await api.get<App>(`/apps/${appId}`);

    return response.data;
  } catch (error) {
    console.error(
      `branding: falha ao carregar o app ${appId} (${describeError(error)}), a marca cai no fallback do restaurante`
    );
    return null;
  }
}
```

- **Sem a variável:** `console.warn` e `null`, **sem requisição** (RN-02, como em `app.ts:17-20` do client).
- **Falha** (404 `app_not_found`, 5xx ou rede): `console.error` com o status e `null`. Não há tela, toast nem rejeição. O interceptor do `api` também loga a sua linha (Estado atual).
- **Nunca rejeita.** É o que torna o fallback da RN-02 estrutural.

### 3. O hook do app

`src/hooks/use-app.ts` (novo), no formato de `src/hooks/use-restaurant.ts:1-11`:

```ts
'use client';

export const appQueryKey = ['app'] as const;

export function useApp(): UseQueryResult<App | null> {
  return useQuery({ queryKey: appQueryKey, queryFn: fetchApp, staleTime: Infinity });
}
```

- `staleTime: Infinity` dá uma leitura por carga (RF-01). Montar consumidor novo ou trocar de rota não relê.
- **Sem `enabled`** (decisão 2), e sem relação com a sessão (RN-07).
- `queryFn` devolve `null`, nunca `undefined`, que o React Query 5 recusa.

### 4. O resolvedor com a fonte `app`

`src/branding/branding.ts` (alterado). Volta a ser o `createBranding(app, restaurant)` do client @ `226c7e9f` (`:5-10`, `:65-85`, `:87-110`, `:112-120`), reduzido aos campos da decisão 4:

```ts
import { BrandPalette, createBrandPalette, isHexColor } from 'src/theme/palette';
import { App } from 'src/types/app';
import { Restaurant } from 'src/types/restaurant';

export type BrandingSource = 'app' | 'restaurant' | 'default';

export interface BrandingPaletteSource {
  primary: BrandingSource;
  secondary: BrandingSource;
}

export interface Branding {
  palette: BrandPalette;
  paletteSource: BrandingPaletteSource;
  title: string | null;
  logoThumbUrl: string | null;
}

function firstColor(...candidates: (string | null | undefined)[]): string | null;   // sem mudança (:16-18)
function firstText(...candidates: (string | null | undefined)[]): string | null;    // do client (:69-73): não vazio, com trim
function resolveColorSource(appColor?: string | null, restaurantColor?: string | null): BrandingSource; // do client (:75-85)

export function createBranding(app: App | null, restaurant: Restaurant | null): Branding;
export function resolveTenantPrimaryColor(branding: Branding): string | null;   // sem mudança (:38-44)
export const defaultBranding: Branding = createBranding(null, null);
```

`createBranding`:

- `palette`: `createBrandPalette(firstColor(app?.primary_color, restaurant?.primary_color), firstColor(app?.secondary_color, restaurant?.secondary_color))`;
- `paletteSource`: `resolveColorSource(app?.primary_color, restaurant?.primary_color)` e o mesmo para a secundária;
- `title`: `firstText(app?.title, restaurant?.name)`;
- `logoThumbUrl`: `firstText(app?.logo_url, restaurant?.image?.imageThumbUrl, restaurant?.image?.imageUrl)`, com o comentário de uma linha da decisão 5.

Continua módulo puro, sem React. `firstColor`, `firstText` e `resolveColorSource` continuam privadas, como no client.

### 5. A marca resolvida

`src/hooks/use-branding.ts` (novo):

```ts
'use client';

export function useBranding(): Branding | null {
  const restaurant = useRestaurant();
  const app = useApp();
  const isResolved = !restaurant.isPending && !app.isPending;
  const restaurantData = restaurant.data ?? null;
  const appData = app.data ?? null;

  return useMemo(
    () => (isResolved ? createBranding(appData, restaurantData) : null),
    [isResolved, appData, restaurantData]
  );
}
```

As duas queries correm em paralelo desde a primeira montagem, então o app não acrescenta espera em série (RN-09). O `structuralSharing` do React Query mantém a referência de `data` quando a releitura do restaurante não muda nada, e o `useMemo` não recalcula a paleta. Não há contexto por cima: o cache do React Query já é o estado compartilhado, a mesma razão da #34 para não trazer o `BrandingProvider` do client.

### 6. As cores

`src/providers/theme/RestaurantBrandStyles.tsx` (alterado):

```diff
-import { createBranding, resolveTenantPrimaryColor } from 'src/branding/branding';
-import { useRestaurant } from 'src/hooks/use-restaurant';
+import { defaultBranding, resolveTenantPrimaryColor } from 'src/branding/branding';
+import { useBranding } from 'src/hooks/use-branding';
 …
-  const { data: restaurant } = useRestaurant();
+  const branding = useBranding();

   const styles = useMemo(() => {
-    const branding = createBranding(restaurant ?? null);
-    const tenantPrimaryColor = resolveTenantPrimaryColor(branding);
+    const resolved = branding ?? defaultBranding;
+    const tenantPrimaryColor = resolveTenantPrimaryColor(resolved);
     …
-    return createBrandGlobalStyles(branding.palette, tenantPrimaryColor, { … });
-  }, [restaurant]);
+    return createBrandGlobalStyles(resolved.palette, tenantPrimaryColor, { … });
+  }, [branding]);
```

- A folha passa **direto** do padrão para a marca resolvida (RN-09), e nunca pinta a cor do restaurante antes da do app.
- Com a primária vinda do app, `resolveTenantPrimaryColor` a devolve e as superfícies são calculadas dela (`resolveScaleSurfaces`), como hoje com a do restaurante.
- Continua sempre renderizando, e o CSS do SSR continua o padrão.

### 7. A barra do tablet

`src/components/shell/AppShell.tsx` (alterado):

```diff
-import { useRestaurant } from '@/hooks/use-restaurant';
+import { useBranding } from '@/hooks/use-branding';
 …
-  const restaurant = useRestaurant();
+  const branding = useBranding();
 …
-  const image = restaurant.data?.image;
   const brand = {
-    name: restaurant.data?.name ?? null,
-    logoUrl: image?.imageThumbUrl ?? image?.imageUrl ?? null,
-    isLoading: restaurant.isPending,
+    name: branding?.title ?? null,
+    logoUrl: branding?.logoThumbUrl ?? null,
+    isLoading: branding === null,
   };
```

`src/components/shell/TableTopBar.tsx` (alterado): só o comentário de `:16`, que passa a dizer "`null` quando nem o app nem a loja têm logo". A barra não lê dado, então o desenho e as props ficam como estão.

### 8. A conta

`src/components/board/BoardHeader.tsx` (alterado): `useRestaurant()` (`:8`, `:57`) vira `useBranding()`, e `:64` passa `branding?.title` ao `describeBoardSubtitle`.

### 9. O carrinho

`src/components/cart/CartTableRow.tsx` (alterado): `useRestaurant()` (`:6`, `:66`) vira `useBranding()`, chamado antes do retorno antecipado de `:68-70`, e `:73` passa a ser:

```ts
const title = branding?.title ? `${table} · ${branding.title}` : table;
```

### 10. O pagamento da conta

O nome vem de `branding?.title ?? null` nos quatro pontos, e `useRestaurant` sai do import de cada um:

- `src/components/board-payment/card/PhoneCardStep.tsx:6,54,56`;
- `src/components/board-payment/card/CardPanel.tsx:5,17,30`;
- `src/components/board-payment/options/PaymentMethodSection.tsx:5,54-56`. O `.trim()` de `:55` sai, porque a `firstText` já devolve texto aparado ou `null`;
- `src/components/board-payment/steps/charge-step.ts:3,77,93`, que alimenta o `storeName` de `PhoneChargeStep.tsx:61` e de `PaymentPanel.tsx:29`.

### 11. O sandbox de marca

`app/sandbox/_components/BrandPanel.tsx` (alterado). Mostra a origem resolvida das três fontes, sem ler campo de marca do restaurante (decisão 9):

- **Status:** o da query do restaurante, o da query do app e a marca ("pendente" com `useBranding() === null`, "resolvida" quando não).
- **O app:** `nulo (sem NEXT_PUBLIC_APP_ID, ou a leitura falhou; ver o console)` quando `useApp().data` é `null`; senão `kind` e `id`.
- **"1. app — …"**: as duas cores de `createBranding(app, null)`, cada uma mostrada só se a origem dela for `'app'`, senão "ausente ou inválida".
- **"2. restaurante — …"**: o mesmo com `createBranding(null, restaurant)` e a origem `'restaurant'`.
- **"3. default do design — …"**: `DEFAULT_PRIMARY_COLOR` e `DEFAULT_SECONDARY_COLOR`, como hoje (`:114`).
- **A frase "Cada cor resolve independente…"** (`:117-118`) lê o `paletteSource` da marca resolvida. `sourceLabels` (`:60-63`) ganha `app: 'app'`, e o `Record<BrandingSource, string>` obriga.
- **Duas linhas novas:** "título: …" e "logo: …", com o `title` e o `logoThumbUrl` resolvidos, ou "ausente".
- **As amostras** usam `useBranding() ?? defaultBranding`, para mostrarem o que a folha aplica em cada momento. A comparação "amostra em JS × botão por variável CSS" continua valendo, porque as duas leem a mesma marca.

### 12. Documentação da v2

- **`CLAUDE.md`, "O fluxo da mesa"** (`:57`), com as colunas alinhadas:

  ```diff
  -   ├── GET /restaurants                      tema, cores, is_open, is_kitchen_open
  +   ├── GET /restaurants                      is_open, is_kitchen_open; a marca quando o app não tem
  +   ├── GET /apps/{NEXT_PUBLIC_APP_ID}        a marca: cores, logo e nome (sem a variável, não sai)
  ```

- **Skill `contratos-externos`** (`.claude/skills/contratos-externos/SKILL.md`):
  - na linha de `GET /restaurants` (`:20`), "tema, cores" vira "fallback da marca";
  - entra a seção "O app de mesa (a marca)", depois da tabela de `:18-29`, com o contrato deste arquivo (rota, header, 17 campos, nulabilidade, 404 `app_not_found`, medido em `daa9c8372` e na API local em 2026-12-08). Ela registra ainda que a rota não é v1 nem v2 (RN-10), que o id vem só do ambiente do projeto Vercel e nunca do `.env.production` (RN-06), e quem consome (`fetchApp` → `useApp` → `useBranding`).
- **Skill `modelo-de-design`** (`.claude/skills/modelo-de-design/SKILL.md:32`). "A cor da marca não é fixa" passa a dizer que `primary.main` vem do app (`GET /apps/{NEXT_PUBLIC_APP_ID}`, `primary_color`), com fallback para `restaurant.primary_color` e, sem cor válida nos dois, para `#FF5A1F`. A resolução é do `createBranding(app, restaurant)`. O resto do parágrafo fica.
- **`design-system/README.md:44`.** "A marca é do restaurante (`restaurant.primary_color`)" vira "a marca é do app de mesa, com fallback para a do restaurante".
- **`design-system/components/TableTopBar/README.md:10`.** "A marca é a do restaurante (`app.logo`)" vira "a marca é a do app de mesa (`logo_url` e `title`), com fallback para o logo e o nome da loja, nunca a da plataforma".
- **Premissas superadas, em nota curta e datada** ("> **Superado pela #112 (2026-12-08).** …"), sem reescrever o histórico:
  - em `.claude/sdd/20-indoor-v2-foundation/plan.md`, logo abaixo de `:11` ("não existe recurso de app"). A nota diz que o recurso existe desde a delivery-api#2044, que a decisão "Sem `loadBoot`" de `:36` continua (o boot segue de cliente, sem metadata de servidor) e que ele passa a ter três leituras, e não duas. Ela também diz que as menções em `tasks/37-*.md:86` e `tasks/38-*.md:80` caem pelo mesmo motivo;
  - em `.claude/sdd/20-indoor-v2-foundation/tasks/34-theme-provider-runtime-brand.md`, logo abaixo de `:72` ("**Não vem:** … `fetchApp`, `src/types/app.ts` …"). A nota diz que `fetchApp`, `src/types/app.ts` e a fonte `'app'` do `createBranding` (`:65`) vieram pela #117, e que o resto da lista continua de fora.

## Testes

Não há suíte automatizada. A verificação é manual e reprodutível.

**Estáticos:**

1. `npx next typegen`, numa árvore limpa, e depois `npx tsc --noEmit`: sem erros.
2. `npx eslint src app scripts`: nenhum erro novo em relação à `origin/feat/indoor-v2`.
3. **Build sem a variável:** `NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` conclui, e `grep -rn "NEXT_PUBLIC_APP_ID" .next/static` sai vazio.
4. **Build com a variável:** `NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad NEXT_PUBLIC_APP_ID=<id do app de mesa do pré-requisito> npx next build` conclui, e `grep -rl "<id>" .next/static` acha o chunk com o id inlinado.

   **Não abra no navegador** o `next start` desses builds: `next build` carrega o `.env.production` e aponta para a API de produção (`CLAUDE.md`).
5. **RN-04**, as cinco leituras que a spec cita:

   ```bash
   grep -rnE "restaurant[A-Za-z]*(\.data)?\??\.(primary_color|secondary_color|image|cover|mobile_cover)\b" src app | grep -v '^src/branding/'
   ```

   Sai vazio. Hoje acha `src/components/shell/AppShell.tsx:145` e `app/sandbox/_components/BrandPanel.tsx:111`.
6. **O nome (RF-06):**

   ```bash
   grep -rnE "restaurant[A-Za-z]*(\.data)?\??\.(name|description)\b" src app | grep -v '^src/branding/'
   ```

   Sai vazio. Hoje acha 7 linhas: os pontos 15, 16, 17, 19, 20, 21 e 22.
7. `grep -rln "useRestaurant()" src app | sort` dá exatamente `app/sandbox/_components/BrandPanel.tsx`, `src/components/cart/CartFooter.tsx`, `src/components/cart/use-send-block.ts` e `src/hooks/use-branding.ts`.
8. `grep -rn "NEXT_PUBLIC_APP_ID" src app .env.production` acha só `src/services/app.ts`.
9. `git diff --stat origin/feat/indoor-v2 -- src/theme src/components/ui package.json .env.production` sai vazio.

**Pré-requisitos do navegador:**

- **API local** respondendo `GET /apps/{id}`. A rota está na `v3.22.0`, e foi conferida em 2026-12-08 na API da porta 8095 (memória do harness de QA).
- **Um app de mesa da loja 1** (`restaurant_apps`, `kind = 'mesa'`, `restaurant_id = 1`) com marca diferente da loja.
  - **Em 2026-12-08 o banco de dev local não tem nenhum app `mesa`.** A loja 1 tem só o app `delivery` `01a0b046-55da-7040-a186-6ece83393646`, com as mesmas cores da loja.
  - Crie o registro pelo caminho que a API oferece. Na falta dele, use um `INSERT` de fixture com id de `SELECT UUID()`, conferindo as colunas `NOT NULL` com `SHOW COLUMNS FROM restaurant_apps`. **Não reaproveite id de outro registro.**
  - Valores sugeridos, porque os efeitos deles já estão medidos na tabela da #34: `primary_color = '#1f6feb'`, `secondary_color = '#f5ec00'`, um `title` diferente do nome da loja, e `logo_url` com a `imageUrl` de **outra** imagem da loja 1 (tabela `images`), que não seja o logo do restaurante.
  - Confira antes: `curl -H 'x-restaurant-id: 38691b7e-6dbe-46e6-97a0-971147ac02ad' <API>/apps/<id>` responde 200 com `"kind":"mesa"`.
  - Registre o id em "Implementação" e apague a fixture no fim.
- **Uma movimentação aberta da loja 1:** `SELECT id FROM board_movements WHERE restaurant_id = 1 AND is_open = 1 ORDER BY created_at DESC LIMIT 1;`.
- **O dev server**, numa porta livre:

  ```bash
  NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad \
  NEXT_PUBLIC_API=<API local>/api/client/ NEXT_PUBLIC_SOCKET=<socket local> \
  NEXT_PUBLIC_APP_ID=<id do app de mesa> yarn dev -p 3461
  ```

  O `next dev` não lê o `.env.production`. O `.env.development` do checkout principal não existe na worktree.

**Roteiro.** Use três formatos: celular (390 × 844), tablet em pé (820 × 1180) e tablet deitado (1180 × 820). Cada cenário roda com `/?session=<uuid>` e também **sem mesa** (`/` com o `sessionStorage` limpo).

1. **App com marca diferente da loja.**
   - **Network:** uma `GET …/apps/<id>`, com `x-restaurant-id: 38691b7e-…` e status 200, e uma `GET …/restaurants`. Navegar por Cardápio, Busca, Sacola e Conta não acrescenta nenhuma das duas; a volta da conexão relê as duas, e uma releitura que falha mantém a marca.
   - **Cores:** no `<html>`, `--mui-palette-primary-main` é `#1F6FEB`. O botão primário é `#1F6FEB` com texto branco, o fundo é `#E5F6FF` e o divisor `#CBDFFF`.
   - **Tablet:** a barra mostra o `logo_url` do app (confira o `src` do `<img>`), em 36 × 36 com o recorte de hoje, e o `title` do app.
   - **Telas:**
     - `/board` no celular: "`<title>` · Mesa N";
     - `/cart`: "Mesa N · `<title>`";
     - `/board/payment` no celular: "Opções online habilitadas pela `<title>`", e o subtítulo dos passos de Pix e cartão é "`<title>` · Mesa N". Se a API local não servir as opções de pagamento da loja 1, use as fixtures da #61 por *Override content*.
   - **Sem mesa:** a tela sai nas cores do app, e no tablet a barra mostra o logo e o título do app ao lado de "Sem mesa identificada".
   - **`/sandbox`:** as duas cores com origem "app", título e logo do app, e os status `success`.
2. **App com `logo_url` nulo:** `UPDATE restaurant_apps SET logo_url = NULL WHERE id = '<id>'`, e F5. A barra mostra a **miniatura do logo da loja**, e as cores e o título continuam os do app.
3. **Cada campo resolve sozinho (RN-03).** São duas variações, cada uma desfeita no fim:
   - `title = '   '`: o nome vira o da loja, e as cores continuam do app;
   - `primary_color = 'azul'`: a primária vira `#F4744F`, a da loja, e o sandbox mostra a origem "restaurante" na primária e "app" na secundária.
4. **Sem a variável.**
   - Reinicie o dev server sem `NEXT_PUBLIC_APP_ID`.
   - **Nenhuma requisição a `/apps/`** na aba Network, e um `console.warn` "branding: NEXT_PUBLIC_APP_ID não definida…".
   - A tela é **idêntica** à da `origin/feat/indoor-v2`: primária `#F4744F` com texto `#1C1714`, fundo `#FFEDE5`, logo e nome da loja.
   - **Prints de antes e depois**, nos três formatos, de `/`, `/board` e `/cart` com mesa.
   - O sandbox mostra "app: nulo" e as origens "restaurante".
5. **Falhas, sem tela de erro.**
   - **App de outra loja:** `NEXT_PUBLIC_APP_ID=01a01145-c8f7-715b-9bb9-f7d47ff0e9b9`, que é o app `delivery` da loja 2 no banco de dev local (medido em 2026-12-08). A requisição responde 404 `app_not_found`, e a marca é a da loja.
     - O console mostra `[api] request failed: 404 /apps/…`, do interceptor, e `branding: falha ao carregar o app … (status 404, …)`.
     - Sai **uma** requisição a `/apps/`, sem retry.
     - Não há tela de erro nem toast, e não sai `POST /api/log`.
   - **Erro do servidor e rede:** com Playwright, `page.route('**/apps/**')` respondendo 500, e depois `route.abort()`. O resultado é o mesmo, com "status 500" e depois "status sem resposta".
6. **Sem quadro com a cor da loja (RN-09).**
   - **O roteiro:** Playwright, com `page.route('**/apps/**')` atrasando a resposta em 3 s. Um `addInitScript` amostra `getComputedStyle(document.documentElement).getPropertyValue('--mui-palette-primary-main')` a cada quadro, até 1 s depois das duas respostas.
   - **Esperado:** a sequência de valores distintos é só `#FF5A1F` → `#1F6FEB`, **nunca** `#F4744F`. A barra do tablet fica no skeleton durante os 3 s e vai direto para o logo e o título do app, sem o nome da loja no meio.
   - **O inverso:** repetir atrasando `**/restaurants`. A sequência é a mesma.
   - **Releitura que falha:** carga com o app → `context.setOffline(true)` → `page.route('**/apps/**')` respondendo 500 → `setOffline(false)`. Cor e logo do app continuam.
   - **Evidência:** vídeo MP4 deste passo, e prints dos passos 1 a 5.

## Critérios de aceitação

- [x] `src/types/app.ts` declara os 17 campos de `ClientAppOutput`, com `icon_background` e `splash_background` não nulos.
- [x] `fetchApp()` não recebe parâmetro, usa o `api` de `src/services/api.ts` e nunca rejeita. Sem `NEXT_PUBLIC_APP_ID`, faz `console.warn` e devolve `null` sem requisição. Na falha, faz `console.error` com o status e devolve `null`.
- [x] `useApp()` sem `enabled`, com `staleTime: Infinity`: uma `GET /apps/{id}` por carga com `x-restaurant-id` e o UUID (mais uma releitura na volta da conexão, como o `/restaurants`, e uma releitura que falha mantém o app em cache), e nenhuma sem a variável.
- [x] `createBranding(app, restaurant)` resolve cada campo sozinho, pela regra do client: cor hex do app → do restaurante → padrão, e texto não vazio do app → do restaurante. O `logoThumbUrl` passa pela miniatura da loja antes da imagem cheia.
- [x] `useBranding()` devolve `null` até as duas queries saírem de `pending`, e uma releitura do restaurante não o devolve a `null`.
- [x] Com o app de mesa de marca diferente: cores, logo e nome do app no cardápio, na busca, no carrinho, na conta, no pagamento e no "sem mesa", nos três formatos, sem nenhum logo, cor ou nome da loja.
- [x] Com `logo_url` nulo, a barra mostra a miniatura do logo da loja e o resto do app.
- [x] Sem `NEXT_PUBLIC_APP_ID`, nenhuma requisição a `/apps/`, e a tela é idêntica à da `origin/feat/indoor-v2`, com prints de antes e depois.
- [x] Com o app de outra loja (404), 500 ou rede fora: a marca da loja, sem tela de erro nem toast, com `console.error` do status, e sem `POST /api/log`.
- [x] Na carga, `--mui-palette-primary-main` passa do padrão direto para a cor do app, sem um quadro com a cor da loja, com qualquer uma das duas respostas atrasada.
- [x] Os `grep` 5 e 6 de Testes saem vazios, e o 7 e o 8 dão as listas esperadas. (O 7 traz também `src/hooks/use-restaurant.ts`, que é a definição do hook e casa com o padrão.)
- [x] `src/theme/`, `src/components/ui/`, `package.json` e `.env.production` sem diff.
- [x] `CLAUDE.md`, as skills `contratos-externos` e `modelo-de-design`, os dois READMEs de `design-system/` e as notas na #20 e na task #34 atualizados (mudança 12).
- [x] `npx next typegen` e `npx tsc --noEmit` sem erros, `npx eslint src app scripts` sem erro novo, e `npx next build` concluindo com e sem `NEXT_PUBLIC_APP_ID`.

## Implementação

**Concluída em:** 2026-12-08

### Camadas tocadas

- Tipo: `src/types/app.ts` (novo, 17 campos).
- Serviço: `src/services/app.ts` (`fetchApp`, nunca rejeita).
- Hooks: `src/hooks/use-app.ts` e `src/hooks/use-branding.ts` (novos).
- Resolvedor: `src/branding/branding.ts` (`createBranding(app, restaurant)`, fonte `'app'`, `title`, `logoThumbUrl`).
- Consumidores: `RestaurantBrandStyles`, `AppShell`, `TableTopBar` (só o comentário), `BoardHeader`, `CartTableRow`, `PhoneCardStep`, `CardPanel`, `PaymentMethodSection`, `charge-step.ts`, `app/sandbox/_components/BrandPanel.tsx`.
- Docs: `CLAUDE.md`, skills `contratos-externos` e `modelo-de-design`, `design-system/README.md`, `design-system/components/TableTopBar/README.md`, notas de superado em `20-indoor-v2-foundation/plan.md` e na task 34.

### Contratos consumidos

- `GET {NEXT_PUBLIC_API}apps/{NEXT_PUBLIC_APP_ID}` com `x-restaurant-id` da instância `api`. Shape tomado da task (conferida em `daa9c8372`); não refiz o `curl` por não haver app `mesa` local.

### Variáveis de ambiente novas

- `NEXT_PUBLIC_APP_ID`: id do app de mesa, pública no bundle. Não está em nenhum `.env*`.

### Decisões que tomei por conta própria

- `BrandPanel`: `formatSourcePair` troca "ausente" por "ausente ou inválida" nas linhas por origem. Para não citar `NEXT_PUBLIC_APP_ID` no texto (o grep 8 pede só `src/services/app.ts`), a linha "app: nulo" diz "sem a variável do app".
- Comentário de uma linha em `logoThumbUrl` (pedido pela task, mudança 4).
- **Correção de review:** o `queryFn` de `useApp` devolve `(await fetchApp()) ?? client.getQueryData(appQueryKey) ?? null`. A releitura da reconexão (`markOnline` → `refetchQueries`, que ignora `staleTime`) que falha não apaga o app do cache; `fetchApp` segue puro e sem rejeitar. Sem variável continua `null` sem requisição, e falha na carga seguida de reconexão ok passa a mostrar o app. Decisão do coordenador: a releitura na volta da conexão é aceita (RF-01).

### Como testar

1. `NEXT_PUBLIC_APP_ID=<id de app mesa> yarn dev -p 3461`, abrir `/?session=<uuid>` e seguir o roteiro da seção Testes.

### O que NÃO foi verificado

- Todo o roteiro de navegador (passos 1 a 6): não há app `mesa` local e a validação é do orquestrador. Nenhum `next dev` foi rodado.
- Divergências medidas: o `grep -rn "NEXT_PUBLIC_APP_ID" .next/static` do teste 3 **não sai vazio**, porque a mensagem do `console.warn` (texto fixado pela task) contém o nome, e sem a variável o `process.env.NEXT_PUBLIC_APP_ID` não é substituído (vira `o.env.NEXT_PUBLIC_APP_ID`, `undefined` em runtime). Com a variável, o id é inlinado como literal (`let e="01a0b046-..."`). O teste 7 lista também `src/hooks/use-restaurant.ts`, que só define o hook.

### Validação no navegador (2026-12-08)

Playwright com o Chromium do sistema, `next dev` desta worktree contra a API local (`127.0.0.1:8095`, restaurante 1, mesa aberta `88d619b7-…`). App de mesa de teste criado só no banco local: `0193f0a1-1120-7000-8000-000000000112`, `#1565c0`/`#2e7d32`, "Mesa QA 112", logo e capas de outra loja. A cor da loja é `#f4744f`; o padrão da v2 é `#FF5A1F`.

| Cenário | Resultado |
|---|---|
| App de mesa, celular (390×844), tablet em pé (820×1180) e deitado (1180×820): `/`, `/search`, `/cart`, `/board`, `/board/payment` e sem mesa (contexto limpo) | `--mui-palette-primary-main` = `#1565C0` nas 18 combinações; logo do app em todas; "Mesa QA 112" onde o nome aparece (barra do tablet, cabeçalho da conta); nenhum "SGrande Delivery" nem logo da loja no DOM |
| Requisições | um `GET /restaurants` e um `GET /apps/{id}` por carga de página |
| RN-09, `/apps` atrasado 3 s | amostra por quadro: `#FF5A1F` → `#1565C0` (t=4361 ms), sem quadro com `#f4744f` |
| RN-09, `/restaurants` atrasado 3 s | `#FF5A1F` → `#1565C0` (t=5090 ms), sem quadro com `#f4744f` |
| `logo_url` nulo | logo da loja (`imageThumbUrl` é nulo no dado local, cai na imagem cheia); cores e título do app |
| Reconexão: carga com o app → offline → `/apps` respondendo 500 → online | `/apps` relido (200, depois 500); cor e logo do app continuam |
| Sem `NEXT_PUBLIC_APP_ID`, comparado à `origin/feat/indoor-v2` (`2ae54ab`) nos três formatos | nenhuma requisição a `/apps/`; cores (`#F4744F`/`#E0A82E`) e logo iguais; celular idêntico pixel a pixel; no tablet a diferença é só o selo de issues do `next dev` e o brilho do esqueleto das opções de pagamento |
| App de outra loja (`01a01145-…`, 404) | marca da loja, sem tela de erro; `console.error` com `status 404` |
| `/apps` 500 e rede abortada na carga | marca da loja, nenhum `[role=alert]`, `console.error` com o status (`500` / `sem resposta`), nenhum `POST /api/log` |

Prints em `/tmp/i112/shots/` (`v2-app-*`, `novar-*`, `novarp-*`, `v2-404-*`, `v2-fail-*`, `v2-applogonull-*`).

### Ajuste depois da review da #114

`describeError` não usa mais `String(error)`: com um objeto sem `toString` ele lança dentro do `catch`, e o `fetchApp` rejeitaria (achado 1 da review da #114, que vale igual aqui). Agora sai a `message` do `Error`, a própria string, ou "erro sem mensagem".

### Ajuste depois da review da #116: timeout de 5 s no `fetchApp`

A review da #116 mediu que um `/apps` que **não responde** (a conexão fica aberta) quebra o `next build` (`Static page generation … still timing out after 3 attempts`) e trava `/menu` e `/menu/[url]` — o axios não tem timeout por padrão. O `fetchApp` passou a ter `timeout: 5000` (`APP_FETCH_TIMEOUT_MS`), nas duas stacks: sem resposta em 5 s, a leitura vira falha, sai o `console.error` ("status sem resposta, timeout of 5000ms exceeded") e a marca cai no restaurante. Isso também limita a espera do `InitialLoading` (RN-09) a 5 s além do `/restaurants`. É a segunda linha que se afasta do client, que não tem timeout; o `/restaurants` daqui também não tem, e ficou como está (fora do escopo).

### Correções aplicadas em review

- `.claude/sdd/20-indoor-v2-foundation/plan.md:13`: a nota de superado dizia que o recurso de app "existe desde a delivery-api#2044". A rota `GET /apps/{appId}` existe desde a API-195 (`005dbdfc1`, 2026-07-27, `git log` em `client-routes.php`). O que a #2044 trouxe foi o app de mesa publicado a partir deste repo e a `NEXT_PUBLIC_APP_ID` no projeto Vercel. A nota também passa a dizer que o descarte do `AppOffline` na 38 continua, porque `online` está fora do escopo da #112.
- Critérios de aceitação: marcados os do `grep` 5 a 8 e o de `src/theme/`, `src/components/ui/`, `package.json` e `.env.production` sem diff. Os dois foram verificados na review (`grep` e `git diff --stat`) e não dependem do navegador.

## Fora de escopo

- **A `master`:** a leitura, o resolvedor e o tema (#114), as telas (#115) e o que o servidor renderiza (#116). Nenhum código de lá entra aqui, nem o contrário (RN-11).
- **Metadado de servidor na v2:** `<title>`, `og:*`, `theme-color` e manifest. A v2 não os tem (`app/layout.tsx:16`), e eles são da frente de PWA, como a #34 já registrou. A decisão pendente 1 da spec vale só na `master`.
- **Capas e descrição:** a v2 não tem essas superfícies. Os campos `coverDesktopUrl`, `coverMobileUrl` e `description` entram no `Branding` quando uma tela precisar deles.
- **O que a rota devolve e não é marca aqui:** `online` (o `AppOffline` do client), `environment` (a faixa de testes), `splash_url`, `splash_background`, `icon_background`, `version`, `path` e `full_subdomain` (`siteUrl`).
- **Ligar a prop `brand` do `ErrorPage`**, que nenhum chamador passa hoje.
- **O flash do padrão na carga fria**, igual ao de hoje, só esperando a mais lenta das duas leituras. Prefetch no servidor e cache da marca entre cargas ficam para a decisão que a #34 deixou ao dev.
- **Renomear** `RestaurantBrandStyles`, `storeName` ou os parâmetros de `describeBoardSubtitle` e `pixCopy.storeLine`.
- **Remover a marca do restaurante** (RN-02, "prazo de validade"), **adotar os 8 projetos manuais** e **o `delivery-admin` e a lacuna de edição de imagem na API** (plan, "Riscos conhecidos").
- **Qualquer mudança em `src/theme/` ou `src/components/ui/`**, e sincronizar o DS com o client.
- **Atualizar o `plan.md` da #112:** é do fluxo, não desta task.

## Branch

`task/117-v2-app-branding`, cortada de `origin/feat/indoor-v2` (`2ae54ab`) em 2026-12-08.

## Follow-ups identificados em review

- [ ] **Os prompts dos agentes ainda dizem que a primária vem do restaurante.** `.claude/agents/indoor-agent.md:31` ("a primária vem de `restaurant.primary_color` em runtime") e `.claude/agents/code-reviewer-typescript.md:98` (modo de falha 20). Passam a dizer "do app de mesa, com fallback para o restaurante". São configuração de agente, então a review não os editou. Na `master` vale o mesmo depois da #114.
- [ ] **RF-01 ao pé da letra × releitura na reconexão.** O `markOnline` do `ConnectivityProvider` (`src/providers/connectivity/ConnectivityProvider.tsx:181`) relê toda query ativa, e o `staleTime: Infinity` não a impede. Então `/apps/{id}` sai uma vez por carga **e mais uma a cada volta da conexão**, como o `/restaurants`. Cabe ao dev decidir: aceitar e ajustar o critério do `useApp` e o passo 1 do roteiro, ou tirar a query do app dessa releitura.
