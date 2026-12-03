import { skipToken, useQuery, useQueryClient, UseQueryResult } from '@tanstack/react-query';
import { boardMovementQueryKey, isBoardMovementId } from '@/services/board-movement';
import {
  boardPaymentOptionsQueryKey,
  fetchBoardPaymentOptions,
  InvalidBoardPaymentOptionsError,
  isBoardPaymentOptionsMovementGone,
  isBoardPaymentOptionsNotFound,
} from '@/services/board-payment-options';
import type { BoardPaymentOptions } from '@/types/board-payment';

/** Acompanha o `retry` padrão do `QueryClient` em `src/App.tsx`. */
const MAX_RETRIES = 2;

/** A resposta é o saldo de uma conta concorrente: `staleTime: 0` e releitura ao voltar o foco sobrescrevem o padrão da raiz. */
export function useBoardPaymentOptions(id: string | null): UseQueryResult<BoardPaymentOptions> {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: boardPaymentOptionsQueryKey(id ?? ''),
    queryFn: isBoardMovementId(id)
      ? async () => {
          try {
            return await fetchBoardPaymentOptions(id);
          } catch (error) {
            if (isBoardPaymentOptionsMovementGone(error)) {
              void queryClient.invalidateQueries({ queryKey: boardMovementQueryKey(id) });
            }

            throw error;
          }
        }
      : skipToken,
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) =>
      !isBoardPaymentOptionsNotFound(error) &&
      !(error instanceof InvalidBoardPaymentOptionsError) &&
      failureCount < MAX_RETRIES,
  });
}
