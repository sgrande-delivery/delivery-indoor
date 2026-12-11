import { FiltersSurface } from '@/components/filters/filters-surface';
import { buildCategoryHref } from '@/helpers/category-params';
import { CATEGORY_DEFAULT_SORT, categorySortOptions } from './category-sort';

/** A categoria é a rota e fica fora da folha (nem seção, nem "limpar tudo"), e promoções não entram. */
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
