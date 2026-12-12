# Plan — Filtros do cardápio num botão só, na categoria e na busca

**Spec:** [spec.md](./spec.md)
**Issue da feature:** [#151](https://github.com/sgrande-delivery/delivery-indoor/issues/151)
**Branch de trabalho:** uma por task (`task/<id>-<slug>`), cortada da `feat/indoor-v2`

## Abordagem técnica

### Hoje

Medido na `task/143-v2-app-testing-notice` @ `7547dd8`, que é a `feat/indoor-v2` com a #143.

**Busca:**
- `SearchPage.tsx` monta o `SearchHeader` com o `SearchTermField`. Com a busca ativa, acrescenta `view.controls` e `view.band`, que vêm de `useSearchResultsView` (`use-search-results-view.tsx:136`).
- `view.controls` é o `SearchControlsRail` (`SearchControlsRail.tsx:47-88`), que junta:
  - `SearchSortChip` com `SearchSortOverlay`, seis ordenações (`search-sort.ts`);
  - a chip "Só promoções";
  - `IngredientFilterChips`: chips aplicadas mais "+ ingrediente", que abre o `IngredientFilterOverlay`, o seletor com/sem da #67;
  - `CategoryFacetChipList`.
- Cada controle aplica na hora pelo `navigation.go`, que faz `pushState` (`use-search-navigation.ts:33`).

**Contagem pendente:** `useSearchPendingTotal` (`ingredients/use-ingredients.ts:24`) lê só o `meta.total`, com `limit=1` (`services/search.ts:30-37`).

**Categoria:**
- `app/(menu)/menu/page.tsx` lê `category` no servidor e passa `categoryId` ao `MenuCategoryScreen`.
- `useCategoryProducts(categoryId)` (`use-category-products.ts:46`) chama `fetchCategoryPage` sem `sort`, então vale o `newest` da rota (`services/menu.ts:39-45`). A trilha da home, `fetchCategoryRail` (`menu.ts:48-54`), segue a mesma ordem (RN-04 da #129).
- A trilha da tela é o `MenuCategoryRail`, com chips que são `Link` e a `MenuSearchChip` do tablet em `trailing`.

### Depois

**`src/components/filters/` nasce como o código compartilhado** (decisão pendente 6). O modelo é a `feat/app-v2` do `delivery-client`: `FiltersChip`, `SearchFiltersSheet`, `use-pending-filters`, `ingredient-tri-state` e `filters-surface`. A stack é a mesma, mas tudo é **portado**, nunca importado, e ajustado à mesa:
- **`FiltersChip`**: o `Chip` do DS com `tone="brand"`, `icon="tune"`, `padding="sm"`, `badge` e `aria-haspopup="dialog"` / `aria-expanded`. O rótulo acessível é "Filtros — N aplicados", com o visível como prefixo. O `Chip` daqui é idêntico ao do client (conferido com `diff`) e já tem `badge`, `icon` e os tons `include` / `exclude`. A altura vem do lugar (decisão pendente 5): 52 no cabeçalho da busca e 44 na trilha da categoria, por `styled`, como o `MenuCategoryChip` já faz.
- **`FiltersSheet`**: o `Overlay` do DS, com o cabeçalho fixo no topo do corpo rolável (título em `fontFamilies.display` e "Limpar tudo" como ação de texto), as seções e o rodapé com `Button variant="neutral"` (40%) e o CTA. A variante `neutral` já existe no `Button` daqui.
- **Seções:**
  - Categoria: a faceta com contagem, seleção única e "+ N outras" (RF-03).
  - Ingredientes: legenda, campo e chips de três estados, com prévia de nove e "+ N outros" (RF-04).
  - Promoções: a chip "Só promoções" (RF-05).
  - Ordenar por: as chips da lista da tela (RF-06).
- **`usePendingFilters`**: a seleção pendente vale `null` enquanto ninguém edita, e a tela lê o recorte aplicado. Nenhum efeito copia prop para estado. Ela oferece `cancel`, `clear` e `apply`, e `apply` sem mudança não navega (RF-08).
- **`FiltersSurface`**: o que difere entre as duas telas, `{ buildHref, editableCategory, offers, sortOptions, defaultSort, countNoun }`. A busca vale `{ buildSearchHref, true, true, 5 ordenações, 'best_selling', 'resultado' }`. A categoria vale `{ (f) => buildCategoryHref(id, f), false, false, 4 ordenações, 'best_selling', 'item' }`.
- **`filters-count.ts`**: a conta da pastilha (RN-08), usada pelo gatilho das duas telas.

**Contagem pendente com faceta.** `fetchSearchPendingTotal` passa a devolver `{ total, categoryFacets }`, e a seção Categoria lê a faceta da seleção pendente, caindo na aplicada enquanto a pendente não chega. O client faz o mesmo em `usePendingCount`. A faceta ignora o próprio filtro de categoria (RN-04), então trocar a categoria pendente não zera as outras.

**Ingredientes em chips.** O catálogo continua vindo de `useIngredients(term)`, com o debounce de 300 ms da #67. A ordem é `product_count` decrescente, e as nove primeiras são as mais comuns. Os escolhidos ficam fixos pelo `pinChosenIngredients` (`visible-ingredients.ts`). O ciclo e o bloqueio por teto saem do `ingredient-tri-state.ts` do client (RN-06).

**Busca:**
- `SearchPage` põe o `FiltersChip` no `SearchHeader` **depois** do campo. Ele aparece só com a busca ativa e fora do estado de erro (decisão pendente 1).
- O campo continua sendo o primeiro filho do cabeçalho em todos os estados, para o nó não mudar (RF-02 da #80).
- `useSearchResultsView` deixa de devolver `controls` e passa a devolver a faceta aplicada para a folha.

**Ordenação por tela (RN-07):**
- A busca tem a sua lista em `search-sort.ts`, com cinco opções: sai "Novidades" e fica "Maior desconto".
- A categoria tem a sua em `src/components/category/category-sort.ts`, com quatro opções.
- `parseSearchFilters` continua aceitando o vocabulário inteiro da API. A normalização (`sort` fora da lista vira `null`) é de cada tela, antes de virar pedido, pastilha ou chip marcada.

**Categoria:**
- O `MenuCategoryScreen` lê o recorte por `useSearchParams`, como o `SearchPage`, e o `categoryId` continua vindo da rota.
- `useCategoryProducts(categoryId, filters)` ganha o recorte na chave do React Query. `fetchCategoryPage` passa a mandar `sort` (padrão `best_selling`) e os ingredientes.
- O `buildCategoryHref(categoryId, filters)` nasce em `src/helpers/category-params.ts`, reaproveitando `searchParamNames`. Ele nunca escreve `category_id`, `q` nem `only_offers` (RN-02).
- `fetchCategoryRail` passa a mandar `sort=best_selling` (RN-10).
- `CategoryProductItem` ganha `isBestSeller`, e o `ProductListItem` já tem o slot de selo (`BadgeMark`, `ProductListItem.tsx:156`).
- O `MenuCategoryRail` ganha um `leading` para o Filtros.
- As chips de categoria continuam `Link` para `categoryRouteHref(id)`, sem recorte (RF-13).

**Escrita no endereço.** A categoria usa a mesma API de histórico da busca: `pushState` com `preserveSearchParams`, que leva o `product` da folha. Ou o `useSearchNavigation.go` é generalizado, ou nasce um irmão para a categoria. **Armadilha:** o server component de `/menu` lê `category` dos `searchParams` da requisição, e o `pushState` não refaz a ida ao servidor. O recorte tem de vir do cliente (`useSearchParams`), nunca de prop da página.

**Rolagem ao topo ao aplicar.** O efeito por `href` que a busca já tem (`use-search-results-view.tsx:113-120`) passa a valer na categoria, que hoje só rola quando muda o `categoryId` (`MenuCategoryScreen.tsx:110-117`).

**O que sai** (task 01): `SearchControlsRail`, `SearchSortChip`, `SearchSortOverlay`, `SearchSortOptionItem`, `IngredientFilterChips`, `IngredientFilterOverlay`, `IngredientFilterFooter`, `IngredientList`, `IngredientRow`, `IngredientDirectionToggle`, `AppliedIngredientChipList`, `CategoryFacetChipList` e `CategoryFacetChip`. Sai também o que só eles usavam: a task confere com `grep` antes de apagar, e `IngredientSearchField`, `ingredient-direction.ts`, `visible-ingredients.ts` e `selectVisibleFacets` podem ser reaproveitados. O `/sandbox/estados` não referencia nenhum deles (conferido).

## Decisões arquiteturais

- **Uma folha, duas telas, com a tela como parâmetro.** É a RN-105.6 do client. Duas cópias da folha divergiriam no primeiro eixo novo, como o "Só promoções" que só a busca tem.
- **A folha substitui o seletor com/sem da #67.** O desenho troca linhas com alternador por chips de três estados dentro da folha. O seletor e a trilha saem inteiros, para não ficar código morto.
- **A seleção pendente vale `null` até a primeira edição.** O descarte é voltar ao `null` nos quatro caminhos de saída (RF-08), sem efeito que re-semeie a cópia a cada abertura.
- **A ordenação é normalizada por tela, não no parser.** O parser fala a língua da API, e a tela decide o que sabe anunciar (RN-07). Mudar o parser mudaria a leitura de todo endereço já compartilhado.
- **A categoria lê o recorte no cliente.** O `pushState` não passa pelo servidor (RN-04 da #80). O server component da rota continua só validando `category`.
- **A ordem padrão da categoria e a da trilha da home mudam juntas** (RN-10), na task 02, para nenhum deploy ter as duas ordens divergindo.

## Tasks

| # | Task | Issue | Arquivo | Depende de | Status |
|---|------|-------|---------|------------|--------|
| 01 | Folha de filtros e o botão Filtros na busca: `src/components/filters/`, seções, contagem pendente com faceta, aposentar a trilha e o seletor da #67 | [#152](https://github.com/sgrande-delivery/delivery-indoor/issues/152) | [152-search-filters-sheet.md](./tasks/152-search-filters-sheet.md) | — | shipped |
| 02 | Estado da categoria no endereço e ordem padrão "mais vendidos": recorte por `useSearchParams`, `buildCategoryHref`, `sort` na lista e na trilha da home, selo nº 1, vazio filtrado | [#153](https://github.com/sgrande-delivery/delivery-indoor/issues/153) | [153-category-url-state-best-selling.md](./tasks/153-category-url-state-best-selling.md) | — | shipped |
| 03 | Filtros na trilha da categoria: `leading` no `MenuCategoryRail`, a folha com a descrição da categoria, pastilha, rolagem ao topo | [#154](https://github.com/sgrande-delivery/delivery-indoor/issues/154) | [154-category-rail-filters.md](./tasks/154-category-rail-filters.md) | 01 (#152), 02 (#153) | shipped |

Status: `a especificar` → `pendente` → `executada` → `shipped`.

Os arquivos levam o número da issue, e a coluna `#` guarda a ordem do plan, a mesma regra da #21.

## Ordem de execução

1. **Onda 1: 01 e 02 em paralelo.** Elas tocam pastas diferentes: a 01 fica em `search/` e `filters/`, a 02 em `category/`, `services/menu.ts` e `helpers/category-params.ts`. Para não se cruzarem, a lista de ordenações da categoria nasce na 02 (`category/category-sort.ts`) e a da busca muda na 01 (`search/search-sort.ts`). O ponto de contato que sobra é o `src/helpers/search-params.ts`, se uma delas precisar mexer nele. Quem entrar depois rebaseia.
2. **Onda 2: 03.** Ela encaixa a folha da 01 na tela que a 02 deixou lendo o recorte do endereço.

A 02 sozinha já entrega valor: a categoria abre em "Mais vendidos", com o selo, e o recorte montado à mão no endereço funciona. O botão chega na 03.

## Dependências de outros repos

Nenhuma nova. Tudo foi conferido na `delivery-api` `origin/master` @ `c4be13d7d`:
- `GET /products/v2` aceita `category_id`, `sort`, `only_offers`, `include_ingredients[]` e `exclude_ingredients[]` juntos (`app/Modules/Product/Request/Client/V2/SearchProductsRequest.php`).
- A faceta de categoria ignora o próprio filtro (`ProductEngineeringRepository::countByCategory`, `withoutCategory()`).
- O `environment` em `/products/v2` é a [delivery-api#1626](https://github.com/sgrande-delivery/delivery-api/issues/1626), fechada em 2026-11-25. Esta spec não remediu o 422 em produção que a #80 registrou em 2026-11-24.

**Pendência que já existia antes desta feature e afeta a seção Ingredientes:** `GET /ingredients` recusa `environment` com 422 na `master` da `delivery-api` (`GetIngredientsRequest`, lista fechada `['q', 'limit']`). O app de mesa manda o parâmetro desde a #67 (`src/services/ingredients.ts`). Quem abre o parâmetro é a [delivery-api#1764](https://github.com/sgrande-delivery/delivery-api/issues/1764), ainda aberta quando conferida em 2026-12-11. Até ela subir, a seção Ingredientes da folha mostra o estado de erro em produção. Pela regra do `CLAUDE.md` ("contrato escrito é contrato para implementar"), a tela é construída contra o contrato, e o aviso de ordem de deploy fica aqui.

## Aprendizados que valem para as próximas tasks

- **Validar com mesa aberta (`?session=`).** Sem mesa, toda carga abre em "Mesa não identificada", e o "Ver o cardápio" leva à **home**, perdendo o recorte do endereço. O roteiro da 153 usou a mesa `88d619b7-…` do restaurante 1 local.
- **`/ingredients` com `environment` dá 422 na API local e na `master`** (delivery-api#1764). Para exercitar a seção Ingredientes no navegador, o teste tira o parâmetro por `context.route` (`.qa-evidence/151-menu-filters-sheet/scripts/lib.mjs`, `stripIngredientsEnvironment`). O app não muda.
- **O `Suspense` de `app/(menu)/layout.tsx` envolve só a `ProductSheet`, não a página.** O `useSearchParams` em `/menu` funciona porque a rota é dinâmica (`await searchParams` no server component). A task 153 dizia o contrário, e o review corrigiu.
- **`history.pushState` atualiza o `useSearchParams` do Next 15.5** (o app router substitui o método). Conferido no navegador na 153: a lista da categoria troca e rola ao topo. É o caminho da 154.
- **O `innerText` aplica `text-transform`.** Rótulo em caixa alta pelo CSS chega em caixa alta ao script, então compare sem diferenciar maiúsculas.
- **O "1 Issue" do overlay de dev do Next é o `connect_error` do socket** quando o `delivery-socket-api` não está de pé. É ambiente, não regressão.
- **O `best_selling` da API cai para `created_at desc` em categoria sem venda nos últimos 30 dias.** O selo "Nº 1 MAIS VENDIDO" então sai no produto mais novo. Está registrado como follow-up da 153, e a decisão é do PO.
- **No `next dev`, tecla digitada antes da hidratação se perde.** O `input` controlado é zerado quando o React hidrata ("que" + "ijo" vira `q=ijo`). O defeito já existia na base e está como follow-up da 152. Nos roteiros, espere o nó ganhar a fibra do React (`hydrated` em `lib.mjs`) antes de digitar ou clicar.
- **O selo "1 Issue" do overlay de dev do Next cobre o canto inferior esquerdo, onde fica o "Cancelar" da folha, e intercepta o clique.** Um `<style>` injetado some na hidratação, porque o React é dono do `<html>`. O teste esconde o `nextjs-portal` por estilo inline.
- **Botão que se desabilita no próprio toque ("Limpar tudo") manda o foco para o `body`.** O `FocusTrap` do MUI o devolve ao diálogo em até 50 ms. Um Esc no mesmo instante cai fora do diálogo, então dê uma pausa curta no roteiro antes do Esc.
- **`flex: 1` / `1.5` no `border-box` reparte o espaço livre depois do respiro interno dos botões.** O rodapé da folha sai com 43/57, não 40/60. Meça antes de afirmar que a proporção bate.
- **Trocar `?category=` não remonta o `MenuCategoryScreen`.** A chave do segmento de página do App Router ignora os search params (`layout-router`, `createRouterCacheKey(segment, true)` → `__PAGE__`). Estado e observers do React Query sobrevivem à troca de categoria, então qualquer `placeholderData` precisa de guarda pelo `categoryId`. A da contagem pendente tem (`editableCategory: false`).
- **A trilha da categoria tem gap 10 e padding `14 18 0` no tema, e os artboards da #151 pedem 8 e `16 16 0`.** O Filtros segue a trilha. Se o desenho prevalecer, a mudança é no tema e vem do client.
