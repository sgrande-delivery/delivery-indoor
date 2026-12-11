# 154 — Filtros na trilha da categoria

**Issue:** [#154](https://github.com/sgrande-delivery/delivery-indoor/issues/154)
**Feature:** [Filtros do cardápio num botão só, na categoria e na busca](../spec.md) — issue #151
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 152, 153
**Status:** pendente

## Objetivo

O botão **Filtros** entra na primeira posição da trilha da categoria, antes das categorias, e abre a folha da task 152 descrita para a categoria: só Ingredientes e Ordenar por, com quatro ordenações, e o CTA "Ver N itens" contado na categoria aberta. Aplicar escreve o recorte no endereço que a task 153 passou a ler, e a lista, o rótulo, o selo e o vazio acompanham sozinhos.

## Contexto

**Estado esperado depois das tasks 152 e 153:**
- `src/components/filters/` com `FiltersChip`, `FiltersSheet`, `usePendingFilters`, `usePendingCount`, `countAppliedFilters` e o tipo `FiltersSurface`, além do `searchFiltersSurface` da busca (152).
- `src/components/category/category-sort.ts` com as quatro ordenações e o `CATEGORY_DEFAULT_SORT`, e `src/helpers/category-params.ts` com `parseCategoryFilters`, `buildCategoryHref` e `withCategoryHref` (153).
- `MenuCategoryScreen` lendo o recorte por `useSearchParams` e rolando ao topo quando o recorte muda (153).

**Estado atual da trilha** (`7547dd8`):
- `src/components/menu/MenuCategoryRail.tsx:57-78`: as chips são `Link` para `categoryRouteHref`, e há um `trailing` para a `MenuSearchChip` do tablet.
- `MenuCategoryRail.tsx:58-63` e `27-32`: a trilha some quando não há categoria nem `trailing`, e no celular fica `display: none` com categoria vazia.
- `MenuCategoryScreen.tsx:131-142`: a trilha, ou o `InlineError` quando as categorias falham.

**Cobre** da spec RF-01, RF-02, RF-04, RF-06, RF-07, RF-08, RF-10, RF-11 e RF-13, e RN-02, RN-04, RN-05, RN-08 e RN-15. Segue a decisão pendente 5: o Filtros a 44 na trilha (`controlSizes.md`) e a folha pelo `Overlay`.

**Referência de design:** `Categoria Filtros na Trilha.dc.html` (ver a spec). Dele saem:
- a trilha com Filtros (44, `tune`, pastilha) seguido das categorias;
- a folha sem seção de categoria, com Ingredientes e Ordenar por;
- o CTA "Ver N itens".

A prop `quickSorts` do arquivo é sobra de iteração e não entra.

**Armadilhas:**
- **A contagem do CTA precisa do `category_id` da rota** (RN-04). A seleção pendente da categoria leva o `categoryId` fixo, como a do client (`clearedFilters` mantém a categoria quando `editableCategory` é `false`). Sem ele, o CTA contaria o cardápio inteiro.
- **A faceta de categoria.** A listagem por categoria também devolve `facets.categories`. A seção Categoria não pode reaparecer na categoria só porque a contagem trouxe faceta: a supressão é por `editableCategory`, não por ausência de dado (a mesma armadilha da RN-105.1 do client).
- **A trilha vazia no celular** (`isEmpty`). Com o Filtros em `leading`, a regra de esconder precisa continuar escondendo uma trilha sem categoria no celular. Uma categoria sem categorias visíveis nem chega a esta tela, então não invente um estado.

## Mudanças

### 1. A descrição da categoria

`src/components/category/category-filters-surface.ts` (novo):

```ts
export function categoryFiltersSurface(categoryId: number): FiltersSurface {
  return {
    buildHref: filters => buildCategoryHref(categoryId, filters),
    editableCategory: false,
    offers: false,
    sortOptions: categorySortOptions,
    defaultSort: CATEGORY_DEFAULT_SORT,
    countNoun: { one: 'item', other: 'itens' },
  };
}
```

Se a 152 e a 153 chegaram com dois tipos de opção de ordenação, unifique aqui no `SortOption` de `src/components/filters/`.

### 2. O espaço do Filtros na trilha

`src/components/menu/MenuCategoryRail.tsx` (alterado): ganha `leading?: React.ReactNode`, renderizado antes das chips. A trilha continua um `nav` com "Categorias do cardápio", e o Filtros não é navegação, mas é o desenho. Se o review de acessibilidade pedir, o Filtros sai do `nav` para um irmão logo antes, mantendo a mesma faixa visual.

### 3. O Filtros e a folha na categoria

`src/components/category/MenuCategoryScreen.tsx` (alterado):
- passa `leading={<FiltersChip … />}` ao `MenuCategoryRail`, com a altura `controlSizes.md.height` (44) por `styled`, como o `MenuCategoryChip`;
- a pastilha vem de `countAppliedFilters(filters, surface)`;
- monta o `FiltersSheet` com `categoryFiltersSurface(categoryId)`, os filtros aplicados (com `categoryId` fixo) e o total aplicado (`meta.total` da lista);
- aplicar escreve por `pushState(withCategoryHref(window.location.search, categoryId, next))`, sem `router.push` (RN-04 da #80). Se a 152 generalizou o `useSearchNavigation`, use o mesmo caminho;
- o Filtros aparece nos estados de lista, vazio filtrado e skeleton. No erro da lista e no `InlineError` das categorias, siga o padrão da busca (sem controles no erro);
- trocar de categoria pela trilha continua sendo `Link` para `categoryRouteHref` (RF-13), sem recorte, e a pastilha zera porque o endereço novo não tem filtro.

A rolagem ao topo ao aplicar já vem da 153. Confira que ela dispara.

### 4. O vazio filtrado com a folha

O "Limpar filtros" do vazio filtrado (153) continua sendo a saída rápida, e o Filtros na trilha continua acessível acima dele. Não duplique a ação na folha.

## Testes

Sem suíte automatizada: a verificação é manual e reprodutível.

- `npx next typegen && npx tsc --noEmit` sem erros.
- `npx eslint src app scripts` sem erros novos.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` concluindo.
- Navegador contra a API local (harness de QA), com e sem `?session=<uuid>`:
  1. `/menu?category=<id>`: a trilha começa pelo Filtros, sem pastilha, seguido das categorias. No tablet, a chip de busca segue no fim.
  2. A folha abre só com Ingredientes e Ordenar por (quatro, "Mais vendidos" marcado), e o "Limpar tudo" fica desabilitado.
  3. Marcar "sem" num ingrediente: o CTA "Ver N itens" muda, e a aba de rede mostra a contagem com `category_id=<id>` e `environment=board`. Aplicado, a lista tem N itens, o rótulo diz N, a lista rola ao topo e a pastilha mostra 1.
  4. O endereço tem `exclude_ingredients[]=<uuid>`, sem `category_id`. O voltar do navegador desfaz, e recarregar mantém.
  5. Ordenar por "Menor preço": a pastilha soma 1 e o selo some.
  6. "Limpar tudo" zera ingredientes e ordenação e mantém a categoria.
  7. Tocar em outra categoria abre a nova sem filtro e sem pastilha.
  8. Abrir um produto com filtro aplicado e fechar a folha do produto preserva o recorte.
  9. Teclado: Tab chega ao Filtros, Enter abre, Esc fecha e o foco volta ao Filtros.
- Celular, tablet em pé e tablet deitado, em claro e escuro. Medir o respiro trilha → rótulo e o espaço entre o Filtros e a primeira categoria (`getBoundingClientRect`), contra o artboard (gap de 8, `padding 16 16 0`).
- Evidência em MP4 do fluxo, com legenda.

## Critérios de aceitação

- [ ] A trilha mostra o Filtros antes da primeira categoria, no celular e no tablet, e no tablet a chip de busca segue no fim.
- [ ] A folha da categoria não tem seção de categoria nem promoções, e oferece as quatro ordenações.
- [ ] O CTA "Ver N itens" conta na categoria aberta, e aplicar dá N na lista e no rótulo.
- [ ] Aplicar escreve `sort` e os ingredientes no endereço sem `category_id`, e o voltar anda entre os recortes.
- [ ] A pastilha conta ordenação diferente de "Mais vendidos" e cada ingrediente, e zera ao trocar de categoria.
- [ ] O "Limpar tudo" nunca remove a categoria.
- [ ] O foco volta ao Filtros ao fechar a folha.
- [ ] Nenhum alvo abaixo de 44px, e o Filtros com a cor da marca do restaurante.
- [ ] `npx tsc --noEmit` sem erros, e o build concluindo com as vars de restaurante injetadas.
- [ ] `src/theme/` e `src/components/ui/` intocados.

## Fora de escopo

- Mudanças na folha ou nas seções em si: se a categoria precisar de algo novo, a mudança é na descrição da tela, não numa cópia da folha.
- Chips removíveis de filtro aplicado na trilha (fora da spec).
- Promoções na categoria (RN-09).
- Selo no card da grade do tablet.

## Branch

`task/154-category-rail-filters`, base sugerida: `feat/indoor-v2` depois do merge das tasks 152 e 153 (ou uma branch que junte as duas, se ainda não tiverem entrado).
