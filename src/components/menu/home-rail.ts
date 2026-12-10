import { UseQueryResult } from '@tanstack/react-query';

export interface HomeRail<T> {
  items: T[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export type HomeRailStatus = Omit<HomeRail<never>, 'items'>;

/** Erro só conta sem dado e sem refetch em curso; query desabilitada (`pending` sem `fetching`) é carregando. */
export function railStatus(query: UseQueryResult<unknown>): HomeRailStatus {
  const { data, isError, isFetching, refetch } = query;

  return {
    isLoading: data === undefined && (query.isPending || isFetching),
    isError: data === undefined && isError && !isFetching,
    onRetry: () => {
      void refetch();
    },
  };
}

export function toRail<T>(query: UseQueryResult<T[]>): HomeRail<T> {
  return { items: query.data ?? [], ...railStatus(query) };
}
