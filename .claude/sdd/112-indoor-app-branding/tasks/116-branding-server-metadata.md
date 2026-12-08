# 03 — Marca do app no que o servidor renderiza: título, `og:*`, `theme-color` e manifest

**Issue:** [#116](https://github.com/sgrande-delivery/delivery-indoor/issues/116)
**Feature:** [Marca do app de mesa vinda do próprio app](../spec.md) — issue #112
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 01 ([#114](https://github.com/sgrande-delivery/delivery-indoor/issues/114))
**Status:** pendente

## Objetivo

O HTML que o servidor entrega passa a sair com a marca do app de mesa: o `<title>` e a `meta description` das páginas, os `og:*`, o `<meta name="theme-color">` e o manifest. Cada função de dados que já lê o restaurante (`_document`, `getStaticProps` e `getServerSideProps`) lê também o app, em paralelo e com a própria instância do axios, e resolve a marca com o `createBranding` da 01. Com esta task, nenhuma página em `pages/` lê marca direto do restaurante, e fica medido quando o `public/manifest.json` é regravado em produção.

## Contexto

### O que a 01 entrega (contrato que esta task consome)

- `fetchApp(instance: AxiosInstance): Promise<App | null>`, de `src/services/app.ts`. **Nunca rejeita.** Sem `NEXT_PUBLIC_APP_ID`, faz `console.warn` e devolve `null` sem requisição; com falha, faz `console.error` com o status e devolve `null`.
- `createBranding(app: App | null, restaurant: BrandingRestaurant | null): Branding`, de `src/branding/branding.ts`. `BrandingRestaurant` é `Pick<Restaurant, 'name' | 'description'>` com cores e imagens opcionais, então tanto o `Restaurant` de `/restaurants` quanto o `category.restaurant` de `/categories/{url}` servem.
- `Branding`: `palette: { primary: string; secondary: string }` mais `title`, `description`, `logoUrl`, `logoThumbUrl`, `coverDesktopUrl`, `coverMobileUrl` e `siteUrl`, todos `string | null`. **Nunca `undefined`**, então o objeto vai inteiro por props de `getStaticProps` e `getServerSideProps`, que recusam serializar `undefined`. `siteUrl` é `https://{full_subdomain}` do app, ou `null`, e nunca cai em `restaurant.url`.

### Os pontos, no código de hoje (`origin/master` `1809977`)

Cada página cria a própria instância do axios com `baseURL` e `x-restaurant-id`. Essa instância é a que vai para o `fetchApp`:

| # | Ponto | Instância | Leitura de hoje | O que lê de marca |
|---|---|---|---|---|
| 9 | `pages/_document.tsx:126-186` (`getInitialProps`) | `api`, local (`:137-142`) | `api.get('restaurants')` (`:144`), sem `try` | `name` e `description` no manifest (`:150-152`); `image.imageUrl` no ícone (`:156`); `primary_color` em `theme_color`/`background_color` (`:164-165`) e no `themeColor` (`:178`), que vira o `<meta name="theme-color">` (`:78`) |
| 10 | `pages/index.tsx:31-47` (`getStaticProps`, `revalidate: 60`) | `api`, local (`:32-37`) | `api.get<Restaurant>('/restaurants')` (`:39`), sem `try` | `<title>` = `name` (`:16`), `description` (`:18`), `og:url` = `url` (`:20`), `og:title` = `title`, o campo de SEO (`:21`), `og:site_name` = `name` (`:22`), `og:description` (`:23`), `og:image` = `image.imageUrl` (`:24`) |
| 11 | `pages/menu/index.tsx:45-74` (`getServerSideProps`) | `instance` (`:46-51`) | `/categories` (`:54`) e depois `/restaurants` (`:57-58`), num `try` (`:53-73`) | `name` e `description` no `<title>` (`:29`, `:34`) e na `meta description` (`:35`) |
| 12 | `pages/offers.tsx:37-67` (`getStaticProps`, `revalidate: 300`) | `api`, local (`:38-43`) | `/products` (`:45-47`) e depois `/restaurants` (`:49-51`), sem `try` | `name` e `description` no `<title>` (`:20`, `:25`) |
| 13 | `pages/menu/[url].tsx:85-127` (`getServerSideProps`) | `axiosInstance` (`:86-91`) | `/categories/{url}` (`:94-99`), num `try` (`:93-126`) | `category.restaurant.name` e `.description` no `<title>` (`:40-42`), `.url` no `og:url` (`:62`), `.name` no `og:site_name` (`:64`) |

**Ficam como estão, porque não são marca:** `keywords` da home (`pages/index.tsx:17`, o app não tem o campo), o `og:title`, o `og:description`, a `description`, as `keywords` e o `og:image` da categoria (`[url].tsx:59-60,63,65-66`, que são da categoria), o favicon (`_document.tsx:76`), os `configs` do `_document` (`:145`, `:180-183`) e o `manifest: response.data.manifest` (`:179`).

**A instância é a da página, nunca o `api` de `src/services/api.tsx`** (CLAUDE.md, "O que NÃO fazer", e plan, "Decisões arquiteturais"). O motivo antigo, o `localStorage` no interceptor, saiu do `api.tsx` na `045c367`, mas a regra e o padrão das cinco páginas continuam.

### O `category.restaurant`

Na categoria, o restaurante do `createBranding` é o `category.restaurant` que já vem no payload, e não uma leitura nova de `/restaurants` (plan, Task 03). **Ele não é o restaurante inteiro:** a API carrega só `restaurant:id,name,description,url` (delivery-api `daa9c8372`, `core/Category/Infra/DB/Eloquent/CategoryRepository.php:121`). O tipo de hoje (`src/types/category.ts:21`, `restaurant: Restaurant`) mente sobre isso. Com ele, o fallback da categoria cobre `title` e `description`, que são os únicos campos de marca que a página usa, além do `siteUrl`, que é só do app.

### O manifest (RN-05)

O `_document` grava `public/manifest.json` em disco a cada renderização (`_document.tsx:169-174`), e o arquivo é ignorado pelo git (`.gitignore:4`). Ainda não se mediu quando ele é regravado em produção na Vercel. **A hipótese a confirmar** é que o sistema de arquivos da função é só leitura, que o `fs.writeFile` de runtime falha (o erro vai para o `console.log` de `:172`) e que o arquivo servido é o gravado durante o `next build`. Se for isso, o manifest mostra a marca do momento do deploy, e não a de agora. Esta task mede e registra (mudança 6). Não conserta.

### Requisitos cobertos

- **RF-01** (a parte do servidor): uma leitura de `/apps/{id}` em cada leitura do restaurante que o servidor já faz.
- **RF-07:** `<title>`, `meta description`, `og:title`, `og:site_name`, `og:description`, `og:image`, `og:url`, `theme-color` e manifest.
- **RN-02** no servidor (nenhuma página responde 500 por causa do app), **RN-04** na metade `pages/`, **RN-05** (a medida) e **RN-08**.
- **Decisão pendente 1, no default:**
  - `og:title` passa a ser o título resolvido (`branding.title`);
  - `og:url` passa a ser o `branding.siteUrl`, **sem fallback para `restaurant.url`**, e sem `full_subdomain` a tag não sai;
  - **consequência registrada:** nos 8 projetos manuais, o `og:url` some da home e da categoria, e o `og:title` da home passa de `restaurant.title` a `restaurant.name`. Nada disso aparece na tela.

### Decisões desta task

1. **`fetchApp` em paralelo com a leitura do restaurante**, por `Promise.all`. Como ele nunca rejeita, o `Promise.all` só rejeita pelo que já rejeitava hoje. O tratamento de erro de cada página (o `try` do cardápio e da categoria, e nenhum `try` no resto) fica como está.
2. **Página que lia o restaurante só para a marca deixa de levá-lo nas props.** O cardápio (`MenuPageProps.restaurant`, `:12`) e ofertas (`OffersPageProps.restaurant`, `:16`) trocam `restaurant` por `branding`. A home leva os dois, porque `keywords` continua do restaurante.
3. **Tag de URL sem valor não sai, e texto sem valor vira `''`.** O `og:url` e o `og:image` só são renderizados com valor. `<title>`, `description`, `og:title`, `og:site_name` e `og:description` usam `?? ''`, para não imprimir `null`.
4. **`theme-color` é `branding.palette.primary`**, que sempre existe, como no client (`app/layout.tsx:80` de lá). Com a cor da loja fora de hex e sem app, a tag passa a sair com o padrão `#f0592a`, e não com o valor torto de hoje. A 01 confere as 8 lojas antes disso (mudança 7 dela).
5. **O ícone do manifest só entra com `logoUrl`.** Sem ele, `icons: []`, e não um `src` nulo.

### Armadilhas

- **`og:url` da categoria é o `siteUrl` mais o caminho:** `${branding.siteUrl}/menu/${category.url}`. Sem `siteUrl`, a tag não sai. Montar com `category.restaurant.url` é exatamente o que a decisão 1 tira.
- **`branding.title` não é `restaurant.title`.** O segundo é o campo de SEO que o `og:title` usava, e ele sai da página.
- **O build também chama a API.** `_document` e `getStaticProps` rodam no `next build`, então o build passa a fazer `/apps/{id}` quando a variável existe. Uma falha ali vira `console.error` no log do build, e não build quebrado.
- **Esta task não toca `src/components/`.** As telas são da 02, e as duas correm em paralelo a partir da 01.

## Mudanças

### 1. `_document`

`pages/_document.tsx` (alterado), `getInitialProps` (`:137-185`):

```diff
-  const response = await api.get('restaurants');
+  const [response, app] = await Promise.all([api.get<Restaurant>('restaurants'), fetchApp(api)]);
   const { configs } = response.data;
-  const restaurant = response.data;
+  const branding = createBranding(app, response.data);
```

- **Manifest** (`:149-167`):
  - `short_name` e `name` passam a `branding.title`, e `description` a `branding.description`;
  - `icons` é `[{ src: branding.logoUrl, sizes: '512x512', type: 'image/png' }]` com `logoUrl`, ou `[]` sem ele;
  - `theme_color` e `background_color` passam a `branding.palette.primary`;
  - o resto não muda.
- `:178`: `themeColor: branding.palette.primary`.
- O `fs.writeFile` (`:170-174`) não muda: a mudança 6 mede.

### 2. Home

`pages/index.tsx` (alterado):

- `IndexPageProps` (`:8-10`) ganha `branding: Branding`;
- `getStaticProps` (`:39`) faz `Promise.all([api.get<Restaurant>('/restaurants'), fetchApp(api)])` e devolve `{ restaurant, branding: createBranding(app, restaurant) }`;
- `revalidate: 60` fica.

`<Head>` (`:15-25`):

| Tag | Passa a ser |
|---|---|
| `<title>` (`:16`) | `branding.title ?? ''` |
| `keywords` (`:17`) | `restaurant.keywords`, sem mudança |
| `description` (`:18`) | `branding.description ?? ''` |
| `og:url` (`:20`) | `branding.siteUrl`, só se houver |
| `og:title` (`:21`) | `branding.title ?? ''` |
| `og:site_name` (`:22`) | `branding.title ?? ''` |
| `og:description` (`:23`) | `branding.description ?? ''` |
| `og:image` (`:24`) | `branding.logoUrl`, só se houver |

### 3. Cardápio

`pages/menu/index.tsx` (alterado):

- `:57-58`: `Promise.all([instance.get<Restaurant>('/restaurants'), fetchApp(instance)])`, dentro do mesmo `try`, depois de `/categories` como hoje;
- as props levam `branding: createBranding(app, restaurant)` no lugar de `restaurant`, e `MenuPageProps.restaurant?` (`:12`) vira `branding?: Branding`;
- `:29` e `:35` montam o texto com `branding?.title ?? ''` e `branding?.description ?? ''`, no mesmo formato de hoje.

### 4. Ofertas

`pages/offers.tsx` (alterado):

- `:49-51`: `Promise.all([api.get<Restaurant>('/restaurants'), fetchApp(api)])`, depois de `/products` como hoje;
- as props levam `branding` no lugar de `restaurant`, e `OffersPageProps.restaurant` (`:16`) vira `branding: Branding`;
- `:20`: `` `Ofertas em ${branding.title ?? ''} - ${branding.description ?? ''}` ``;
- `revalidate: 300` fica.

### 5. Categoria

`pages/menu/[url].tsx` (alterado):

- `:94-99`: ``Promise.all([axiosInstance.get<…>(`/categories/${params?.url}`, { params: … }), fetchApp(axiosInstance)])``, dentro do mesmo `try`;
- `:109-115`: as props ganham `branding: createBranding(app, category.restaurant)`, e `CategoryPageProps` (`:25-30`) ganha `branding?: Branding`;
- **nenhuma** leitura nova de `/restaurants`.

No render:

- `:40-42`: `` `${category.name} em ${branding.title ?? ''} - ${branding.description ?? ''}` ``. O ramo `'Menu'` (sem categoria) fica;
- `:62`: `og:url` = `` `${branding.siteUrl}/menu/${category.url}` ``, só com `siteUrl`;
- `:64`: `og:site_name` = `branding.title ?? ''`;
- `:59-60`, `:63` e `:65-66` não mudam.

`src/types/category.ts` (alterado), `:21`: `restaurant: Restaurant` passa a `restaurant: CategoryRestaurant`, com `export type CategoryRestaurant = Pick<Restaurant, 'id' | 'name' | 'description' | 'url'>`. É o que a API carrega (Contexto), e o `createBranding` aceita esse tipo pelo `BrandingRestaurant`. Hoje, o único leitor de `category.restaurant` é esta página.

### 6. Medida do manifest em produção (RN-05)

Só leitura, num dos projetos de mesa em produção (por exemplo, `topezeira-board`; domínio e acesso em `delivery-infra/docs/vercel.md` e `delivery-infra/docs/acessos.md`):

1. `curl -s "https://<domínio>/manifest.json"`, comparando `name` e `theme_color` com o `name` e o `primary_color` que a loja serve agora, pelo `__NEXT_DATA__` da home: `curl -s "https://<domínio>/" | grep -oE '"(name|primary_color)":"[^"]*"' | head`. Anotar também a data do último deploy de produção do projeto.
2. Nos logs de runtime do projeto na Vercel (dashboard ou REST API), procurar o erro do `fs.writeFile`: `EROFS`, ou `manifest.json`.
3. Concluir uma das duas: **gravado só no build**, e então a marca do manifest só muda com deploy; ou **regravado em runtime**, dizendo quando.
4. Registrar no `plan.md`, numa seção "Aprendizados que valem para as próximas tasks" (criar se não existir), com a data, o projeto, as evidências e a conclusão.

Se o manifest só for gravado no build, **não consertar aqui.** Isso vira follow-up para o dev (Fora de escopo).

## Testes

Este repo não tem suíte automatizada. A verificação é manual e reprodutível.

**Estáticos** (baseline em `1809977`: `tsc` limpo; `eslint` com 0 erros e 2 avisos, em `use-board-socket.ts:7` e `use-client-socket.ts:6`):

1. `npx tsc --noEmit` sem erros.
2. `npx eslint src pages --ext .ts,.tsx` sem erro novo nem aviso novo contra a baseline.
3. **Build sem a variável:** `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build`.
   - Conclui, e o log tem o `console.warn` do `fetchApp` nas páginas pré-renderizadas.
   - `grep -oE '<title>[^<]*</title>|<meta[^>]*theme-color[^>]*>' .next/server/pages/index.html` mostra o nome e a cor da loja.
4. **Build com a variável:** o mesmo comando com `NEXT_PUBLIC_APP_ID=<id do app de mesa de teste>`.
   - Conclui. O `.env.production` aponta para a API de produção, onde esse id não existe, então o log tem o `console.error` com `status 404`, e o build **não** quebra. É o caminho da RN-02 no build.
   - O caminho feliz no build é opcional: o mesmo build com `NEXT_PUBLIC_API=<API de dev>` (a variável é inlinada) e o mesmo `grep`, agora com o título do app.
5. O `public/manifest.json` que o build grava é ignorado pelo git e não entra no commit. Não rodar o build numa worktree com `next dev` no ar.
6. Os `grep` dos critérios de aceitação.

**HTML servido.** O preparo é o da 01 ("Testes", "Preparo"): o app de mesa do restaurante 1, com marca diferente da loja e, de preferência, com `full_subdomain`; o dev server com as variáveis por env; e uma movimentação aberta. No `next dev`, o `getStaticProps` e o `_document` rodam a cada requisição. Para cada cenário:

```bash
for path in '/' '/?session=<uuid>' '/menu' '/offers' '/menu/<url de uma categoria>' '/board' '/board?session=<uuid>' '/cart'; do
  echo "== $path $(curl -s -o /dev/null -w '%{http_code}' "http://localhost:<porta>$path")"
  curl -s "http://localhost:<porta>$path" | grep -oE '<title>[^<]*</title>|<meta[^>]*(name="description"|name="theme-color"|property="og:[a-z_]+")[^>]*>'
done
curl -s "http://localhost:<porta>/manifest.json"
```

E o `view-source:` da home, com e sem `?session`, no navegador.

1. **(a) App com marca diferente da loja.**
   - **Home** (com e sem `?session`, que dão o mesmo HTML):
     - `<title>`, `og:title` e `og:site_name` = `title` do app;
     - `description` e `og:description` = `description` do app;
     - `og:image` = `logo_url`;
     - `og:url` = `https://<full_subdomain>`, ou ausente se o app não tiver subdomínio;
     - `theme-color` = `primary_color` do app;
     - `keywords` da loja.
   - **Cardápio:** "`<title do app>` - Cardápio - `<description do app>`".
   - **Ofertas:** "Ofertas em `<title do app>` - `<description do app>`".
   - **Categoria:**
     - "`<categoria>` em `<title do app>` - `<description do app>`";
     - `og:site_name` = `title` do app;
     - `og:url` = `https://<full_subdomain>/menu/<url>`, ou ausente;
     - `og:title`, `og:description` e `og:image` continuam os da categoria.
   - **`/board` e `/cart`:** `theme-color` do app.
   - **Manifest:** `name`, `short_name`, `description`, o ícone, `theme_color` e `background_color` do app.
   - Todas as páginas respondem 200.
2. **(b) `logo_url` nulo**, com `UPDATE restaurant_apps SET logo_url = NULL WHERE id = '<id>'` no banco de dev, restaurando no fim. O override do DevTools não alcança o servidor. **Observar:** o `og:image` e o ícone do manifest são o `image.imageUrl` da loja, e o resto continua do app.
3. **(c) Sem a variável.** Reiniciar sem `NEXT_PUBLIC_APP_ID`, e rodar o mesmo laço contra `origin/master` (`1809977`) e contra esta branch, com `diff` das duas saídas. **A única diferença esperada é a da decisão pendente 1:**
   - o `og:url` some da home e da categoria;
   - o `og:title` da home passa de `restaurant.title` a `restaurant.name`.

   Também esperado: o `theme-color` igual, se a cor da loja é hex; o terminal do dev server com o `console.warn` a cada renderização; e nenhuma linha `GET /api/client/apps/` no log de acesso da API de dev.
4. **(d) App de outra loja.** Reiniciar com o id de um app de outra loja (404 `app_not_found`):
   - todas as páginas respondem 200, com as tags da loja e sem `og:url`;
   - o terminal tem o `console.error` do `fetchApp` com `status 404`, a cada renderização;
   - nenhuma página responde 500.

## Critérios de aceitação

- [ ] Com o app de mesa de teste, o HTML servido da home traz `<title>`, `description`, `og:title`, `og:site_name`, `og:description`, `og:image`, `og:url` (`https://<full_subdomain>`) e `theme-color` do app. O cardápio, ofertas e a categoria trazem o título e a descrição do app, e `/board` e `/cart` trazem o `theme-color` do app.
- [ ] O manifest servido traz o `name`, o `short_name`, a `description`, o ícone, o `theme_color` e o `background_color` do app.
- [ ] Na categoria, `og:title`, `og:description`, `og:image` e `keywords` continuam os da categoria, e o `og:url` é `https://<full_subdomain>/menu/<url>`.
- [ ] O `og:url` nunca é montado com `restaurant.url`. Sem `full_subdomain`, ou sem a variável, a tag não sai.
- [ ] Com `logo_url` nulo, o `og:image` e o ícone do manifest são o logo da loja, e o resto continua do app.
- [ ] Sem `NEXT_PUBLIC_APP_ID`, o HTML é igual ao de hoje, menos o `og:url` (ausente) e o `og:title` da home (`restaurant.name`). Nenhuma requisição a `/apps/` sai.
- [ ] Com o id de um app de outra loja, toda página responde 200 com a marca da loja, e o log do servidor tem o `console.error` com `404`.
- [ ] O `_document`, a home, o cardápio, ofertas e a categoria leem o app por `Promise.all` com a leitura que já faziam, cada um com a própria instância. `grep -rn "services/api" pages` não encontra nada.
- [ ] A categoria usa o `category.restaurant` do payload: `grep -n "restaurants" 'pages/menu/[url].tsx'` não encontra nada, e `Category.restaurant` é `Pick<Restaurant, 'id' | 'name' | 'description' | 'url'>`.
- [ ] A metade `pages/` do `grep` da RN-04 sai **vazia**:

  ```bash
  grep -rnE '\.(primary_color|secondary_color|mobile_cover)\b|(restaurant|response\.data)\??\.(image|cover)\b' pages
  ```

  O mesmo comando com `src pages | grep -v '^src/branding/'` (o da spec) devolve, nesta branch, só as 5 linhas que são da 02: `src/components/index/Cover.tsx:44,45`, `src/components/index/Info.tsx:114`, `src/components/layout/header/Header.js:133` e `src/components/layout/header/CheckoutHeader.js:75`.
- [ ] Nome e descrição: `grep -rnE '(restaurant|response\.data)\??\.(name|description|title|url)\b' pages` não encontra nada.
- [ ] A medida do `public/manifest.json` em produção está registrada no `plan.md`, em "Aprendizados que valem para as próximas tasks", com a data, o projeto e a conclusão.
- [ ] Nada alterado em `src/components/`.
- [ ] Nada de `@mui/*`, `'use client'`, `sx` ou import da `feat/indoor-v2` no diff.
- [ ] `npx tsc --noEmit` sem erros.
- [ ] `npx next build` concluindo com as vars de restaurante injetadas, sem `NEXT_PUBLIC_APP_ID` (com o `console.warn`) e com ela (com o `console.error` do 404 contra a produção).

**Quem fecha o `grep` inteiro da RN-04.** Nenhuma das duas sozinha: a 02 fecha `src/`, e esta fecha `pages/`. Como as duas saem da branch da 01, o `grep` sobre `src pages` só sai vazio numa árvore com as duas. Quem mergear por último roda o comando completo na base já atualizada com a outra, como critério do próprio PR. Na ordem numérica (02, depois 03), é esta. Nessa árvore, o `grep` de nome e descrição sobre `src pages` devolve só `src/components/index/PlayStoreBox.tsx:37`, que está fora do escopo.

## Fora de escopo

- **As telas** (logo, capas, nome e descrição nos componentes): 02 ([#115](https://github.com/sgrande-delivery/delivery-indoor/issues/115)).
- **A leitura, o resolvedor, o módulo `branding` e o tema:** são da 01 ([#114](https://github.com/sgrande-delivery/delivery-indoor/issues/114)).
- **A redesign** (`feat/indoor-v2`): 04 ([#117](https://github.com/sgrande-delivery/delivery-indoor/issues/117)).
- **Trocar o manifest gravado em disco** por rota ou arquivo gerado em runtime. Se a medida mostrar que ele só é gravado no build, isso vira follow-up para o dev.
- **O 500 de hoje quando `/restaurants` falha** no `_document`, na home e em ofertas. A task garante que o app não acrescenta outro caminho para ele, e não mexe no que já existe.
- **`og:image` absoluto, `metadataBase`, `twitter:*`, `apple-touch-icon` e ícones de PWA** com `icon_background` ou splash: o indoor não tem essas superfícies.
- **`keywords`**, da home e da categoria, e os `<title>` fixos de `/board` ("Mesa") e `/cart` ("Carrinho").
- **O `/categories` sem `environment=board` no `getServerSideProps` do cardápio** (`pages/menu/index.tsx:54`). Foi achado ao especificar esta task: sem o parâmetro, a API assume `delivery` (CLAUDE.md, "Duas armadilhas"). É fora desta feature, e fica registrado como follow-up.
- **Paralelizar `/categories` e `/products` com `/restaurants`.**
- **Da spec:** remover a marca do restaurante, o `delivery-admin`, mudar o contrato da API, o favicon e o cache da marca entre cargas.

## Branch

`task/116-branding-server-metadata`, base: `task/114-branding-app-fetch-theme` (a 114 ainda não mergeou).
