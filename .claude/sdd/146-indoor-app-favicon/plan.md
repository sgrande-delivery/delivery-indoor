# Plan — Favicon e ícone do app de mesa com a marca do app

**Spec:** [spec.md](./spec.md)
**Issue da feature:** [#146](https://github.com/sgrande-delivery/delivery-indoor/issues/146)
**Branch de trabalho:** uma por task (`task/<id>-<slug>`). A task 01 sai da `master`, e as tasks 02 e 03 saem da `feat/indoor-v2`.

**Evidências:** `~/workspace/sgrande-delivery/.qa-evidence/146-indoor-app-favicon/evidencias/` (um quadro por task, os PNG brutos e os scripts que os refazem).

## Abordagem técnica

A referência é o `delivery-client` na `origin/master` (`226c7e9f`), que absorveu a `feat/app-v2` no corte. Os arquivos de lá que importam:

| Arquivo do client | O que faz |
|---|---|
| `public/images/favicon.png`, `public/images/logo192.png` | a arte nova da plataforma, os dois com sha1 `fcf298e9…` (`556fe498` e `3fd308fe`) |
| `src/branding/platform.ts:20-27` | `PLATFORM_LOGO_SRC` e `PLATFORM_FAVICON_SRC` |
| `app/layout.tsx:59-61` | `icons.icon = branding.logoUrl ?? PLATFORM_FAVICON_SRC`, `icons.apple = createPwaIconPath(branding, 180, 'any')` |
| `src/services/server/boot.ts` | `loadBoot`: `/restaurants` e `/apps/{id}` em paralelo, com `cache()` do React |
| `app/pwa-icon/route.tsx` | o ícone composto: `size` e `purpose` da query, marca do `loadBoot`, `renderPng` |
| `src/components/pwa/BrandIcon.tsx` | o desenho: campo opaco e logo contido com `objectFit: contain` |
| `src/components/pwa/icon-background.ts` | `resolveIconBackground`: sem logo → cor primária; fixo (`white`/`light`/`dark`) → `resolveFixedBackground`; `auto` → `resolveBrandField` |
| `src/components/pwa/brand-field.ts` | a sondagem do `auto`: decodifica o PNG do logo renderizado e escolhe, entre os candidatos, o campo em que o logo perde menos tinta |
| `src/components/pwa/brand-background.ts` | `resolveFixedBackground` e `resolveSplashBackground` |
| `src/components/pwa/load-brand-image.ts` | baixa o logo com timeout de 4 s, teto de 2 MB e tipos PNG, JPEG, GIF e SVG; devolve data URL ou `null` |
| `src/components/pwa/render-png.ts` | `ImageResponse` com uma segunda tentativa sem imagens; 500 só se as duas falharem |
| `src/components/pwa/pwa-assets.ts` | `createPwaIconPath`, `isPwaIconSize`, `isPwaIconPurpose`, `resolvePwaIconLogoFraction`, `resolveBrandFieldCandidates`, `resolveBrandFallbackField` (só a parte de ícone; splash e screenshot ficam de fora) |
| `src/components/open-graph/open-graph-image.ts:45` | `fnv1a`, o hash da versão na URL do ícone |
| `src/theme/component-tokens.ts:5195-5264` | `pwaIconSizes`, `pwaIconPurposes` e `pwaIconMetrics` |
| `app/manifest.webmanifest/route.ts` | o manifest dinâmico, com `no-store` |

### Task 01 — `master`: favicon da marca e arte nova

- **`src/branding/platform.ts` (novo).** Tem `PLATFORM_FAVICON_SRC = '/images/favicon.png'` e `PLATFORM_LOGO_SRC = '/images/logo192.png'`, com os nomes do client. Leva só o que esta task lê, sem `PLATFORM_NAME`.
- **`pages/_document.tsx`.** O `getInitialProps` já resolve a marca (`:147-152`). Ele passa a devolver `faviconUrl: branding.logoUrl ?? PLATFORM_FAVICON_SRC`, ao lado do `themeColor` (`:177`). O `render` troca a linha `:79` por `<link rel="icon" href={faviconUrl} />`. É uma declaração só (RN-02). O `branding.logoUrl` da `master` já segue a ordem da RN-01 (`src/branding/branding.ts:76`).
- **`src/components/loading/InitialLoading.js:46`.** O `src` passa a ser `PLATFORM_LOGO_SRC`. O `alt` e a caixa não mudam.
- **Arquivos.** `public/images/favicon.png` e `public/images/logo192.png` viram cópia de `git -C ~/workspace/sgrande-delivery/delivery-client show origin/master:public/images/favicon.png`. Conferir o sha1 depois da cópia.
- **Quando o favicon atualiza.** O `_document` roda no build e na regeneração das páginas estáticas (home com `revalidate: 60`, ofertas com `300`) e em toda requisição das páginas `getServerSideProps`. É o mesmo ritmo do `theme-color` desde a #116. A URL do favicon é a do próprio logo, e um logo novo costuma ser uma URL nova, o que dispensa furar cache.
- **O manifest não muda** (decisão pendente 2 da spec).

### Task 02 — `feat/indoor-v2`: marca no servidor, favicon e arte nova

- **`src/services/server/boot.ts` (novo).** Tradução do `loadBoot` do client com `cache()` do React. Lê `fetchRestaurant()` e `fetchApp()` em paralelo, com os serviços que a v2 já tem (`src/services/restaurant.ts`, `src/services/app.ts`; o `api` de `src/services/api.ts` não toca `window`). **Ele não rejeita**, ao contrário do client. Uma falha do `/restaurants` vira `console.error` e `restaurant: null`, e a marca sai de `createBranding(app, null)` (RN-07). No client, essa leitura alimenta a página inteira; aqui ela só alimenta ícone, e o ícone não pode derrubar nada. Sem o parâmetro `restaurantId` do client, porque cada projeto é de uma loja (RN-08 da #112).
- **`src/branding/branding.ts`.** Ganha `logoUrl: firstText(app?.logo_url, restaurant?.image?.imageUrl)` e `iconBackground` (e `splashBackground`, para o `background_color` do manifest da 03), com os nomes e o `resolveBrandBackground` do client (`branding.ts:100-105` de lá). O `logoThumbUrl` continua como está, porque é o da barra de 36px.
- **`src/branding/platform.ts`.** Ganha `PLATFORM_FAVICON_SRC`.
- **`app/brand-favicon/route.ts` (novo, `dynamic = 'force-dynamic'`, `runtime = 'nodejs'`).** Lê `loadBoot()` e baixa `branding.logoUrl` com o `loadBrandImage` do client, que esta task porta para `src/components/pwa/load-brand-image.ts` e a 03 reaproveita. Com logo válido, responde os bytes e o `content-type` do logo. Sem logo, ou com logo descartado, responde um redirect para `PLATFORM_FAVICON_SRC`. Os arquivos de `public/` são servidos pela CDN e não entram no bundle da função, então lê-los do disco não é confiável. O cache segue a decisão pendente 1: `max-age=0, s-maxage=60`.
- **`app/layout.tsx:16`.** O `metadata` passa a `icons: { icon: '/brand-favicon' }`. Ele continua estático: sem `generateMetadata` e sem `dynamic` no layout (decisão pendente 1).
- **Arquivos.** `public/images/favicon.png` vira a cópia do client. `logo192.png` e `logo192g.png` saem (decisão pendente 4), e o `git grep` em `src/` e `app/` confirma antes que não há leitor.
- **Conferir que as páginas não ficaram dinâmicas.** A tabela de rotas do `next build` antes e depois mostra cada página no mesmo modo (`○` ou `ƒ`). Só as rotas novas aparecem como `ƒ`.

### Task 03 — `feat/indoor-v2`: ícone composto, `apple-touch-icon` e manifest

- **Port do pipeline do client para `src/components/pwa/`**, nos mesmos caminhos e nomes (RN-11 da spec): `BrandIcon.tsx`, `icon-background.ts`, `brand-field.ts`, `brand-background.ts` (só `resolveFixedBackground` e `resolveSplashBackground`), `render-png.ts` e `pwa-assets.ts` (só a parte de ícone). O `fnv1a` entra com o nome do client. Como a v2 não tem `src/components/open-graph/`, a task decide se ele fica em `pwa-assets.ts` ou num módulo próprio e registra a escolha. As dependências de tema já existem na v2: `resolveScaleBrandTones`, `resolveScaleSurfaces`, `resolveScaleChrome` e `resolveSplashInk` (`src/theme/brand-scale.ts`), `rgbToOklch` (`src/theme/oklch.ts:28`), `toRgb` (`src/theme/palette.ts:52`) e `resolveTenantPrimaryColor` (`src/branding/branding.ts`).
- **Tokens.** `pwaIconSizes`, `pwaIconPurposes` e `pwaIconMetrics` **já existiam** em `src/theme/component-tokens.ts` da v2 (commit `e18a1cd`), com os valores do client (RN-04). A premissa original de que eles faltavam estava errada (ver "Aprendizados").
- **`app/pwa-icon/route.tsx` (novo).** Tradução direta da rota do client, lendo o `loadBoot` da 02. A rota responde 400 para tamanho ou propósito inválido.
- **`app/manifest.webmanifest/route.ts` (novo).** Os campos seguem a decisão pendente 3 da spec. Os ícones usam `createPwaIconPath` com a versão (`?v=`), porque o manifest é dinâmico. Não leva o `?rid=` do client (RN-08 da #112).
- **`app/layout.tsx`.** O `metadata` ganha `icons.apple: '/pwa-icon?size=180&purpose=any'` e `manifest: '/manifest.webmanifest'`. O `apple-touch-icon` vai sem versão, porque o `<head>` é estático (decisão pendente 1).
- **Medida.** Decodificar os PNG, como fez a feature 315 do client: tamanho, opacidade em todo pixel, e o logo dentro do quadrado central de 56,6% no `maskable`. Repetir para `icon_background` `white`, `light`, `dark` e `auto`, e para um app sem logo.

## Decisões arquiteturais

- **A v2 lê a marca no servidor só nas rotas de ícone, não no layout** (decisão pendente 1 da spec). O que muda em relação ao client é o `<head>`. Lá, o `generateMetadata` dinâmico põe a URL do logo e o caminho versionado do ícone direto no HTML. Aqui, o HTML aponta para rotas estáveis que resolvem a marca quando são pedidas. O comportamento visível é o mesmo: favicon é o logo, e o ícone instalável é o composto.
- **O `loadBoot` da v2 não rejeita** (RN-07). É a única divergência proposital do port. Ela vem de a leitura alimentar só ícone, e não a página.
- **Na `master` não entra pipeline de imagem** (decisão pendente 2). A task 01 só usa o que o `_document` já resolve.
- **Os arquivos da plataforma são cópia byte a byte do client** (RN-03), conferida por sha1 nas tasks 01 e 02.

## Tasks

| # | Task | Issue | Arquivo | Depende de | Status |
|---|------|-------|---------|------------|--------|
| 01 | `master`: favicon com a marca do app e arte nova da plataforma no favicon e no carregamento | [#147](https://github.com/sgrande-delivery/delivery-indoor/issues/147) | [147-app-favicon-branding.md](./tasks/147-app-favicon-branding.md) | — | shipped |
| 02 | `feat/indoor-v2`: marca lida no servidor, favicon com a marca do app e arte nova da plataforma | [#148](https://github.com/sgrande-delivery/delivery-indoor/issues/148) | [148-v2-app-favicon-branding.md](./tasks/148-v2-app-favicon-branding.md) | — | shipped |
| 03 | `feat/indoor-v2`: ícone composto (`/pwa-icon`), `apple-touch-icon` e manifest | [#149](https://github.com/sgrande-delivery/delivery-indoor/issues/149) | [149-v2-pwa-icon-manifest.md](./tasks/149-v2-pwa-icon-manifest.md) | 02 | shipped |

Status: `a especificar` → `pendente` → `executada` → `shipped`.

## Ordem de execução

As tasks 01 e 02 são independentes, cada uma na sua branch, e podem correr lado a lado. A 03 depende da 02 por três peças: o `loadBoot` do servidor, os campos `logoUrl` e `iconBackground` do `Branding`, e o `load-brand-image.ts` portado.

## Dependências de outros repos

Nenhum contrato novo. `GET /api/client/apps/{id}` já devolve `logo_url`, `icon_background` e `splash_background` em produção (`core/RestaurantApp/Application/DTO/ClientAppOutput.php` na `origin/master` da `delivery-api`).

O `delivery-client` é fonte de arquivo, e não dependência de deploy. A arte (`public/images/favicon.png`, sha1 `fcf298e9…`) e o código do pipeline são lidos da `origin/master` de lá (`226c7e9f`). Se o client trocar a arte de novo, a cópia daqui fica para trás sem aviso, e isso vale registrar no `/follow-ups` quando a feature fechar.

## Aprendizados que valem para as próximas tasks

- **Na `master`, `/board` e `/cart` congelam a marca do `<head>` no build** (medido na review da #147). As duas são estáticas puras (`○`, sem `getStaticProps`), e o `_document` só roda para elas no `next build`. Favicon, `theme-color` e `manifest.json` dessas duas rotas ficam com a marca do deploy, enquanto `/` (ISR 60) e `/menu` (SSR) acompanham a troca. Na mesa, o efeito só aparece quando alguém recarrega direto nessas rotas: o QR entra por `/`, e a navegação no cliente mantém o `<head>`. Isso vem da #116 e está como follow-up na #147.
- **Na `master`, o `_document` não trata a falha do `/restaurants`** (`pages/_document.tsx:147-152`, igual à `origin/master`). O critério "com `/restaurants` também fora, o favicon é o da plataforma e nenhuma página responde 500" vale só na v2, onde o `loadBoot` não rejeita.
- **Proxy de QA para marca lida no servidor:** `~/workspace/sgrande-delivery/.qa-evidence/146-indoor-app-favicon/proxy.mjs` (`node proxy.mjs <porta>`). Ele fica entre o app e a API local e troca o caso sem reiniciar o app, por `GET /__case?apps=png|jpg|null|url404|html|webp|app404|app500&rest=pass|noimage|500`. O `page.route` do Playwright não alcança leitura de servidor (`_document`, rotas de ícone).
- **Rota que serve bytes do tenant pela origem do app leva `content-security-policy` com `sandbox` e `x-content-type-options: nosniff`** (review da #148). A `delivery-api` aceita SVG no logo do app sem higienizar (`UploadAppLogoRequest.php:20`). Antes da correção, um SVG com `<script>` aberto direto em `/brand-favicon` rodava na origem do app, com acesso ao `localStorage`, onde está o carrinho. O client não tem esse risco, porque o favicon de lá aponta para o S3. A resposta 200 do `/brand-favicon` leva `default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox`. O `/pwa-icon` da #149 renderiza PNG e não repassa o SVG, mas vale conferir que nenhuma rota nova devolve os bytes do tenant crus.
- **`/restaurants` sem timeout no servidor** (follow-up da #148). Com a API travada sem recusar a conexão, o `/brand-favicon` espera até o limite da função e responde 504 da plataforma, não o 307. O client se comporta igual. O `/pwa-icon` da #149 herda o mesmo comportamento pelo `loadBoot`.
- **Logo com dimensão gigante dentro dos 2 MiB** (follow-up da #149, causa na `delivery-api`). O teto do `load-brand-image` limita bytes, não pixels, e o resvg decodifica o raster inteiro. Um PNG de 12000×12000 com 581 KB levou o `next-server` a 1,35 GB de RSS. O lugar da correção é o `UploadAppLogoRequest::validateDimensions` da API, que tem mínimo de 256×256 e nenhum máximo. O client tem o mesmo comportamento.
- **O Satori descarta em silêncio imagem que não decodifica** (follow-up da #149). Com `icon_background` fixo, um logo corrompido sai como um quadrado do fundo, sem logo, e a segunda tentativa do `renderPng` não dispara. Com `auto`, cai na primária.
- **Premissa de "não existe" se confere sem `| head`** (execução da #149). A spec e o plan diziam que os tokens de PWA faltavam na v2. Mas o grep que sustentou isso tinha `| head`, que cortou os resultados de `pwaIcon` no `component-tokens.ts`, que tem 5.676 linhas. Eles vieram no `e18a1cd`, com o DS vendorado. Antes de afirmar ausência em spec ou task, rode o grep sem truncar, ou com `-c`.
- **`git grep` não vê arquivo não rastreado.** Antes do commit, o critério dos literais (`images/favicon.png`, `images/logo192`) se confere com `grep -rn` em `src/`, `app/` e `pages/`.

## Riscos conhecidos

- **Cache de favicon é teimoso.** O navegador guarda o favicon fora do cache HTTP comum, e uma troca de logo pode demorar a aparecer na aba mesmo depois de vencido o `s-maxage`. Na `master`, a URL costuma mudar com o logo, e o problema quase não aparece. Na v2, a URL é fixa. Testar a troca em perfil limpo antes de concluir que a rota está errada.
- **O `auto` custa uma renderização a mais.** O `resolveBrandField` renderiza o logo e decodifica o PNG para medir o campo. O client aceita esse custo por pedido de ícone. Aqui, o `s-maxage=60` da decisão 1 o limita a um por minuto por tamanho.
- **O app instalado abre sem mesa** (RN-09). Isso não é regressão, porque a `master` já abre em `/`. Mas a primeira tela do app instalado é o estado "sem mesa", e isso vale dizer ao dev no relatório da 03.
