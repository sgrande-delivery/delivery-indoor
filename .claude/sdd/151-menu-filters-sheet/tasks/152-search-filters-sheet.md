# 152 — Folha de filtros e o botão Filtros na busca

**Issue:** [#152](https://github.com/sgrande-delivery/delivery-indoor/issues/152)
**Feature:** [Filtros do cardápio num botão só, na categoria e na busca](../spec.md) — issue #151
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** pendente

## Objetivo

Nasce a folha **Filtros** compartilhada, em `src/components/filters/`, e ela entra na busca. O cabeçalho fica voltar, campo e Filtros, e a trilha de controles de hoje sai inteira. A folha edita uma seleção pendente com Categoria (seleção única), Ingredientes em chips de três estados, Promoções e Ordenar por. O CTA conta, pelo servidor, quantos resultados a seleção vai devolver. A task 154 reusa a mesma folha na categoria, então ela nasce parametrizada pela tela desde já.

## Contexto

**Estado atual** (`7547dd8`):
- `SearchPage.tsx:33-37`: o cabeçalho tem o `SearchTermField`, e com a busca ativa vêm `view.controls` e `view.band` embaixo.
- `use-search-results-view.tsx:138`: `controls` é o `SearchControlsRail` (`SearchControlsRail.tsx:47-88`), que tem:
  - `SearchSortChip` com `SearchSortOverlay`, seis ordenações (`search-sort.ts:11-18`);
  - "Só promoções";
  - `IngredientFilterChips` com o `IngredientFilterOverlay` da #67;
  - `CategoryFacetChipList`.
- Cada controle aplica na hora por `navigation.go` (`use-search-navigation.ts:33`).
- `services/search.ts:31-37`: `fetchSearchPendingTotal` lê só o `meta.total`, com `limit=1`.
- `ingredients/use-ingredients.ts:24`: `useSearchPendingTotal` embrulha essa leitura.
- `ingredient-direction.ts`: estado derivado das duas listas, teto de 10 e troca sem o par proibido.
- `visible-ingredients.ts`: `pinChosenIngredients`.
- `CategoryFacetChipList.tsx:15`: `selectVisibleFacets`.

**Cobre** da spec RF-01 a RF-09, e RN-01, RN-03, RN-04, RN-06, RN-07, RN-08, RN-09, RN-12, RN-15 e RN-16.

**Decisões pendentes da spec seguidas aqui:**
- 1: o Filtros só aparece com a busca ativa.
- 2: Promoções fica entre Ingredientes e Ordenar por.
- 3: "Maior desconto" fica entre "Melhor avaliados" e "Menor preço".
- 5: tablet pelo `Overlay`, com o Filtros a 52 no cabeçalho.
- 6: o código mora em `src/components/filters/`.

**Modelo** (portar, **nunca importar**; ler com `git -C ../delivery-client show origin/feat/app-v2:<caminho>`):
- `src/components/search/FiltersChip.tsx`
- `src/components/search/filters/SearchFiltersSheet.tsx`
- `src/components/search/filters/use-pending-filters.ts`
- `src/components/search/filters/use-pending-count.ts`
- `src/components/search/filters/filters-surface.ts`
- `src/components/search/filters/ingredient-tri-state.ts`
- `src/components/search/filters/IngredientFilter.tsx`
- `src/components/search/filters/IngredientChip.tsx`
- `src/components/search/filters/RevealMoreAction.tsx`
- `src/components/search/filters/CategoryFacetChips.tsx`
- `src/components/search/filters/SortChips.tsx`
- `src/components/search/filters/SearchFiltersActions.tsx`
- `src/components/search/SearchSection.tsx`
- `src/components/search/SearchTextAction.tsx`

A stack é a mesma (MUI 9, `styled`), mas lá as métricas vêm de tokens do tema do client que aqui não existem (`searchFiltersSheetMetrics`, `searchFilterRailMetrics`). Elas nascem num `filters-metrics.ts` local, fora de `src/theme/`, porque o tema é vendorado (RN-16). O `Chip` daqui é idêntico ao do client: `badge`, `icon` e os tons `include` / `exclude` já existem. O `Button` daqui já tem `variant="neutral"`.

**Referência de design:** `Busca com Filtrar.dc.html` do projeto Claude Design `8dc9b58e-1b70-4c97-927f-fb5b4ae355e5` (ver a spec). Ela dá layout, hierarquia, copy e estados. Token vem de `design-system/tokens.json` e `src/theme/`. Os desvios são a categoria de seleção única e a seção Promoções com "Maior desconto".

**Armadilhas:**
- **O campo não pode remontar** (RF-02 da #80). Ele continua sendo o primeiro filho do `SearchHeader` em todos os estados, e o Filtros entra **depois** dele, condicionado.
- **Faceta durante o carregamento.** A faceta aplicada vem do `useRetainedFacets` (`use-search-results.ts`), que já segura as categorias durante o carregamento: a folha usa essa, não uma leitura crua.
- **Lista anterior com "sem".** O `hidesStaleResults` da #67 continua valendo, e a folha não muda a lógica de placeholder da lista.

## Mudanças

### 1. O que difere entre as telas: `FiltersSurface`

`src/components/filters/filters-surface.ts` (novo):

```ts
export interface FiltersSurface {
  buildHref: (filters: SearchFilters) => string;
  editableCategory: boolean;      // false na categoria (RN-02)
  offers: boolean;                // "Só promoções" só na busca (RN-09)
  sortOptions: readonly SortOption[];
  defaultSort: ProductSort;       // 'best_selling' nas duas
  countNoun: { one: string; other: string }; // resultado/resultados, item/itens
}
export const searchFiltersSurface: FiltersSurface = { buildHref: buildSearchHref, editableCategory: true, offers: true, ... };
```

A descrição da categoria é da task 154. Esta task só define o tipo e a da busca.

### 2. Ordenação da busca e normalização (RN-07)

`src/components/search/search-sort.ts` (alterado): a lista passa a ter cinco opções, nesta ordem: "Mais vendidos", "Melhor avaliados", "Maior desconto", "Menor preço", "Maior preço". Sai "Novidades" (`newest`).

`src/components/filters/sort-options.ts` (novo): `normalizeSort(filters, options)`. Um `sort` fora da lista da tela vira `null`, e o `null` resolve para o padrão. O `SearchPage` normaliza logo depois do `parseSearchFilters`, e o recorte normalizado é o que vai para a lista, a pastilha e a folha.

O `parseSearchFilters` **não muda**: ele continua falando o vocabulário inteiro da API.

### 3. A pastilha

`src/components/filters/filters-count.ts` (novo): `countAppliedFilters(filters, surface)`. Conta um para `sort` diferente do padrão, um para a categoria (só se `editableCategory`), um por ingrediente com ou sem e um para `onlyOffers` (só se `offers`). O termo não conta (RN-08).

### 4. O gatilho: `FiltersChip`

`src/components/filters/FiltersChip.tsx` (novo), portado do `FiltersChip` do client:
- é o `Chip` com `tone="brand"`, `icon="tune"`, `padding="sm"`, `badge={count > 0 ? count : undefined}`, `aria-haspopup="dialog"` e `aria-expanded`;
- o rótulo acessível é "Filtros — N aplicados", com o visível como prefixo;
- a altura vem do lugar onde ele entra, por `styled`, como o `MenuCategoryChip` faz. No cabeçalho da busca ela é `searchLayoutMetrics.fieldBlockSize` (52), a mesma do campo.

### 5. A seleção pendente

`src/components/filters/use-pending-filters.ts` (novo), portado do client:
- a cópia vale `null` até a primeira edição;
- oferece `setCategory`, `toggleOffers`, `setSort`, `cycleIngredient`, `clear`, `cancel` e `apply`;
- `clear` respeita a tela (RF-07): na busca zera categoria, ingredientes, promoções e ordenação, e mantém o termo;
- `apply` compara o href canônico e não navega quando nada mudou (RF-08);
- `apply` escreve pelo `navigation.go` existente, com `pushState` e `preserveSearchParams`, sem `router.push`.

`src/components/filters/ingredient-tri-state.ts` (novo): o ciclo neutro → com → sem → neutro e o bloqueio por teto, portados do client. **Reaproveite** `withoutIngredient` e `resolveIngredientDirection` de `search/ingredients/ingredient-direction.ts`, movendo-os para cá se o arquivo de origem ficar sem uso.

### 6. Contagem pendente com faceta

`src/services/search.ts` (alterado):

```diff
-export async function fetchSearchPendingTotal(filters: SearchFilters): Promise<number> {
+export async function fetchSearchPendingSummary(filters: SearchFilters): Promise<SearchPendingSummary> {
   const response = await api.get<ProductPageResponse>('/products/v2', {
     params: { ...searchPageParams(filters, 1), limit: SEARCH_PENDING_LIMIT },
   });
-  return response.data.meta.total;
+  return { total: response.data.meta.total, categoryFacets: response.data.meta.facets.categories.map(...) };
 }
```

`src/components/filters/use-pending-count.ts` (novo), no lugar do `useSearchPendingTotal`:
- devolve `{ total, isCounting, categoryFacets }`;
- só consulta com a folha aberta e enquanto a seleção pendente for diferente da aplicada; quando são iguais, usa o `total` e a faceta da lista que já está na tela.

Os parâmetros continuam saindo de `searchPageParams`, com `environment=board` (RN-12).

### 7. A folha: `FiltersSheet` e as seções

`src/components/filters/FiltersSheet.tsx` (novo), portado do `SearchFiltersSheet`:
- usa o `Overlay` do DS com `aria-label="Filtros"`, sem consultar breakpoint;
- o cabeçalho fica fixo no topo do corpo, com o título "Filtros" em `fontFamilies.display` e a ação de texto "Limpar tudo", desabilitada quando não há o que limpar;
- `Esc`, o fundo e o arrastar chamam `cancel`;
- o rodapé tem `Button variant="neutral" size="lg"` com "Cancelar" (40%) e o primário "Ver N resultados" / "Ver resultados" (RF-02), com a opacidade de carregamento enquanto conta.

Seções em `src/components/filters/` (novas), cada uma com o rótulo de seção em caixa alta (`surface.muted`):
- **`CategoryFacetSection`** (RF-03): renderiza só se `editableCategory` e houver faceta.
  - Usa `selectVisibleFacets` para a prévia e "+ N outras" / "ver menos" para as zeradas.
  - O `Chip` é `solid` quando marcado e `neutral` quando não, com a contagem ao lado do nome.
  - Seleção única, com `aria-pressed`.
- **`IngredientSection`** (RF-04):
  - legenda "1× incluir · 2× excluir" e o campo "Buscar ingrediente". Reaproveite o `IngredientSearchField` se ele servir, com debounce de 300 ms (`useDebouncedValue`);
  - catálogo por `useIngredients(term)` e os escolhidos fixos por `pinChosenIngredients`;
  - prévia de nove sem termo, com "+ N outros" / "ver menos";
  - chips nos tons `neutral`, `include` (ícone `add_circle`) e `exclude` (ícone `do_not_disturb_on`, nome riscado), e `aria-label` "com X" / "sem X";
  - a chip cuja próxima parada está lotada fica `disabled` (RN-06);
  - carregando, falha e vazio da lista de ingredientes: siga o tratamento que o `IngredientList` de hoje já tem (skeleton, `InlineError` com tentar de novo, "nenhum ingrediente").
- **`OffersSection`** (RF-05): renderiza só se `offers`, com uma chip "Só promoções", `solid` quando ligada e `aria-pressed`.
- **`SortSection`** (RF-06): as opções de `surface.sortOptions`, sem ícone, com uma sempre marcada (o padrão quando `sort` é `null`) e `aria-pressed`.

Confira os ícones `tune`, `add_circle` e `do_not_disturb_on` em `src/components/ui/icon-names.ts`. Ícone fora do subset renderiza texto embaralhado, e o arquivo não pode ganhar ícone novo (é do DS).

### 8. A busca

`src/components/search/SearchPage.tsx` (alterado):

```diff
           <SearchHeader>
             <SearchTermField term={filters.term ?? ''} autoFocus={startsOnEntry} onTermChange={navigation.setTerm} />
+            {isActive && view.filters}
           </SearchHeader>
-          {isActive && view.controls}
           {isActive && view.band}
```

`src/components/search/use-search-results-view.tsx` (alterado):
- `controls` (linha 138) dá lugar a `filters`: o `FiltersChip` mais o `FiltersSheet`, com o estado de abertura local;
- no estado de erro, `filters: null`, como `controls` é hoje (linha 143);
- a faceta aplicada vem do `categoryFacets` que o `useSearchResults` já devolve.

`src/components/search/SearchHeader.tsx`: o campo continua com `flex: 1`, e o Filtros não encolhe (`flexShrink: 0`).

### 9. O que sai

Apague o que fica sem uso, conferindo com `grep -rn` em `src` e `app` antes de cada remoção:
- `SearchControlsRail`, `SearchSortChip`, `SearchSortOverlay`, `SearchSortOptionItem`;
- `IngredientFilterChips`, `IngredientFilterOverlay`, `IngredientFilterFooter`, `IngredientList`, `IngredientRow`, `IngredientDirectionToggle`, `AppliedIngredientChipList`;
- `CategoryFacetChipList`, `CategoryFacetChip`;
- as métricas que só eles usavam (`ingredient-metrics.ts`, as entradas `rail*` de `search-metrics.ts` que ficarem órfãs).

O `/sandbox/estados` não referencia nenhum deles (conferido na spec). `src/theme/` e `src/components/ui/` não são tocados.

## Testes

Sem suíte automatizada: a verificação é manual e reprodutível.

- `npx next typegen && npx tsc --noEmit` sem erros.
- `npx eslint src app scripts` sem erros novos.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` concluindo.
- Navegador contra a API local (harness de QA), com `.env.development` apontando para os hosts de dev, em `/search?q=bacon` (com e sem `?session=<uuid>`):
  1. O cabeçalho tem voltar, campo e Filtros, e não há chips embaixo. A linha "N resultados para «bacon»" continua.
  2. Saindo de `/search`, digitar "ba", pausar e continuar: o teclado não fecha e o foco fica no campo quando o Filtros aparece.
  3. Abrir a folha: Categoria (só com resultado, "+ N outras"), Ingredientes (nove chips, "+ N outros"), Promoções e Ordenar por (cinco).
  4. Marcar Pasteis e depois Lanches: só Lanches fica marcado. O CTA muda, e "Ver N resultados" aplicado dá N itens na lista.
  5. Um ingrediente em três toques passa por com, sem e neutro. Com dez "com", as chips neutras ficam desabilitadas.
  6. Cancelar, `Esc`, arrastar e tocar fora descartam. Reabrir mostra o aplicado. Aplicar sem mudar não cria entrada no histórico.
  7. A pastilha conta a categoria, cada ingrediente, "Só promoções" e a ordenação diferente de "Mais vendidos".
  8. Na home, "Ver todas" das Ofertas chega com "Só promoções" e "Maior desconto" marcados, e "Limpar tudo" tira os dois e mantém o termo.
  9. `/search?q=x&sort=newest`: a lista sai em "Mais vendidos", sem pastilha, e a aba de rede não mostra `sort=newest`.
  10. Toda chamada a `/products/v2` e `/ingredients` leva `environment=board`.
- Celular (400×820), tablet em pé (820×1180) e tablet deitado (1180×820), em claro e escuro. Medir o respiro cabeçalho → contagem → lista e o da folha contra o artboard (`getBoundingClientRect`).
- Evidência em MP4 do fluxo, com legenda.

## Critérios de aceitação

- [ ] `/search?q=bacon` tem Filtros à direita do campo, sem nenhuma trilha de chips embaixo.
- [ ] Digitar a partir da entrada não fecha o teclado quando o Filtros aparece.
- [ ] A folha tem Categoria, Ingredientes, Promoções e Ordenar por, nessa ordem, com a copy da spec.
- [ ] Categoria de seleção única; ingrediente em três estados com teto de dez por lista; ordenação com cinco opções e uma sempre marcada.
- [ ] O CTA mostra o total do servidor para a seleção pendente, e aplicar dá esse número na lista.
- [ ] Os quatro caminhos de saída descartam, e aplicar sem mudança não navega.
- [ ] A pastilha segue a RN-08 e some sem filtro.
- [ ] "Ver todas" das Ofertas chega com "Só promoções" e "Maior desconto" marcados.
- [ ] Um `sort` fora das cinco opções vale como "Mais vendidos", na lista e no pedido.
- [ ] O foco volta ao Filtros ao fechar, e a folha funciona com teclado.
- [ ] Nenhum alvo abaixo de 44px, e o Filtros com a cor da marca do restaurante.
- [ ] Os componentes da seção 9 removidos, sem import órfão.
- [ ] `npx tsc --noEmit` sem erros, e o build concluindo com as vars de restaurante injetadas.
- [ ] `src/theme/` e `src/components/ui/` intocados (`git diff --stat` não lista nenhum dos dois).

## Fora de escopo

- A folha na tela de categoria e a descrição da categoria: são da task 154.
- O estado da categoria no endereço e a ordem padrão dela: são da task 153.
- Chips removíveis dos filtros aplicados (fora da spec).
- Várias categorias ao mesmo tempo (RN-03).
- O vazio da busca e a faixa de relaxamento, que continuam como estão.
- Mexer no `parseSearchFilters` ou no vocabulário do endereço.

## Branch

`task/152-search-filters-sheet`, cortada de `docs/151-menu-filters-sheet` (= `origin/feat/indoor-v2` @ `f4e7249` + a spec da #151) em 2026-12-11. O PR vai contra a `feat/indoor-v2`.
