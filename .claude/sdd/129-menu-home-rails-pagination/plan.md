# Plan — Home do cardápio paginada: uma trilha por categoria, com ver todos

**Spec:** [spec.md](./spec.md)
**Issue da feature:** [#129](https://github.com/sgrande-delivery/delivery-indoor/issues/129)
**Branch de trabalho:** uma por task (`task/<id>-<slug>`), cortadas de `feat/indoor-v2`

## Abordagem técnica

> **Fonte do design.** O tema e os primitivos em código (`src/theme/`, `src/components/ui/`) valem primeiro. O item "Ver todos" do fim da trilha não tem artboard: a anatomia sai do DS (task #131). Antes de mexer em tela, carregar a skill `modelo-de-design`.

Hoje a home é **uma** query de produtos que decide a tela e alimenta todas as trilhas por agrupamento (`src/components/menu/use-menu-home.ts:56-60,77-80`). A frente inverte isso: a query de **categorias** decide a tela, e cada trilha de categoria vira um componente dono da própria query, que só fica habilitada quando a seção chega perto da tela.

**Serviço.** Em `src/services/menu.ts`:

- Sai `fetchMenuProducts` e `MENU_PRODUCTS_LIMIT` (`:7-8,19-25`). O único consumidor é o `use-menu-home.ts:7,58`.
- Entra `CATEGORY_RAIL_LIMIT = 10` (decisão 1 da spec) e `fetchCategoryRail(categoryId: number): Promise<ProductPage>`. Ele chama `/products/v2` com `boardCatalogParams({ category_id, limit: CATEGORY_RAIL_LIMIT })`, **sem `page`, sem `sort`** (RN-04), e passa por `selectProductPage` (`:40-44`) para as facetas não entrarem no cache. Fica ao lado do `fetchCategoryPage` (`:47-53`), com o mesmo formato de parâmetros e só o `limit` diferente.
- `fetchOfferProducts` (`:28-34`) passa a devolver `ProductPage` em vez de `data`, para o "Ver todas" ler `meta.has_more` (RF-07). O `selectHomeOffers` (`home-offers.ts:40-42`) continua recebendo a lista, agora pelo `select` da query (`page => ({ items: selectHomeOffers(page.data), hasMore: page.meta.has_more })`).

**Hook da trilha.** `src/components/menu/use-category-rail.ts` (novo):

```ts
export function categoryRailQueryKey(categoryId: number) {
  return ['menu', 'category-rail', categoryId] as const; // fora de ['menu', 'category-products', …] (decisão 3)
}

export interface CategoryRail extends HomeRail<ProductSummary> {
  hasMore: boolean;
}

export function useCategoryRail(categoryId: number, enabled: boolean): CategoryRail;
```

`useQuery` com `enabled`, `staleTime` de 5 min (o `MENU_HOME_STALE_TIME`) e `select` que filtra `activated` (RN-09). O retorno estende o `HomeRail` (`use-menu-home.ts:19-24`) com `hasMore = data?.meta.has_more ?? false`. A regra de `isLoading`/`isError` é a do `toRail` (`:36-47`): erro só conta sem dado. Para servir os dois, ele sai de dentro do `use-menu-home.ts` e vira export. Com `enabled: false`, a query fica `pending` sem buscar. A trilha trata isso como skeleton, e não como "vazio", porque vazio esconde a seção.

**Carga sob demanda.** O gatilho é o `useLoadMore(enabled, onLoadMore, rootRef)` que já existe (`src/hooks/use-load-more.ts:19-52`; decisão 2 da spec). A seção passa `enabled = !requested`, `onLoadMore = () => setRequested(true)` e o `scrollerRef` da tela. A sentinela é o próprio elemento da seção, e não um nó no fim dela: o observador dispara quando o topo da trilha entra na margem. Quando `requested` vira `true`, o hook desliga o observer (`enabled` falso desconecta, `:36-38`), e a trilha não pede de novo ao sair e voltar à tela (RF-03). Num remount (voltar à home), o `requested` recomeça falso, mas a query com `enabled: false` já devolve o dado em cache, e a trilha aparece na hora, sem skeleton. Se o cache estiver velho, o refetch só sai quando a seção entra de novo na margem. Conferir isso no roteiro em navegador: o skeleton só pode aparecer em trilha que nunca foi pedida.

**O scroller certo.** O `MenuHomeScreen` passa a usar `useMenuScreenScroller()` (`src/components/menu/menu-scroller.ts:21-27`) do mesmo jeito que a listagem da categoria. O `regionRef` vai para o `MenuScreenLayout` (`MenuScreenLayout.tsx:10,48`), que hoje a home **não** passa (`MenuHomeScreen.tsx:73`), e o `scrollerRef` vai para cada seção. Sem isso, no tablet o observador fica preso ao scroller do shell, que não rola, e nenhuma trilha abaixo da dobra carrega (RN-06).

**Seção.** `src/components/menu/MenuSection.tsx` (alterado) passa a receber `category: MenuCategory` e `scrollerRef`, em vez de `products`. Ele chama `useCategoryRail` e desenha:

| Estado | O que aparece |
|---|---|
| não pedida / carregando | `HomeRailSkeleton` com `cardWidth`/`cardHeight` do card `md` (RF-04). A barra no lugar do título continua (`HomeRailSkeleton.tsx:20-22`) |
| erro sem dado | `HomeSectionHeader` com `category.name` + `HomeRailError` (`onRetry` refaz só esta query, RF-05) |
| sucesso vazio | nada (`null`), cabeçalho incluído |
| sucesso | cabeçalho + `MenuRail` de `MenuProductCard` (como hoje, `MenuSection.tsx:24-28`), terminado pelo item "Ver todos" se `hasMore` |

O `id` da seção continua `sectionElementId(categoryId)`. A função fica, e o `createMenuSections` e o `groupByCategory` saem (`menu-sections.ts:15-64`; RN-05). `MenuSectionList` (`MenuSectionList.tsx:11-24`) mapeia `visibleCategories` em `MenuSection`.

A sentinela observada é um elemento que existe nos quatro estados. Se a seção some (sucesso vazio), o observador já foi desligado pelo `requested`. O `HomeRailSkeleton` de trilha não pedida fica **sem** `label`: dez regiões `role="status"` empilhadas anunciariam "carregando" dez vezes. Quem anuncia o carregamento da home é o `MenuSkeleton` (`:32-33`), que continua igual.

**Item do fim da trilha.** `src/components/menu/RailSeeAllLink.tsx` (novo): o último filho do `MenuRail`, depois dos cards, só com `hasMore`. É `next/link` com a superfície do `ProductCard`, um círculo de 44 com `arrow_forward` e o rótulo em `homeSectionMetrics`. O cabeçalho (`HomeSectionHeader`) fica só com o título. Decisão do dev em 2026-12-10, depois de uma primeira execução com o link no cabeçalho; a anatomia está na task #131.

**Tela.** `src/components/menu/use-menu-home.ts` (alterado): sai a query de produtos, `sections` e `menuProductsQueryKey`. O hook devolve `categories`, `visibleCategories`, `offers` (com `hasMore`) e `mostOrdered`. `src/components/menu/MenuHomeScreen.tsx` (alterado):

- `screen = useQueryScreenState(home.categories)` (antes `home.products`, `:40`). Skeleton, erro e `isRefreshFailed` continuam com os mesmos componentes e a mesma copy (`menu-copy.ts`).
- O ramo "categorias com erro → `InlineError` no lugar da trilha" (`:59-67`) sai. Sem categorias não há home, e a falha é o `RouteErrorState` (RF-08). O `CATEGORIES_ERROR` sai junto.
- O vazio passa a ser `visibleCategories.length === 0` (antes `sections.length === 0`, `:89`).
- `HomeOfferRail` (`HomeOfferRail.tsx:14-19,38`) ganha `hasMore` nas props e, quando `hasMore`, termina a trilha com o item "Ver todas" (`RailSeeAllLink`), que leva a `buildSearchHref({ ...emptySearchFilters, onlyOffers: true, sort: 'discount_desc' })` (RF-07). O cabeçalho fica só com o título. O `HomeProductRail` de "Mais pedidos" não muda (RN-08).

`app/(menu)/page.tsx` não muda. A home continua sem `searchParams` e prerenderizada.

**Como medir o antes e o depois.** A pergunta "está paginado?" se responde medindo, e não lendo o código. O código mostra a chamada de 200. Só a medição em produção (`meta.total` e `has_more` por loja, e o `products_count` por categoria contra o que a home agrupou) mostra quem perde produto e quanto. O roteiro desta frente repete a medição nas lojas 2, 6 e 107. Para descobrir o UUID de uma loja pelo id: `SELECT uuid FROM restaurants WHERE id = …` no `delivery-dev-mysql`. As chamadas vão para `https://api.sgrande.delivery/api/client/` com `x-restaurant-id`, as mesmas e públicas que o app faz.

## Decisões arquiteturais

- **Uma query por trilha, dona da própria seção.** É o que torna RF-03, RF-05 e RF-06 locais: carga, erro, retry e `has_more` de uma categoria não passam pela tela. Uma query agregada (`useQueries`) recolocaria a home no papel de orquestrar o estado de todas e não ajudaria na carga sob demanda.
- **Categorias decidem a tela** (RF-08). A lista de seções agora é a lista de categorias. Sem ela não há o que desenhar, e manter o `InlineError` de categorias só fazia sentido quando os produtos chegavam por outra via.
- **Sem seção órfã** (RN-05). A regra da #41 era defesa contra fontes em ambientes diferentes. A delivery-api#1625/#1626 alinhou os ambientes, e a medição de 2026-12-10 mostra contagens iguais nas quatro lojas.
- **Reusar o `useLoadMore`, não escrever outro observador** (decisão 2 da spec). Ele já carrega o aprendizado da raiz do tablet e do `rootMargin`. Abrir a margem como parâmetro opcional é aceitável. Duplicar o hook, não.
- **Cache separado da listagem da categoria** (decisão 3 da spec).

## Tasks

| # | Task | Issue | Arquivo | Depende de | Status |
|---|------|-------|---------|------------|--------|
| 01 | Trilha por categoria com requisição própria e carga sob demanda, no lugar da chamada única de 200 (RF-01 a RF-05, RF-08 a RF-10) | [#130](https://github.com/sgrande-delivery/delivery-indoor/issues/130) | [130-menu-home-category-rails.md](./tasks/130-menu-home-category-rails.md) | — | shipped ([PR #134](https://github.com/sgrande-delivery/delivery-indoor/pull/134)) |
| 02 | "Ver todos" no fim das trilhas de categoria e de "Ofertas", com `has_more` do servidor (RF-06, RF-07) | [#131](https://github.com/sgrande-delivery/delivery-indoor/issues/131) | [131-menu-home-see-all-links.md](./tasks/131-menu-home-see-all-links.md) | 01 | shipped ([PR #138](https://github.com/sgrande-delivery/delivery-indoor/pull/138)) |

Status: `a especificar` → `pendente` → `executada` → `shipped`.

Os arquivos de task levam o número da sub-issue (`<issue>-<slug>.md`), e a coluna `#` guarda a ordem do plan, como na [#21](../21-indoor-menu-v2/plan.md).

## Ordem de execução

1. **`01` primeiro.** Ela troca a fonte da home e cria o `useCategoryRail`, de onde sai o `hasMore` que a 02 lê. Sozinha, ela já fecha o defeito medido: toda categoria passa a ter trilha, e o resto fica a um toque da chip.
2. **`02` depois da `01`.** Ela acrescenta o item do fim da trilha no `MenuSection` (que a `01` reescreve) e no `HomeOfferRail`, e muda o retorno do `fetchOfferProducts`. Rodar as duas em paralelo faria as duas tocarem o `MenuSection.tsx` e o `use-menu-home.ts`.

Se for preciso escolher uma só: a **`01`**.

**Atenção à #21.** A feature está `shipped`, mas a home e a trilha de categorias dela são lidas pela [#45](../21-indoor-menu-v2/tasks/45-tablet-menu-grid.md) (trilha fixa no tablet, `MenuSearchChip` no `trailing`). Esta frente não toca o `MenuCategoryRail` nem o `MenuSearchChip`, e o `header` do `MenuScreenLayout` fica como está.

## Aprendizados que valem para as próximas tasks

- **2026-12-10 (#130). O caso de mais de 200 produtos não existe no banco local.** A maior loja com catálogo v2 tem 94 produtos (lojas 1 e 111). A loja 6 local devolve 0 na `/products/v2`, porque os produtos dela não têm `kind`. Comportamento (pedido por trilha, carga sob demanda, erro, tablet) se valida na loja 1 local. O critério da loja grande se valida apontando o `next dev` para a API de produção (`NEXT_PUBLIC_API=https://api.sgrande.delivery/api/client/`, `NEXT_PUBLIC_RESTAURANT_UUID` da loja 6), **só leitura**: sem `session`, sem carrinho, só "Ver o cardápio" e rolagem.
- **2026-12-10 (#130). Sem `session`, a home abre na tela "Mesa não identificada".** Roteiro automatizado precisa clicar em "Ver o cardápio" antes de medir. Senão a home não monta as trilhas, e a medição sai zerada sem erro nenhum.
- **2026-12-10 (#130). Não acrescente parâmetro nas medições da `/products/v2`.** Um `_=` para furar cache responde 422, porque a lista de parâmetros é fechada.
- **2026-12-10 (#130). Pelo Chromium, a API local leva cerca de 4 s por chamada** (0,15 s pelo `curl`, medido com `fetch` direto da página). Trilha que fica segundos em skeleton contra a 8095 é o ambiente, não o front. Para medir altura, respiro e vídeo, use a API de produção só leitura.
- **2026-12-10 (#130). O que a #131 encontra pronto:**
  - o `MenuSection` já desenha o `HomeSectionHeader` nos estados de erro e de conteúdo;
  - o `useCategoryRail` já devolve `hasMore`;
  - o `HomeRailError` ganhou `belowHeader`.

  O link entra só no estado de conteúdo.
- **2026-12-10 (#131). O "Ver todos" saiu do cabeçalho e foi para o fim da trilha**, por decisão do dev, depois de a primeira execução ter sido validada no navegador. Da tentativa no cabeçalho fica uma lição: um alvo de toque por `::before` que invade a trilha perde o toque para o card, que vem depois no DOM com `position: relative`. Meça com `elementFromPoint`, não pela caixa do pseudo-elemento.
- **2026-12-10 (#131), achado fora da feature.** Na produção, `/ingredients?environment=board` responde 422: a `delivery-api` `master` aceita só `q` e `limit` no `GetIngredientsRequest`, e a delivery-api#1764 segue aberta. O filtro de ingrediente da busca v2 falha na `mesa-v2` até ela sair. Não é desta feature, mas aparece no console de quem testa o destino "Ver todas".
