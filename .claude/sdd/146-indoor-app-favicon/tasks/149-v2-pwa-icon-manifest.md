# 149 — Ícone composto, apple-touch-icon e manifest, na redesign

**Issue:** [#149](https://github.com/sgrande-delivery/delivery-indoor/issues/149)
**Feature:** [Favicon e ícone do app de mesa com a marca do app](../spec.md) — issue #146
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 148
**Status:** pendente

## Objetivo

Na redesign, o ícone de instalação passa a ser o ícone composto do client: um PNG quadrado e opaco, com o fundo resolvido pelo `icon_background` do app e o logo da marca contido. Entram o `apple-touch-icon` de 180 e um manifest com os ícones 192 e 512 `any` e 512 `maskable`. Assim o iOS não pinta a transparência de preto, o Android não corta o logo, e o corte da redesign não perde o manifest que a `master` serve hoje.

## Contexto

- **Estado atual na `feat/indoor-v2`, mais a #148:**
  - A v2 não tem manifest, `apple-touch-icon` nem rota de imagem. O `app/layout.tsx:16` declara só o favicon, que depois da #148 aponta para `/brand-favicon`.
  - A #148 entrega o `loadBoot()` (`src/services/server/boot.ts`, que não rejeita), o `Branding.logoUrl`/`iconBackground`/`splashBackground` e o `src/components/pwa/load-brand-image.ts`.
  - O tema da v2 já tem o que o pipeline do client usa: `resolveScaleBrandTones`, `resolveScaleSurfaces`, `resolveScaleChrome` e `resolveSplashInk` (`src/theme/brand-scale.ts:179-209`), `rgbToOklch` (`src/theme/oklch.ts:28`), `toRgb` (`src/theme/palette.ts:52`), `SurfaceTokens` (`src/theme/surfaces.ts:1`) e `resolveTenantPrimaryColor` (`src/branding/branding.ts`).
  - O `src/theme/component-tokens.ts` da v2 não tem os tokens de PWA.
- **Fonte do port:** `delivery-client`, `origin/master` `226c7e9f`. Leia cada arquivo com `git -C ~/workspace/sgrande-delivery/delivery-client show origin/master:<caminho>`:
  - `app/pwa-icon/route.tsx`, `app/manifest.webmanifest/route.ts`;
  - `src/components/pwa/BrandIcon.tsx`, `icon-background.ts`, `brand-field.ts`, `brand-background.ts`, `render-png.ts`, `pwa-assets.ts`;
  - `src/components/open-graph/open-graph-image.ts:42-55` (`fnv1a`);
  - `src/theme/component-tokens.ts:5195-5197,5256-5264` (`pwaIconSizes`, `pwaIconPurposes`, `pwaIconMetrics`).
- **Cobre:** RF-05, RF-06, RF-07 e RF-08 (no ícone e no manifest), e RN-04, RN-05, RN-06, RN-07, RN-08, RN-09 e RN-11 da spec, mais a decisão pendente 3 e a parte de cache da decisão 1.
- **O que diverge do client, de propósito:**
  - O manifest não leva `shortcuts`, `screenshots`, `orientation`, `categories` nem `?rid=` (decisão pendente 3 e RN-09).
  - O `<head>` é estático, então o `apple-touch-icon` vai **sem** `?v=` (decisão pendente 1). Dentro do manifest, que é dinâmico, os ícones levam `?v=`.
  - As três rotas respondem `cache-control: public, max-age=0, s-maxage=60`, contra o `max-age=0, must-revalidate` do `render-png.ts` e o `no-store` do manifest do client (decisão pendente 1).
- **Armadilhas do plan:**
  - O `loadBoot` não rejeita. Sem restaurante e sem app, a marca é o `defaultBranding`, e o ícone sai com o campo da cor padrão.
  - A API local responde em cerca de 5 s, e o `/apps` às vezes estoura o timeout. Espere a resposta, não um tempo fixo.

## Mudanças

### 1. Tokens de PWA

`src/theme/component-tokens.ts` (alterado): `pwaIconSizes = [96, 180, 192, 512] as const`, `pwaIconPurposes = ['any', 'maskable'] as const` e `pwaIconMetrics` (`logoFraction` e `fieldProbe`), com os valores e os comentários do client. Não traga `pwaSplashSizes` nem `pwaScreenshotForms`, que são de splash e screenshot.

### 2. Pipeline do ícone

`src/components/pwa/` (novos), nos caminhos e com os nomes do client (RN-11):

- `BrandIcon.tsx` — literal.
- `brand-field.ts` — literal: o `decodePng`, a sondagem da tinta e o `resolveBrandField` com os dois tetos. É o arquivo maior, com 276 linhas. Não "simplifique" a sondagem, porque a regra de escolha do campo é a do client (RN-05).
- `icon-background.ts` — literal.
- `brand-background.ts` — `resolveFixedBackground` e `resolveSplashBackground`. Os outros dois (`resolveSplashCardBackground`, `resolveSplashSurface`) são de splash e ficam fora.
- `render-png.ts` — literal, com o `CACHE_CONTROL` trocado para `public, max-age=0, s-maxage=60`.
- `pwa-assets.ts` — só a parte de ícone: `PWA_ICON_PATH`, `PWA_ICON_CONTENT_TYPE`, `PwaIconSize`, `PwaIconPurpose`, `isPwaIconSize`, `isPwaIconPurpose`, `createPwaIconPath`, `resolvePwaIconLogoFraction`, `resolveBrandFieldCandidates` e `resolveBrandFallbackField`. Fica também um caminho estático do `apple-touch-icon` para o `<head>` (por exemplo, `APPLE_TOUCH_ICON_PATH = '/pwa-icon?size=180&purpose=any'`), num módulo que o server component do layout possa importar sem levar `@mui/material`.
- `fnv1a` — a v2 não tem `src/components/open-graph/`. Ponha a função onde fizer sentido (`pwa-assets.ts` ou um `src/helpers/` puro) e registre a escolha na `## Implementação`.

### 3. Rota do ícone

`app/pwa-icon/route.tsx` (novo): tradução da rota do client. `runtime = 'nodejs'` (o `brand-field` usa `node:zlib`), `dynamic = 'force-dynamic'` e 400 para `size` ou `purpose` inválido. Usa `loadBoot()` da #148 e `loadBrandImage(branding.logoUrl, LOGO_MAX_BYTES)`. O `renderPng` tenta com imagem e, se falhar, sem imagem. Só responde 500 quando as duas renderizações falham.

### 4. Manifest

`app/manifest.webmanifest/route.ts` (novo, `dynamic = 'force-dynamic'`):

```ts
const manifest = {
  short_name: branding.title ?? undefined,
  name: branding.title ?? undefined,
  description: branding.description ?? undefined,
  lang: 'pt-BR',
  id: '/',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  theme_color: branding.palette.primary.main,
  background_color: resolveSplashBackground(branding),
  icons: [buildIcon(branding, 192, 'any'), buildIcon(branding, 512, 'any'), buildIcon(branding, 512, 'maskable')],
};
```

- Sem `orientation`, porque o tablet roda nas duas orientações (RN-09). Sem `shortcuts`, `screenshots` e `categories`.
- `any` e `maskable` vão em duas entradas, nunca `purpose: "any maskable"` (RN-04).
- `Content-Type: application/manifest+json; charset=utf-8` e o `cache-control` da decisão 1.
- Sem `?rid=`: a loja é a do projeto.

### 5. `<head>`

`app/layout.tsx` (alterado), mantendo o `metadata` estático:

```diff
-export const metadata: Metadata = { icons: { icon: BRAND_FAVICON_PATH } };
+export const metadata: Metadata = {
+  icons: { icon: BRAND_FAVICON_PATH, apple: APPLE_TOUCH_ICON_PATH },
+  manifest: '/manifest.webmanifest',
+};
```

Continua um `<link rel="icon">` só (RN-02). O layout não ganha `generateMetadata` nem `dynamic`.

## Testes

Este repo não tem suíte automatizada. Roteiro reprodutível:

- `npx next typegen`, depois `npx tsc --noEmit` sem erros e `npx eslint src app scripts` sem erro.
- `NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/ NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build`. Na tabela de rotas, cada página fica no mesmo modo da base, e `/pwa-icon` e `/manifest.webmanifest` entram como `ƒ`.
- **API local** na 8095 (`docker start redis-indoor-22 delivery-api-app-1 delivery-api-nginx-1`).
- **Variar a marca:** use o mesmo proxy HTTP local da #148, reescrevendo `/apps/` (com `icon_background` em `white`, `light`, `dark` e `auto`, `logo_url` nulo, 404 e 500) e `/restaurants` (com `image: null`). Não mexa no banco compartilhado.
- **Medida dos PNG,** decodificando o arquivo com um script de `node` (`zlib`) ou Python, como fez a feature 315 do client. Para cada `size` em `180`, `192` e `512` (`any`) e `512` (`maskable`):
  1. O PNG tem `size`×`size` e **todo pixel com alpha 255**.
  2. No `maskable`, todo pixel fora do quadrado central de lado `0,8/√2 ≈ 56,6%` tem a cor do campo, então o logo está todo dentro. No `any`, o mesmo vale fora do quadrado central de 80%.
  3. O pixel do canto é o campo esperado: `#FFFFFF` em `white`, o `soft` de `resolveScaleBrandTones(primária, 'light')` em `light`, o `strong` em `dark`, um dos `resolveBrandFieldCandidates` em `auto` e `palette.primary.main` sem logo.
  4. Sem logo nenhum (app e restaurante), o ícone é **só** o campo da primária, sem o losango da plataforma (RN-05).
- **Falhas:**
  - `size=100`, `purpose=foo` → 400.
  - Logo inválido (404 ou `text/html`) → PNG com o campo de fallback, e `console.error` no log.
  - `/apps` e `/restaurants` em 500 → PNG com a cor padrão, nunca 500.
- **Manifest:** `curl -s localhost:<porta>/manifest.webmanifest | jq`. Os três ícones vêm em entradas separadas, com `?v=`, e o `v` muda quando o proxy troca o `logo_url` ou o `icon_background`. Conferir `start_url: "/"`, sem `orientation`, o `theme_color` igual à primária resolvida e o `content-type: application/manifest+json`.
- **`<head>`:** em `/`, `/menu` e `/board?session=88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`, um `<link rel="icon">` (`/brand-favicon`), um `<link rel="apple-touch-icon">` (`/pwa-icon?size=180&purpose=any`) e um `<link rel="manifest">`.
- **Navegador:** Chromium do sistema via Playwright. No DevTools Protocol, o `Page.getAppManifest` devolve o manifest sem erro de parse, e os ícones carregam. Guarde os PNG gerados (`white`, `light`, `dark`, `auto` e sem logo, em `any` e `maskable`) como evidência em `~/workspace/sgrande-delivery/.qa-evidence/146-indoor-app-favicon/`.

## Critérios de aceitação

- [ ] `/pwa-icon?size=<180|192|512>&purpose=any` e `?size=512&purpose=maskable` respondem PNG do tamanho pedido, sem pixel transparente.
- [ ] No `maskable`, o logo cabe no quadrado central de 56,6%. No `any`, cabe nos 80%.
- [ ] O fundo segue o `icon_background`: `white` é `#FFFFFF`, `light` é o tom `soft`, `dark` é o `strong`, e `auto` é o campo sondado. Sem logo, o ícone é só a primária, nunca o logo da plataforma.
- [ ] `size` ou `purpose` inválido responde 400. Logo inválido ou API fora do ar responde PNG, nunca 500.
- [ ] `/manifest.webmanifest` traz 192 e 512 `any` e 512 `maskable` em entradas separadas e versionadas, mais `start_url: "/"`, sem `orientation`, `shortcuts` nem `screenshots`, e com `content-type: application/manifest+json`.
- [ ] O `<head>` de `/`, `/menu` e `/board` tem um `<link rel="icon">`, um `apple-touch-icon` de 180 e um `<link rel="manifest">`.
- [ ] As três rotas (`/brand-favicon`, `/pwa-icon` e `/manifest.webmanifest`) respondem `cache-control: public, max-age=0, s-maxage=60`.
- [ ] A tabela de rotas do `next build` mantém cada página no mesmo modo da base, e o layout continua sem `generateMetadata` e sem `dynamic`.
- [ ] `npx tsc --noEmit` sem erros e `npx eslint src app scripts` sem erro.
- [ ] `npx next build` concluindo com as vars de restaurante injetadas.

## Fora de escopo

- Splash e startup images do iOS (`/pwa-splash`, `splash_url`, `createAppleStartupImages`), `screenshots`, `shortcuts`, service worker (`next-pwa`), tela offline e `IosInstallInstructions`.
- `<title>`, `og:*` e `theme-color` no `<head>` da v2.
- Persistir a mesa no app instalado (`start_url` com sessão).
- Ícone composto na `master` (decisão pendente 2).
- Mudar o `/brand-favicon` da #148.

## Branch

`task/149-v2-pwa-icon-manifest`, base sugerida: `task/148-v2-app-favicon-branding` (a #148 ainda não terá sido mergeada).
