# 01 — Leitura do app, marca resolvida campo a campo e tema com as cores do app

**Issue:** [#114](https://github.com/sgrande-delivery/delivery-indoor/issues/114)
**Feature:** [Marca do app de mesa vinda do próprio app](../spec.md) — issue #112
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** executada

## Objetivo

A base da feature na `master`: o app passa a ler `GET /apps/{NEXT_PUBLIC_APP_ID}`, resolve a marca campo a campo, com o restaurante como fallback, e monta o tema com as cores resolvidas. Esta task fixa o contrato interno que a 02 (telas) e a 03 (servidor) consomem: o tipo `App`, o `fetchApp`, o `createBranding` e o módulo Redux `branding`. A primeira superfície verificável é a cor: com a variável, o tema sai com as cores do app, sem piscar a cor da loja. Sem a variável, nada muda e nenhuma requisição a `/apps/` sai.

## Contexto

### Estado atual (`origin/master` `1809977`)

- **O tema vem do restaurante.** `useFecthRestaurant` (`src/hooks/useFetchRestaurant.ts:14-57`) faz `api.get('/restaurants')` (`:22-23`), despacha `setRestaurant` com `configs` formatado (`:28-37`) e chama `setTheme(createTheme(restaurant.primary_color, restaurant.secondary_color))` (`:39`). O `loading` cai no `finally` (`:50-53`).
- **`createTheme`** (`src/helpers/createTheme.js:3-12`) passa as duas cores direto ao `createTheme` do Material-UI v4. O tema padrão, usado até a carga terminar, é `src/theme.ts`, com `#f0592a` (`:6`) e `#4b4b4d` (`:9`).
- **`src/App.tsx`**: `useFecthRestaurant()` em `:49`, `<ThemeProvider theme={theme}>` em `:135` e `{initialLoading && <InitialLoading />}` em `:138`. O `InitialLoading` é `position: fixed` com `zIndex: 1500` (`src/components/loading/InitialLoading.js:8,15`) e cobre a troca de tema.
- **O `api` do navegador** (`src/services/api.tsx:3-8`) já manda `x-restaurant-id` com o UUID. O interceptor de resposta (`:10-18`) loga `[api] request failed: <status> <url>` e rejeita. Uma falha de `/apps/` no navegador sai, então, em **duas** linhas de console: a do interceptor e a do `fetchApp`. É o esperado.
- **Redux.** O módulo `restaurant` (`src/store/redux/modules/restaurant/{actions,reducer,types}.ts`) é o formato a seguir: constante `'@restaurant/SET_RESTAURANT'`, union de actions em `types.ts`, `INITIAL_STATE: Restaurant | null = null` no reducer. O registro é em `src/store/redux/modules/reducers.ts:8`, e o `RootState` (`src/store/redux/selector.ts:4`) sai dele, então `state.branding` fica tipado sem mais nada.
- **O tipo do restaurante** é `Restaurant`, de `src/types/restaurant.ts:55-88`. `image: Image` (`:79`), `cover: Image` (`:80`) e `mobile_cover: Image | null` (`:81`), com `Image = { id, imageUrl: string, imageThumbUrl: string | null, selected }` (`src/types/image.ts:1-6`). `restaurant.title` (`:65`) é o campo de SEO da loja e **não** entra na marca: o título da marca é `app.title` ou `restaurant.name`.
- **Não existe** `src/branding/`, `src/types/app.ts` nem `src/services/app.ts`. `NEXT_PUBLIC_APP_ID` não aparece no código nem no `.env.production`. A `NEXT_PUBLIC_FIREBASE_APP_ID` que está lá é outra coisa (RN-06).

### O contrato (já em produção, nada a esperar)

`GET {NEXT_PUBLIC_API}apps/{appId}`, atrás só do `RestaurantMiddleware` (delivery-api `daa9c8372`: `app/Modules/RestaurantApp/routes/client-routes.php:8,10`). O `ShowClientAppUseCase` (`core/RestaurantApp/Application/UseCases/ShowClientAppUseCase.php:28-37`) busca o app por id e confere `restaurant_id`. Um app inexistente ou de outra loja responde **404** com `internal_code` `app_not_found`. A saída é a `ClientAppOutput` (`core/RestaurantApp/Application/DTO/ClientAppOutput.php:12-44`), conferida nesse commit, com 17 campos:

```
id: string                     kind: 'delivery' | 'mesa'      online: boolean
environment: 'test' | 'production'                            version: number
title: string | null           description: string | null
primary_color: string | null   secondary_color: string | null
logo_url: string | null        cover_desktop_url: string | null   cover_mobile_url: string | null
splash_url: string | null
icon_background: 'auto' | 'white' | 'light' | 'dark'      (nunca nulo, padrão 'auto')
splash_background: 'auto' | 'white' | 'light' | 'dark'    (nunca nulo, padrão 'auto')
path: string | null            full_subdomain: string | null   (`<sub>.<apex>`, sem esquema)
```

A API valida hex na cor do app (`PublishRestaurantAppRequest.php:21`, `UpdateAppRequest.php:25`), mas não na do restaurante.

A referência é o `delivery-client` em `226c7e9f`: `src/services/server/app.ts:14-32` (`fetchApp`), `src/branding/branding.ts:49-110` (`resolveSiteUrl`, `firstColor`, `firstText`, `createBranding`), `src/types/app.ts:1-33` e `src/theme/palette.ts:18,26-28` (`isHexColor`). **Tradução, não cópia:** lá é App Router com `cache()` do React, `restaurantHeaders()` e `createBrandPalette` do MUI 9. Aqui não entra nada disso (RN-08, RN-11).

### Requisitos cobertos

- **RF-01** (a parte do navegador): uma leitura de `/apps/{id}` por carga, com o `x-restaurant-id` do `api`.
- **RF-02**: sem `NEXT_PUBLIC_APP_ID`, nenhuma chamada.
- **RF-03**: as cores do tema vêm do app, senão do restaurante, senão do padrão de `src/theme.ts`.
- **RN-01, RN-02, RN-03, RN-05, RN-06, RN-07, RN-08, RN-09, RN-10 e RN-11.** A RN-04 começa aqui (o resolvedor único), e o `grep` dela fecha com a 02 e a 03.
- **Decisão pendente 3, no default:** cor fora de hex cai no padrão, como no client, com a pré-checagem das 8 lojas antes do merge (mudança 7).

### Decisões desta task

1. **A marca é estado próprio, separado de `restaurant`.** Nada em `state.restaurant` é sobrescrito (plan, "Decisões arquiteturais").
2. **Falha de `/apps/` é log, não tela.** A rule `busca-de-dados` pede que o erro de código novo vá para a UI. Aqui a spec decide o contrário (RN-02): a falha cai no restaurante, com `console.error`, e nenhuma tela de erro nasce dela. O review não deve pedir estado de erro para o `fetchApp`.
3. **O resolvedor aceita restaurante parcial.** O `category.restaurant` que a 03 passa ao `createBranding` vem de `GET /categories/{url}`, e a API só carrega `restaurant:id,name,description,url` ali (delivery-api `daa9c8372`, `core/Category/Infra/DB/Eloquent/CategoryRepository.php:121`): não tem cor nem imagem. Por isso o segundo parâmetro é `BrandingRestaurant` (um `Pick` de `Restaurant`, mudança 3), e não `Restaurant`. Todo `Restaurant` é atribuível a ele, e o resolvedor lê cada campo aninhado com `?.`.
4. **Três diferenças deliberadas em relação ao client**, todas por causa da stack:
   - `firstColor` devolve o valor **com `trim()`**. No client, o `normalizeHexColor` apara depois, mas aqui a cor vai direto ao `createTheme` do Material-UI v4, que recusa `" #fff"` com exceção;
   - `resolveSiteUrl` usa `new URL()` dentro de `try`, e não `URL.canParse`, que não existe no `lib.dom` do TypeScript 4.9 (`node_modules/typescript` 4.9.5) e só existe nos navegadores de 2023 para cá;
   - a paleta é `{ primary: string; secondary: string }`, sem `light`, `dark` e `contrastText`, porque o Material-UI v4 deriva esses tons sozinho.
5. **`src/branding/branding.ts` não tem import em runtime**, só `import type`. Assim ele roda no Node 24 sem build (Testes), e o `_document` da 03 pode importá-lo sem puxar nada do navegador. As cores padrão moram nele, e o `src/theme.ts` passa a importá-las, para o hex não existir em dois lugares.

### Armadilhas

- **`undefined` não pode aparecer na marca.** A 03 passa o `Branding` por props de `getStaticProps` e `getServerSideProps`, e o Next recusa serializar `undefined`. Todo campo é `string | null`, e a paleta é `string`.
- **O id é inlinado no build.** `process.env.NEXT_PUBLIC_APP_ID` é substituído pelo Next em tempo de build, no cliente e no servidor. Trocar a variável exige rebuild e, no `yarn dev`, reiniciar o servidor. A marca, não: ela é lida a cada carga (RN-05).
- **`console.warn` sem a variável é ruído esperado** nos 8 projetos manuais, uma vez por carga, como no client.
- **Estado intermediário até a 02 e a 03:** com a variável, a cor da tela é do app, enquanto o logo, as capas, o nome e o `<meta name="theme-color">` (`pages/_document.tsx:78,178`) continuam da loja. Sem a variável não há diferença nenhuma. Os merges da 01 à 03 vão próximos (plan, "Ordem de execução", item 3).

## Mudanças

### 1. O tipo da rota

`src/types/app.ts` (novo). O tipo descreve a rota inteira, mesmo os campos que o indoor não usa (rule `busca-de-dados`, "Tipos"):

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

`icon_background` e `splash_background` **não** são `| null`, ao contrário do tipo do client (`src/types/app.ts:29-30` de lá): a `ClientAppOutput` declara os dois como `string` com padrão `auto` (`:38,40`), e é a API que manda.

### 2. A leitura

`src/services/app.ts` (novo):

```ts
import type { AxiosInstance } from 'axios';
import type { App } from 'src/types/app';

export async function fetchApp(instance: AxiosInstance): Promise<App | null>;
```

- Lê `process.env.NEXT_PUBLIC_APP_ID`. **Vazia ou ausente:** `console.warn('branding: NEXT_PUBLIC_APP_ID não definida, a marca cai no fallback do restaurante')` e `null`, **sem requisição**.
- Com a variável, ``instance.get<App>(`/apps/${appId}`)`` e devolve `response.data`. O header vem da instância recebida: o `fetchApp` não monta header nenhum.
- **Qualquer falha** (404 `app_not_found`, 5xx, rede): `console.error` com o id e o status, no formato do client (`branding: falha ao carregar o app <id> (status <n | 'sem resposta'>, <message>), a marca cai no fallback do restaurante`), e `null`. O status sai de `isAxiosError(error) ? error.response?.status : undefined` (`isAxiosError` é export nomeado do axios 1.3.4).
- **Nunca rejeita.** É isso que deixa o fallback da RN-02 estrutural: nenhum call site precisa de `catch` próprio, e nenhum `_document` ou `getStaticProps` da 03 ganha caminho novo para 500.
- Recebe a instância para servir aos dois lados: o `api` de `src/services/api.tsx` no navegador (esta task) e a instância própria de cada página no servidor (03).

### 3. O resolvedor

`src/branding/branding.ts` (novo). Só `import type` (decisão 5). Os nomes são os do client (RN-11), e `logoThumbUrl` é do indoor, sem par lá:

```ts
import type { App } from 'src/types/app';
import type { Restaurant } from 'src/types/restaurant';

export const DEFAULT_PRIMARY_COLOR = '#f0592a';
export const DEFAULT_SECONDARY_COLOR = '#4b4b4d';

export interface BrandingPalette {
  primary: string;
  secondary: string;
}

export interface Branding {
  palette: BrandingPalette;
  title: string | null;
  description: string | null;
  logoUrl: string | null;
  logoThumbUrl: string | null;
  coverDesktopUrl: string | null;
  coverMobileUrl: string | null;
  siteUrl: string | null;
}

export type BrandingRestaurant = Pick<Restaurant, 'name' | 'description'> &
  Partial<Pick<Restaurant, 'primary_color' | 'secondary_color' | 'image' | 'cover' | 'mobile_cover'>>;

export function isHexColor(value: string | null | undefined): value is string;
export function firstColor(...candidates: (string | null | undefined)[]): string | null;
export function firstText(...candidates: (string | null | undefined)[]): string | null;
export function createBranding(app: App | null, restaurant: BrandingRestaurant | null): Branding;
```

- `isHexColor`: `typeof value === 'string'` e `/^#([0-9a-f]{3}|[0-9a-f]{6})$/i` sobre `value.trim()` (client, `palette.ts:18,26-28`). `#rrggbbaa`, `rgb()` e nome de cor **não** passam.
- `firstColor`: o primeiro candidato que passa em `isHexColor`, **aparado** (decisão 4), ou `null`.
- `firstText`: o primeiro candidato string com algo além de espaço, aparado, ou `null` (client, `branding.ts:69-73`).

`createBranding`, campo a campo, sem um campo depender de outro (RN-03):

| Campo | Regra |
|---|---|
| `palette.primary` | `firstColor(app?.primary_color, restaurant?.primary_color) ?? DEFAULT_PRIMARY_COLOR` |
| `palette.secondary` | `firstColor(app?.secondary_color, restaurant?.secondary_color) ?? DEFAULT_SECONDARY_COLOR` |
| `title` | `firstText(app?.title, restaurant?.name)` |
| `description` | `firstText(app?.description, restaurant?.description)` |
| `logoUrl` | `firstText(app?.logo_url, restaurant?.image?.imageUrl)` |
| `logoThumbUrl` | `firstText(app?.logo_url, restaurant?.image?.imageThumbUrl, restaurant?.image?.imageUrl)` |
| `coverDesktopUrl` | `firstText(app?.cover_desktop_url, restaurant?.cover?.imageUrl)` |
| `coverMobileUrl` | `firstText(app?.cover_mobile_url, restaurant?.mobile_cover?.imageUrl)` |
| `siteUrl` | `https://{firstText(app?.full_subdomain)}`, só se `new URL()` aceitar. **Sem fallback para `restaurant.url`**, que é o domínio do site de delivery (decisão pendente 1, client `branding.ts:24-31`) |

O app também não tem miniatura: com `logo_url`, `logoThumbUrl` é o próprio `logo_url`.

### 4. As cores padrão num lugar só

`src/theme.ts` (alterado), `:6` e `:9`:

```diff
+import { DEFAULT_PRIMARY_COLOR, DEFAULT_SECONDARY_COLOR } from 'src/branding/branding';
 ...
     primary: {
-      main: '#f0592a',
+      main: DEFAULT_PRIMARY_COLOR,
     },
     secondary: {
-      main: '#4b4b4d',
+      main: DEFAULT_SECONDARY_COLOR,
       contrastText: '#fff',
```

O tema padrão continua igual. Só a origem do hex muda.

### 5. O módulo Redux `branding`

`src/store/redux/modules/branding/` (novo), no formato do `restaurant`:

```ts
// types.ts
import type { Branding } from 'src/branding/branding';

export const SET_BRANDING = '@branding/SET_BRANDING';

interface SetBranding {
  type: typeof SET_BRANDING;
  branding: Branding;
}

export type BrandingActionTypes = SetBranding;

// actions.ts
export function setBranding(branding: Branding): BrandingActionTypes;

// reducer.ts
export const INITIAL_STATE: Branding | null = null;
export default function branding(state = INITIAL_STATE, action: BrandingActionTypes): Branding | null;
// SET_BRANDING devolve action.branding; o default devolve state
```

`src/store/redux/modules/reducers.ts:8` (alterado):

```diff
-const reducers = combineReducers({ cart, restaurant, order, promotions, boardMovement });
+const reducers = combineReducers({ cart, restaurant, order, promotions, boardMovement, branding });
```

Com isso, `useSelector(state => state.branding)` (de `src/store/redux/selector`) é `Branding | null`. **`null` quer dizer "ainda carregando"**: depois da carga, o estado é sempre um `Branding`, mesmo com as duas leituras falhando (aí com as cores padrão e o resto `null`). Não há outra action: a marca é resolvida uma vez por carga.

### 6. As duas leituras em paralelo, e o tema depois das duas

`src/hooks/useFetchRestaurant.ts` (alterado), efeito em `:19-54`. O nome `useFecthRestaurant` e o retorno `[Theme, boolean]` ficam.

- `/restaurants` e `fetchApp(api)` disparam **juntas**, no mesmo efeito. A falha de `/restaurants` continua com o log de hoje (`'Erro ao carregar os dados do restaurante'`, `:48`) e vira `null` para o resolvedor. O `fetchApp` nunca rejeita.
- Quando **as duas** terminam: `createBranding(app, restaurant)`, `dispatch(setBranding(branding))` e `setTheme(createTheme(branding.palette.primary, branding.palette.secondary))`. Com o restaurante, também o `setRestaurant` com o `configs` formatado e o `reactGA` de hoje (`:28-45`), sem mudança.
- O `loading`, que segura o `InitialLoading`, só cai depois das duas (RN-09). Nenhum `setTheme` com a cor do restaurante antes disso.
- Exceção no processamento (por exemplo, `configs` ausente no payload) continua indo para o mesmo `console.log`, como hoje. Não pode virar rejeição sem tratamento.

Esboço (a forma é do executor; o comportamento acima é o que vale):

```ts
const restaurantRequest = api
  .get<Restaurant>('/restaurants')
  .then(response => response.data)
  .catch(() => {
    console.log('Erro ao carregar os dados do restaurante');
    return null;
  });

Promise.all([restaurantRequest, fetchApp(api)])
  .then(([restaurant, app]) => {
    const branding = createBranding(app, restaurant);

    dispatch(setBranding(branding));
    setTheme(createTheme(branding.palette.primary, branding.palette.secondary));

    if (restaurant) {
      // setRestaurant e reactGA, como em :28-45
    }
  })
  .catch(() => {
    console.log('Erro ao carregar os dados do restaurante');
  })
  .finally(() => {
    setLoading(false);
    document.body.classList.add('zoom');
  });
```

Com `/restaurants` falhando e sem app, o tema passa a ser o `createTheme` com as cores padrão, e não o `src/theme.ts`. A diferença é só a fonte (Poppins), num estado em que a home já não renderiza (`src/components/index/Index.tsx:55`).

### 7. Pré-checagem da cor das 8 lojas (decisão pendente 3), antes do merge

Só leitura, em produção. Os projetos são os de `delivery-infra/docs/vercel.md:18`: `topezeira-board`, `tias-burger-board`, `domrafa-board`, `casa-do-espetinho-board`, `pizzaria-super-7-board`, `recanto-primavera-board`, `toplanches-mesas` e `ohamburgues-indoor`, mais qualquer projeto de mesa que a API já tenha criado.

1. O domínio de produção de cada um sai do dashboard ou da REST API da Vercel (`delivery-infra/docs/vercel.md`, "Inventário sem abrir o dashboard"; acesso em `delivery-infra/docs/acessos.md`).
2. Para cada domínio:

   ```bash
   curl -s "https://<domínio>/" | grep -oE '<meta name="theme-color" content="[^"]*"'
   curl -s "https://<domínio>/" | grep -oE '"(primary|secondary)_color":[^,]*'
   ```

   O segundo lê o `__NEXT_DATA__` da home, que carrega o restaurante inteiro (`pages/index.tsx:43`). É ele que mostra a **secundária**, que o `theme-color` não mostra.
3. Conferir as duas cores contra `/^#([0-9a-f]{3}|[0-9a-f]{6})$/i`, depois de `trim()`.
4. Registrar a tabela (projeto, domínio, `theme-color`, primária, secundária, hex sim/não) na seção de implementação desta task.

**Se alguma cor não for hex, parar e levar ao dev antes do merge**, com a loja e o valor. Nenhum código se adapta a ela nesta task.

### 8. Documentação da `master`

- **`CLAUDE.md`**, "O fluxo da mesa" (`:55-63`):
  - uma linha `GET /apps/{NEXT_PUBLIC_APP_ID}` com "marca do app: título, cores, logo e capas";
  - a linha de `GET /restaurants` passa a dizer "estado da loja (`is_open`, `is_kitchen_open`) e fallback da marca".
- **`CLAUDE.md`**, "Comandos" (`:101-113`): uma frase sobre `NEXT_PUBLIC_APP_ID`. Ela é opcional, vem só do ambiente do projeto na Vercel, gravada pela API, e nunca do `.env.production` (RN-06). Sem ela, a marca é a do restaurante.
- **Skill `contratos-externos`** (`.claude/skills/contratos-externos/SKILL.md`):
  - `GET /apps/{appId}` na tabela de `:16-27`;
  - uma seção "Payload do app" com os 17 campos, a nulidade, o 404 `app_not_found`, o `full_subdomain` sem esquema e a origem (`daa9c8372`).
- **Skill `modelo-de-design`** (`.claude/skills/modelo-de-design/SKILL.md`):
  - "A cor da marca não é fixa" (`:32`) passa a dizer que `primary.main` vem do app (`GET /apps/{id}`) em runtime, com fallback para o restaurante e depois para o padrão (`DEFAULT_PRIMARY_COLOR`, `#f0592a`, na `master`);
  - **de passagem:** `:10` cita `src/theme-v4.ts`, que não existe na `master`. O tema de lá é `src/theme.ts` mais `src/helpers/createTheme.js`.

## Testes

Este repo não tem suíte automatizada. A verificação é manual e reprodutível.

**Estáticos** (baseline medida em `1809977`: `tsc` limpo; `eslint` com 0 erros e 2 avisos, em `src/hooks/use-board-socket.ts:7` e `src/hooks/use-client-socket.ts:6`):

1. `npx tsc --noEmit` sem erros.
2. `npx eslint src pages --ext .ts,.tsx` sem erro novo e sem aviso novo contra a baseline.
3. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` conclui **sem** `NEXT_PUBLIC_APP_ID`.
4. O mesmo comando com `NEXT_PUBLIC_APP_ID=<id do app de mesa de teste>` também conclui. Esta task não toca o servidor, então o build não muda de comportamento: o que se confere é que o id não quebra nada. Não rodar o build numa worktree com `next dev` no ar, porque o dev server perde o `routes-manifest` e passa a responder 500.
5. `grep -n 'NEXT_PUBLIC_APP_ID' .env.production` não encontra nada.
6. O `grep` da RN-04 cai de 11 linhas para 10: some `src/hooks/useFetchRestaurant.ts:39`, e nenhuma linha fica em `src/hooks/`. As 10 que sobram são da 02 (5, em `src/components/`) e da 03 (5, em `pages/`):

   ```bash
   grep -rnE '\.(primary_color|secondary_color|mobile_cover)\b|(restaurant|response\.data)\??\.(image|cover)\b' src pages | grep -v '^src/branding/'
   ```

**O resolvedor, no Node 24** (roda TypeScript sem build, porque o arquivo só tem `import type`). Abrir um `node` na raiz do repo:

```js
const { createBranding } = await import('./src/branding/branding.ts');
const app = { title: 'Mesa X', description: 'desc do app', primary_color: '#123456', secondary_color: null,
  logo_url: null, cover_desktop_url: 'https://cdn/app-capa.jpg', cover_mobile_url: null, full_subdomain: 'mesa.loja.sgrande.delivery' };
const restaurant = { name: 'Loja', description: 'desc da loja', primary_color: '#abcdef', secondary_color: '#fedcba',
  image: { imageUrl: 'https://cdn/logo.png', imageThumbUrl: 'https://cdn/logo-thumb.png' },
  cover: { imageUrl: 'https://cdn/capa.jpg' }, mobile_cover: { imageUrl: 'https://cdn/capa-m.jpg' } };
```

| Chamada | Esperado |
|---|---|
| `createBranding(null, null)` | `palette` `{ primary: '#f0592a', secondary: '#4b4b4d' }`, o resto `null` |
| `createBranding(app, restaurant).palette` | `{ primary: '#123456', secondary: '#fedcba' }` |
| `createBranding(app, restaurant).logoUrl` / `.logoThumbUrl` | `'https://cdn/logo.png'` / `'https://cdn/logo-thumb.png'` |
| `createBranding({ ...app, logo_url: 'https://cdn/app-logo.png' }, restaurant).logoThumbUrl` | `'https://cdn/app-logo.png'` |
| `createBranding(app, restaurant).coverDesktopUrl` / `.coverMobileUrl` | `'https://cdn/app-capa.jpg'` / `'https://cdn/capa-m.jpg'` |
| `createBranding({ ...app, primary_color: 'rgb(1,2,3)' }, restaurant).palette.primary` | `'#abcdef'` |
| `createBranding({ ...app, primary_color: 'red' }, { ...restaurant, primary_color: 'rgb(1,2,3)' }).palette.primary` | `'#f0592a'` |
| `createBranding({ ...app, primary_color: ' #ABC ' }, null).palette.primary` | `'#ABC'` |
| `createBranding({ ...app, title: '   ' }, restaurant).title` | `'Loja'` |
| `createBranding(app, restaurant).siteUrl` | `'https://mesa.loja.sgrande.delivery'` |
| `createBranding({ ...app, full_subdomain: 'a b' }, restaurant).siteUrl` | `null` |
| `createBranding(null, restaurant).siteUrl` | `null` (sem fallback para `restaurant.url`) |
| `createBranding(app, { id: 1, name: 'Loja', description: 'd', url: 'x' })` (o `category.restaurant`) | não lança; `title` `'Mesa X'`, `logoUrl` `null` |
| `JSON.stringify` de cada resultado acima, relido com `JSON.parse` | igual ao original: nenhum `undefined` |

**No navegador.**

*Preparo* (vale também para a 02 e a 03):

- **Pré-requisito: um app de mesa do restaurante de teste com marca diferente da loja.** É um registro em `restaurant_apps` com `kind = 'mesa'` do restaurante 1 (`38691b7e-…`), com título, descrição, cores, logo e capas diferentes dos da loja. Conferir no banco de dev:

  ```sql
  SELECT id, title, description, primary_color, secondary_color, logo_url, cover_desktop_url, cover_mobile_url
  FROM restaurant_apps WHERE restaurant_id = 1 AND kind = 'mesa';
  ```

  Sem registro, ou com a marca igual à da loja, parar e pedir ao dev. O id não está aqui de propósito.
- Para o caso de app de outra loja, um id qualquer de `SELECT id FROM restaurant_apps WHERE restaurant_id <> 1 LIMIT 1;`.
- Subir o dev server com as variáveis por env, porque o `next dev` não lê o `.env.production`, e o `NEXT_PUBLIC_*` só é relido ao reiniciar:

  ```bash
  NEXT_PUBLIC_API=<API de dev, terminando em /api/client/> NEXT_PUBLIC_SOCKET=<socket de dev> \
  NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad \
  NEXT_PUBLIC_APP_ID=<id do app de mesa> yarn dev -p <porta livre>
  ```

- Uma movimentação aberta do restaurante 1, para `/?session=<uuid>`.

*Roteiro* (em 390 × 844 e em 1280 × 800):

1. **(a) App com marca diferente da loja.** Abrir `/?session=<uuid>`.
   - **Network:** uma requisição a `apps/<id>` por carga, com `x-restaurant-id: 38691b7e-…`, e ela começa junto com `restaurants`, não depois.
   - **Redux DevTools:** `branding` com os campos do app.
   - **Cor:** a cor primária do app nos itens marcados em `primary`. No celular é o item ativo da navegação de baixo (`BottomNavigator.tsx:46`); no desktop, os ícones do cabeçalho (`Header.js:145-167`). Conferir com `getComputedStyle(el).color`. A barra de progresso da troca de rota (`App.tsx:139`) sai na secundária do app.
   - **Esperado nesta task:** logo, capas e nome continuam os da loja (02).
2. **Sem mesa.** Abrir `/board`, sem `?session`. O estado "sem mesa" (`BoardNoMovement`) sai com a cor do app (RN-07).
3. **Campo a campo (RN-03).** Com o Override content do DevTools na resposta de `apps/<id>`, recarregar uma vez por variação:
   - `secondary_color: null`: a primária é do app, e a secundária é da loja;
   - `primary_color: "rgb(255,0,0)"`: a primária é da loja;
   - `title: "   "`: `branding.title` é o nome da loja.
4. **(b) `logo_url` nulo** (pelo override, ou com `UPDATE restaurant_apps SET logo_url = NULL WHERE id = '<id>'` no banco de dev, restaurando o valor no fim). Em `branding`, `logoUrl` e `logoThumbUrl` são os da loja, e todo o resto é do app.
5. **Sem piscar (RN-09).** Atrasar só a resposta do app. Pode ser pelo Playwright, com `page.route('**/apps/**', async route => { await new Promise(resolve => setTimeout(resolve, 3000)); await route.continue(); })`, gravando a carga. Ou pelo DevTools, com Network em "Slow 3G" e Performance com "Screenshots".
   - **Observar:** o `InitialLoading` fica na tela até a resposta do app, e o primeiro quadro sem ele já tem a cor do app;
   - nenhum quadro tem a cor da loja.
6. **(c) Sem a variável.** Reiniciar o dev server sem `NEXT_PUBLIC_APP_ID`. Em `/?session=<uuid>`, `/menu`, `/offers`, `/board` e `/board` sem `?session`:
   - o filtro `apps/` do Network não mostra **nenhuma** requisição;
   - o console tem o `console.warn` do `fetchApp`;
   - a cor é idêntica à de hoje.
   - **Evidência:** prints de antes (`origin/master` `1809977`, mesmo restaurante e mesmo formato) e de depois.
7. **(d) App de outra loja.** Reiniciar com o id de outra loja:
   - `apps/<id>` responde 404 `app_not_found`;
   - a cor é a da loja;
   - o `InitialLoading` sai normalmente, sem tela de erro;
   - o console tem o `console.error` do `fetchApp` com `status 404` (além da linha `[api] request failed` do interceptor).
8. **Falha de rede.** Com o bloqueio de URL do DevTools em `*apps*`, recarregar. Mesmo resultado do passo 7, com "sem resposta" no lugar do status.

## Critérios de aceitação

- [x] `src/types/app.ts` declara o `App` com os 17 campos da `ClientAppOutput` (`daa9c8372`), com `icon_background` e `splash_background` não nulos.
- [x] `fetchApp(instance)` nunca rejeita. Sem `NEXT_PUBLIC_APP_ID`, faz `console.warn` e nenhuma requisição. Com falha, faz `console.error` com o id e o status e devolve `null`.
- [x] `createBranding` devolve a tabela de Testes no Node 24, sem nenhum `undefined`, e aceita o `{ id, name, description, url }` da categoria sem lançar.
- [x] `state.branding` é `null` até a carga terminar, e depois um `Branding`, mesmo com as duas leituras falhando. `state.restaurant` continua igual ao de hoje.
- [x] Com o app de mesa de teste, as cores do tema são as do app desde o primeiro quadro sem o `InitialLoading`. Com a resposta do app atrasada 3 s, nenhum quadro mostra a cor da loja.
- [x] `/restaurants` e `apps/<id>` saem em paralelo, uma vez cada por carga.
- [x] Sem `NEXT_PUBLIC_APP_ID`: nenhuma requisição a `/apps/`, e a cor idêntica à de hoje, com prints de antes e depois.
- [x] Com o id de um app de outra loja (404) ou com a rede bloqueada: as cores da loja, sem tela de erro e com o `console.error` do status.
- [x] Cor do app que não seja hex cai na da loja, e a da loja que não seja hex cai no padrão `#f0592a`/`#4b4b4d`.
- [x] A pré-checagem das 8 lojas está registrada nesta task. Toda cor é hex, ou o dev decidiu antes do merge.
- [x] `NEXT_PUBLIC_APP_ID` não está no `.env.production`.
- [x] `src/hooks/useFetchRestaurant.ts:39` sai do `grep` da RN-04.
- [x] `CLAUDE.md` (fluxo da mesa e `NEXT_PUBLIC_APP_ID`) e as skills `contratos-externos` e `modelo-de-design` atualizadas.
- [x] Nada de `@mui/*`, `'use client'`, `sx` ou import da `feat/indoor-v2` no diff.
- [x] `npx tsc --noEmit` sem erros, e o `eslint` sem erro nem aviso novo.
- [x] `npx next build` concluindo com as vars de restaurante injetadas, com e sem `NEXT_PUBLIC_APP_ID`.

## Fora de escopo

- **Logo, capas, nome e descrição nas telas:** 02 ([#115](https://github.com/sgrande-delivery/delivery-indoor/issues/115)).
- **O que o servidor renderiza** (`_document`, `<title>`, `og:*`, `theme-color`, manifest) e o `fetchApp` nas funções de dados das páginas: 03 ([#116](https://github.com/sgrande-delivery/delivery-indoor/issues/116)).
- **A redesign** (`feat/indoor-v2`): 04 ([#117](https://github.com/sgrande-delivery/delivery-indoor/issues/117)).
- **Tela, toast ou estado de erro para a falha de `/apps/`**: a RN-02 manda cair no restaurante com log.
- **Conferir `kind`, `online` ou `environment` do app**, e as superfícies de `splash_url`, `icon_background`, `splash_background`, `version` e `path`: fora da spec.
- **Cache da marca entre cargas** (`localStorage`).
- **Adaptar o código a uma loja com cor fora de hex**: se a pré-checagem achar uma, a decisão é do dev.
- **Dar `NEXT_PUBLIC_APP_ID` aos 8 projetos manuais**, ou pôr a variável em qualquer arquivo versionado.
- **Renomear `useFecthRestaurant`.**
- **Da spec:** remover a marca do restaurante, o `delivery-admin`, mudar o contrato da API, favicon e logo do `InitialLoading`, `keywords` e o `PlayStoreBox`.

## Branch

`task/114-branding-app-fetch-theme`, cortada de `origin/master` (`1809977`) em 2026-12-08.

## Implementação

**Concluída em:** 2026-12-08 (código e verificação estática; os critérios de navegador ficam abertos)

### Camadas tocadas

- **Tipo:** `src/types/app.ts` (novo, 17 campos).
- **Serviço:** `src/services/app.ts` (novo, `fetchApp(instance)`).
- **Resolvedor:** `src/branding/branding.ts` (novo, só `import type`): `Branding`, `BrandingPalette`, `BrandingRestaurant`, `createBranding`, `isHexColor`, `firstColor`, `firstText`, `DEFAULT_PRIMARY_COLOR`, `DEFAULT_SECONDARY_COLOR`.
- **Redux:** `src/store/redux/modules/branding/{types,actions,reducer}.ts` (novos: `SET_BRANDING`, `setBranding`) e registro em `modules/reducers.ts` (`state.branding`).
- **Hook:** `src/hooks/useFetchRestaurant.ts` (as duas leituras em `Promise.all`, tema só depois das duas).
- **Tema padrão:** `src/theme.ts` importa as cores padrão de `src/branding/branding.ts`.
- **Docs:** `CLAUDE.md` (fluxo da mesa e `NEXT_PUBLIC_APP_ID`), skills `contratos-externos` (rota e "Payload do app") e `modelo-de-design` (cor da marca; `theme-v4.ts` corrigido).

### Contratos consumidos

- `GET {NEXT_PUBLIC_API}apps/{NEXT_PUBLIC_APP_ID}` com o `x-restaurant-id` do `api`; shape `ClientAppOutput` (`daa9c8372`), conforme a task. Não conferido contra a API local (nenhum app de mesa de teste foi usado, e nenhum registro foi criado).

### Variáveis de ambiente novas

- `NEXT_PUBLIC_APP_ID` — id do app de mesa, opcional, pública no bundle. Lida literalmente (`process.env.NEXT_PUBLIC_APP_ID`). Não está em nenhum `.env*` versionado (`grep` no `.env.production`: sem resultado).

### Decisões que tomei por conta própria

- `resolveSiteUrl` (interno, não exportado): `new URL('https://<host>')` dentro de `try`, aceitando só se `protocol === 'https:'`, e não `new URL(url);` solto, porque o ESLint do repo tem `no-new` como erro.
- `firstText` devolve o texto **aparado** (a task diz "aparado" para `firstText`; `title: '   '` cai no restaurante).
- No hook, o `setRestaurant` e o `reactGA` ficaram dentro do `if (restaurant)`, no mesmo `.then` que o `setBranding`/`setTheme`; exceção ali cai no mesmo `console.log` de antes, e o `finally` derruba o `loading`.
- `fetchApp` monta a mensagem com `error instanceof Error ? error.message : String(error)`.

### Pré-checagem da decisão pendente 3 (medida pelo dev em 2026-12-08, lida do `__NEXT_DATA__` da home)

| projeto | restaurant_id | primary | secondary | hex |
|---|---|---|---|---|
| `topezeira-board` | 1 | `#f3561c` | `#f3561c` | sim |
| `tias-burger-board` (alias `tias-burger-board-sgrande-delivery.vercel.app`; `tias-burger-board.vercel.app` dá 404) | 10 | `#222` | `#e32636` | sim |
| `domrafa-board` | 6 | `#a10d0d` | `#28a745` | sim |
| `casa-do-espetinho-board` | 107 | `#c2372e` | `#2a2a2a` | sim |
| `pizzaria-super-7-board` | 130 | `#eac01c` | `#000000` | sim |
| `recanto-primavera-board` | 111 | `#750002` | `#f0c800` | sim |
| `toplanches-mesas` | 2 | `#bb0000` | `#247046` | sim |
| `ohamburgues-indoor` | 108 | `#f5ec00` | `#000000` | sim |

Todas casam com `/^#([0-9a-f]{3}|[0-9a-f]{6})$/i`: nenhuma loja muda de cor com a RN-03. O `theme-color` da `<meta>` não foi coletado (só o `__NEXT_DATA__`).

### Como testar

Estáticos e resolvedor (feitos): ver abaixo. No navegador, o roteiro da seção Testes, com o app de mesa de teste (passos 1 a 8).

### O que NÃO foi verificado

- **Todo o roteiro de navegador** (passos 1 a 8, inclusive "sem piscar" e prints de antes e depois): não rodei `next dev`, e não há app de mesa de teste conferido. Os critérios de cor, paralelismo das requisições, `state.branding` no DevTools, app de outra loja e rede bloqueada **ficam desmarcados**.
- **Verificado:** `npx tsc --noEmit` limpo; `eslint src pages --ext .ts,.tsx` com 0 erros e os mesmos 2 avisos da baseline; `next build` (com `NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/`) concluindo sem e com `NEXT_PUBLIC_APP_ID=01a0b046-55da-7040-a186-6ece83393646` (id presente no bundle só no segundo; `api.sgrande.delivery` ausente de `.next/static`); `createBranding` rodado no Node 24 contra a tabela de Testes (todas as linhas conferem, `JSON` sem `undefined`); `grep` da RN-04 em 10 linhas, nenhuma em `src/hooks/`.

### Validação no navegador (2026-12-08)

Playwright com o Chromium do sistema, `next dev` desta worktree contra a API local (`127.0.0.1:8095`, restaurante 1, mesa aberta `88d619b7-…`). App de mesa de teste criado só no banco local: `0193f0a1-1120-7000-8000-000000000112`, `#1565c0`/`#2e7d32`. A cor da loja é `#f4744f`; o padrão da `master` é `#f0592a`. Como o Material-UI v4 não expõe variável CSS, a cor do tema foi medida pelas ocorrências de cada hex (e do `rgb` correspondente) nas folhas de estilo do JSS.

| Cenário | Resultado |
|---|---|
| App de mesa, celular (390×844), tablet em pé (820×1180) e deitado (1180×820): `/`, `/menu`, `/offers`, `/cart`, `/board` e sem mesa | só a cor do app nas folhas (10 a 26 ocorrências por tela), zero da loja e zero do padrão, nas 18 combinações; um `GET /restaurants` e um `GET /apps/{id}` por carga |
| RN-09, `/apps` atrasado 3 s | amostra por quadro: `padrão` → `padrão+app` (9 ms, troca de folha do JSS) → `app`; nenhum quadro com a cor da loja |
| RN-09, `/restaurants` atrasado 3 s | a mesma sequência, nenhum quadro com a cor da loja |
| Sem `NEXT_PUBLIC_APP_ID`, comparado à `origin/master` (`1809977`) nos três formatos e nas 6 telas | nenhuma requisição a `/apps/`; as contagens de cor iguais tela a tela; 13 das 18 telas idênticas pixel a pixel, e o resto difere só em miniaturas de produto ainda carregando e nas setas do carrossel |
| App de outra loja (`01a01145-…`, 404), `/apps` 500 e rede abortada | tema com a cor da loja, `InitialLoading` sai, sem tela de erro, `console.error` com o status (`404`, `500`, `sem resposta`) |
| Logo, capa e nome | continuam da loja, como esperado: são da #115 |

Prints em `/tmp/i112/shots/` (`v1app-*`, `v1nv-before-*`, `v1nv-after-*`, `v1fail-*`).

### Ajuste depois da review

`fetchApp` não usa mais `String(error)` no `catch` (achado 1 da review): com um objeto sem `toString` ele lança ali dentro, e o `fetchApp` rejeitaria — o que, no `_document` da #116, vira 500. Agora sai a `message` do `Error`, a própria string, ou "erro sem mensagem". É a única linha que se afasta do client, e o comentário diz por quê.

### Ajuste depois da review da #116: timeout de 5 s no `fetchApp`

A review da #116 mediu que um `/apps` que **não responde** (a conexão fica aberta) quebra o `next build` (`Static page generation … still timing out after 3 attempts`) e trava `/menu` e `/menu/[url]` — o axios não tem timeout por padrão. O `fetchApp` passou a ter `timeout: 5000` (`APP_FETCH_TIMEOUT_MS`), nas duas stacks: sem resposta em 5 s, a leitura vira falha, sai o `console.error` ("status sem resposta, timeout of 5000ms exceeded") e a marca cai no restaurante. Isso também limita a espera do `InitialLoading` (RN-09) a 5 s além do `/restaurants`. É a segunda linha que se afasta do client, que não tem timeout; o `/restaurants` daqui também não tem, e ficou como está (fora do escopo).

### Correções aplicadas em review

- `.claude/skills/modelo-de-design/SKILL.md:32`: a frase dava dois padrões para a `master`, `#f0592a` e "`#FF5A1F` serve de fallback". Agora diz o padrão de cada stack: `#f0592a` na `master` e `#FF5A1F` na `feat/indoor-v2` (`src/theme/palette.ts:15` de lá), que é o valor do tenant de referência.

## Follow-ups identificados em review

- **(baixa) Ainda dizem que a primária vem de `restaurant.primary_color`:** `.claude/agents/code-reviewer-typescript.md:98` (modo de falha 20), `.claude/agents/indoor-agent.md:31` e `.claude/design-system/tokens.json:30,34` (`"from": "restaurant.primary_color"`). Na `master`, depois desta task, a ordem é app → restaurante → padrão. Ficaram fora da lista de docs da mudança 8, e prompt de agente não é editado em review. O `tokens.json` espelha o `src/theme/palette.ts` da v2, então o lugar natural é a 04 (#117), ou um ajuste de docs na `master` junto com a 02 e a 03.
