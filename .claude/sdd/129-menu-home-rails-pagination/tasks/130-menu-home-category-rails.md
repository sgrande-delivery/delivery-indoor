# 01 — Home do cardápio: uma trilha por categoria, com requisição própria e carga sob demanda

**Issue:** [#130](https://github.com/sgrande-delivery/delivery-indoor/issues/130)
**Feature:** [Home do cardápio paginada: uma trilha por categoria, com ver todos](../spec.md) — issue #129
**Tipo:** bug
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** shipped ([PR #134](https://github.com/sgrande-delivery/delivery-indoor/pull/134))

## Objetivo

A home do cardápio deixa de pedir `GET /products/v2?limit=200` e de agrupar o resultado no cliente. Cada categoria visível passa a ser uma trilha dona da própria requisição, a primeira página da categoria com `limit=10`, feita quando a seção chega perto da tela. Toda categoria visível tem trilha, qualquer que seja o tamanho do catálogo, e a primeira tela não baixa o catálogo inteiro.

## Contexto

### Estado atual

- `src/services/menu.ts:7-8,19-25` — `MENU_PRODUCTS_LIMIT = 200` e `fetchMenuProducts()`, uma requisição só, sem ler `meta`. O único consumidor é `src/components/menu/use-menu-home.ts:7,56-60`.
- `src/components/menu/use-menu-home.ts:76-80` — `createMenuSections(categories, products)` agrupa a listagem por `product.category.id`. `:36-47` é o `toRail`, a regra de `isLoading`/`isError` das trilhas de destaque.
- `src/components/menu/menu-sections.ts:15-64` — `groupByCategory` e `createMenuSections`, com a seção órfã no fim (`:38-40,63`). `sectionElementId` (`:11-13`) é o único export que sobrevive.
- `src/components/menu/MenuSection.tsx:10-31` — recebe `products` prontos e monta `MenuSectionHeader` + `MenuSectionTitle` à mão (`:21-23`).
- `src/components/menu/MenuSectionList.tsx:7-24` — mapeia `sections`.
- `src/components/menu/MenuHomeScreen.tsx:40` — `useQueryScreenState(home.products)`: quem decide a tela é a listagem de 200. `:59-67` desenha `InlineError` de categorias no lugar da trilha de chips. `:73` monta o `MenuScreenLayout` **sem** `regionRef`. `:89` decide o vazio por `sections.length`.
- `src/components/menu/menu-scroller.ts:21-27` — `useMenuScreenScroller()` devolve `regionRef` (vai para o `MenuScreenLayout`) e `scrollerRef` (quem rola de fato). A listagem da categoria já usa assim (`src/components/category/MenuCategoryScreen.tsx:101,113-117,146`).
- `src/hooks/use-load-more.ts:19-52` — o gatilho de `IntersectionObserver`, com raiz no scroller e `rootMargin` de 240px embaixo. Com `enabled` falso ele desconecta (`:35-38`).
- `src/components/menu/HomeRailSkeleton.tsx:11-46` — barra no lugar do título e três cards em skeleton. O tamanho padrão é o do card `sm` (`homeRailSkeletonMetrics`, `src/theme/component-tokens.ts:1338-1350`). O card das trilhas de categoria é `md` (`MenuProductCard.tsx:16`, `productCardSizes.md`, `component-tokens.ts:279-287`).
- `src/components/menu/HomeRailError.tsx:9,23-29` — "Não foi possível carregar esta seção." com retry, sem cabeçalho.
- `src/hooks/use-menu-categories.ts:15-27` — `selectVisibleCategories` (`activated && products_count > 0`, por `relevance` desc) e `useMenuCategories`, com chave `['menu', 'categories']`, compartilhada com a listagem da categoria.

### Requisitos cobertos

RF-01, RF-02, RF-03, RF-04, RF-05, RF-08, RF-09, RF-10 e as RN-01 a RN-07, RN-09, RN-12 e RN-13 da [spec](../spec.md). O "Ver todos" (RF-06, RF-07) é da [#131](./131-menu-home-see-all-links.md), mas o `hasMore` que ela lê **nasce aqui**, no `useCategoryRail`.

### Contrato consumido

`GET /products/v2?environment=board&category_id=<id>&limit=10` → `{ data: ProductSummary[], meta: { total, per_page, current_page, last_page, has_more, facets } }`. Lido na fonte: `delivery-api` `origin/master` @ `3203b0423`, `SearchProductsRequest.php:15-26` (lista fechada com `category_id`, `limit`, `page` e `environment`) e `:44-50` (`category_id` inteiro ≥ 1, `limit` de 1 a 200). `SearchProductsPresenter.php:88` calcula `has_more`. **Sem `page` e sem `sort`**: vale a página 1 e o `newest` da rota, os mesmos da listagem da categoria (`fetchCategoryPage`, `src/services/menu.ts:46-53`), para a trilha ser o começo da lista que o "Ver todos" abre (RN-04).

Medido em produção na loja 6 em 2026-12-10: dez chamadas, entre 0,13 e 0,36 s cada, e `meta.total` igual ao `products_count` da categoria nas dez.

### Decisões (das pendentes da spec, com o default adotado)

1. **`CATEGORY_RAIL_LIMIT = 10`** (decisão 1).
2. **Reusar o `useLoadMore` como está**, com os 240px (decisão 2). Se no roteiro em navegador o skeleton aparecer em toda rolagem normal, abrir `rootMargin` como **parâmetro opcional** do hook (default igual ao atual, para a listagem e a busca não mudarem). Não duplicar o hook.
3. **Chave própria `['menu', 'category-rail', id]`** (decisão 3), separada de `['menu', 'category-products', id]` (`use-category-products.ts:12-14`).
4. **Erro de trilha mostra o nome da categoria** acima do `HomeRailError` (RF-05). O skeleton continua com barra, e não com o título (RF-04, `HomeRailSkeleton.tsx:20-22`).

### Armadilhas

- **Observador preso ao scroller errado.** No tablet quem rola é a região do `MenuScreenLayout`, e não o shell. Sem `regionRef` no layout e sem `scrollerRef` no `useLoadMore`, nenhuma trilha abaixo da dobra carrega no tablet. No primeiro render, `useIsTabletShell()` responde `false` (`menu-scroller.ts:8-11`), e o `scrollerRef` troca de objeto quando vira `true`. O `useLoadMore` religa, porque `scrollerRef` está nas dependências do efeito (`use-load-more.ts:50`). Conferir no roteiro que a hidratação não dispara as trilhas de baixo.
- **Query desabilitada não é "vazio".** Com `enabled: false` a query fica `pending` sem `fetching`. A trilha trata isso como skeleton. Se tratar como `items: []`, a seção some e o observador perde a sentinela, então a trilha nunca é pedida.
- **Remount com cache.** Voltar à home recomeça o `requested` em `false`, mas `useQuery` com `enabled: false` devolve o dado em cache. A trilha aparece na hora, e o skeleton só pode aparecer em trilha que nunca foi pedida.
- **Erro nunca vira vazio** (RN-07). A regra é a do `toRail`: `isError` só conta sem dado e sem `isFetching`.
- **A seção órfã sai de propósito** (RN-05). A #41 dizia "não limpe isso". A spec revoga com a medição de 2026-12-10 (a soma do `products_count` é igual ao `meta.total` nas lojas 1, 2, 6 e 107). Não recriar a seção buscando "produtos sem categoria".
- **Nada em `src/theme/` nem em `src/components/ui/`** (RN-12). A medida do skeleton `md` é calculada em `src/components/menu/`, com os mesmos termos do `homeRailSkeletonMetrics`.

## Mudanças

### 1. Serviço da trilha

`src/services/menu.ts` (alterado):

```diff
-// O teto da rota (`limit` 1–200): as trilhas da home saem numa requisição só.
-export const MENU_PRODUCTS_LIMIT = 200;
+// A trilha é vitrine: dez cards sustentam a rolagem horizontal sem virar catálogo. O resto está a um "Ver todos".
+export const CATEGORY_RAIL_LIMIT = 10;
...
-export async function fetchMenuProducts(): Promise<ProductSummary[]> { … }
+/** A página 1 da categoria com os filtros e a ordem de `fetchCategoryPage`: a trilha é o começo da listagem. */
+export async function fetchCategoryRail(categoryId: number): Promise<ProductPage> {
+  const response = await api.get<ProductPageResponse>('/products/v2', {
+    params: boardCatalogParams({ category_id: categoryId, limit: CATEGORY_RAIL_LIMIT }),
+  });
+
+  return selectProductPage(response.data);
+}
```

O `fetchOfferProducts` não muda nesta task: o "Ver todas" de ofertas é da #131.

### 2. Estado de trilha compartilhado

`src/components/menu/home-rail.ts` (novo): `HomeRail<T>` e `toRail` saem de `use-menu-home.ts:19-24,36-47` sem mudar de regra. Acrescentar o pedaço que a trilha de categoria reusa:

```ts
export type HomeRailStatus = Omit<HomeRail<never>, 'items'>;

export function railStatus(query: UseQueryResult<unknown>): HomeRailStatus; // isLoading, isError, onRetry: a regra de hoje
export function toRail<T>(query: UseQueryResult<T[]>): HomeRail<T>;        // { items: data ?? [], ...railStatus(query) }
```

### 3. Hook da trilha de categoria

`src/components/menu/use-category-rail.ts` (novo):

```ts
export function categoryRailQueryKey(categoryId: number) {
  return ['menu', 'category-rail', categoryId] as const;
}

export interface CategoryRail extends HomeRail<ProductSummary> {
  /** `meta.has_more` da mesma resposta (RN-02); falso enquanto não há dado. */
  hasMore: boolean;
}

export function useCategoryRail(categoryId: number, enabled: boolean): CategoryRail;
```

`useQuery({ queryKey, queryFn: () => fetchCategoryRail(categoryId), enabled, staleTime: 5 * 60 * 1000, select })`, com `select` filtrando `product.activated` em `data` (RN-09) e mantendo `meta`. O retorno é `{ items: data?.data ?? [], hasMore: data?.meta.has_more ?? false, ...railStatus(query) }`.

### 4. Medida do skeleton da trilha `md`

`src/components/menu/category-rail-skeleton.ts` (novo): `categoryRailSkeletonCard = { width, height }`, com a **mesma soma** do `homeRailSkeletonMetrics.cardHeight` (`component-tokens.ts:1341-1349`) trocando `productCardSizes.sm` por `productCardSizes.md`. Os termos são `productCardMetrics` e `priceTypeMetrics` (`src/theme/tokens.ts:79`). O card `md` da mesa também não tem o `+` (RF-13 da #21), então o rodapé vale uma linha de preço, como no `sm`.

### 5. Seção dona da própria trilha

`src/components/menu/MenuSection.tsx` (alterado):

```ts
export interface MenuSectionProps {
  category: MenuCategory;
  scrollerRef: React.RefObject<HTMLElement | null>;
}
```

- `const [requested, setRequested] = useState(false)`. `const sentinelRef = useLoadMore(!requested, requestRail, scrollerRef)`, com `requestRail` estável (`useCallback(() => setRequested(true), [])`).
- `const rail = useCategoryRail(category.id, requested)`.
- A sentinela é o elemento raiz da seção, que existe em todos os estados menos no vazio:

| Estado | Render |
|---|---|
| `rail.isLoading` (inclui não pedida) | `<div ref={sentinelRef}>` com `HomeRailSkeleton` **sem `label`** e com `cardWidth`/`cardHeight` de `categoryRailSkeletonCard` |
| `rail.isError` | `<section ref={sentinelRef} id aria-labelledby>` com `HomeSectionHeader` (`title={category.name}`) + `HomeRailError onRetry={rail.onRetry}` |
| `rail.items.length === 0` | `null` |
| conteúdo | `<section ref={sentinelRef} id={sectionElementId(category.id)} aria-labelledby>` com `HomeSectionHeader` + `MenuRail` de `MenuProductCard` (como hoje, `:24-28`) |

O skeleton fica sem `label` porque dez `role="status"` empilhados anunciariam "carregando" dez vezes. O anúncio da carga da home é do `MenuSkeleton` (`MenuSkeleton.tsx:26`). O `HomeSectionHeader` substitui o par `MenuSectionHeader` + `MenuSectionTitle` (`:21-23`) com o mesmo `compact = false`: a mudança não pode mexer no respiro.

### 6. Lista de seções

`src/components/menu/MenuSectionList.tsx` (alterado): props `{ categories: MenuCategory[]; scrollerRef }`, e mapeia cada categoria em `<MenuSection key={category.id} category={category} scrollerRef={scrollerRef} />`.

`src/components/menu/menu-sections.ts` (alterado): sai `MenuSectionData`, `groupByCategory` e `createMenuSections` (`:4-9,15-64`). Fica `sectionElementId`.

### 7. Hook da home

`src/components/menu/use-menu-home.ts` (alterado): sai a query de produtos (`:56-60`), `menuProductsQueryKey` (`:13`), `sections` (`:77-80`) e os imports de `fetchMenuProducts` e `createMenuSections`. `HomeRail` e `toRail` passam a vir de `./home-rail`.

```ts
export interface UseMenuHome {
  /** A que decide a tela (RF-08). */
  categories: UseQueryResult<MenuCategory[]>;
  visibleCategories: MenuCategory[];
  offers: HomeRail<HomeOffer>;
  mostOrdered: HomeRail<ProductSummary>;
}
```

### 8. Tela

`src/components/menu/MenuHomeScreen.tsx` (alterado):

```diff
+  const { regionRef, scrollerRef } = useMenuScreenScroller();
-  const screen = useQueryScreenState(home.products);
+  const screen = useQueryScreenState(home.categories);
```

- Sai o ramo `categories.isError && categories.data === undefined` (`:59-67`) e o `CATEGORIES_ERROR` (`:23`). O `header` é sempre `MenuCategoryRail`. Sem categorias não há home: a falha é o `RouteErrorState` (`:47-57`), com a copy de `menu-copy.ts`.
- `isRefreshFailed` → `InlineError` com `isRetrying={home.categories.isFetching}` (antes `home.products.isFetching`, `:78`).
- `<MenuScreenLayout header={…} regionRef={regionRef}>`.
- `<MenuSectionList categories={home.visibleCategories} scrollerRef={scrollerRef} />`.
- Vazio: `home.visibleCategories.length === 0` (antes `sections.length === 0`, `:89`), com o mesmo `EmptyState`.

`app/(menu)/page.tsx` não muda.

## Testes

Esta branch não tem suíte automatizada. O roteiro é manual e reprodutível.

**Estáticos:**

1. `npx next typegen && npx tsc --noEmit` sem erros.
2. `npx eslint src app scripts` sem erro novo em relação à base.
3. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build`, com `/` prerenderizada (`○`).
4. `git grep -n "MENU_PRODUCTS_LIMIT\|fetchMenuProducts\|createMenuSections\|menuProductsQueryKey\|limit: 200" -- src app` vazio.
5. `git diff --stat <base> -- src/theme src/components/ui` vazio.

**No navegador.** API local na 8095 (`delivery-api-app-1` + `delivery-api-nginx-1`; `docker start delivery-api-nginx-1` se estiver parado). O checkout da `delivery-api` pode estar em branch de outra sessão, então conferir antes que `GET /products/v2?environment=board&category_id=1` responde 200, e não 422. `next dev` com `NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/` e a loja de catálogo grande: **restaurante 6** (377 produtos de mesa no banco local; UUID por `SELECT uuid FROM restaurants WHERE id = 6`). `rm -rf .next` se houve build antes. DevTools → Network filtrado por `products/v2|categories/v2`.

6. **Antes** (na base, sem a task): `/` faz `products/v2?environment=board&limit=200`, e a soma dos cards das trilhas é 200. **Depois:** nenhuma requisição com `limit=200`, e toda chamada de catálogo leva `environment=board`.
7. **390 × 844**, `/` sem session (browsing): o número de requisições `category_id=` na abertura é o de trilhas na tela mais a margem de 240px, e não o total de categorias. Registrar os dois números no relatório.
8. Rolar até o fim: uma requisição `category_id=<id>&limit=10` por categoria visível, **cada uma uma vez**. Rolar de volta ao topo e descer de novo não pede nada.
9. A home tem uma trilha para **cada** categoria visível (comparar com as chips), inclusive as que hoje ficam sem trilha (na produção, "Pizzas" e "Esfihas Combos" da loja 6). "Esfihas" mostra 10 cards.
10. Ir a `/menu?category=<id>` pela chip e voltar: as trilhas já pedidas aparecem sem skeleton.
11. **1180 × 820** e **820 × 1180**: a trilha de chips fica fixa, só a região rola, e `document.scrollingElement.scrollTop` e o `scrollTop` do `<main>` continuam 0. As trilhas carregam conforme a **região** rola. Recarregar a 1180 × 820: na hidratação só pedem as trilhas da primeira dobra.
12. Network → Request blocking em `*category_id=<id de uma trilha>*`: só aquela trilha mostra o nome da categoria e "Não foi possível carregar esta seção." com "Tentar de novo". Tirar o bloqueio e tocar "Tentar de novo" refaz **só** aquela requisição.
13. Request blocking em `*categories/v2*` e recarregar: `RouteErrorState` com "Não conseguimos carregar o cardápio" e o código. Nenhuma trilha de categoria é pedida.
14. **Altura:** com `getBoundingClientRect`, a altura de uma seção em skeleton (bloquear a rede antes de rolar até ela) e a da mesma seção carregada diferem em até 8px. Medir também o respiro entre o fim de uma trilha e o cabeçalho da seguinte, antes e depois da task: tem de ser igual.
15. Evidência: vídeo MP4 da rolagem no celular e no tablet, com a aba Network visível ou com legenda das requisições.

## Critérios de aceitação

- [ ] Nenhuma requisição da home leva `limit=200`, e a home não agrupa listagem geral no cliente.
- [ ] Cada categoria visível (`activated && products_count > 0`, por `relevance`) tem uma trilha, que pede `GET /products/v2?environment=board&category_id=<id>&limit=10`, sem `page` e sem `sort`.
- [ ] A trilha só pede ao entrar na margem do scroller que rola de fato (a região no tablet, o shell no celular), e cada trilha pede uma vez por ciclo de cache.
- [ ] Trilha não pedida ou carregando mostra o `HomeRailSkeleton` no tamanho `md`, sem `role="status"` próprio. A altura difere da carregada em até 8px.
- [ ] Trilha com erro mostra o nome da categoria e o erro de seção, e o retry refaz só ela. Trilha vazia com sucesso some.
- [ ] Falha de `/categories/v2` mostra o `RouteErrorState`. Nenhuma categoria visível mostra o `EmptyState` "Nenhum produto para mostrar".
- [ ] O respiro entre as trilhas é o mesmo de antes da task, a 390 × 844, 820 × 1180 e 1180 × 820.
- [ ] `useCategoryRail` expõe `hasMore` de `meta.has_more` (consumido pela #131).
- [ ] `git diff --stat <base> -- src/theme src/components/ui` vazio.
- [ ] `npx next typegen && npx tsc --noEmit` e `npx eslint src app scripts` sem erro novo.
- [ ] `npx next build` com as vars de restaurante, com `/` prerenderizada.

## Fora de escopo

- "Ver todos" e "Ver todas" no cabeçalho, e a mudança de `fetchOfferProducts`: [#131](./131-menu-home-see-all-links.md).
- Paginar dentro da trilha, ou rolagem infinita horizontal (RN-03).
- Mudar "Ofertas" (8), "Mais pedidos" (10), o `MenuCategoryRail`, o `MenuSearchChip` ou a listagem da categoria.
- Compartilhar cache com `['menu', 'category-products', id]` (decisão 3).
- Recriar seção de "produtos sem categoria" (RN-05).
- Ícone por categoria (pendência da #41).

## Branch

`task/130-menu-home-category-rails`, cortada de `origin/feat/indoor-v2` (`081fc35`) em 2026-12-10.

## Implementação

**Concluída em:** 2026-12-10, com código, checks estáticos, build e roteiro em navegador.

### Camadas tocadas

- Serviço: `src/services/menu.ts` (sai `MENU_PRODUCTS_LIMIT`/`fetchMenuProducts`; entra `CATEGORY_RAIL_LIMIT = 10` e `fetchCategoryRail`).
- Hooks/estado em `src/components/menu/`: `home-rail.ts` (novo: `HomeRail`, `railStatus`, `toRail`), `use-category-rail.ts` (novo, com `hasMore`), `use-menu-home.ts` (sem query de produtos nem `sections`; `categories` decide a tela).
- Componentes: `MenuSection.tsx` (dona da query, sentinela por `useLoadMore`), `MenuSectionList.tsx`, `MenuHomeScreen.tsx` (`regionRef` no layout, vazio por `visibleCategories`), `category-rail-skeleton.ts` (novo, medida do card `md`), `menu-sections.ts` (só `sectionElementId`).
- `src/theme` e `src/components/ui` intocados; `useLoadMore` intocado (240px).

### Contratos consumidos

- `GET /products/v2?environment=board&category_id=<id>&limit=10`, sem `page` e sem `sort`; resposta `{ data, meta }` passada por `selectProductPage`. Contrato conforme a task; não reconferido na API nesta execução.

### Variáveis de ambiente novas

- Nenhuma.

### Decisões que tomei por conta própria

- `railStatus` aceita `UseQueryResult<unknown>` e `toRail` espalha o status; a regra de `isLoading`/`isError` é a do `toRail` antigo, sem mudança.
- O `select` da trilha é função de módulo, para a referência ser estável. Foi renomeado no review para `selectActivatedPage`, porque o nome colidia com o `selectActivated(products)` de `use-menu-home.ts`.
- `isLoading` do `MenuSection` cobre a query desabilitada (`pending` sem fetching), então a sentinela existe até a trilha ser pedida.
- Removi o `CATEGORIES_ERROR` e o ramo de erro de categorias do `header`; o `NoticeSlot` continua usado pelo `isRefreshFailed`.
- Prettier reformatou `MenuHomeScreen.tsx` (quebras de linha em props), sem mudança de comportamento.

### Como testar

O roteiro é o da seção `## Testes`. Ele foi rodado com Playwright (`chromium-browser`) em dois ambientes:

- **Loja 1 contra a API local (8095):** 11 categorias visíveis, três delas acima de 10 produtos.
- **Loja 6 contra a API de produção, só leitura:** sem `session`, sem carrinho, só "Ver o cardápio" e rolagem.

A API de produção entrou porque **nenhuma loja do banco local passa de 200 produtos v2**: a maior tem 94. A loja 6 local devolve 0, porque os produtos dela não têm `kind`.

### O que foi verificado no navegador (2026-12-10)

| Item | Resultado |
|---|---|
| 6 | Antes, medido na `mesa-v2` publicada: `products/v2?limit=200` na abertura. Depois: nenhuma chamada com `limit=200`, e todas com `environment=board`. |
| 7 | Na abertura, a 390 × 844, saem 3 trilhas de 10 na loja 6 e 3 de 11 na loja 1. Na abertura a 820 × 1180 saem 4. |
| 8 | Rolando até o fim, saem 10 de 10 na loja 6 e 11 de 11 na loja 1, **cada uma uma vez**. Voltar ao topo e descer de novo não pede nada. |
| 9 | Loja 6: uma trilha para cada uma das 10 categorias, **inclusive "Pizzas" (2) e "Esfihas Combos" (5)**, que na versão publicada não têm trilha. "Esfihas" mostra 10 cards. |
| 10 | Pela chip até `/menu?category=21` e de volta: 3 trilhas na hora, nenhum `aria-busy` e nenhuma requisição nova. |
| 11 | A 1180 × 820 e a 820 × 1180, as trilhas carregam pela região. `document.scrollingElement.scrollTop` e o `scrollTop` do `<main>` ficam em 0. |
| 12 | Com `category_id=21` abortado, só "Esfihas" vira "Não foi possível carregar esta seção." com "Tentar de novo". Foram 3 tentativas, que é o `retry: 2` do app. As outras trilhas ficam de pé. Liberado o bloqueio, "Tentar de novo" refaz **uma** requisição, só da 21, que volta com 10 cards. |
| 13 | Com `categories/v2` abortado: "Não conseguimos carregar o cardápio" com "Código · erro de rede · …", e nenhuma trilha pedida. |
| 14 | Skeleton com 279 px contra seção carregada com 284 px (5 px). Respiro entre trilhas de 0 px, e 34 px do topo do título ao topo da trilha, iguais aos da versão publicada. |
| 15 | Vídeos `130-home-trilhas-celular.mp4` e `130-home-trilhas-tablet.mp4`, com contador de requisições na tela. Ficam fora do repo, em `/tmp/mesa-v2-probe/evidence/`. |

Build: `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-… npx next build` passou, com `/` prerenderizada (`○`). A primeira tentativa falhou no `next/font`, na busca das fontes do Google (`loader.js:122`, URL sem extensão), e a segunda passou sem mudança de código.

### O que NÃO foi verificado

- A loja com mais de 200 produtos contra a API **local**: não existe no banco local. A verificação foi feita contra produção, só leitura.
- O tempo de resposta da trilha na API local: pelo Chromium cada chamada leva cerca de 4 s, contra 0,15 s pelo `curl`. Medido com `fetch` direto da página, sem o app, então é coisa do ambiente e não da task.

### Correções aplicadas em review

- `src/components/category/use-category-products.ts:11`: o comentário da chave citava o prefixo `['menu', 'products']`, que saiu com esta task. Passou a citar `['menu', 'category-rail']`, a chave vizinha de agora. Só comentário, sem mudança de comportamento.
- `src/components/menu/MenuSection.tsx`: trilha vazia **antes** de ser pedida (dado vazio em cache) deixa uma `<div ref={sentinelRef} />` sem altura, no lugar do `null`, para o dado velho revalidar ao entrar na margem. Fecha o segundo follow-up abaixo.
- `src/components/menu/HomeRailError.tsx`: nova prop `belowHeader`, que tira o `paddingBlockStart` quando o erro vem abaixo do cabeçalho da categoria. O review mediu 26 px entre o título e o erro, contra 10 px entre o título e os cards. Depois da correção, o navegador mediu 10 px nos dois casos, a 390 e a 1180. "Ofertas" e "Mais pedidos" continuam sem cabeçalho no erro e com o respiro de antes.
- `src/components/menu/use-category-rail.ts`: `selectActivated` passou a `selectActivatedPage`.

## Follow-ups identificados em review

- **(baixa) Skeleton `md` mais alto que a trilha sem descrição.** O `categoryRailSkeletonCard` (229) conta a linha do subtítulo, como o `homeRailSkeletonMetrics`. Com ao menos um card com `description` na trilha, a seção carregada mede ~283,8 contra 279 do skeleton (4,8px, dentro do critério). Se **nenhum** produto da trilha tiver descrição, o card real tem 211,4 e a diferença sobe para ~13,6px, acima dos 8px. Medido em produção em 2026-12-10: nas lojas 1 e 6, toda trilha tem pelo menos um produto com descrição, então o caso não aparece lá. A correção mora no card (reservar a linha do subtítulo), que é DS vendorado e fica fora desta frente (RN-12).
- **(resolvido no review) Trilha vazia em cache não revalida no remount.** Com dado em cache e `items` vazio (página 1 toda `activated: false`), o `MenuSection` devolve `null` antes de `requested` virar `true`. A sentinela nunca monta, a query fica desabilitada e o dado velho persiste: o observer desabilitado segura a entrada contra o gc, e ela fica até recarregar a página. Se a loja reativar os produtos, a trilha continua escondida. Caminho barato: no vazio, render de um `<div ref={sentinelRef} />` sem altura no lugar do `null`, enquanto `!requested`.
