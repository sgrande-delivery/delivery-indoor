# 148 — Marca lida no servidor, favicon com a marca do app e arte nova, na redesign

**Issue:** [#148](https://github.com/sgrande-delivery/delivery-indoor/issues/148)
**Feature:** [Favicon e ícone do app de mesa com a marca do app](../spec.md) — issue #146
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** shipped

## Objetivo

Na redesign, o favicon passa a ser o logo da marca, na mesma ordem da `master`: o `logo_url` do app; sem ele, o logo do restaurante; e, sem nenhum dos dois, a arte nova da plataforma. Para isso, a v2 ganha uma leitura da marca no servidor (`loadBoot`), que nunca rejeita e só as rotas de ícone usam. O `<head>` continua estático e as páginas continuam como estão hoje, sem ler a API no servidor. A task também prepara o terreno da #149: os campos de marca do ícone no `Branding` e o `load-brand-image.ts` portado.

## Contexto

- **Estado atual na `origin/feat/indoor-v2` (`f4e7249`):**
  - `app/layout.tsx:16` — `export const metadata: Metadata = { icons: { icon: '/images/favicon.png' } };`, fixo em toda loja. O layout não tem `generateMetadata` nem `dynamic`, e **nenhuma página lê a API no servidor**: toda leitura é React Query no navegador (`src/hooks/use-app.ts`, `src/hooks/use-restaurant.ts`, `src/hooks/use-branding.ts`).
  - `src/branding/branding.ts:12-24` — o `Branding` não tem `logoUrl`, só `logoThumbUrl` (`:61`, para a barra de 36px), nem `iconBackground`/`splashBackground`.
  - `src/branding/platform.ts` — só `PLATFORM_NAME` e `PLATFORM_PRODUCT_NAME`.
  - `src/services/app.ts:21-38` — `fetchApp()`, com timeout de 5 s, que nunca rejeita. `src/services/restaurant.ts:4-8` — `fetchRestaurant()`, que **rejeita** em erro. Os dois usam o `api` de `src/services/api.ts`, que não toca `window` e serve no servidor.
  - `src/types/app.ts:5` — `AppBrandBackground` é união literal, sem o `appBrandBackgrounds` do client (`src/types/app.ts:11-13` de lá).
  - `public/images/favicon.png` (sha1 `e8e43361…`, a arte antiga). `public/images/logo192.png` e `logo192g.png` não têm leitor em `src/` nem em `app/`.
- **Cobre:** RF-01, RF-02, RF-03 e RF-08 (no favicon), e RN-01, RN-02, RN-03, RN-06, RN-07, RN-08, RN-10 e RN-11 da spec, mais as **decisões pendentes 1 e 4**, com os defaults seguidos.
- **Decisão pendente 1 (default seguido):** o favicon vai por uma rota estável, `/brand-favicon`. Não entra `generateMetadata` dinâmico no layout. O motivo está na spec: com o layout dinâmico, toda página e toda navegação leria `/restaurants` e `/apps` no servidor.
- **A #149 depende desta task:** o `loadBoot`, os campos novos do `Branding` e o `load-brand-image.ts`.
- **Armadilhas do plan:**
  - O `fetchApp` formata o erro sem `String(error)`, porque um objeto sem `toString` faria o `catch` lançar. O `loadBoot` segue a mesma regra no log do `/restaurants`.
  - Com a API local lenta (cerca de 5 s por chamada), o `/apps` às vezes estoura o timeout. Espere a condição, nunca um tempo fixo.
  - `next build` com `TypeError ... (reading '1')` em `next/font` é intermitente: `rm -rf .next` e rode de novo.

## Mudanças

### 1. Campos de marca do ícone no `Branding`

`src/types/app.ts` (alterado): traz `appBrandBackgrounds = ['auto', 'white', 'light', 'dark'] as const` do client e deriva dele o `AppBrandBackground`.

`src/branding/branding.ts` (alterado), com os nomes e a regra do client (`src/branding/branding.ts:61-63,100-105` de lá):

```ts
export interface Branding {
  // …
  /** O logo cheio: o do app, senão a imagem do restaurante. É o favicon e o logo do ícone composto (#146). */
  logoUrl: string | null;
  iconBackground: AppBrandBackground;
  splashBackground: AppBrandBackground;
}

function resolveBrandBackground(value: string | null | undefined): AppBrandBackground {
  return appBrandBackgrounds.find(background => background === value) ?? 'auto';
}

// em createBranding:
logoUrl: firstText(app?.logo_url, restaurant?.image?.imageUrl),
iconBackground: resolveBrandBackground(app?.icon_background),
splashBackground: resolveBrandBackground(app?.splash_background),
```

O `logoThumbUrl` não muda. O `defaultBranding` sai com `logoUrl: null` e os dois fundos em `'auto'`. O `splashBackground` é só para o `background_color` do manifest da #149. Splash em si está fora.

### 2. Constante do favicon da plataforma

`src/branding/platform.ts` (alterado): `export const PLATFORM_FAVICON_SRC = '/images/favicon.png';`, com docblock que diga que a arte é cópia byte a byte do client (RN-03) e que ela só aparece quando não há logo nenhum (RN-01).

### 3. Leitura da marca no servidor

`src/services/server/boot.ts` (novo). É a tradução do `loadBoot` do client (`src/services/server/boot.ts` de lá), com `cache()` do React, mas **sem rejeitar**:

```ts
import { cache } from 'react';

export interface Boot {
  restaurant: Restaurant | null;
  branding: Branding;
}

export const loadBoot = cache(async function loadBoot(): Promise<Boot> {
  const [restaurant, app] = await Promise.all([fetchRestaurantOrNull(), fetchApp()]);

  return { restaurant, branding: createBranding(app, restaurant) };
});
```

- O `fetchRestaurantOrNull` (o nome fica a critério do implementador) envolve o `fetchRestaurant()`. Em erro, faz `console.error` com o status, formatado sem `String(error)`, e devolve `null`. Esta leitura alimenta só ícone, e o ícone não pode derrubar nada (RN-07).
- Sem o parâmetro `restaurantId` do client, porque cada projeto é de uma loja.
- Só módulos de servidor importam o `boot.ts`. Nenhum componente `'use client'` o importa, e nenhuma página nem o layout o chamam.

### 4. Download validado do logo

`src/components/pwa/load-brand-image.ts` (novo). É o port literal do client: `ACCEPTED_TYPES` (PNG, JPEG, GIF e SVG), timeout de 4 s, `LOGO_MAX_BYTES = 2 MiB`, `SPLASH_MAX_BYTES` e `console.error` no descarte. A rota do favicon precisa dos bytes e do `content-type`, e o `loadBrandImage` do client devolve data URL. Escolha uma destas duas saídas e registre a escolha na `## Implementação`:

- (a) decodificar o data URL na rota (`data:<type>;base64,<…>` → `Buffer`);
- (b) extrair uma função que devolve `{ contentType, bytes }`, sobre a qual o `loadBrandImage` passa a ser uma camada fina.

A (b) diverge do client no arquivo, e a (a) não. Prefira a (a), a menos que o review aponte custo real.

### 5. Rota do favicon

`app/brand-favicon/route.ts` (novo):

```ts
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CACHE_CONTROL = 'public, max-age=0, s-maxage=60';

export async function GET(request: Request): Promise<Response> {
  const { branding } = await loadBoot();
  const logo = await loadBrandImage(branding.logoUrl, LOGO_MAX_BYTES);

  if (!logo) {
    // public/ é servido pela CDN e não entra no bundle da função: redirect, não leitura de disco
    return Response.redirect(new URL(PLATFORM_FAVICON_SRC, request.url), 307);
  }

  // … bytes e content-type do logo, com CACHE_CONTROL
}
```

- O redirect também leva `cache-control` (`public, max-age=0, s-maxage=60`), para a CDN não segurar um redirect velho por mais de um minuto. Se o `Response.redirect` não deixar pôr header, monte o `Response` com `Location`.
- **Nenhum caminho responde 500.** Toda falha vira o redirect para a plataforma.
- Confira que `new URL(..., request.url)` dá o host certo atrás do proxy da Vercel. Se houver dúvida, o `Location` relativo (`/images/favicon.png`) é válido e mais simples.

### 6. O `<head>` aponta para a rota

`app/layout.tsx:16` (alterado):

```diff
-export const metadata: Metadata = { icons: { icon: '/images/favicon.png' } };
+export const metadata: Metadata = { icons: { icon: BRAND_FAVICON_PATH } };
```

Use uma constante `BRAND_FAVICON_PATH = '/brand-favicon'`, num módulo puro que o server component possa importar sem levar `@mui/material`; o comentário de `app/layout.tsx:8-9` explica o risco. O layout continua **sem** `generateMetadata` e sem `dynamic` (decisão pendente 1).

### 7. Arte nova e órfãos

```bash
git -C ~/workspace/sgrande-delivery/delivery-client show origin/master:public/images/favicon.png >| public/images/favicon.png
sha1sum public/images/favicon.png   # fcf298e9537042b3f320c8bf8d372a1903208bb2
git grep -n "logo192" -- src app     # vazio antes de remover
git rm public/images/logo192.png public/images/logo192g.png
```

A remoção é a decisão pendente 4 da spec. Se o `git grep` achar leitor, pare e reporte em vez de remover.

## Testes

Este repo não tem suíte automatizada. Roteiro reprodutível:

- `npx next typegen` numa árvore limpa, e depois `npx tsc --noEmit` sem erros.
- `npx eslint src app scripts` sem erro.
- **Tabela de rotas antes e depois.** Rode `NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/ NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` na `origin/feat/indoor-v2` e na branch, e guarde as duas tabelas. Toda página (`/`, `/menu`, `/search`, `/cart`, `/board`, `/board/payment`, `/sandbox/*`) fica no mesmo símbolo (`○` ou `ƒ`). Só `/brand-favicon` entra, como `ƒ`.
- **API local:** `docker start redis-indoor-22 delivery-api-app-1 delivery-api-nginx-1` (8095). Pare os três ao terminar.
- **Variar a marca.** A rota lê `/apps` e `/restaurants` **no servidor**, e o `page.route` não alcança isso. Use um proxy HTTP local entre o app e a API, um script de `node` no scratchpad, que reescreve as respostas de `/apps/` e de `/restaurants` por caso, e aponte `NEXT_PUBLIC_API` para ele. Não mexa no banco compartilhado.
- **Casos, com `next start` e `curl -sI` / `curl -s -o`:**
  1. App com `logo_url` → `GET /brand-favicon` responde 200, com o `content-type` do logo, bytes iguais aos do `logo_url` (`cmp` contra `curl -s <logo_url>`) e `cache-control: public, max-age=0, s-maxage=60`.
  2. Sem `NEXT_PUBLIC_APP_ID` → os bytes são os do `image.imageUrl` do restaurante 1.
  3. App sem logo e restaurante com `image: null` → 307 para `/images/favicon.png`, que tem sha1 `fcf298e9…`.
  4. `logo_url` apontando para uma URL que dá 404, ou para um arquivo de outro tipo (`.webp`, `text/html`) → 307 para a plataforma, com `console.error` do descarte no log do servidor.
  5. `/apps` em 500 e `/restaurants` em 500 no proxy → `/brand-favicon` dá 307 para a plataforma, e `/`, `/menu` e `/board?session=88d619b7-d94f-445c-9d3d-cd6dbc30fa1f` continuam renderizando no navegador, com os estados de erro que já existiam e sem 500 do servidor.
- **`<head>`:** `curl -s localhost:<porta>/ | grep -o '<link rel="icon"[^>]*>'` mostra exatamente um, com `href="/brand-favicon"`. Repetir em `/menu` e `/board`.
- **Navegador:** no Playwright (Chromium do sistema, ver memória do harness), abrir `/` e conferir que a aba carrega o favicon da rota (requisição a `/brand-favicon` com 200 ou 307) e que nenhuma requisição vai a `/images/logo192.png`.

## Critérios de aceitação

- [ ] O HTML de `/`, `/menu` e `/board` tem exatamente um `<link rel="icon">`, com `href="/brand-favicon"`.
- [ ] `/brand-favicon` serve os bytes do `logo_url` do app. Sem `NEXT_PUBLIC_APP_ID`, ou com app sem logo, serve os do `image.imageUrl` do restaurante. Sem logo nos dois, ou com logo inválido, responde 307 para `/images/favicon.png`.
- [ ] `/brand-favicon` nunca responde 500, nem com `/apps` e `/restaurants` fora do ar, e as respostas levam `cache-control: public, max-age=0, s-maxage=60`.
- [ ] A tabela de rotas do `next build` mantém cada página no mesmo modo da `origin/feat/indoor-v2`. O layout não ganhou `generateMetadata` nem `dynamic`.
- [ ] `public/images/favicon.png` tem sha1 `fcf298e9537042b3f320c8bf8d372a1903208bb2`, e `logo192.png` e `logo192g.png` saíram.
- [ ] `git grep -n "images/favicon.png\|images/logo192" -- src app` só encontra `src/branding/platform.ts`.
- [ ] `Branding` tem `logoUrl`, `iconBackground` e `splashBackground` com a regra do client, e `logoThumbUrl` continua igual.
- [ ] Nenhum módulo `'use client'` importa `src/services/server/boot.ts`.
- [ ] `npx tsc --noEmit` sem erros e `npx eslint src app scripts` sem erro.
- [ ] `npx next build` concluindo com as vars de restaurante injetadas.

## Fora de escopo

- `apple-touch-icon`, `/pwa-icon` e manifest, que são da #149.
- `<title>`, `og:*` e `theme-color` na v2.
- `generateMetadata` dinâmico no layout (decisão pendente 1).
- Mudar `useApp`, `useRestaurant` e `useBranding`, ou qualquer leitura do navegador.
- `restaurants.favicon` (RN-10).
- A `master`, que é da #147.

## Branch

`task/148-v2-app-favicon-branding`, cortada de `origin/feat/indoor-v2` (`f4e7249`) em 2026-12-11, no checkout principal.

## Implementação

**Concluída em:** 2026-12-11

### Camadas tocadas

- `src/types/app.ts` (`appBrandBackgrounds`, `AppBrandBackground` derivado), `src/branding/branding.ts` (`logoUrl`, `iconBackground`, `splashBackground`; `logoThumbUrl` intacto), `src/branding/platform.ts` (`PLATFORM_FAVICON_SRC`)
- `src/branding/favicon.ts` (novo, `BRAND_FAVICON_PATH`), `app/layout.tsx` (`icons.icon` aponta para a constante; sem `generateMetadata` nem `dynamic`)
- `src/services/server/boot.ts` (novo, `loadBoot` em `cache()`, nunca rejeita), `src/components/pwa/load-brand-image.ts` (port literal do client), `app/brand-favicon/route.ts` (novo)
- `public/images/favicon.png` (arte do client, sha1 `fcf298e9…`), `logo192.png` e `logo192g.png` removidos com `git rm` (`git grep logo192 -- src app` vazio antes)

### Contratos consumidos

- `GET /apps/{NEXT_PUBLIC_APP_ID}` (via `fetchApp`) e `GET /restaurants` (via `fetchRestaurant`), com o shape já tipado em `src/types`. Nenhum contrato novo.

### Variáveis de ambiente novas

- Nenhuma.

### Decisões que tomei por conta própria

- `load-brand-image`: escolhi a (a). O arquivo é idêntico ao do client e a rota decodifica o data URL com regex.
- O redirect usa `Location` relativo (`/images/favicon.png`), montado com `new Response(null, { status: 307, headers })`, para carregar `cache-control` e não depender do host atrás do proxy da Vercel.
- A rota tem `try/catch` externo que também cai no redirect, para garantir "nunca 500" mesmo se algo imprevisto lançar.
- `BRAND_FAVICON_PATH` fica em `src/branding/favicon.ts`, módulo puro.
- O `describeError` do `boot.ts` repete o do `src/services/app.ts` (que não é exportado); não mexi no `app.ts` para manter o escopo.
- Corpo da resposta como `new Uint8Array(Buffer)`, porque o tipo `BodyInit` do build rejeita `Buffer`.
- Não toquei em `AppBrandBackground | null` do client: na v2 `icon_background` continua não nulo no tipo `App`.

### Como testar

1. Proxy reaproveitável: `node /home/ricardo/workspace/sgrande-delivery/.qa-evidence/146-indoor-app-favicon/proxy.mjs 3482` (controle: `GET /__case?apps=png|jpg|null|url404|html|webp|app404|app500&rest=pass|noimage|500`).
2. Build com `NEXT_PUBLIC_API=http://127.0.0.1:3482/api/client/`, `NEXT_PUBLIC_APP_ID=qa` e as vars de restaurante; `next start -p 3472`.
3. `curl -sI localhost:3472/brand-favicon` por caso; `curl -s localhost:3472/ | grep -o '<link rel="icon"[^>]*>'`.

### Resultado do roteiro

- tsc, eslint: sem erros. `next build`: concluído; `grep api.sgrande.delivery .next/static` vazio.
- Tabela de rotas antes e depois: idêntica por página (`/`, `/board`, `/board/payment`, `/cart`, `/sandbox*`, `/search` em `○`; `/menu`, `/api/log`, `/api/ping` em `ƒ`); só `/brand-favicon` entrou, como `ƒ`.
- Caso 1 (png e jpeg): 200, `content-type` do logo, `cmp` igual ao original, `cache-control: public, max-age=0, s-maxage=60`.
- Caso 2 (build sem `NEXT_PUBLIC_APP_ID`): 200 `image/png`, bytes iguais ao `image.imageUrl` do restaurante 1; log `NEXT_PUBLIC_APP_ID não definida`. Com app 404 também cai no restaurante.
- Caso 3 (app sem logo, restaurante `image: null`): 307, `location: /images/favicon.png`, com `cache-control`. Sha1 do arquivo `fcf298e9…`.
- Caso 4 (404 do S3, que retornou 403; `text/html`; `image/webp`): 307 para a plataforma, com `console.error` do descarte por caso.
- Caso 5 (`/apps` e `/restaurants` em 500): `/brand-favicon` 307; `/` 200, `/board?session=…` 200, `/menu` 307 para `/` (sem sessão, comportamento que já existia); os dois `console.error` saíram.
- `<head>` de `/`, `/menu`, `/board`: exatamente um `<link rel="icon" href="/brand-favicon"/>`.
- Chromium: `/` carrega `/brand-favicon` com 200, uma só tag de ícone, nenhuma requisição a `logo192`.
- Evidências: `~/workspace/sgrande-delivery/.qa-evidence/146-indoor-app-favicon/148/`.

### O que NÃO foi verificado

- `Location` relativo atrás da Vercel real; o comportamento da CDN com `s-maxage`; o favicon renderizado na aba (só a requisição e o 200 no Chromium).
- O caso "app com logo + `/restaurants` em 500" além do que o caso 5 cobre.

### Correções aplicadas em review

- `app/brand-favicon/route.ts` — a resposta 200 passa a levar `content-security-policy: default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox` e `x-content-type-options: nosniff` (`LOGO_SECURITY_HEADERS`). A `delivery-api` aceita SVG no upload do logo do app (`UploadAppLogoRequest`, `mimes:png,svg,jpg,jpeg`, sem sanitizar), e a rota serve esses bytes pela origem do app de mesa. Medido no Chromium, com um SVG com `<script>` servido pelo proxy de QA: antes, abrir `/brand-favicon` direto rodava o script na origem do app e gravava no `localStorage`; depois, o documento sai em sandbox (origem opaca, `localStorage` inacessível) e o script não roda. Como imagem, nada muda: `new Image()` com `/brand-favicon` carrega 64×64 dentro da página, e o favicon responde 200. O `load-brand-image.ts` continua idêntico ao do client.
- `app/layout.tsx` — o import de `BRAND_FAVICON_PATH` tinha entrado entre o comentário "Import direto do módulo puro, e não do barrel src/theme" e o import de `src/theme/color-scheme`, que é o import que o comentário explica. O import subiu para antes do comentário.

## Follow-ups identificados em review

- **`describeError` duplicado** (baixa) — `src/services/server/boot.ts:13` repete o `src/services/app.ts:8`, byte a byte, fora o comentário. Os dois guardam a mesma invariante ("`String(error)` lança com objeto sem `toString`"). Extrair para um módulo de `src/services/` no próximo toque em qualquer um dos dois, para uma correção num não esquecer o outro.
- **`/restaurants` sem timeout no servidor** (baixa) — o `fetchRestaurant` não tem `timeout`, e o `loadBoot` espera por ele. Com a API pendurada (sem recusar conexão), o `/brand-favicon` espera até o limite da função da Vercel, e responde 504 da plataforma, não o 307. É paridade com o client (`src/services/server/restaurant.ts` de lá também não tem timeout), não afeta a página (o favicon carrega à parte), e o `s-maxage=60` limita o efeito. Se valer, um timeout próprio no `fetchRestaurantOrNull`, sem mexer no `fetchRestaurant` que o navegador usa.
