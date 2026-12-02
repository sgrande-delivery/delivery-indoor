import { isAxiosError } from 'axios';
import { skipToken, useQuery, UseQueryResult } from '@tanstack/react-query';
import { boardChargeQueryKey, fetchBoardCharge, isTerminalChargeStatus } from '@/services/board-charge';
import type { BoardCharge } from '@/types/board-payment';
import type { ChargeAttempt } from './charge-attempt';

const MAX_RETRIES = 2;
const NOT_FOUND_STATUS = 404;

/**
 * A cobrança da tentativa. `staleTime: 0`, a releitura ao voltar o foco e a da volta da rede são a rede de segurança de
 * quem volta do app do banco (RN-09). O 201 semeia o cache, e a query nasce sem remontar um observador: a primeira
 * leitura sai da troca de chave, o que dá ao Pix sem código uma chance de já vir no `GET`.
 */
export function useBoardChargeQuery(attempt: ChargeAttempt | null): UseQueryResult<BoardCharge> {
  return useQuery({
    queryKey: boardChargeQueryKey(attempt?.movementId ?? '', attempt?.chargeId ?? ''),
    queryFn: attempt === null ? skipToken : () => fetchBoardCharge(attempt.movementId, attempt.chargeId),
    staleTime: 0,
    refetchOnMount: false,
    refetchOnReconnect: attempt !== null && !isTerminalChargeStatus(attempt.status),
    refetchOnWindowFocus: attempt !== null && !isTerminalChargeStatus(attempt.status),
    retry: (failureCount, error) =>
      !(isAxiosError(error) && error.response?.status === NOT_FOUND_STATUS) && failureCount < MAX_RETRIES,
  });
}
