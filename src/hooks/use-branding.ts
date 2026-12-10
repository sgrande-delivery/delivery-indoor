'use client';

import { useMemo } from 'react';
import { Branding, createBranding } from 'src/branding/branding';
import { useApp } from 'src/hooks/use-app';
import { useRestaurant } from 'src/hooks/use-restaurant';

export function useBranding(): Branding | null {
  const restaurant = useRestaurant();
  const app = useApp();
  const isResolved = !restaurant.isPending && !app.isPending;
  const restaurantData = restaurant.data ?? null;
  const appData = app.data ?? null;

  return useMemo(
    () => (isResolved ? createBranding(appData, restaurantData) : null),
    [isResolved, appData, restaurantData]
  );
}
