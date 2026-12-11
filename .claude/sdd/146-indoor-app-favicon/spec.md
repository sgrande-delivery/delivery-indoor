# Spec — Favicon e ícone do app de mesa com a marca do app

**Status:** entregue — as 3 tasks shipped, com PR aberto. A instalação em aparelho real (iOS e Android) e o cache na CDN da Vercel não foram verificados.
**Criada em:** 2026-12-11
**Escopo:** front-end (nenhum contrato novo; usa a rota `GET /api/client/apps/{id}` que já está em produção)
**Issue:** [#146](https://github.com/sgrande-delivery/delivery-indoor/issues/146)

## Contexto

O dev relatou em 2026-12-11 que o ícone do app de mesa "parece que está o legado ainda", e pediu que o app de mesa siga o mesmo esquema do app do cliente para o ícone e para o favicon.

**A arte é a antiga, nas duas branches.** O `public/images/favicon.png` do indoor é **byte a byte** o arquivo que o `delivery-client` aposentou em 2026-11-15 (`556fe498`, *"o favicon vai para a arte nova"*). O sha1 do arquivo do indoor é `e8e43361…` tanto na `master` quanto na `feat/indoor-v2`, e é o mesmo do `556fe498^` no client. A arte nova, o losango com o S grosso e sombra, tem sha1 `fcf298e9…` e está em `public/images/favicon.png` e em `public/images/logo192.png` na `origin/master` do client (`226c7e9f`). A tela de carregamento inicial da `master` (`src/components/loading/InitialLoading.js:46`) mostra o `logo192.png`, que no indoor também é a arte antiga (sha1 `6ee14736…`).

**O esquema também é o antigo.** No client (`origin/master` `226c7e9f`):

- O **favicon é o logo do tenant**: `icons.icon = branding.logoUrl ?? PLATFORM_FAVICON_SRC` (`app/layout.tsx:59-61`), em que `logoUrl` é `logo_url` do app com fallback para `restaurant.image.imageUrl` (`src/branding/branding.ts:100`). A arte da plataforma só aparece quando não há logo nenhum (`src/branding/platform.ts:22-27`).
- O **ícone instalável é composto no servidor** pela rota `/pwa-icon` (`app/pwa-icon/route.tsx`): um fundo opaco, resolvido pelo `icon_background` do app, com o logo contido. É ele que o `apple-touch-icon` (180) e os ícones do manifest (192 e 512 `any`, 512 `maskable`) usam (`app/layout.tsx:61`, `app/manifest.webmanifest/route.ts:51-53`). O motivo está na RN-315.5 de lá: `logo_url` tem proporção livre e transparência, o iOS pinta transparência de **preto**, e o Android põe o logo dentro de um círculo branco recortado.

No indoor:

- a `master` declara o favicon da plataforma em toda loja (`pages/_document.tsx:79`), não tem `apple-touch-icon`, e o manifest leva o `logo_url` **cru**, declarado como `512x512` qualquer que seja o tamanho real (`pages/_document.tsx:160`);
- a `feat/indoor-v2` declara o favicon da plataforma em toda loja (`app/layout.tsx:16`) e não tem manifest nem `apple-touch-icon`.

**Por que ficou assim.** A #112 trouxe a marca do app para as cores, o logo, as capas e o nome, mas deixou o favicon de fora por ser "da plataforma, não do restaurante" (`../112-indoor-app-branding/spec.md:78`), e deixou o `icon_background` de fora porque "o indoor não tem essas superfícies hoje" (`:77`). Na v2, os ícones de marca e o manifest ficaram para uma "frente de PWA" posterior (`../20-indoor-v2-foundation/tasks/39-remove-fork-inheritance.md:110,338`). O pedido de agora tira o favicon e o ícone dessa fila. O resto da frente de PWA continua fora (ver "Fora do escopo").

## Objetivo

O favicon do app de mesa passa a ser o logo do app de mesa, com fallback para o logo do restaurante, e a arte nova da plataforma só aparece quando não há nenhum dos dois. O ícone que o tablet ou o celular usam ao instalar o app passa a ser o ícone composto do client, com fundo opaco da marca e o logo contido. Toda arte da plataforma que o app ainda mostra é trocada pela arte nova. Vale na `master`, que está no ar, e na `feat/indoor-v2`, para que o corte da redesign não desfaça a correção.

## Requisitos funcionais

- **RF-01** — O favicon é o logo resolvido da marca: `logo_url` do app; sem ele, `restaurant.image.imageUrl`; sem nenhum dos dois, `/images/favicon.png` da plataforma. Vale nas duas stacks.
- **RF-02** — O documento declara **um único** `<link rel="icon">`, em todas as rotas.
- **RF-03** — `public/images/favicon.png` é a arte nova da plataforma, cópia byte a byte do arquivo do client (sha1 `fcf298e9…`), nas duas branches.
- **RF-04** — Na `master`, a tela de carregamento inicial mostra a arte nova: `public/images/logo192.png` é a mesma cópia (sha1 `fcf298e9…`).
- **RF-05** — Na `feat/indoor-v2`, o app serve um ícone composto da marca nos tamanhos 180, 192 e 512 (`any`) e 512 (`maskable`). Ele é um PNG quadrado e opaco, com o fundo resolvido pelo `icon_background` do app e o logo resolvido contido, como no client.
- **RF-06** — Na `feat/indoor-v2`, o documento declara o `apple-touch-icon` com o ícone composto de 180.
- **RF-07** — Na `feat/indoor-v2`, o app serve um manifest com nome, descrição, `start_url`, `display`, `theme_color`, `background_color` e os ícones compostos da RF-05, em entradas separadas para `any` e `maskable`.
- **RF-08** — A marca do favicon, do ícone e do manifest é lida em tempo de execução. Uma troca de logo, de cor ou de `icon_background` no painel aparece sem novo deploy, no máximo depois do cache das rotas (decisão pendente 1). A exceção é o que a #112 já registrou para o manifest estático da `master` (decisão pendente 2).

## Regras de negócio

- **RN-01 — O favicon é o logo do tenant, e a arte da plataforma é só o último recurso.** A ordem é `logo_url` do app → `restaurant.image.imageUrl` → `/images/favicon.png`, a mesma do `logoUrl` do client (`src/branding/branding.ts:100`) e do `logoUrl` que a `master` do indoor já resolve (`src/branding/branding.ts:76`). *Por quê:* foi o pedido do dev ("seguir o mesmo esquema do app do cliente"), e é a regra da #112 aplicada a mais uma superfície. O app de mesa tem marca própria, lida de `GET /apps/{NEXT_PUBLIC_APP_ID}`. Isso substitui a exclusão da #112 (`../112-indoor-app-branding/spec.md:78`), que tratava o favicon como da plataforma.

- **RN-02 — Um `<link rel="icon">` só.** O favicon da marca **substitui** a declaração atual: na `master`, a linha `pages/_document.tsx:79`; na v2, o `icons.icon` de `app/layout.tsx:16`. Nenhuma das duas fica ao lado da nova. *Por quê:* com dois `<link rel="icon">` no `<head>`, o navegador escolhe qualquer um, e o client registrou isso como critério (`app/layout.tsx:46-48` de lá; task 185 do client, critério "nunca dois `<link rel="icon">`").

- **RN-03 — A arte da plataforma é a do client, copiada byte a byte.** Não se redesenha, não se redimensiona e não se reexporta. O critério é o sha1 (`fcf298e9…`). *Por quê:* não há pacote compartilhado entre os repos, e dois arquivos com o mesmo desenho e dois donos divergem na primeira troca de marca (docblock de `src/branding/platform.ts:10-13` do client). Quando o client trocar a arte de novo, a troca aqui é uma nova cópia do arquivo de lá. O literal `/images/favicon.png` passa a ter um dono só, a constante `PLATFORM_FAVICON_SRC` em `src/branding/platform.ts`, com o mesmo nome do client. Na `master`, o literal `/images/logo192.png` passa a ser a constante `PLATFORM_LOGO_SRC`.

- **RN-04 — O ícone instalável não é o `logo_url` cru.** Ele é composto: fundo opaco, logo contido. O logo ocupa 80% do lado no `any` e o quadrado inscrito na zona segura (`0,8 / √2 ≈ 56,6%`) no `maskable`. `any` e `maskable` são duas imagens em duas entradas do manifest, nunca `purpose: "any maskable"`. *Por quê:* são as RN-315.5 a RN-315.7 do client. O iOS pinta transparência de preto, a máscara adaptativa do Android corta o que sai da zona segura, e uma entrada combinada faz o Android mascarar uma imagem que não foi recuada. As métricas são as do client (`pwaIconSizes`, `pwaIconPurposes` e `pwaIconMetrics`, em `src/theme/component-tokens.ts:5195-5264` de lá) e entram no `component-tokens` da v2 com o mesmo nome.

- **RN-05 — O fundo do ícone segue o `icon_background` do app, com a semântica do client.** `white` é `#FFFFFF`, `light` é o tom `soft` da escala da marca e `dark` é o tom `strong`. `auto` é o campo medido contra o próprio logo, entre os candidatos da marca, para o logo não sumir no fundo (`resolveIconBackground` e `resolveBrandField` do client). Sem logo, o ícone é só o campo da cor primária. **Ele nunca cai no logo da plataforma.** *Por quê:* é a regra do client (RN-07 da task 185 de lá: sem o dado, o elemento some). Um ícone instalado com o losango da SGrande no tablet de uma loja seria a marca errada. O `icon_background` já vem na projeção client do app (`ClientAppOutput.php`, `icon_background`, padrão `auto`), e o tipo `App` da v2 já o declara (`src/types/app.ts:21`).

- **RN-06 — Nenhuma superfície desta feature tem leitor de mesa.** O favicon, o ícone e o manifest não leem `session`, não esperam a movimentação e saem iguais no estado "sem mesa". *Por quê:* a marca é do app, não da mesa (RN-07 da #112).

- **RN-07 — Falha de leitura nunca quebra a página nem o ícone.** Sem `NEXT_PUBLIC_APP_ID`, com 404 `app_not_found`, com timeout ou com 5xx, a marca cai no restaurante, como na RN-02 da #112. Se `/restaurants` também falhar no servidor, o favicon é o da plataforma e o ícone é o campo da cor padrão. Um logo que não baixa, que passa de 2 MB ou que vem com tipo fora de PNG, JPEG, GIF e SVG é descartado com `console.error` (`load-brand-image.ts` do client), e vale a regra do "sem logo". *Por quê:* hoje a v2 não lê a API no servidor em nenhuma página, e esta feature não pode criar um modo de falha que a página não tinha.

- **RN-08 — A marca é lida em tempo de execução.** O favicon, o ícone e o manifest leem o app e o restaurante a cada requisição, nunca no build. *Por quê:* a API não refaz o build do app de mesa quando o gestor troca a marca (RN-05 da #112). Uma imagem gerada no build ficaria com o logo do dia do deploy.

- **RN-09 — O manifest não trava a orientação e abre em `/`.** O manifest da v2 não declara `orientation: portrait`, ao contrário do client (`app/manifest.webmanifest/route.ts:94` de lá). O `start_url` é `/`, como o da `master`. *Por quê:* o tablet da mesa roda nas duas orientações, e o shell tem layout para cada uma (`tabletLandscapeMediaQuery` e `tabletPortraitShellMediaQuery`; a grade da task 45 tem 3 colunas em paisagem e 2 em retrato). Travar retrato quebraria o app instalado no tablet deitado. Com `start_url: /`, o app instalado abre sem `?session` e cai no estado "sem mesa", como o da `master` faz hoje. Persistir a mesa no app instalado é da frente de PWA (`../20-indoor-v2-foundation/tasks/36-board-session-provider.md:347`).

- **RN-10 — `restaurants.favicon` não é fonte.** O tipo `Restaurant` declara `favicon` nas duas stacks (`src/types/restaurant.ts`), mas a coluna não carrega URL (medido na `delivery-api`, `.claude/sdd/153-change-audit-trail/plan.md:141` de lá), e o client não a lê. *Por quê:* ler esse campo pareceria a fonte natural e não daria favicon nenhum.

- **RN-11 — Cada branch escreve a sua parte, na sua stack.** Na `master` é Pages Router e Material-UI v4; na `feat/indoor-v2` é App Router e MUI 9. Nenhum lado importa código do outro (CLAUDE.md). Na v2, o pipeline do ícone fica nos mesmos caminhos e com os mesmos nomes do client (`app/pwa-icon/route.tsx`, `src/components/pwa/`, `createPwaIconPath`, `resolveIconBackground`). *Por quê:* assim um sync com o client vira diff, e não reescrita (RN-11 da #112).

- **RN-12 — Nada muda na tela.** Nenhum layout, copy, estado ou alvo de toque muda. O carregamento da `master` troca só o arquivo de imagem, na mesma caixa e com o mesmo tamanho (192×192 nos dois arquivos). *Por quê:* a feature troca a origem e a arte do ícone, não o desenho das telas.

## Referência de design

Esta feature não tem tela nem protótipo. A arte da plataforma é o arquivo do client (RN-03). O enquadramento do ícone composto (fração do logo, zona segura do `maskable` e sondagem do campo) vem das métricas do client (`pwaIconMetrics`, RN-04). A cor do fundo vem da escala da marca que a v2 já tem (`src/theme/brand-scale.ts`: `resolveScaleBrandTones`, `resolveScaleSurfaces` e `resolveScaleChrome`), com a cor da marca resolvida em runtime.

## Fora do escopo

- **Ícone composto, `apple-touch-icon` e mudança no manifest na `master`.** Ver a decisão pendente 2. O manifest da `master` continua com o `logo_url` cru que tem hoje.
- **O resto da frente de PWA na v2:** splash e startup images do iOS (`splash_url`, `splash_background` e `/pwa-splash`), `screenshots` e `shortcuts` do manifest, service worker (`next-pwa`), tela offline e aviso de instalação no iOS.
- **`<title>`, `meta description`, `og:*` e `theme-color` na v2.** A v2 não os tem (`app/layout.tsx:16`), e eles são do metadado de servidor, outra frente (`../112-indoor-app-branding/tasks/117-v2-app-branding.md:574`).
- **Persistir a mesa no app instalado** (`start_url` com a sessão, `localStorage` de quiosque), que é da frente de PWA (RN-09).
- **As imagens órfãs da `master`** (`facebook_icon.png`, `google_icon.png`, `picpay_icon.png`, `mark_map.png`, `play_store.png`, `playstore.png` e `logo192g.png`). A `master` atende a v1, e não se modernizam arquivos dela (CLAUDE.md).
- **`/favicon.ico` na raiz.** Com o `<link rel="icon">` declarado em toda rota, o navegador não o pede.
- **Mudança na `delivery-api` ou no `delivery-admin`.** A rota devolve `logo_url` e `icon_background` como está.
- **`restaurants.favicon`** (RN-10).

## Critérios de aceitação

- [ ] **`master`, com o `NEXT_PUBLIC_APP_ID` de um app de mesa com logo próprio:** o HTML servido (`view-source`) tem exatamente um `<link rel="icon">`, e o `href` dele é o `logo_url` do app.
- [ ] **`master`, sem `NEXT_PUBLIC_APP_ID`:** o `href` é o `image.imageUrl` do restaurante. Sem logo nos dois, o `href` é `/images/favicon.png`, e o arquivo servido tem sha1 `fcf298e9…`.
- [ ] **`master`, carregamento inicial:** mostra a arte nova (print antes e depois), e `public/images/logo192.png` tem sha1 `fcf298e9…`.
- [ ] **`feat/indoor-v2`:** um `<link rel="icon">` só, com a mesma ordem de fallback das duas linhas acima, medida nos mesmos três casos, e um `apple-touch-icon`.
- [ ] **`feat/indoor-v2`, ícone composto:** os ícones 180, 192 e 512 `any` e 512 `maskable` respondem PNG quadrado do tamanho pedido, sem pixel transparente. No `maskable`, o logo fica dentro do quadrado central de 56,6%. Medir decodificando o PNG, como o client fez.
- [ ] **`feat/indoor-v2`, `icon_background`:** `white`, `light`, `dark` e `auto` produzem os fundos da RN-05, e sem logo o ícone é só o campo da cor primária, nunca o losango da plataforma.
- [ ] **`feat/indoor-v2`, manifest:** traz os ícones 192, 512 e 512 `maskable` em entradas separadas, `start_url: /` e nenhum `orientation` que trave retrato.
- [ ] **Troca no painel:** trocar o logo do app no painel muda o favicon e o ícone da v2 sem deploy, na primeira carga depois de vencido o cache das rotas. Na `master`, muda na próxima regeneração da página (RN-05 da #112).
- [ ] **Falha de leitura:** com `/apps/` respondendo 404 ou 5xx, vale a marca do restaurante. Na v2, com `/restaurants` também fora, o favicon é o da plataforma. Na `master`, o `_document` já não tratava a falha do `/restaurants` antes desta feature, e ela não muda isso. Nenhuma página responde 500 por causa de `/apps`, e nenhuma rota de ícone responde 500 enquanto ao menos uma renderização funcionar.
- [ ] **Constantes da plataforma:** `git grep -n "images/favicon.png\|images/logo192.png"` em `src/`, `app/` e `pages/` só encontra `src/branding/platform.ts`, nas duas branches.
- [ ] `npx tsc --noEmit` passa, o lint da stack passa, e o build passa com as vars de restaurante injetadas, nas duas branches.

## Decisões pendentes

| # | Tema | Recomendação default |
|---|------|----------------------|
| 1 | Como a v2 conhece a marca para o favicon, se hoje nenhuma página dela lê a API no servidor | **Por rotas de servidor próprias, sem tornar as páginas dinâmicas.** O `metadata` do layout continua estático e aponta para URLs estáveis: o favicon para uma rota `/brand-favicon`, que lê a marca no servidor e devolve os bytes do logo validado ou os do favicon da plataforma, e o `apple-touch-icon` e o manifest para `/pwa-icon` e `/manifest.webmanifest`. O client faz diferente: um `generateMetadata` com `dynamic = 'force-dynamic'` no layout (`app/layout.tsx:38` de lá). Na v2, isso faria toda página e **toda navegação** do App Router ler `/restaurants` e `/apps` no servidor, só por causa de um ícone. A versão na URL que o client usa para furar o cache (`createPwaIconPath`, `?v=<hash>`) não cabe num `<head>` estático; ela continua valendo dentro do manifest, que é dinâmico. Como a URL do `<head>` não muda com a marca, as três rotas respondem com `max-age=0` para o navegador revalidar a cada carga, e com `s-maxage=60` para a CDN da Vercel segurar a resposta por um minuto, o mesmo do ISR da home da `master`. Sem esse cache, cada carga de página viraria uma leitura de `/restaurants`, de `/apps` e do logo. A terceira saída, trocar o `<link>` no navegador depois do `useApp`, mostraria o favicon da plataforma por um instante a cada carga, o mesmo tipo de troca que a RN-09 da #112 proíbe para a cor |
| 2 | Ícone composto, `apple-touch-icon` e manifest na `master` | **Não entram.** A `master` está no Next 13.2.4, que não traz `ImageResponse` (medido: `next/dist/server/web/spec-extension/` não tem `image-response`). Compor o ícone exigiria o `@vercel/og` como dependência nova no app em produção. O `icon_background` `light`/`dark` usa a escala da marca, que só existe na v2 (`src/theme/brand-scale.ts`). E o manifest da `master` é arquivo estático por deploy (aprendizado da #112, `../112-indoor-app-branding/plan.md:158`). A `master` fica com o favicon e a arte nova, e o ícone composto chega com o corte da redesign. Se o dev quiser o ícone composto em produção antes do corte, ele vira uma task 04 na `master`, com o `@vercel/og` |
| 3 | Manifest na v2, que hoje não tem nenhum | **Entra na task 03**, porque sem manifest os ícones `any` e `maskable` não têm onde ser declarados, e o corte tiraria o manifest que a `master` serve hoje. Os campos são os do client, menos `shortcuts`, `screenshots` e `orientation` (RN-09): `short_name`, `name`, `description`, `lang`, `id`, `start_url`, `scope`, `display`, `theme_color`, `background_color` (o `resolveSplashBackground` do client) e `icons` |
| 4 | `public/images/logo192.png` e `logo192g.png` na v2, que não têm leitor nenhum (`git grep` em `src/` e `app/` da `feat/indoor-v2`) | **Saem na task 02**, como no `556fe498` do client. O ícone composto nunca usa o logo da plataforma (RN-05), e um arquivo da arte antiga sem leitor é o caminho para a arte antiga voltar. A task 39 os deixou para "a frente de marca e PWA" (`../20-indoor-v2-foundation/tasks/39-remove-fork-inheritance.md:110`), e esta é essa frente |
