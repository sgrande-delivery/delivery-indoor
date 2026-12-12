import { SortOption } from '@/components/filters/sort-options';

// Sem "Novidades": a folha não a oferece, e o endereço com `sort=newest` vale como o padrão (ver `normalizeSort`).
export const searchSortOptions: readonly SortOption[] = [
  { sort: 'best_selling', label: 'Mais vendidos' },
  { sort: 'rating', label: 'Melhor avaliados' },
  { sort: 'discount_desc', label: 'Maior desconto' },
  { sort: 'price_asc', label: 'Menor preço' },
  { sort: 'price_desc', label: 'Maior preço' },
];
