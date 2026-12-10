'use client';

import React, { PropsWithChildren, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppShell from '@/components/shell/AppShell';
import RestaurantStateListener from '@/components/restaurant/RestaurantStateListener';
import { ToastProvider } from '@/components/ui';
import AppOfflineGate from '@/components/app-offline/AppOfflineGate';
import ConnectivityProvider from '@/providers/connectivity/ConnectivityProvider';
import ThemeProvider from './providers/theme/ThemeProvider';
import RestaurantBrandStyles from './providers/theme/RestaurantBrandStyles';
import { BoardSessionGate, BoardSessionProvider } from '@/providers/board-session';
import BoardRealtime from '@/components/board/realtime/BoardRealtime';
import { BoardChargeProvider } from '@/providers/board-charge';
import { BoardPaymentProvider } from '@/providers/board-payment';
import PaymentStepHost from '@/components/board-payment/steps/PaymentStepHost';
import { PersonProvider } from '@/providers/person';

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { refetchOnWindowFocus: false, refetchOnReconnect: false, retry: 2 },
    },
  });
}

const App: React.FC<PropsWithChildren> = ({ children }) => {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <RestaurantStateListener />
      <ThemeProvider>
        <RestaurantBrandStyles />
        <ToastProvider>
          <ConnectivityProvider>
            <AppOfflineGate>
              <BoardSessionProvider>
                <BoardRealtime />
                <PersonProvider>
                  <BoardPaymentProvider>
                    <BoardChargeProvider>
                      <AppShell>
                        <BoardSessionGate>{children}</BoardSessionGate>
                      </AppShell>
                      <PaymentStepHost />
                    </BoardChargeProvider>
                  </BoardPaymentProvider>
                </PersonProvider>
              </BoardSessionProvider>
            </AppOfflineGate>
          </ConnectivityProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
