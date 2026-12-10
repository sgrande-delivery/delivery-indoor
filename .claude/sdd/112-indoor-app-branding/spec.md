# Spec — Marca do app de mesa vinda do próprio app, não do restaurante

**Status:** rascunho
**Criada em:** 2026-12-08
**Escopo:** front-end (consome uma rota que já está em produção na `delivery-api`; nenhum contrato novo)
**Issue:** [#112](https://github.com/sgrande-delivery/delivery-indoor/issues/112)

## Contexto

Desde a [delivery-api#2044](https://github.com/sgrande-delivery/delivery-api/issues/2044) ([PR #2076](https://github.com/sgrande-delivery/delivery-api/pull/2076), pré-release `v3.25.0`), a API publica o app de mesa a partir deste repo. Ela cria o projeto Vercel ligado à `master` (`VERCEL_PRODUCTION_BRANCH`) e, **antes** do deploy (passo `SET_ENV`, anterior a `TRIGGER_DEPLOY`), grava `NEXT_PUBLIC_RESTAURANT_UUID` e `NEXT_PUBLIC_APP_ID`, que é o id do próprio app de mesa (`SetVercelEnvVarStep.php:61-76`). O publish grava título, descrição, cores, logo e capas **no registro do app** (`PublishRestaurantAppUseCase.php`, `applyToApp`) e não copia nada para o restaurante: o dual-write é só do `delivery` (RN-14 da #2044).

Só que o app de mesa lê toda a identidade do restaurante:

- o tema vem de `createTheme(restaurant.primary_color, restaurant.secondary_color)` (`src/hooks/useFetchRestaurant.ts:39`);
- o logo vem de `restaurant.image` (`src/components/index/Info.tsx:114`, `src/components/layout/header/Header.js:133`, `src/components/layout/header/CheckoutHeader.js:75`);
- as capas vêm de `restaurant.cover` e `restaurant.mobile_cover` (`src/components/index/Cover.tsx:44-45`);
- o nome e a descrição vêm de `restaurant.name` e `restaurant.description`;
- o que o servidor renderiza (`<title>`, `og:*`, `theme-color`, manifest) também lê o restaurante.

Ele não lê `NEXT_PUBLIC_APP_ID` e não chama `/apps/`. **O resultado é que o app de mesa publicado mostra as imagens e as cores da loja, e não as que o gestor configurou para ele.** O inventário completo, ponto a ponto, está no plan.

A redesign na `feat/indoor-v2` repete o problema. O `createBranding` de lá foi portado do client **sem** a fonte `app` (task [#34](https://github.com/sgrande-delivery/delivery-indoor/issues/34) da #20), porque o plan da #20 partia da premissa de que "não existe recurso de app (`GET /apps/{appId}`)" (`20-indoor-v2-foundation/plan.md:11`). A #2044 derrubou essa premissa.

O que o dono do produto pediu (2026-12-08): *"o app de mesa precisa ter suas próprias imagens, cores etc. Isso é config por app, tem que ser como é no app do cliente"*; *"imagens, cores e url são servidas pelos apps; cada app devolve esses valores"*; *"as imagens e cores do restaurante vou remover depois que o app de mesa estiver pronto"*. O `delivery-client` já resolve a marca dessa forma, com `fetchApp` (`src/services/server/app.ts`) e `createBranding(app, restaurant)` (`src/branding/branding.ts`), na `origin/master` de lá (`226c7e9f`).

## Objetivo

Toda superfície do app de mesa que hoje mostra a marca do restaurante passa a mostrar a do app de mesa: tema, logo, capas, nome, descrição e os metadados que o servidor renderiza. A marca é lida de `GET /api/client/apps/{NEXT_PUBLIC_APP_ID}`, campo a campo, com o restaurante como fallback. O projeto sem `NEXT_PUBLIC_APP_ID` continua exatamente com a marca do restaurante. A regra vale nas duas stacks: na `master`, que está no ar, e na `feat/indoor-v2`, para que o corte da redesign não desfaça a feature.

## Requisitos funcionais

- **RF-01** — Com `NEXT_PUBLIC_APP_ID` definido, o app lê `GET {NEXT_PUBLIC_API}apps/{NEXT_PUBLIC_APP_ID}` com o header `x-restaurant-id: NEXT_PUBLIC_RESTAURANT_UUID`: uma vez por carga no navegador, e uma vez em cada leitura do restaurante que o servidor já faz (`_document`, `getStaticProps`, `getServerSideProps`).
- **RF-02** — Sem `NEXT_PUBLIC_APP_ID`, o app não faz a chamada e usa a marca do restaurante.
- **RF-03** — As cores primária e secundária do tema vêm do app. Sem cor válida no app, vêm do restaurante. Sem cor válida em nenhum dos dois, vêm do tema padrão da stack.
- **RF-04** — O logo vem de `logo_url`: no cabeçalho, no bloco de identidade da home e no cabeçalho do checkout. Sem ele, vale o logo do restaurante, e a miniatura continua onde hoje se usa a miniatura (`Info.tsx:114`).
- **RF-05** — A capa da home vem de `cover_desktop_url` e, no celular, de `cover_mobile_url`, cada uma com fallback para a capa correspondente do restaurante. Sem capa de celular nos dois, vale a de desktop, como hoje (`Cover.tsx:33`).
- **RF-06** — O nome mostrado como marca vem de `title`, com fallback para `restaurant.name`: bloco de identidade da home, `alt` dos logos, rodapé e o "`<nome>` está fechado" do carrinho. A descrição sob o nome vem de `description`, com fallback para `restaurant.description`.
- **RF-07** — O que o servidor renderiza usa a mesma marca resolvida: `<title>` e `meta description` das páginas, `og:title`, `og:site_name`, `og:description`, `og:image`, `og:url`, `meta theme-color` e o manifest (nome, nome curto, descrição, ícone e cores).
- **RF-08** — Na `feat/indoor-v2`, a mesma regra vale para as cores (`RestaurantBrandStyles`), para o logo e o nome da barra do tablet (`AppShell` → `TableTopBar`), para o nome no cabeçalho da conta (`BoardHeader`) e para o nome na linha da mesa do carrinho (`CartTableRow`).

## Regras de negócio

- **RN-01 — A marca é do app, e a fonte é `GET /api/client/apps/{NEXT_PUBLIC_APP_ID}`.** *Por quê:* é decisão de produto ("config por app, como no app do cliente"). O app de mesa tem registro próprio (`restaurant_apps`, `kind: mesa`), e é nele que o publish grava título, cores e imagens. O restaurante não recebe cópia. A rota é a mesma que o client usa e serve qualquer kind: `ShowClientAppUseCase` busca o app pelo id e confere que ele pertence à loja do header. Se não pertencer, responde 404 `app_not_found`.

- **RN-02 — Quando falta `NEXT_PUBLIC_APP_ID` ou a leitura falha, a marca inteira vem do restaurante.** Nesses casos o app se comporta como hoje: nada some da tela, e nenhuma página quebra por causa do app. Sem a variável, a chamada nem é feita, como no `fetchApp` do client (`app.ts:17-20`). A falha vira log (`console.error` com o status). Ela nunca vira tela de erro, nem rejeição que derrube o `_document`, o `getStaticProps` ou o `getServerSideProps`. *Por quê:* os 8 projetos do indoor criados à mão (`delivery-infra`, `docs/vercel.md:18`) não têm a variável, e a leitura pode falhar (404 `app_not_found` quando o id não é da loja, 5xx, rede). **Prazo de validade:** o fallback só faz sentido enquanto o restaurante tiver marca. O dono do produto vai remover as imagens e as cores do restaurante quando o app de mesa estiver pronto. O que fazer então com um projeto sem app é decisão futura, fora desta spec.

- **RN-03 — Cada campo resolve sozinho, com a regra do client.** Cada campo do app que vier vazio cai no campo correspondente do restaurante, sem depender dos outros: um app com cores e sem logo mostra as cores do app e o logo do restaurante. O que conta como "vazio" é o que o `createBranding` do client decide (`branding.ts:65-73`), e isso é **mais largo que `null`**. Texto vazio ou só com espaços cai. Cor que não seja hex `#rgb` ou `#rrggbb` (`palette.ts:18`, `/^#([0-9a-f]{3}|[0-9a-f]{6})$/i`) também cai, tanto a do app quanto a do restaurante. Sem cor válida em nenhum dos dois, vale o padrão da stack: `src/theme.ts:6,9` na `master` (`#f0592a` e `#4b4b4d`) e o `createBrandPalette` na `feat/indoor-v2`. *Por quê:* o brief do produto pediu "como no app do cliente", e duas regras de fallback para a mesma marca divergiriam no primeiro sync. **Consequência registrada:** hoje a `master` passa a cor do restaurante direto ao `createTheme`. Uma loja cuja cor não seja hex (`rgb()`, nome de cor) passaria ao padrão. A API valida hex na cor do app (`PublishRestaurantAppRequest.php:21`, `UpdateAppRequest.php:25`), mas não na do restaurante, e a produção não foi medida. Ver a decisão pendente 3.

- **RN-04 — Toda leitura de marca passa por um único resolvedor em cada stack, `createBranding(app, restaurant)`.** Nenhum componente nem página lê marca direto de `restaurant`. *Por quê:* hoje são mais de uma dúzia de pontos lendo `restaurant.*` direto, nas telas e no servidor. Basta um ficar de fora para a tela mostrar o logo da loja ao lado das cores do app, sem erro nenhum. O critério se verifica por `grep`: nenhuma leitura de `primary_color`, `secondary_color`, `image`, `cover` ou `mobile_cover` do restaurante fora de `src/branding/`. A marca resolvida também não sobrescreve os campos de `restaurant`, porque `restaurant` continua dono do estado da loja (`is_open`, `is_kitchen_open`, `configs`, `working_hours`, redes sociais).

- **RN-05 — A marca é lida em tempo de execução, nunca inlinada no build.** *Por quê:* a API não refaz o build do app de mesa quando o gestor troca a marca. No `kind: mesa`, o `PATCH /apps/{id}` só incrementa a versão (`UpdateAppUseCase.php:237-244`). Na `master`, o que já é runtime continua runtime: a leitura no navegador, o `getServerSideProps`, o `_document` e o ISR (`revalidate: 60` na home, `300` em ofertas). O build só inlina o **id** (`NEXT_PUBLIC_APP_ID`), não a marca. A exceção conhecida é o `public/manifest.json`, que o `_document` grava em disco (`_document.tsx:169-174`). Ainda não se mediu quando ele é regravado em produção na Vercel; a task que o toca mede e registra.

- **RN-06 — `NEXT_PUBLIC_APP_ID` vem só do ambiente do projeto na Vercel, gravado pela API, e nunca do `.env.production`.** *Por quê:* o `.env.production` é versionado, é público e é o mesmo em todos os projetos (CLAUDE.md). Um id ali faria toda loja pedir o mesmo app, e todas menos uma receberiam 404 `app_not_found`. A variável **não é** a `NEXT_PUBLIC_FIREBASE_APP_ID`, que já está no `.env.production` e é outra coisa.

- **RN-07 — A marca não depende da mesa.** A leitura do app não espera nem usa a movimentação, e o estado "sem mesa" sai com a marca do app, como as outras telas. *Por quê:* a mesa vem de `?session`, e quando ela falta o app ainda é o app de mesa daquela loja (CLAUDE.md, "`session` é a chave de tudo").

- **RN-08 — A leitura não exige login nem credencial nova.** A rota passa só pelo `RestaurantMiddleware` (`client-routes.php:8`), que aceita o `x-restaurant-id` com o UUID que o indoor já manda em toda chamada (`src/services/api.tsx:5-7`). É o mesmo header que o `api` do client manda por padrão (`src/services/server/api.ts:3-9`). O `restaurantHeaders(restaurantId)` do client existe para trocar a loja a cada requisição, o que aqui não acontece, porque cada projeto é de uma loja. *Por quê:* este app não tem login, e exigir identidade seria mudar o contrato.

- **RN-09 — A cor não pisca.** No navegador, o tema só é montado depois que as duas leituras terminaram, `/restaurants` e `/apps/{id}`; a do app conta como terminada também quando falha. As duas correm em paralelo, então o app não acrescenta espera em série. *Por quê:* hoje o tema troca uma vez só, por baixo do `InitialLoading` (`src/App.tsx:49,138`). Aplicar a cor do restaurante e depois a do app mostraria a marca errada por um instante a cada carga. Na `feat/indoor-v2` vale o mesmo: a folha da marca passa direto do padrão para a marca resolvida, sem um quadro com a cor do restaurante.

- **RN-10 — Sem fallback entre versões da plataforma e sem migração de rota.** `GET /apps/{id}` não é nem v1 nem v2: é a única rota que existe para o app. `GET /restaurants` continua a fonte de tudo o que não é marca. *Por quê:* CLAUDE.md, "A v1 e a v2 da plataforma".

- **RN-11 — Cada branch escreve a sua parte, na sua stack.** Na `master` é MUI v4, Pages Router e Redux; na `feat/indoor-v2` é MUI 9, App Router e React Query. Nenhum lado importa código do outro (CLAUDE.md). O resolvedor fica no mesmo caminho e com os mesmos nomes do client (`src/branding/branding.ts`, `createBranding`, `firstColor`, `firstText`). *Por quê:* assim um sync com o client vira diff de campos, e não reescrita (skill `modelo-de-design`, "O DS é vendorado, não bifurcado").

- **RN-12 — O logo e a capa do app ocupam as mesmas caixas de hoje.** Tamanho, recorte (`object-fit`, `background-size: cover`) e raio continuam os do CSS atual. Uma imagem de proporção diferente é recortada como hoje e não mexe no layout. *Por quê:* a feature troca a origem da imagem, não o desenho. Nenhum alvo de toque muda, e o mínimo de 44px do tablet continua valendo onde já vale.

## Referência de design

Esta feature não cria tela nem pede protótipo: nenhuma tela muda de layout, hierarquia, copy ou estado. Muda só a **origem** da cor, da imagem e do texto da marca. A regra "a cor da marca vem do restaurante em runtime" (skill `modelo-de-design`, "A cor da marca não é fixa") passa a ser "a cor da marca vem do app em runtime, com fallback para o restaurante". A atualização da skill, da skill `contratos-externos` e da tabela "O fluxo da mesa" do `CLAUDE.md` faz parte da entrega, cada uma na branch da sua stack.

## Fora do escopo

- **Remover a marca do restaurante.** É decisão do produto para depois de o app de mesa estar pronto. Aqui o restaurante continua como fallback (RN-02).
- **O `delivery-admin`**, ou seja, onde e como o gestor configura a marca do app de mesa. Tem spec própria lá, aberta em paralelo.
- **Adotar os 8 projetos criados à mão**, seja dando a eles `NEXT_PUBLIC_APP_ID`, seja trocando-os por projeto criado pela API. É migração de infra. Até lá, eles seguem com a marca do restaurante (RN-02).
- **Mudar o contrato na `delivery-api`.** A rota atende como está, confirmado pelo dono do produto. Isso inclui a lacuna da edição de imagem do app de mesa (ver "Riscos conhecidos" no plan).
- **O que a rota devolve e não é marca no indoor:** `online` (a tela de app fora do ar, `AppOffline` no client), `environment` (a faixa de testes), `splash_url`, `splash_background` e `icon_background` (splash e ícones de PWA), `version` e `path`. O indoor não tem essas superfícies hoje.
- **Favicon (`/images/favicon.png`) e logo do `InitialLoading` (`/images/logo192.png`).** São da plataforma, não do restaurante, e continuam como estão.
- **`keywords`** (`meta keywords` da home): o app não tem esse campo, então ele continua vindo do restaurante.
- **`PlayStoreBox`** (`src/components/index/PlayStoreBox.tsx:37`): lê `restaurant.name`, mas nenhum arquivo o importa.
- **Cache da marca entre cargas** (`localStorage`): o client não faz, e cada carga lê de novo.

## Critérios de aceitação

- [ ] Projeto com o `NEXT_PUBLIC_APP_ID` de um app de mesa cuja marca difere da do restaurante (cores, logo, capas, título e descrição): home, cardápio, ofertas, carrinho e conta mostram a marca do app, inclusive no estado "sem mesa", e nenhum ponto mostra logo, capa, cor ou nome do restaurante.
- [ ] No mesmo projeto, o HTML servido (`view-source`) traz `<title>`, `og:*` e `theme-color` do app.
- [ ] O mesmo app com `logo_url` nulo mostra o logo do restaurante e todo o resto do app.
- [ ] Sem `NEXT_PUBLIC_APP_ID`, não há nenhuma requisição a `/apps/`, e a tela é idêntica à de hoje (cores, logo, capas e nome), com prints de antes e depois.
- [ ] Com o `NEXT_PUBLIC_APP_ID` de um app de outra loja (404 `app_not_found`), ou com a API respondendo erro em `/apps/`, a marca é a do restaurante. Não aparece tela de erro, nenhuma página do servidor responde 500, e o console tem um `console.error` com o status.
- [ ] Na carga não há troca de cor visível entre a do restaurante e a do app (RN-09).
- [ ] O `grep` da RN-04 sai vazio fora de `src/branding/`: em `src/` e `pages/` na `master`, e em `src/` e `app/` na `feat/indoor-v2`.
- [ ] `npx tsc --noEmit` passa sem erros, e o build passa com as vars de restaurante injetadas, nas duas stacks.

## Decisões pendentes

| # | Tema | Recomendação default |
|---|------|----------------------|
| 1 | `og:title` e `og:url`, que hoje leem `restaurant.title` (campo de SEO) e `restaurant.url` | **Seguir o client.** `og:title` passa a ser o título resolvido (`title` do app, senão `restaurant.name`). `og:url` passa a ser `https://{full_subdomain}` do app, **sem fallback para `restaurant.url`**, que é o domínio do site de delivery e não o do app de mesa; o client registra o mesmo em `branding.ts:24-31`. Sem `full_subdomain`, o `og:url` não sai, e o crawler usa a URL da página. Consequência: nos 8 projetos manuais o `og:url` deixa de sair e o `og:title` passa a ser `restaurant.name`. Nada disso aparece na tela |
| 2 | A redesign (`feat/indoor-v2`) entra nesta feature | **Sim, como a task 04.** Sem ela, o corte da redesign para a `master` devolve a marca ao restaurante sem erro nenhum. A premissa da #20 de que "não existe recurso de app" caiu com a delivery-api#2044. A precedência é a da feature [#2](../2-indoor-socket-session-token/plan.md), que tem uma task por stack |
| 3 | Cor do restaurante fora do formato hex (RN-03) | **Seguir o client: a cor cai no padrão.** Antes do merge, a task 01 confere o `theme-color` que o HTML de cada uma das 8 lojas manuais serve hoje. Se alguma não for hex, para e leva ao dev antes de mudar a cor de uma loja em produção |
