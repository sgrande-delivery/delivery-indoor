# 02 — Logo, nome, descrição e capas do app nas telas

**Issue:** [#115](https://github.com/sgrande-delivery/delivery-indoor/issues/115)
**Feature:** [Marca do app de mesa vinda do próprio app](../spec.md) — issue #112
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 01 ([#114](https://github.com/sgrande-delivery/delivery-indoor/issues/114))
**Status:** executada

## Objetivo

Toda tela que hoje mostra o logo, as capas, o nome ou a descrição da loja passa a mostrar os do app de mesa. Cada ponto lê `state.branding`, que a 01 resolve uma vez por carga, e guarda do restaurante só o que não é marca: aberto ou fechado, tempo de mesa, horário e redes sociais. Com esta task, nenhum componente de `src/` lê marca direto do restaurante, e a metade `src/` do `grep` da RN-04 sai vazia.

## Contexto

### O que a 01 entrega (contrato que esta task consome)

- `state.branding: Branding | null`, via `useSelector(state => state.branding)` de `src/store/redux/selector` (nos `.js`, o `useSelector` do `react-redux`, como hoje). **`null` quer dizer "carregando".** Depois da carga, ele é sempre um `Branding`, mesmo que as duas leituras falhem.
- `Branding` e os tipos vêm de `src/branding/branding.ts`:

  ```ts
  interface Branding {
    palette: { primary: string; secondary: string };
    title: string | null;           // app.title → restaurant.name
    description: string | null;     // app.description → restaurant.description
    logoUrl: string | null;         // app.logo_url → restaurant.image.imageUrl
    logoThumbUrl: string | null;    // app.logo_url → restaurant.image.imageThumbUrl → restaurant.image.imageUrl
    coverDesktopUrl: string | null; // app.cover_desktop_url → restaurant.cover.imageUrl
    coverMobileUrl: string | null;  // app.cover_mobile_url → restaurant.mobile_cover.imageUrl
    siteUrl: string | null;         // só servidor (03)
  }
  ```

- **As telas não resolvem nada.** Nenhum componente chama `createBranding` nem `fetchApp`, nem escolhe entre o app e o restaurante: o fallback já vem resolvido (RN-04). Ler `branding.logoUrl ?? restaurant.image.imageUrl` num componente é o modo de falha que a RN-04 proíbe.

### Os pontos, no código de hoje (`origin/master` `1809977`)

| # | Ponto | Hoje | Passa a ler | Continua do restaurante |
|---|---|---|---|---|
| 2 | `src/components/index/Cover.tsx:42-46` (recebe `restaurant` de `Index.tsx:60`) | `restaurant.cover.imageUrl` (`:44`), `restaurant.mobile_cover.imageUrl` (`:45`) | `branding.coverDesktopUrl`, `branding.coverMobileUrl` | nada: o `Cover` deixa de receber `restaurant` |
| 3 | `src/components/index/Info.tsx:105-124` (recebe `restaurant` de `Index.tsx:62`) | `image.imageThumbUrl ?? image.imageUrl` (`:114`), `name` no `alt` (`:115`) e no texto (`:120`), `description` (`:123`) | `branding.logoThumbUrl`, `branding.title`, `branding.description` | `is_kitchen_open` (`:106`, `:126`) e `configs.delivery_time`/`board_time` (`:131-137`) |
| 4 | `src/components/layout/header/Header.js:128-137` | `restaurant.id` decide entre o logo e "Carregando..." (`:128`, `:135-137`); `image.imageUrl` e `name` no `alt` (`:133`) | `branding` decide; `branding.logoUrl` e `branding.title` | `is_open` nos estilos (`:111`, `:115`) |
| 5 | `src/components/layout/header/CheckoutHeader.js:73-77` | `restaurant && …` (`:73`); `image.imageUrl` e `name` no `alt` (`:75`) | `branding && …`; `branding.logoUrl` e `branding.title` | nada |
| 6 | `src/components/layout/footer/Footer.tsx:98` | `restaurant?.name` | `branding?.title` | `working_hours` (`:101`) e redes sociais (`:128-142`) |
| 7 | `src/components/cart/CartClosedRestaurant.tsx:38` | `restaurant?.name` ("`<nome>` está fechado") | `branding?.title` | nada: o seletor de `:30` passa a ser o de `branding` |
| 8 | `src/components/cart/CartButtonts.tsx:54` | `` `${restaurant?.name} está fechado` ``, que vai para o `CartError` (`src/components/cart/Cart.tsx:171-172`) | `branding?.title` | `is_kitchen_open` (`:53`) e o resto do componente |

Mais o pai dos pontos 2 e 3: `src/components/index/Index.tsx:50,55,60,62`.

**Dois pontos estão mortos hoje e entram mesmo assim**, para nenhuma leitura de marca sobrar no código:

- o `CheckoutHeader` (5) só é montado pelo `CheckoutLayout`, e o `LayoutHandler` só usa esse layout em `/checkout` (`src/components/layout/LayoutHandler.tsx:17,28`), que não existe em `pages/`;
- o `CartClosedRestaurant` (7) só abre com `setDialogClosedRestaurant(true)`, e ninguém chama isso. O `CartButtons` recebe a prop e a ignora (`CartButtonts.tsx:35`). O "`<nome>` está fechado" que o cliente vê é o do ponto 8.

### Onde cada ponto aparece

- O `Header` só monta com largura ≥ 960 e fora do celular (`DefaultLayout.tsx:77`, `IndexLayout.tsx:82`). O `Footer` monta sempre (`DefaultLayout.tsx:95`, `IndexLayout.tsx:100`).
- A capa de celular vale abaixo de 960 (`theme.breakpoints.down('sm')`, `Cover.tsx:31-34`). Sem `mobileCoverUrl`, vale a de desktop (`:33`).

### Requisitos cobertos

- **RF-04:** o logo do cabeçalho, do bloco da home e do cabeçalho do checkout vem de `logo_url`, e a miniatura continua no bloco da home.
- **RF-05:** as capas, cada uma com o seu fallback.
- **RF-06:** o nome no bloco da home, nos `alt`, no rodapé e no "está fechado"; a descrição sob o nome.
- **RN-04** na metade `src/`, **RN-07** e **RN-12**.

### Decisões desta task

1. **`Cover` e `Info` recebem a marca por prop do `Index`**, que lê `state.branding` ao lado de `state.restaurant`. É o padrão que o `Index` já usa (`:50`, `:60`, `:62`), e a guarda de carregamento fica num lugar só (`:55`). O `Cover` troca `restaurant: Restaurant` por `branding: Branding`. O `Info` recebe os dois, porque o aberto/fechado e o tempo de mesa continuam do restaurante.
2. **Enquanto `state.branding` é `null`, cada ponto faz o que faz hoje com o restaurante nulo:**
   - o `Index` não renderiza (`if (!restaurant || !branding)`);
   - o `Header` mostra "Carregando...";
   - o `CheckoutHeader` não mostra o logo;
   - o `Footer`, o diálogo e o erro do carrinho ficam sem o nome.
3. **As caixas não mudam (RN-12).** O `<img>` continua onde está, com as mesmas classes: no `Info`, 120 × 120 (100 × 100 abaixo de 960), com `objectFit: 'cover'` e `borderRadius: '50%'` (`Info.tsx:40-54`); no `Header`, 70 × 70 com `objectFit: 'cover'` (`Header.js:39-43`); no `CheckoutHeader`, largura 70 (`CheckoutHeader.js:34-36`). A capa continua com 300 de altura, `backgroundSize: 'cover'` e o raio de hoje (`Cover.tsx:11-35`).
4. **Campo nulo não aparece como `null` na tela.** Ou seja:
   - imagem sem URL é `src={… ?? undefined}`;
   - capa sem URL é `''`, como o `Cover` já faz (`:44-45`);
   - texto montado não imprime `null`: `` `${branding?.title ?? ''} está fechado` ``.

   Logo nulo nos dois lados não existe hoje (o tipo do restaurante declara `image: Image`), e esta task não desenha estado novo para ele.

### Armadilhas

- **Capas de origens diferentes são o comportamento certo.** Um app com `cover_desktop_url` e sem `cover_mobile_url` mostra a capa do app no desktop e a capa de celular **da loja** no celular, se a loja tiver uma. É a RF-05 e a RN-03 (cada campo resolve sozinho), e não bug a corrigir no componente.
- **`branding.title` não é `restaurant.title`.** O segundo é o campo de SEO da loja, e não aparece nas telas.
- **Esta task não toca `pages/`.** O `<title>`, o `og:*`, o `theme-color` e o manifest são da 03, e as duas tasks correm em paralelo a partir da 01.

## Mudanças

### 1. `Index` passa a marca adiante

`src/components/index/Index.tsx` (alterado), `:50-62`:

```diff
   const restaurant = useSelector(state => state.restaurant);
+  const branding = useSelector(state => state.branding);
   ...
-  if (!restaurant) return <Fragment />;
+  if (!restaurant || !branding) return <Fragment />;
   ...
-        <Cover restaurant={restaurant} />
+        <Cover branding={branding} />
         <div className={classes.main}>
-          <Info restaurant={restaurant} />
+          <Info restaurant={restaurant} branding={branding} />
```

### 2. Capas (ponto 2)

`src/components/index/Cover.tsx` (alterado), `:38-46`: `CoverProps` vira `{ branding: Branding }`, e o `useStyles` recebe `coverUrl: branding.coverDesktopUrl ?? ''` e `mobileCoverUrl: branding.coverMobileUrl ?? ''`. O fallback de `:33` e o resto do `makeStyles` não mudam. O import de `Restaurant` sai.

### 3. Bloco de identidade da home (ponto 3)

`src/components/index/Info.tsx` (alterado), `:101-124`: `InfoProps` ganha `branding: Branding`.

- `:114`: `src={branding.logoThumbUrl ?? undefined}`;
- `:115`: `alt={branding.title ?? ''}`;
- `:120`: `{branding.title}`;
- `:123`: `{branding.description}`.

`:106`, `:126` e `:131-137` continuam em `restaurant`.

### 4. Cabeçalho (ponto 4)

`src/components/layout/header/Header.js` (alterado), `:109-137`: lê `const branding = useSelector(state => state.branding);`. A condição de `:128` passa de `restaurant.id` para `branding`, e `:133` fica `<img className={classes.img} src={branding.logoUrl ?? undefined} alt={branding.title ?? ''} />`. O `restaurant` de `:111` fica, para o `restaurantIsOpen` de `:115`.

### 5. Cabeçalho do checkout (ponto 5)

`src/components/layout/header/CheckoutHeader.js` (alterado), `:64` e `:73-77`: o seletor passa a ser o de `branding`, a condição de `:73` vira `branding &&`, e `:75` usa `branding.logoUrl` e `branding.title`, como no ponto 4. O componente continua sem quem o renderize (Contexto). A mudança existe para a RN-04.

### 6. Rodapé (ponto 6)

`src/components/layout/footer/Footer.tsx` (alterado): `const branding = useSelector(state => state.branding);` e `:98` vira `{branding?.title}`. `:101` e `:128-142` continuam em `restaurant`.

### 7. "Está fechado" (pontos 7 e 8)

- `src/components/cart/CartClosedRestaurant.tsx` (alterado), `:30` e `:38`: o seletor passa a ser `state.branding`, e o texto vira `{branding?.title} está fechado`.
- `src/components/cart/CartButtonts.tsx` (alterado), `:54`: `` setError(`${branding?.title ?? ''} está fechado`) ``, com `branding` lido ao lado do `restaurant` de `:39`, que continua para o `is_kitchen_open` de `:53`.

## Testes

Este repo não tem suíte automatizada. A verificação é manual e reprodutível.

**Estáticos** (baseline em `1809977`: `tsc` limpo; `eslint` com 0 erros e 2 avisos, em `use-board-socket.ts:7` e `use-client-socket.ts:6`):

1. `npx tsc --noEmit` sem erros.
2. `npx eslint src pages --ext .ts,.tsx` sem erro novo nem aviso novo contra a baseline.
3. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` conclui, sem `NEXT_PUBLIC_APP_ID` e com ela. Não rodar o build numa worktree com `next dev` no ar.
4. `git diff --stat <base>` não mostra nada em `pages/`.
5. Os dois `grep` dos critérios de aceitação.

**No navegador.** O preparo é o da 01 ("Testes", "Preparo"): o app de mesa do restaurante 1 com marca diferente da loja, o dev server com as variáveis por env e uma movimentação aberta. Cada cenário em 1280 × 800, onde aparecem o cabeçalho e a capa de desktop, e em 390 × 844, onde aparecem a capa de celular e a navegação de baixo.

1. **(a) App com marca diferente da loja.** Abrir `/?session=<uuid>`.
   - **Capa:** a capa é a `cover_desktop_url` do app no desktop e a `cover_mobile_url` no celular. Conferir o `background-image` do bloco da capa no DevTools.
   - **Bloco da home:** o logo do bloco é o `logo_url`, o nome é o `title`, e a descrição embaixo é a `description`. "aberto"/"fechado" e o tempo de mesa continuam os da loja.
   - **Cabeçalho e rodapé:** no desktop, o logo do cabeçalho é o `logo_url`, com `alt` igual ao `title`. O rodapé mostra o `title`, e o horário e as redes sociais continuam os da loja.
   - **Outras telas:** o mesmo cabeçalho e o mesmo rodapé em `/menu`, `/offers`, `/cart` e `/board?session=<uuid>`.
2. **Sem mesa.** `/board`, sem `?session`: o cabeçalho e o rodapé com a marca do app, e o estado "sem mesa" como hoje (RN-07).
3. **Cozinha fechada.** Com o Override content do DevTools na resposta de `restaurants` (`is_kitchen_open: false`), pôr um produto no carrinho e tocar em "enviar pedido". A movimentação precisa ter `customer`, senão o diálogo de cliente vem antes. **Observar:** "`<title do app>` está fechado".
4. **Capa por campo.** Override em `apps/<id>` com `cover_mobile_url: null`. No celular, a capa é a de celular da loja; sem ela, a de desktop do app. No desktop, nada muda.
5. **(b) `logo_url` nulo** (override, ou `UPDATE restaurant_apps SET logo_url = NULL WHERE id = '<id>'` no banco de dev, restaurando o valor no fim):
   - o cabeçalho mostra o `image.imageUrl` da loja;
   - o bloco da home mostra a miniatura da loja (`image.imageThumbUrl`);
   - capas, nome, descrição e cores continuam do app.
6. **(c) Sem a variável.** Reiniciar sem `NEXT_PUBLIC_APP_ID`.
   - Nenhuma requisição a `apps/`.
   - Home, cabeçalho, rodapé e o "está fechado" idênticos aos de hoje.
   - **Evidência:** prints de antes (`origin/master` `1809977`) e de depois, no mesmo restaurante e nos dois formatos.
7. **(d) App de outra loja.** Reiniciar com o id de um app de outra loja (404 `app_not_found`). Tudo da loja, sem tela de erro, e o `console.error` da 01 no console.
8. **Caixas (RN-12).** Com um `logo_url` de proporção diferente (por override, uma imagem larga), medir com `getBoundingClientRect`. Esperado, igual ao de antes:
   - logo do bloco: 120 × 120 (100 × 100 no celular);
   - logo do cabeçalho: 70 × 70;
   - capa: 300 de altura.

   A imagem é recortada, e o layout não se mexe.
9. **Carregando.** Com Network em "Slow 3G", recarregar `/`. Enquanto o `InitialLoading` está na tela, o cabeçalho mostra "Carregando..." por baixo, e a home não renderiza pela metade.

## Critérios de aceitação

- [x] Com o app de mesa de teste, em `/?session=<uuid>` e em `/` sem sessão: a capa de desktop é a `cover_desktop_url`, a de celular é a `cover_mobile_url`, e o logo do bloco, o nome e a descrição são `logo_url`, `title` e `description`.
- [x] O logo do cabeçalho (≥ 960) é o `logo_url`, com `alt` igual ao `title`. O rodapé mostra o `title` em `/`, `/menu`, `/offers`, `/cart`, `/board?session=<uuid>` e `/board` sem sessão.
- [x] Com a cozinha fechada, o envio do pedido mostra "`<title do app>` está fechado".
- [x] Com `logo_url` nulo, o cabeçalho e o bloco da home mostram o logo da loja (a miniatura, no bloco), e todo o resto continua do app.
- [x] Sem `NEXT_PUBLIC_APP_ID`, as telas são idênticas às de hoje, com prints de antes e depois.
- [x] Com o id de um app de outra loja, as telas mostram a marca da loja, sem tela de erro.
- [x] Aberto/fechado, tempo de mesa, horário e redes sociais continuam vindo do restaurante.
- [x] As caixas do logo e da capa medem o mesmo que antes, com uma imagem de proporção diferente.
- [x] Nenhum componente chama `createBranding` nem `fetchApp`, nem escolhe entre o app e o restaurante.
- [x] A metade `src/` do `grep` da RN-04 sai **vazia**:

  ```bash
  grep -rnE '\.(primary_color|secondary_color|mobile_cover)\b|(restaurant|response\.data)\??\.(image|cover)\b' src | grep -v '^src/branding/'
  ```

  O mesmo comando com `src pages` (o da spec) devolve, nesta branch, só as 5 linhas que são da 03: `pages/index.tsx:24` e `pages/_document.tsx:156,164,165,178`.
- [x] Nome e descrição: `grep -rnE '(restaurant|response\.data)\??\.(name|description|title|url)\b' src | grep -v '^src/branding/'` devolve só `src/components/index/PlayStoreBox.tsx:37`, que está fora do escopo e não é importado por ninguém.
- [x] Nada alterado em `pages/`.
- [x] Nada de `@mui/*`, `'use client'`, `sx` ou import da `feat/indoor-v2` no diff.
- [x] `npx tsc --noEmit` sem erros.
- [x] `npx next build` concluindo com as vars de restaurante injetadas.

**Quem fecha o `grep` inteiro da RN-04.** Nenhuma das duas sozinha: esta fecha `src/`, e a 03 fecha `pages/`. Como as duas saem da branch da 01, o `grep` sobre `src pages` só sai vazio numa árvore com as duas. Quem mergear por último roda o comando completo na base já atualizada com a outra, como critério do próprio PR. Na ordem numérica (02, depois 03), é a 03.

## Fora de escopo

- **`pages/`**: `<title>`, `meta description`, `og:*`, `theme-color` e manifest são da 03 ([#116](https://github.com/sgrande-delivery/delivery-indoor/issues/116)).
- **A leitura, o resolvedor, o módulo `branding` e o tema**: são da 01 ([#114](https://github.com/sgrande-delivery/delivery-indoor/issues/114)), e esta task só os consome.
- **A redesign** (`feat/indoor-v2`): 04 ([#117](https://github.com/sgrande-delivery/delivery-indoor/issues/117)).
- **Mudar tamanho, recorte ou raio** do logo e da capa (RN-12).
- **Desenhar estado para "nenhum logo"** quando nem o app nem a loja têm um.
- **Religar o `CartClosedRestaurant`** (o `setDialogClosedRestaurant` que ninguém chama) ou a rota `/checkout` do `CheckoutHeader`: os dois só trocam a leitura.
- **O `PlayStoreBox`** (`PlayStoreBox.tsx:37`), o favicon e o logo do `InitialLoading`: da plataforma, ou mortos.
- **Da spec:** remover a marca do restaurante, o `delivery-admin`, mudar o contrato da API e o cache da marca entre cargas.

## Branch

`task/115-branding-screens`, cortada de `task/114-branding-app-fetch-theme` (`808833e`, ainda não mergeada) em 2026-12-08.

## Implementação

**Concluída em:** 2026-12-08 (código e verificações estáticas; critérios que dependem de navegador seguem desmarcados)

### Camadas tocadas

- Componentes: `src/components/index/{Index,Cover,Info}.tsx`, `src/components/layout/header/{Header,CheckoutHeader}.js`, `src/components/layout/footer/Footer.tsx`, `src/components/cart/{CartClosedRestaurant,CartButtonts}.tsx`.
- Nada em `pages/`, `src/branding/`, `src/services/`, Redux ou tipos.

### Contratos consumidos

- `state.branding: Branding | null` da 01 (`src/branding/branding.ts`): `coverDesktopUrl`, `coverMobileUrl`, `logoUrl`, `logoThumbUrl`, `title`, `description`. Nenhuma chamada nova à API.

### Variáveis de ambiente novas

- Nenhuma.

### Decisões que tomei por conta própria

- `Header.js`: o guarda `restaurant.id` virou `branding`; o `|| {}` do seletor de `restaurant` ficou, porque `is_open` ainda o usa.
- `CartClosedRestaurant` e `CheckoutHeader` deixaram de ler `restaurant` (não sobrava uso); `Footer` e `CartButtonts` leem os dois.
- Prettier recolocou o `<img>` do `Info` numa linha só; sem mudança de classes ou caixas (RN-12).

### Como testar

Roteiro da seção "Testes" desta task (cenários 1 a 9), que depende de navegador.

### O que NÃO foi verificado

- Todo o roteiro de navegador (cenários a–d, caixas, prints de antes e depois, "Carregando..."). Não rodei `next dev`.
- Verificado: `tsc` limpo; `eslint` 0 erros e os 2 avisos da baseline; `next build` passa sem e com `NEXT_PUBLIC_APP_ID`, com `NEXT_PUBLIC_API` local; `grep` da RN-04 em `src/` vazio fora de `src/branding/`; `grep` de nome/descrição só devolve `PlayStoreBox.tsx:37`; `git diff` em `pages/` vazio.

### Validação no navegador (2026-12-08)

Playwright com o Chromium do sistema, `next dev` contra a API local (`127.0.0.1:8095`, restaurante 1, mesa aberta `88d619b7-…`), app de mesa de teste `0193f0a1-1120-7000-8000-000000000112` (só no banco local). A validação de ponta a ponta rodou numa **integração local** (worktree temporária com a #114 em `a3e9f96` + merge da #115 `894353b` + merge da #116 `64f4a3e`, sem conflito), comparada à `origin/master` (`1809977`).

| Cenário | Resultado |
|---|---|
| App de mesa: `/`, `/menu`, `/offers`, `/cart`, `/board` com mesa e `/` sem mesa, em celular (390×844), tablet em pé (820×1180) e deitado (1180×820) e desktop (1366×900) | nas 24 combinações, nenhum logo, capa, nome ou descrição da loja no DOM renderizado (fora o `__NEXT_DATA__`, que é dado); logo do app no bloco e no cabeçalho (≥ 960), capa de celular do app até 820 e a de desktop acima, "Mesa QA 112" e a descrição do app; o "SGrande Delivery" que sobra é o crédito da plataforma no rodapé e o `InitialLoading`, os dois fora do escopo |
| Cozinha fechada (resposta de `/restaurants` com `is_kitchen_open: false`), produto no carrinho, "enviar pedido" | "Mesa QA 112 está fechado"; o envio para antes do `handleSubmit` |
| `logo_url` nulo | cabeçalho e bloco da home com o logo da loja (a miniatura é nula no dado local e cai na imagem cheia); capa, nome e descrição do app |
| Caixas (RN-12), loja × app | capa 390×300 e 1100×300 com `background-size: cover`; logo do bloco 100×100 e 120×120 redondo; cabeçalho 70×70 `object-fit: cover` — iguais. A única diferença de posição (20 px no celular) é a descrição da loja quebrar em duas linhas e a do app caber em uma |
| Sem `NEXT_PUBLIC_APP_ID` × `origin/master` | nenhuma requisição a `/apps/`; cores iguais nas 18 telas medidas; 14 idênticas pixel a pixel, as outras 4 diferem só em miniaturas de produto ainda carregando e nas setas do carrossel |
| App de outra loja (404) | marca da loja inteira, sem tela de erro |
| `grep` da RN-04 em `src/` e `pages/` (com a #116) | vazio fora de `src/branding/` |

Prints em `/tmp/i112/shots/` (`v115app-*`, `v115logonull-*`, `int-app-*`, `intnv-*`, `int-404-*`, `int-kitchen-closed-phone.png`).

### Correções aplicadas em review

- `src/components/index/Index.tsx:56`: o `if (!restaurant || !branding) return <Fragment />;` ganhou chaves. A linha já existia sem elas, mas foi reescrita por esta task, e `if` sem `{}` é regra do `CLAUDE.md`.

## Follow-ups identificados em review

- **O estado "sem logo" existe, e o tipo do restaurante diz que não.** `src/types/restaurant.ts` declara `image: Image` e `cover: Image`, mas na `delivery-api` as colunas `restaurants.image_id` e `cover_id` são `nullable`, e a do logo tem `onDelete('set null')` (`2019_12_10_115313_alter_table_resturants_add_image.php:17-18`, `2020_04_04_114414_alter_table_restaurant_add_cover.php:17`). Antes da #115, uma loja sem logo derrubava o render do `Header` e do `Info` com `TypeError`, e uma loja sem capa derrubava o `Cover`. Agora o resolvedor da #114 devolve `null` e nada quebra. Mas, sem logo no app e na loja, o `<img>` fica sem `src`, e o Chromium (medido em 2026-12-08, com página avulsa) ignora a largura e a altura do CSS e mostra o `alt` como texto inline, numa caixa de 104 × 18 em vez da de 120 × 120 ou 70 × 70. A capa sem URL não faz requisição e mantém os 300 de altura. Falta corrigir o tipo e decidir com o design o estado "nenhum logo", que a #115 deixou fora de escopo. Severidade baixa: antes, esse caso era tela quebrada.
