import { cache } from 'react';
import { isAxiosError } from 'axios';
import { Branding, createBranding } from 'src/branding/branding';
import { fetchApp } from 'src/services/app';
import { fetchRestaurant } from 'src/services/restaurant';
import { Restaurant } from 'src/types/restaurant';

export interface Boot {
  restaurant: Restaurant | null;
  branding: Branding;
}

function describeError(error: unknown): string {
  if (isAxiosError(error)) {
    return `status ${error.response?.status ?? 'sem resposta'}, ${error.message}`;
  }

  // String(error) lança com objeto sem toString, e o loadBoot nunca pode rejeitar
  if (error instanceof Error) {
    return error.message;
  }

  return typeof error === 'string' ? error : 'erro sem mensagem';
}

async function fetchRestaurantOrNull(): Promise<Restaurant | null> {
  try {
    return await fetchRestaurant();
  } catch (error) {
    console.error(`branding: falha ao carregar o restaurante (${describeError(error)}), o ícone cai no fallback`);

    return null;
  }
}

export const loadBoot = cache(async function loadBoot(): Promise<Boot> {
  const [restaurant, app] = await Promise.all([fetchRestaurantOrNull(), fetchApp()]);

  return { restaurant, branding: createBranding(app, restaurant) };
});
