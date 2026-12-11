'use client';

import { useCallback, useState } from 'react';
import { SearchFilters } from '@/helpers/search-params';
import { ProductSort } from '@/types/product-page';
import { FiltersSurface } from './filters-surface';
import { cycleIngredient } from './ingredient-tri-state';

export interface UsePendingFilters {
  pending: SearchFilters;
  /** Há o que o "limpar tudo" limpe: sem isso ele seria um controle que não faz nada. */
  canClear: boolean;
  setCategory: (categoryId: number | null) => void;
  toggleOffers: () => void;
  setSort: (sort: ProductSort) => void;
  cycleIngredient: (ingredientId: string) => void;
  clear: () => void;
  cancel: () => void;
  apply: () => void;
  /** Descarta o rascunho. Quem fecha a folha o chama quando a saída acaba, para ela não piscar o recorte antigo. */
  reset: () => void;
}

/** Zera o que a folha edita e mantém o termo. A categoria só sai onde a tela a edita: na categoria ela é a rota. */
function clearedFilters(filters: SearchFilters, surface: FiltersSurface): SearchFilters {
  return {
    ...filters,
    categoryId: surface.editableCategory ? null : filters.categoryId,
    onlyOffers: surface.offers ? false : filters.onlyOffers,
    includeIngredients: [],
    excludeIngredients: [],
    sort: surface.defaultSort,
  };
}

function hasClearableFilter(filters: SearchFilters, surface: FiltersSurface): boolean {
  return (
    (surface.editableCategory && filters.categoryId !== null) ||
    (surface.offers && filters.onlyOffers) ||
    filters.includeIngredients.length > 0 ||
    filters.excludeIngredients.length > 0 ||
    (filters.sort !== null && filters.sort !== surface.defaultSort)
  );
}

/**
 * A cópia pendente: a folha edita um objeto local e não escreve no endereço enquanto está aberta. `null` até a primeira
 * edição, e o que a tela lê nesse caso é o filtro aplicado — sem efeito que copie prop para estado, que é a origem do
 * rascunho que sobrevive ao cancelar. Os quatro caminhos de saída passam por `cancel`, e descartar é voltar ao `null`
 * (`reset`) quando a saída da folha termina.
 */
export function usePendingFilters(
  applied: SearchFilters,
  surface: FiltersSurface,
  onClose: () => void,
  onApply: (filters: SearchFilters) => void
): UsePendingFilters {
  const [draft, setDraft] = useState<SearchFilters | null>(null);
  const pending = draft ?? applied;

  const update = useCallback(
    (change: (current: SearchFilters) => SearchFilters) => {
      setDraft(current => change(current ?? applied));
    },
    [applied]
  );

  const setCategory = useCallback(
    (categoryId: number | null) => update(current => ({ ...current, categoryId })),
    [update]
  );

  const toggleOffers = useCallback(
    () => update(current => ({ ...current, onlyOffers: !current.onlyOffers })),
    [update]
  );

  const setSort = useCallback((sort: ProductSort) => update(current => ({ ...current, sort })), [update]);

  const cycle = useCallback((id: string) => update(current => cycleIngredient(current, id)), [update]);

  const clear = useCallback(() => update(current => clearedFilters(current, surface)), [update, surface]);

  const reset = useCallback(() => setDraft(null), []);

  const cancel = useCallback(() => {
    onClose();
  }, [onClose]);

  /** Confirmar sem ter mudado nada não navega: empilharia no histórico uma entrada idêntica à atual. */
  const apply = useCallback(() => {
    const hasChanged = surface.buildHref(pending) !== surface.buildHref(applied);

    onClose();

    if (hasChanged) {
      onApply(pending);
    }
  }, [pending, applied, surface, onClose, onApply]);

  return {
    pending,
    canClear: hasClearableFilter(pending, surface),
    setCategory,
    toggleOffers,
    setSort,
    cycleIngredient: cycle,
    clear,
    cancel,
    apply,
    reset,
  };
}
