import { isAxiosError } from 'axios';
import { api } from 'src/services/api';
import { App } from 'src/types/app';

// sem resposta, a leitura do app vira falha e a marca cai no restaurante, em vez de segurar a folha de marca no padrão (RN-02, RN-09)
const APP_FETCH_TIMEOUT_MS = 5000;

function describeError(error: unknown): string {
  if (isAxiosError(error)) {
    return `status ${error.response?.status ?? 'sem resposta'}, ${error.message}`;
  }

  // String(error) lança com objeto sem toString, e o fetchApp nunca pode rejeitar (RN-02)
  if (error instanceof Error) {
    return error.message;
  }

  return typeof error === 'string' ? error : 'erro sem mensagem';
}

export async function fetchApp(): Promise<App | null> {
  const appId = process.env.NEXT_PUBLIC_APP_ID;

  if (!appId) {
    console.warn('branding: NEXT_PUBLIC_APP_ID não definida, a marca cai no fallback do restaurante');
    return null;
  }

  try {
    const response = await api.get<App>(`/apps/${appId}`, { timeout: APP_FETCH_TIMEOUT_MS });

    return response.data;
  } catch (error) {
    console.error(
      `branding: falha ao carregar o app ${appId} (${describeError(error)}), a marca cai no fallback do restaurante`
    );
    return null;
  }
}
