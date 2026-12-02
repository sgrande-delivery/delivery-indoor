'use client';

import { useQuery } from '@tanstack/react-query';
import type { PaymentChannelCapability } from '@/types/board-payment';
import type { MercadoPagoConstructor, MercadoPagoInstance } from '@/types/mercadopago';

const SDK_URL = 'https://sdk.mercadopago.com/js/v2';
const SDK_LOCALE = 'pt-BR';

let sdkPromise: Promise<MercadoPagoConstructor> | null = null;
const instances = new Map<string, MercadoPagoInstance>();

function loadSdk(): Promise<MercadoPagoConstructor> {
  if (window.MercadoPago) {
    return Promise.resolve(window.MercadoPago);
  }

  if (sdkPromise) {
    return sdkPromise;
  }

  sdkPromise = new Promise<MercadoPagoConstructor>((resolve, reject) => {
    const script = document.createElement('script');

    script.src = SDK_URL;
    script.async = true;
    script.onload = () => {
      if (window.MercadoPago) {
        resolve(window.MercadoPago);

        return;
      }

      reject(new Error('mercadopago_sdk_missing'));
    };
    script.onerror = () => reject(new Error('mercadopago_sdk_unreachable'));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    sdkPromise = null;
    throw error;
  });

  return sdkPromise;
}

export async function getMercadoPago(
  publicKey: string,
  environment: PaymentChannelCapability['environment']
): Promise<MercadoPagoInstance> {
  const key = `${environment}:${publicKey}`;
  const cached = instances.get(key);

  if (cached) {
    return cached;
  }

  const MercadoPago = await loadSdk();
  const instance = new MercadoPago(publicKey, { locale: SDK_LOCALE });

  instances.set(key, instance);

  return instance;
}

export interface UseMercadoPagoSdk {
  mercadoPago: MercadoPagoInstance | null;
  isError: boolean;
}

/** O script é carregado sob demanda, quando o passo do cartão monta: nenhuma outra tela do app o puxa. */
export function useMercadoPagoSdk(capability: PaymentChannelCapability): UseMercadoPagoSdk {
  const { public_key: publicKey, environment } = capability;

  const query = useQuery({
    queryKey: ['mercadopago-sdk', environment, publicKey],
    queryFn: () => {
      if (publicKey === null) {
        throw new Error('mercadopago_public_key_missing');
      }

      return getMercadoPago(publicKey, environment);
    },
    enabled: publicKey !== null,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });

  return { mercadoPago: query.data ?? null, isError: query.isError && !query.isFetching };
}
