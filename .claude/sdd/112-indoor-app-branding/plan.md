# Plan — Marca do app de mesa vinda do próprio app, não do restaurante

**Spec:** [spec.md](./spec.md)
**Issue da feature:** [#112](https://github.com/sgrande-delivery/delivery-indoor/issues/112)
**Branch de trabalho:** uma por task (`task/<id>-<slug>`), cada uma na base da sua stack:

| Task | Base sugerida | O que publica |
|---|---|---|
| `01`–`03` | `master` | **Merge na `master` é deploy em todos os projetos de mesa**: os 8 criados à mão e os que a API criar (`CLAUDE.md`) |
| `04` | `feat/indoor-v2` | Nada, porque a v2 não está publicada. Mas ela vai para a `master` no corte |

## Abordagem técnica

### O contrato, que já existe

`GET {NEXT_PUBLIC_API}apps/{NEXT_PUBLIC_APP_ID}` com `x-restaurant-id: <UUID da loja>`. Na `delivery-api` está a rota `app/Modules/RestaurantApp/routes/client-routes.php:10`, atrás só do `RestaurantMiddleware` (`:8`), e o `ShowClientAppUseCase` busca o app por id e confere `restaurant_id`; um app de outra loja responde 404 `app_not_found`. A saída é a `ClientAppOutput`, que serve qualquer kind:

```
id, kind, online, environment, version, title, description, primary_color, secondary_color,
logo_url, cover_desktop_url, cover_mobile_url, splash_url, icon_background, splash_background,
path, full_subdomain
```

Os campos de marca podem vir nulos. `icon_background` e `splash_background` nunca vêm nulos (o padrão é `auto`). `full_subdomain` é `<sub>.<apex>`, sem esquema. **A rota está em produção**: está na `v3.22.0` estável (2026-12-02) com esses 17 campos e sem filtro de kind. Ela foi conferida na fonte (`origin/master` `daa9c8372` e a tag `v3.22.0`) e bate com o brief, então não há divergência de contrato.

A referência é o `delivery-client` (`origin/master` `226c7e9f`): `src/services/server/app.ts:14-32` (`fetchApp`), `src/branding/branding.ts:61-110` (`createBranding`), `src/types/app.ts:1-33` (`App`) e `src/theme/palette.ts:18,26-28` (`isHexColor`).

### Onde a marca do restaurante é lida hoje

**`master` (`origin/master` `df0d966`), no navegador.** A fonte é `state.restaurant` (Redux), gravado por `useFecthRestaurant` (`src/hooks/useFetchRestaurant.ts:22-37`):

| # | Ponto | O que lê | Task |
|---|---|---|---|
| 1 | `src/hooks/useFetchRestaurant.ts:39` | `primary_color`, `secondary_color` → `createTheme` (`src/helpers/createTheme.js:3-12`), aplicado em `src/App.tsx:135` | 01 |
| 2 | `src/components/index/Cover.tsx:44-45` (recebe `restaurant` de `Index.tsx:60`) | `cover.imageUrl`, `mobile_cover.imageUrl` | 02 |
| 3 | `src/components/index/Info.tsx:114-115,120,123` (recebe `restaurant` de `Index.tsx:62`) | `image.imageThumbUrl ?? image.imageUrl`, `name` (`alt` e texto) e `description` | 02 |
| 4 | `src/components/layout/header/Header.js:133` | `image.imageUrl` e `name` (`alt`) | 02 |
| 5 | `src/components/layout/header/CheckoutHeader.js:75` | `image.imageUrl` e `name` (`alt`). **Ninguém a renderiza**: o `LayoutHandler` só a monta em `/checkout`, que não existe em `pages/`. Entra para o `grep` da RN-04 fechar | 02 |
| 6 | `src/components/layout/footer/Footer.tsx:98` | `name` | 02 |
| 7 | `src/components/cart/CartClosedRestaurant.tsx:38` | `name` ("`<nome>` está fechado") | 02 |
| 8 | `src/components/cart/CartButtonts.tsx:54` | `name` (o mesmo texto no erro do envio) | 02 |

**`master`, no servidor.** Cada página cria a própria instância do axios:

| # | Ponto | O que lê | Task |
|---|---|---|---|
| 9 | `pages/_document.tsx:137-146,149-167,178` (e `<meta name="theme-color">` em `:78`) | `primary_color` (`theme-color`, `theme_color` e `background_color` do manifest), `name` (`name`, `short_name`), `description`, `image.imageUrl` (ícone) | 03 |
| 10 | `pages/index.tsx:16-24` (`getStaticProps` em `:31-47`, `revalidate: 60`) | `name` (`<title>`, `og:site_name`), `description`, `url` (`og:url`), `title` (`og:title`), `image.imageUrl` (`og:image`) | 03 |
| 11 | `pages/menu/index.tsx:29,35` (`getServerSideProps` em `:45-74`) | `name`, `description` | 03 |
| 12 | `pages/offers.tsx:20` (`getStaticProps` em `:37-67`, `revalidate: 300`) | `name`, `description` | 03 |
| 13 | `pages/menu/[url].tsx:41,62,64` (`getServerSideProps` em `:85`) | `category.restaurant.name`, `.description` e `.url`, que vêm no payload da categoria | 03 |

**Ficam como estão, porque não são marca:** `Info.tsx:106,126` (`is_kitchen_open`) e `:131-137` (`configs.board_time`), `Footer.tsx:101` (`working_hours`) e `:128-139` (redes sociais), `pages/index.tsx:17` (`keywords`, que o app não tem), `_document.tsx:76` (favicon da plataforma), `src/components/loading/InitialLoading.js:46` (logo da plataforma) e `src/components/index/PlayStoreBox.tsx:37` (lê `name`, mas nenhum arquivo o importa).

**`feat/indoor-v2` (`origin/feat/indoor-v2` `2ae54ab`).** A fonte é `useRestaurant()` (`src/hooks/use-restaurant.ts:7-11`, React Query, `staleTime: Infinity`), e o resolvedor é `src/branding/branding.ts:28-36`, que hoje leva só cores e só do restaurante:

| # | Ponto | O que lê |
|---|---|---|
| 14 | `src/providers/theme/RestaurantBrandStyles.tsx:10-13` | `createBranding(restaurant)`: as cores |
| 15 | `src/components/shell/AppShell.tsx:145-150` → `TableTopBar.tsx:141` | `name`, `image.imageThumbUrl ?? image.imageUrl` |
| 16 | `src/components/board/BoardHeader.tsx:57,64` | `name` (subtítulo "nome · mesa") |
| 17 | `src/components/cart/CartTableRow.tsx:66,73` | `name` |
| 18 | `app/sandbox/_components/BrandPanel.tsx:6,111` | a fonte das cores, no painel de inspeção (com trava de produção) |

A v2 não renderiza metadado de marca no servidor: `app/layout.tsx:16` só declara o favicon da plataforma.

### Task 01 — leitura, resolução e tema (`master`)

- **`src/types/app.ts` (novo).** Port do `App` do client, com os 17 campos e os tipos `AppKind`, `AppEnvironment` e `AppBrandBackground`. O tipo descreve a rota inteira, mesmo os campos que o indoor não usa (rule `busca-de-dados`, "Tipos").
- **`src/services/app.ts` (novo).** `fetchApp(instance: AxiosInstance): Promise<App | null>`, tradução do `fetchApp` do client. Sem `NEXT_PUBLIC_APP_ID`, faz `console.warn` e devolve `null` sem requisição. Com a variável, faz `GET /apps/{id}` na instância recebida, que já traz o `x-restaurant-id`. Qualquer falha vira `console.error` com o status e `null`. **Nunca rejeita** (decisão arquitetural abaixo). Recebe a instância para servir aos dois lados: o `api` de `src/services/api.tsx` no navegador e a instância própria de cada página no servidor. Sai o `cache()` do React, que é do App Router, e sai o `restaurantHeaders()`, que aqui não tem uso (RN-08).
- **`src/branding/branding.ts` (novo).** Port reduzido do `createBranding(app, restaurant)` do client, com os mesmos nomes (`firstColor`, `firstText`, `isHexColor`, `createBranding`). Ele produz:
  - `palette: { primary, secondary }`, strings já resolvidas, com o padrão de `src/theme.ts:6,9`;
  - `title`, `description`, `logoUrl`, `coverDesktopUrl`, `coverMobileUrl` e `siteUrl` (`https://{full_subdomain}`, validado como no `resolveSiteUrl` do client);
  - `logoThumbUrl`, que **só o indoor tem**: `logo_url` → `image.imageThumbUrl` → `image.imageUrl`, para o `Info.tsx:114` continuar com a miniatura no fallback.

  Todo campo é `string | null`, **nunca `undefined`**, porque as tasks 02 e 03 passam a marca por props de `getStaticProps`/`getServerSideProps`, e o Next recusa serializar `undefined`.
- **Redux: módulo `branding`** (`src/store/redux/modules/branding/`, no formato do `restaurant`), com estado inicial `null` e registrado em `src/store/redux/modules/reducers.ts:8`.
- **`useFecthRestaurant`** (`src/hooks/useFetchRestaurant.ts:19-54`) passa a disparar `/restaurants` e `fetchApp(api)` em paralelo. Quando os dois terminam, ele resolve a marca, monta o tema com `branding.palette` (`:39`) e despacha `setBranding`. O `loading`, que segura o `InitialLoading` (`App.tsx:49,138`), só cai depois dos dois (RN-09). Se `/restaurants` falhar, o log de hoje continua, e a marca sai do app, se houver.
- **Docs da `master`.** A tabela "O fluxo da mesa" do `CLAUDE.md` ganha `GET /apps/{NEXT_PUBLIC_APP_ID}`. A skill `contratos-externos` ganha a rota e o payload. A skill `modelo-de-design` passa a dizer, em "A cor da marca não é fixa", que a cor vem do app com fallback para o restaurante.
- **Pré-checagem da decisão pendente 3:** o `theme-color` que cada uma das 8 lojas manuais serve hoje.

### Task 02 — telas (`master`)

Os pontos 2 a 8 passam a ler `state.branding`, e cada um mantém do restaurante só o que não é marca (ver a lista acima). `Cover` e `Info` hoje recebem `restaurant` por prop do `Index`; passam a receber a marca também, ou a lê-la do store, a critério da task. Enquanto `state.branding` é `null`, cada ponto faz o que faz hoje com `restaurant` nulo: o `Header` mostra "Carregando..." (`Header.js:135-137`), e o `Index` não renderiza (`Index.tsx:55`).

### Task 03 — servidor (`master`)

- O `_document` (`:137-185`) chama `fetchApp(api)` em paralelo com `restaurants` (`:144`), resolve a marca, e tira dela o `themeColor` e o manifest.
- A home, o cardápio, ofertas e a categoria fazem o mesmo nas próprias funções de dados e devolvem `branding` nas props. Na categoria, o restaurante do `createBranding` é o `category.restaurant` que já vem no payload, e não uma leitura nova de `/restaurants`.
- `og:title` e `og:url` seguem a decisão pendente 1.
- A task **mede** quando o `public/manifest.json` é regravado em produção (RN-05) e registra a medida em "Aprendizados".

### Task 04 — redesign (`feat/indoor-v2`)

- `src/types/app.ts` e `src/services/app.ts`: o mesmo `fetchApp`, sem parâmetro, usando o `api` de `src/services/api.ts:5-8`, que herda o header de `restaurant-header.ts:12-14`. Ele nunca rejeita, então nenhum tratador global de erro de query o vê.
- `src/hooks/use-app.ts`: React Query, como o `use-restaurant.ts:7-11`.
- `src/branding/branding.ts` ganha de volta a fonte `'app'`, a assinatura `createBranding(app, restaurant)` e os campos que a v2 usa (`title`, `logoUrl` com a miniatura no fallback, como em `AppShell.tsx:148`), com os nomes do client.
- Um `useBranding()` junta as duas queries e só resolve quando as duas terminaram (RN-09).
- Consumidores: os pontos 14 a 18.
- A task registra que a premissa de `20-indoor-v2-foundation/plan.md:11` e o "Não vem: `fetchApp`, `src/types/app.ts`" da task 34 foram superados por esta spec, e atualiza as skills e o `CLAUDE.md` da `feat/indoor-v2`, como a 01 faz na `master`.

## Decisões arquiteturais

- **`fetchApp` resolve `null` e nunca rejeita.** É isso que torna o fallback da RN-02 estrutural, em vez de depender de cada call site lembrar do `catch`. Hoje uma rejeição no `_document` (`:144`) ou no `getStaticProps` (`index.tsx:39`) vira 500 ou build quebrado, e o app não pode acrescentar um caminho novo para isso.
- **Um resolvedor por stack, no caminho e com os nomes do client** (RN-11). Ele é reduzido aos campos que o indoor usa, como a task 34 já fez com as cores, mais `logoThumbUrl`, que é do indoor e não tem par no client.
- **A marca resolvida é estado próprio, separado de `restaurant`.** Na `master`, ela é o módulo Redux `branding`, resolvido uma vez por carga. Na v2, é o `useBranding()` sobre as duas queries. Sobrescrever `restaurant.primary_color` e os outros campos com os valores do app faria o mesmo campo significar coisas diferentes conforme o momento. Também esconderia a remoção futura da marca do restaurante, e misturaria com o estado que muda por socket (`SET_KITCHEN_STATE`, `src/store/redux/modules/restaurant/reducer.ts:12-18`).
- **No servidor, cada página lê o app com a própria instância** (CLAUDE.md, "Não chame `api` dentro de `getStaticProps`").
- **Sem cache entre cargas**, como o client.
- As decisões pendentes 1 a 3 da spec seguem o default se ninguém opinar no PR desta spec.

## Tasks

| # | Task | Branch | Issue | Arquivo | Depende de | Status |
|---|------|--------|-------|---------|------------|--------|
| 01 | Leitura do app, marca resolvida campo a campo e tema com as cores do app | `master` | [#114](https://github.com/sgrande-delivery/delivery-indoor/issues/114) | [114-branding-app-fetch-theme.md](./tasks/114-branding-app-fetch-theme.md) | — | shipped |
| 02 | Logo, nome, descrição e capas do app nas telas | `master` | [#115](https://github.com/sgrande-delivery/delivery-indoor/issues/115) | [115-branding-screens.md](./tasks/115-branding-screens.md) | 01 | shipped |
| 03 | Marca do app no que o servidor renderiza: título, `og:*`, `theme-color` e manifest | `master` | [#116](https://github.com/sgrande-delivery/delivery-indoor/issues/116) | [116-branding-server-metadata.md](./tasks/116-branding-server-metadata.md) | 01 | shipped |
| 04 | Marca do app na redesign: cores, barra do tablet, conta e carrinho | `feat/indoor-v2` | [#117](https://github.com/sgrande-delivery/delivery-indoor/issues/117) | [117-v2-app-branding.md](./tasks/117-v2-app-branding.md) | — | shipped |

Status: `a especificar` → `pendente` → `executada` → `shipped`.

## Ordem de execução

1. **`01` primeiro.** O tipo, o `fetchApp`, o resolvedor e o módulo `branding` são a base da `02` e da `03`, e o tema já entrega a primeira superfície verificável, as cores.
2. **`02` e `03` depois da `01`, em qualquer ordem**, cortadas da branch da `01` enquanto ela não mergear. Elas não se tocam: a `02` mexe em `src/components/`, e a `03` em `pages/`.
3. **Merges da `01` à `03` próximos uns dos outros.** Cada merge na `master` é deploy. Entre a `01` e a `02`, um projeto com `NEXT_PUBLIC_APP_ID` mostraria as cores do app com o logo e as capas do restaurante. Projetos sem a variável não veem diferença nenhuma em momento algum.
4. **`04` a qualquer momento**, na `feat/indoor-v2`, porque não depende das outras: o contrato já existe. Ela **bloqueia o corte da redesign para a `master`**: uma v2 publicada sem ela desfaz a feature sem erro.

**A ordem de deploy em relação à API é indiferente.** A rota de leitura está na `v3.22.0` estável. Quem grava `NEXT_PUBLIC_APP_ID` no projeto de mesa é a #2044 (`v3.25.0`, pré-release, PR #2076 aberto em 2026-12-08). Enquanto um projeto não tem a variável, a `01` à `03` são inertes nele. Se a API for promovida antes, o app de mesa que uma loja publicar mostra a marca do restaurante até esta feature subir, como hoje, sem quebrar nada.

## Dependências de outros repos

| Repo | O que | Estado |
|---|---|---|
| `delivery-api` | `GET /api/client/apps/{appId}` (`client-routes.php:10`, `ShowClientAppUseCase`, `ClientAppOutput`) | **Em produção** (`v3.22.0`). Nada a fazer |
| `delivery-api` | Gravar `NEXT_PUBLIC_APP_ID` (o id do app de mesa) no projeto Vercel antes do deploy, e o projeto de mesa a partir deste repo | [delivery-api#2044](https://github.com/sgrande-delivery/delivery-api/issues/2044), [PR #2076](https://github.com/sgrande-delivery/delivery-api/pull/2076), pré-release `v3.25.0`. Conferido no teste manual da #2044: o valor é o id do app de mesa (`SetVercelEnvVarStep.php:61-76`) |
| `delivery-api` | Gravar a marca no registro do app de mesa | O publish grava título, descrição, cores, logo e capas nos dois kinds (`PublishRestaurantAppUseCase.php:110`, `applyToApp`). A edição depois da publicação tem uma lacuna (ver "Riscos conhecidos") |
| `delivery-admin` | Onde o gestor configura a marca do app de mesa | [delivery-admin#1488](https://github.com/sgrande-delivery/delivery-admin/issues/1488) (spec no PR #1490). Esta spec não depende dela para implementar, porque o contrato de leitura já existe. A feature só fecha de ponta a ponta quando o gestor conseguir configurar a marca do app de mesa pelo painel |
| `delivery-infra` | Os 8 projetos manuais sem `NEXT_PUBLIC_APP_ID` (`docs/vercel.md:18`) | Seguem com a marca do restaurante (RN-02). A adoção está fora do escopo |
| `delivery-client` | A referência (`fetchApp`, `createBranding`, `App`) | `origin/master` `226c7e9f`. Só leitura |

## Riscos conhecidos

- **A edição de imagem do app de mesa não chega ao registro (lado da API).** O `PATCH /api/admin/apps/{id}` grava título, descrição e cores de qualquer kind, mas só aplica logo e capas quando o kind é `delivery` (`UpdateAppUseCase.php:49-57`, `origin/master` `daa9c8372`). Então um logo ou uma capa trocados pela página do app de mesa depois da publicação são descartados em silêncio, e o indoor continua mostrando a imagem da publicação até a próxima `POST /restaurant-app/publish?kind=mesa`, que grava as imagens. **Isto não diverge do contrato de leitura** desta spec, e o indoor mostra o que estiver no registro. Mas é o que decide se a marca configurada chega à mesa, e cabe à spec do `delivery-admin` e à API, não a este repo.
- **Cor do restaurante fora do formato hex** (RN-03, decisão pendente 3).
- **Uma requisição a mais por renderização no servidor.** O `_document` roda em toda renderização de servidor, e o cardápio e a categoria são `getServerSideProps`. Cada uma passa a fazer `/apps/{id}` além de `/restaurants`, em paralelo. O client faz o mesmo no `loadBoot`.
- **`public/manifest.json` gravado em disco** (RN-05): ainda não se mediu quando o arquivo é regravado em produção na Vercel. A `03` mede.

## Aprendizados que valem para as próximas tasks

- **`fetchApp` não pode formatar o erro com `String(error)`.** Um objeto sem `toString` faz o `String()` lançar dentro do `catch`, e o `fetchApp` rejeita. No `_document` (#116) isso vira 500. As duas stacks usam `message` do `Error`, a própria string, ou "erro sem mensagem" (review da #114).
- **Releitura na volta da conexão (v2).** O `markOnline` chama `refetchQueries({ type: 'active' })`, que ignora o `staleTime: Infinity`. Como o `fetchApp` devolve `null` em vez de rejeitar, uma releitura que falha apagaria o app do cache. O `queryFn` do `useApp` cai no dado em cache quando a leitura volta `null` (review da #117). A releitura em si foi aceita, como a do `/restaurants`.
- **Dado de teste local.** O banco de dev não tinha app `kind = 'mesa'`. Para validar, foi criado `0193f0a1-1120-7000-8000-000000000112` (restaurante 1, `#1565c0`/`#2e7d32`, "Mesa QA 112", logo e capas de outra loja). O app de outra loja para o 404 é `01a01145-c8f7-715b-9bb9-f7d47ff0e9b9`, e a mesa aberta é `88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`. O registro de teste só existe no banco local.
- **Medir a cor na `master`.** O Material-UI v4 não expõe variável CSS. A medida que funcionou foi contar as ocorrências de cada hex (e do `rgb` correspondente) no texto dos `<style>` do JSS, por quadro para a RN-09 (`/tmp/i112/pw/v1.cjs`).
- **`next build` e `next dev` sempre com `NEXT_PUBLIC_API` local.** O `.env.production` aponta para a produção de verdade, e o `.env.development` copiado aponta para `localhost:80` e o restaurante 18.
- **Pré-checagem da decisão pendente 3:** as 8 lojas manuais servem primária e secundária em hex (medido em 2026-12-08, registrado na #114). Nenhuma muda de cor com a RN-03.
- **`fetchApp` com timeout de 5 s, nas duas stacks.** Sem ele, um `/apps` que segura a conexão quebra o `next build` por timeout da geração estática e trava o SSR (medido na review da #116 com um proxy que segura só o `/apps/`). Com ele, a carga sai com a marca do restaurante. O `/restaurants` continua sem timeout, como sempre esteve.
- **Manifest em produção (RN-05), medido em 2026-12-08:** a Vercel serve `/manifest.json` como arquivo estático do deploy (`x-matched-path: /manifest.json`, ETag fixo, `x-vercel-cache: HIT`). O conteúdo é o que o `_document` gravou em `public/` durante o `next build`; a gravação em runtime (SSR e regeneração ISR, que localmente regravam o arquivo) não chega ao arquivo servido. Uma troca de marca no app só chega ao manifest no próximo deploy. Afeta só o PWA instalado (nome, ícone, cores), não a tela nem o `<head>`.
