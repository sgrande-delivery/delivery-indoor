'use client';

import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { fetchApp } from 'src/services/app';
import { App } from 'src/types/app';

export const appQueryKey = ['app'] as const;

export function useApp(): UseQueryResult<App | null> {
  return useQuery({
    queryKey: appQueryKey,
    // fetchApp não rejeita: uma releitura que falha devolve null e apagaria o app já em cache
    queryFn: async ({ client }) => (await fetchApp()) ?? client.getQueryData<App | null>(appQueryKey) ?? null,
    staleTime: Infinity,
  });
}
