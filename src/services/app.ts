import { isAxiosError } from 'axios';
import type { AxiosInstance } from 'axios';
import type { App } from 'src/types/app';

// sem resposta, a leitura do app vira falha e a marca cai no restaurante, em vez de travar o build, o SSR e o InitialLoading (RN-02)
const APP_FETCH_TIMEOUT_MS = 5000;

export async function fetchApp(instance: AxiosInstance): Promise<App | null> {
  const appId = process.env.NEXT_PUBLIC_APP_ID;

  if (!appId) {
    console.warn('branding: NEXT_PUBLIC_APP_ID não definida, a marca cai no fallback do restaurante');
    return null;
  }

  try {
    const response = await instance.get<App>(`/apps/${appId}`, { timeout: APP_FETCH_TIMEOUT_MS });
    return response.data;
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    // String(error) lança com objeto sem toString, e o fetchApp nunca pode rejeitar (RN-02)
    const message = error instanceof Error ? error.message : typeof error === 'string' ? error : 'erro sem mensagem';

    console.error(
      `branding: falha ao carregar o app ${appId} (status ${
        status ?? 'sem resposta'
      }, ${message}), a marca cai no fallback do restaurante`
    );
    return null;
  }
}
