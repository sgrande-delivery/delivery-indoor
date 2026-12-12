'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchIngredients, ingredientsQueryKey } from '@/services/ingredients';

// O cache do servidor é de 5 min: reler antes disso devolve o mesmo corpo.
const INGREDIENTS_STALE_TIME = 5 * 60 * 1000;

export function useIngredients(term: string) {
  return useQuery({
    queryKey: ingredientsQueryKey(term),
    queryFn: () => fetchIngredients(term),
    staleTime: INGREDIENTS_STALE_TIME,
    placeholderData: keepPreviousData,
  });
}
