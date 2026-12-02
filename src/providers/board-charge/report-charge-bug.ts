import { readErrorCode } from '@/services/api-error-interceptor';
import { resolveErrorCode } from '@/services/http-error-code';
import { isAxiosError } from 'axios';
import { readFailureFields } from './charge-failure';

const SOURCE = 'charge-create';

/**
 * A recusa de validação da criação é bug do app (a tela já impede valor inválido e dado de cartão cru), e vai para o
 * `/api/log` com o código e os nomes dos campos. O corpo da criação não entra: ele leva o nome de quem paga e, no
 * cartão, o token.
 */
export function reportChargeBug(error: unknown): void {
  const status = isAxiosError(error) ? (error.response?.status ?? null) : null;
  const internalCode = isAxiosError(error) ? readErrorCode(error.response?.data) : undefined;
  const fields = readFailureFields(error);

  try {
    void fetch('/api/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: SOURCE,
        code: resolveErrorCode(error),
        message: `${status ?? 'sem status'} ${internalCode ?? 'sem código'} campos: ${fields.join(',') || 'nenhum'}`,
        url: window.location.origin + window.location.pathname,
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
      }),
      keepalive: true,
    });
  } catch {
    // nunca deixar o log quebrar o fluxo
  }
}
