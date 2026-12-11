# 153 — Estado da categoria no endereço e ordem padrão "mais vendidos"

**Issue:** [#153](https://github.com/sgrande-delivery/delivery-indoor/issues/153)
**Feature:** [Filtros do cardápio num botão só, na categoria e na busca](../spec.md) — issue #151
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** pendente

## Objetivo

A tela de categoria passa a ler a ordenação e os ingredientes do endereço (`/menu?category=<id>&sort=…&include_ingredients[]=…&exclude_ingredients[]=…`) e abre em "Mais vendidos", com o selo "Nº 1 MAIS VENDIDO" no primeiro item. A trilha da categoria na home muda para a mesma ordem no mesmo deploy. A lista, o rótulo e o vazio passam a acompanhar o recorte, e a task 154 só precisa encaixar o botão e a folha.

## Contexto

**Estado atual** (`7547dd8`):
- `app/(menu)/menu/page.tsx`: server component. Lê `category`, faz `redirect` sem parâmetro e `notFound` com valor inválido, e passa `categoryId` ao `MenuCategoryScreen`.
- `src/components/category/use-category-products.ts:12-14`: `categoryProductsQueryKey(categoryId)`.
- `use-category-products.ts:45-54`: `useInfiniteQuery` com `fetchCategoryPage(categoryId, page)`.
- `src/services/menu.ts:39-45`: `fetchCategoryPage` não manda `sort`, e vale o `newest` da rota.
- `menu.ts:48-54`: `fetchCategoryRail`, a trilha da home, com a mesma ordem (RN-04 da #129). Quem a consome é `src/components/menu/use-category-rail.ts:26-27`.
- `src/components/category/MenuCategoryScreen.tsx`:
  - `30` e `176-189`: o vazio "Nenhum produto para mostrar", com "Ver <outra categoria>";
  - `120-127`: rola ao topo só quando muda o `categoryId`;
  - `199`: o rótulo `${categoryName} · ${count} itens`.
- `src/components/category/CategoryProductItem.tsx`: não passa `badge`. O `ProductListItem` já tem o slot (`ProductListItem.tsx:61`, `315`).
- `src/helpers/search-params.ts`:
  - `searchParamNames`, `parseSearchFilters` e `emptySearchFilters`;
  - `preserveSearchParams` (por volta da `195`) leva os parâmetros que **não** são do recorte da busca. `category` não está em `recutParamNames`.
- `src/services/search.ts:10-21`: `searchPageParams(filters, page)` já monta `category_id`, `sort` e os ingredientes com `boardCatalogParams`.

**Cobre** da spec RF-12, RF-13, RF-14, RF-15 e RF-16, e RN-01, RN-02, RN-07 (só a lista da categoria), RN-10, RN-11, RN-12, RN-13 e RN-14. Segue também a decisão pendente 4 (vazio com "Limpar filtros").

**Esta task não tem UI de filtro**: o botão e a folha são da task 154. O que ela entrega se verifica montando o endereço à mão.

**Referência de design:** `Categoria Filtros na Trilha.dc.html` (ver a spec). Dele saem o rótulo "LANCHES · N ITENS", o selo, o vazio "Nenhum produto com esses filtros" e o fim "Você viu todos os itens desta categoria", que já existe (`CategoryListEnd.tsx:7`).

**Armadilhas:**
- **`category` duplicado no endereço.** O `preserveSearchParams` preserva o que não está em `recutParamNames`, e o `category` não está. Usado tal qual para `/menu`, ele repetiria `category` no endereço. O recorte da categoria precisa tratar `category` como parte dele, e preservar só o resto (o `product` da folha).
- **O `pushState` não refaz a ida ao servidor** (RN-04 da #80). O recorte tem de ser lido no cliente (`useSearchParams`), nunca recebido como prop do server component, ou a lista não muda quando a task 154 aplicar o filtro.
- **Lista anterior com "sem".** Se alguém acrescentar `placeholderData` à lista da categoria, entra junto a regra do `hidesStaleResults` da #67 (`use-search-results.ts`). A lista anterior pode conter o ingrediente excluído, e numa mesa isso pode ser alergia. Recomendação: não acrescentar; filtro novo mostra skeleton, como hoje troca de categoria.

## Mudanças

### 1. Lista de ordenações da categoria

`src/components/category/category-sort.ts` (novo): as quatro opções do desenho, nesta ordem: `best_selling` "Mais vendidos", `rating` "Melhor avaliados", `price_asc` "Menor preço", `price_desc` "Maior preço". Usam o mesmo tipo `SortOption` que a task 152 cria em `src/components/filters/`.

Como as duas rodam em paralelo, declare o tipo aqui como `{ sort: ProductSort; label: string }`. Quem fizer merge por último unifica com o da 152.

Exporte também `CATEGORY_DEFAULT_SORT = 'best_selling'`.

### 2. O recorte da categoria no endereço

`src/helpers/category-params.ts` (novo):
- `parseCategoryFilters(source)`: reaproveita `parseSearchFilters` e devolve só o que a categoria edita. `sort` normalizado contra `category-sort.ts` (fora da lista vira `null`, RN-07), mais os dois arrays de ingrediente. `term`, `categoryId` e `onlyOffers` ficam sempre vazios.
- `buildCategoryHref(categoryId, filters)`: `/menu?category=<id>` mais `sort` (omitido quando é o padrão) e os ingredientes com colchete, com os nomes de `searchParamNames`. **Nunca** escreve `category_id`, `q` nem `only_offers` (RN-02).
- `withCategoryHref(currentSearch, categoryId, filters)`: como o `withSearchHref`, preserva os parâmetros de fora do recorte (o `product`), tratando `category` como parte do recorte.

O `categoryRouteHref` (`src/routes/app-routes.ts:10`) continua como está, para as chips de categoria, o "Ver todos" da home e a grade da busca. Abrir outra categoria é sem filtro (RF-13).

### 3. Lista com o recorte e a ordem padrão

`src/services/menu.ts` (alterado):

```diff
-/** Sem `sort`: vale o `newest` da rota. */
-export async function fetchCategoryPage(categoryId: number, page: number): Promise<ProductPage> {
+/** A ordem padrão é `best_selling` (RN-10 da #151): a trilha da home segue a mesma. */
+export async function fetchCategoryPage(categoryId: number, filters: CategoryFilters, page: number): Promise<ProductPage> {
   const response = await api.get<ProductPageResponse>('/products/v2', {
-    params: boardCatalogParams({ category_id: categoryId, page, limit: CATALOG_PAGE_LIMIT }),
+    params: searchPageParams({ ...emptySearchFilters, ...filters, categoryId, sort: filters.sort ?? CATEGORY_DEFAULT_SORT }, page),
   });
```

Reusar o `searchPageParams` é o que garante, de uma vez:
- `environment=board` (RN-12);
- os ingredientes sem colchete duplicado (comentário em `search.ts:16`);
- a mesma forma do pedido de contagem que a task 154 vai fazer.

Se importar de `services/search.ts` criar ciclo com `menu.ts` (`search.ts` importa `CATALOG_PAGE_LIMIT` de `menu.ts`), mova o que for preciso para um módulo neutro em vez de duplicar.

`fetchCategoryRail` (`menu.ts:48-54`) passa a mandar `sort: 'best_selling'` (RN-10), e o comentário da função passa a citar a nova ordem.

`src/components/category/use-category-products.ts` (alterado):
- `useCategoryProducts(categoryId, filters)`;
- a chave vira `['menu', 'category-products', categoryId, <href canônico do recorte>]`, ainda fora do prefixo `['menu', 'category-rail']`;
- o `flattenUniqueProducts` continua (RN-13).

### 4. A tela lê o recorte no cliente

`src/components/category/MenuCategoryScreen.tsx` (alterado):
- lê `useSearchParams()` e chama `parseCategoryFilters`. O `categoryId` continua vindo da prop, porque a página do servidor já o validou;
- o rótulo continua `${categoryName} · ${count} itens`, com o `meta.total` da lista filtrada (RF-16);
- a rolagem ao topo passa a disparar quando muda o href canônico do recorte, e não só o `categoryId`, como a busca faz (`use-search-results-view.tsx:113-119`). Isso prepara a task 154: aplicar filtro leva a lista ao topo.

O `useSearchParams` exige `Suspense`, e o `app/(menu)/layout.tsx` já tem um (é o mesmo da busca, #80). Confira que a tela de categoria está debaixo dele.

### 5. Selo de nº 1 mais vendido

`src/components/category/CategoryProductItem.tsx` (alterado): recebe `isBestSeller` e passa `badge={isBestSeller ? 'Nº 1 MAIS VENDIDO' : undefined}`. A copy em caixa alta é a do desenho e a do `delivery-client`.

`MenuCategoryScreen.tsx`: `isBestSeller` vale para o primeiro produto da lista quando o `sort` efetivo é `best_selling` **e** não há ingrediente aplicado (RN-11). O `CategoryProductList` precisa deixar o item saber que é o primeiro, por um `renderItem` com índice ou por uma prop. Escolha a mudança menor e não mexa na grade do tablet além do necessário. No tablet, o card da grade (`ProductGridCard`) não tem selo hoje, e ele **não** entra nesta task.

### 6. Vazio com filtro

`MenuCategoryScreen.tsx` (alterado), quando a lista volta vazia:
- **sem filtro**, continua o vazio de hoje ("Nenhum produto para mostrar" e "Ver <outra categoria>");
- **com filtro** (`sort` diferente do padrão ou algum ingrediente), mostra o `EmptyState` com o título "Nenhum produto com esses filtros", a descrição "Tire um dos filtros ou escolha outra categoria aqui em cima." e a ação primária "Limpar filtros". A ação faz `pushState` para `buildCategoryHref(categoryId, vazio)`, preservando o `product`.

O ícone segue o de hoje (`restaurant_menu`). Não use um ícone fora do subset.

## Testes

Sem suíte automatizada: a verificação é manual e reprodutível.

- `npx next typegen && npx tsc --noEmit` sem erros.
- `npx eslint src app scripts` sem erros novos.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` concluindo.
- Navegador contra a API local (harness de QA), com e sem `?session=<uuid>`:
  1. `/menu?category=<id>`: a aba de rede mostra `/products/v2?…category_id=<id>&sort=best_selling&environment=board`, e o primeiro item tem o selo "Nº 1 MAIS VENDIDO".
  2. `/menu?category=<id>&sort=price_asc`: a lista sai do menor para o maior preço, sem selo.
  3. `/menu?category=<id>&include_ingredients[]=<uuid>`: a lista e o rótulo "· N ITENS" refletem o filtro, sem selo.
  4. `/menu?category=<id>&exclude_ingredients[]=<uuid-que-zera>`: aparece "Nenhum produto com esses filtros", e "Limpar filtros" volta à lista sem filtro. O voltar do navegador retorna ao vazio.
  5. `/menu?category=<id>&sort=newest`: lista em "Mais vendidos", e o pedido não leva `newest`.
  6. `/menu?category=<id>&category_id=999`: o `category_id` é ignorado, e a lista é a da categoria do `category`.
  7. Home: a trilha de uma categoria mostra os mesmos primeiros itens, na mesma ordem, que o "Ver todos" abre.
  8. Com um filtro no endereço, abrir um produto e fechar a folha: o endereço volta com o recorte, sem `category` duplicado.
  9. Trocar de categoria pela trilha abre a nova sem filtro.
- Celular, tablet em pé e tablet deitado, em claro e escuro. Medir o respiro trilha → rótulo → lista (`getBoundingClientRect`).

## Critérios de aceitação

- [ ] Sem `sort`, a categoria lista por `best_selling`, e a trilha da home pede a mesma ordem.
- [ ] `sort` e ingredientes do endereço chegam ao pedido, com `environment=board`. `sort` fora das quatro opções vale como ausente.
- [ ] O selo "Nº 1 MAIS VENDIDO" aparece só no primeiro item, com "Mais vendidos" e sem ingrediente.
- [ ] O rótulo conta a lista filtrada.
- [ ] O vazio com filtro mostra a copy da spec e "Limpar filtros", e o vazio sem filtro continua o de hoje.
- [ ] `buildCategoryHref` nunca escreve `category_id`, `q` nem `only_offers`, e o endereço nunca fica com `category` repetido.
- [ ] Recarregar e abrir o endereço em outra aba reproduzem a lista.
- [ ] `npx tsc --noEmit` sem erros, e o build concluindo com as vars de restaurante injetadas.
- [ ] `src/theme/` e `src/components/ui/` intocados.

## Fora de escopo

- O botão Filtros, a folha e a escrita do recorte por interação: são da task 154.
- A folha da busca e o `src/components/filters/`: são da task 152.
- Selo no card da grade do tablet (`ProductGridCard`).
- Promoções ou termo na categoria (RN-09, fora da spec).
- Mudar a ordem de "Mais pedidos" ou de "Ofertas" na home: só a trilha por categoria muda.

## Branch

`task/153-category-url-state-best-selling`, cortada de `docs/151-menu-filters-sheet` (= `origin/feat/indoor-v2` @ `f4e7249` + a spec da #151) em 2026-12-11. O PR vai contra a `feat/indoor-v2`.
