'use client';

import { useQuery } from '@tanstack/react-query';
import { buildSearchHref, hasActiveSearch, SearchFilters } from '@/helpers/search-params';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { fetchSearchPendingSummary, searchPendingKeyFilters, searchPendingQueryKey } from '@/services/search';
import { SearchFacetCategory } from '@/types/product-page';
import { SearchPendingSummary } from '@/types/search';

/** Uma sequência de toques nas chips vira uma requisição: só a última seleção chega na consulta. */
export const PENDING_COUNT_DEBOUNCE_MS = 300;

const PENDING_COUNT_STALE_TIME = 60 * 1000;

export interface UsePendingCountParams {
  pending: SearchFilters;
  applied: SearchFilters;
  /** O que a lista na tela já sabe do recorte aplicado. `null` quando ela não chegou: aí não há o que reaproveitar. */
  appliedSummary: SearchPendingSummary | null;
  /** Sem edição de categoria na tela, ela entra no escopo da contagem, como o termo: não muda entre duas consultas. */
  editableCategory: boolean;
  enabled: boolean;
}

export interface UsePendingCount {
  /** `null` sem número confiável: o CTA prefere não dizer número a dizer o errado. */
  total: number | null;
  categoryFacets: SearchFacetCategory[];
  isCounting: boolean;
}

/**
 * A contagem que o CTA anuncia antes de aplicar, e a faceta de categoria da mesma seleção. O número é sempre do
 * servidor: enquanto a consulta nova não responde, o anterior fica na tela, em carregamento. Com a seleção igual à
 * aplicada nem há consulta, e vale o que a lista já trouxe.
 */
export function usePendingCount({
  pending,
  applied,
  appliedSummary,
  editableCategory,
  enabled,
}: UsePendingCountParams): UsePendingCount {
  const debounced = useDebouncedValue(pending, PENDING_COUNT_DEBOUNCE_MS);
  const isSettling = buildSearchHref(debounced) !== buildSearchHref(pending);
  const isApplied = buildSearchHref(debounced) === buildSearchHref(applied);
  const reusesApplied = isApplied && appliedSummary !== null;
  const isActive = hasActiveSearch(debounced);

  const query = useQuery({
    queryKey: searchPendingQueryKey(debounced),
    queryFn: () => fetchSearchPendingSummary(debounced),
    enabled: enabled && !reusesApplied && isActive,
    // O número anterior só segura o CTA dentro do mesmo escopo (o que a folha não edita: o termo e, na categoria, a
    // categoria). Fora dele o `keepPreviousData` herdaria a última consulta de outro termo; vale o resumo da lista.
    placeholderData: (previousData, previousQuery) => {
      const previous = searchPendingKeyFilters(previousQuery?.queryKey);
      const isSameScope =
        previous !== null &&
        previous.term === debounced.term &&
        (editableCategory || previous.categoryId === debounced.categoryId);

      return isSameScope ? previousData : (appliedSummary ?? undefined);
    },
    staleTime: PENDING_COUNT_STALE_TIME,
  });

  if (reusesApplied) {
    return { ...appliedSummary, isCounting: isSettling };
  }

  return {
    total: !isActive || query.isError ? null : (query.data?.total ?? null),
    // A faceta sobrevive à falha: sem ela a seção de categoria sumiria, e o cliente perderia de vista o que escolheu.
    categoryFacets: query.data?.categoryFacets ?? appliedSummary?.categoryFacets ?? [],
    isCounting: query.isFetching || isSettling,
  };
}
