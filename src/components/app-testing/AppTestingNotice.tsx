'use client';

import React, { useState } from 'react';
import { useBranding } from '@/hooks/use-branding';
import { useBoardSession } from '@/providers/board-session';
import { appTestingAcknowledgementKey, useAppTestingAcknowledged } from './app-testing-acknowledgement';
import AppTestingBanner from './AppTestingBanner';
import AppTestingSheet from './AppTestingSheet';

const AppTestingNotice: React.FC = () => {
  const branding = useBranding();
  const { status, sessionId } = useBoardSession();
  const [acknowledged, acknowledge] = useAppTestingAcknowledged(appTestingAcknowledgementKey(sessionId));
  const [reopened, setReopened] = useState(false);

  if (!branding?.testing) {
    return null;
  }

  // `loading` sem `sessionId` é o instante antes de a entrada da aba ser lida: a chave ainda seria a do aparelho.
  const isSessionResolved = status !== 'loading' || sessionId !== null;
  const open = reopened || (!acknowledged && isSessionResolved);

  function handleLearnMore(): void {
    setReopened(true);
  }

  function handleClose(): void {
    setReopened(false);
    acknowledge();
  }

  return (
    <>
      <AppTestingBanner onLearnMore={handleLearnMore} />
      <AppTestingSheet open={open} onClose={handleClose} />
    </>
  );
};

export default AppTestingNotice;
