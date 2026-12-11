'use client';

import React from 'react';
import { useBranding } from '@/hooks/use-branding';
import AppTestingBadgeView from './AppTestingBadgeView';

const AppTestingBadge: React.FC = () => {
  const branding = useBranding();

  if (!branding?.testing) {
    return null;
  }

  return <AppTestingBadgeView />;
};

export default AppTestingBadge;
