import { buildSearchHref, DEFAULT_SEARCH_SORT, SearchFilters } from '@/helpers/search-params';
import { searchSortOptions } from '@/components/search/search-sort';
import { ProductSort } from '@/types/product-page';
import { SortOption } from './sort-options';

/**
 * O que distingue as telas que a folha de filtros serve. A folha, a seleção pendente e a contagem são as mesmas; o que
 * muda é onde o recorte é escrito e o que a tela deixa editar.
 */
export interface FiltersSurface {
  buildHref: (filters: SearchFilters) => string;
  /** `false` na categoria: ela vem da rota, e nem a folha nem o "limpar tudo" a tocam. */
  editableCategory: boolean;
  /** "Só promoções" é da busca. */
  offers: boolean;
  sortOptions: readonly SortOption[];
  defaultSort: ProductSort;
  countNoun: { one: string; other: string };
}

export const searchFiltersSurface: FiltersSurface = {
  buildHref: buildSearchHref,
  editableCategory: true,
  offers: true,
  sortOptions: searchSortOptions,
  defaultSort: DEFAULT_SEARCH_SORT,
  countNoun: { one: 'resultado', other: 'resultados' },
};
