import { SEARCH_INGREDIENTS_MAX, SearchFilters } from '@/helpers/search-params';

export type IngredientDirection = 'include' | 'exclude';
export type IngredientState = 'neutral' | IngredientDirection;

const listFields = {
  include: 'includeIngredients',
  exclude: 'excludeIngredients',
} as const;

/** O ciclo da chip: uma ativação inclui, a seguinte exclui, a terceira volta ao neutro. */
export function nextIngredientState(state: IngredientState): IngredientState {
  if (state === 'neutral') {
    return 'include';
  }

  return state === 'include' ? 'exclude' : 'neutral';
}

/**
 * O estado é derivado das duas listas, nunca guardado ao lado delas: um mapa paralelo tornaria expressável o par que a
 * api recusa com 422 (o mesmo id nas duas). Lendo `include` primeiro, um endereço com o id nos dois lados ainda tem
 * estado definido.
 */
export function resolveIngredientState(filters: SearchFilters, id: string): IngredientState {
  if (filters.includeIngredients.includes(id)) {
    return 'include';
  }

  return filters.excludeIngredients.includes(id) ? 'exclude' : 'neutral';
}

function withoutIngredient(filters: SearchFilters, id: string): SearchFilters {
  return {
    ...filters,
    includeIngredients: filters.includeIngredients.filter(candidate => candidate !== id),
    excludeIngredients: filters.excludeIngredients.filter(candidate => candidate !== id),
  };
}

/**
 * O teto é o da rota. Estourá-lo não daria erro visível: o parser corta o excedente na leitura do endereço e o cliente
 * veria sumir um filtro que escolheu. A chip cuja próxima parada está lotada sai desabilitada.
 */
export function isIngredientCycleBlocked(filters: SearchFilters, id: string): boolean {
  const next = nextIngredientState(resolveIngredientState(filters, id));

  if (next === 'neutral') {
    return false;
  }

  return filters[listFields[next]].length >= SEARCH_INGREDIENTS_MAX;
}

export function cycleIngredient(filters: SearchFilters, id: string): SearchFilters {
  if (isIngredientCycleBlocked(filters, id)) {
    return filters;
  }

  const next = nextIngredientState(resolveIngredientState(filters, id));
  const cleared = withoutIngredient(filters, id);

  if (next === 'neutral') {
    return cleared;
  }

  return { ...cleared, [listFields[next]]: [...cleared[listFields[next]], id] };
}
