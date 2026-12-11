'use client';

import React, { PropsWithChildren } from 'react';
import { useBranding } from '@/hooks/use-branding';
import AppOffline from './AppOffline';

const AppOfflineGate: React.FC<PropsWithChildren> = ({ children }) => {
  const branding = useBranding();

  // Só o `false` explícito bloqueia. `null` é a marca ainda resolvendo: a árvore monta como hoje.
  if (branding?.online === false) {
    return <AppOffline title={branding.title} logoUrl={branding.logoThumbUrl} />;
  }

  return <>{children}</>;
};

export default AppOfflineGate;
