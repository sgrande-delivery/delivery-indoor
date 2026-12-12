import { SearchFilters } from '@/helpers/search-params';
import { FiltersSurface } from './filters-surface';

/** O que a pastilha do Filtros conta. O termo não conta: ele tem o campo. */
export function countAppliedFilters(filters: SearchFilters, surface: FiltersSurface): number {
  const sort = filters.sort !== null && filters.sort !== surface.defaultSort ? 1 : 0;
  const category = surface.editableCategory && filters.categoryId !== null ? 1 : 0;
  const offers = surface.offers && filters.onlyOffers ? 1 : 0;

  return sort + category + offers + filters.includeIngredients.length + filters.excludeIngredients.length;
}
