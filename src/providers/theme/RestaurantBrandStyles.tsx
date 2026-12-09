'use client';

import React, { useMemo } from 'react';
import { GlobalStyles } from '@mui/material';
import { defaultBranding, resolveTenantPrimaryColor } from 'src/branding/branding';
import { useBranding } from 'src/hooks/use-branding';
import { createBrandGlobalStyles, resolveScaleSurfaces } from 'src/theme';

const RestaurantBrandStyles: React.FC = () => {
  const branding = useBranding();

  const styles = useMemo(() => {
    const resolved = branding ?? defaultBranding;
    const tenantPrimaryColor = resolveTenantPrimaryColor(resolved);
    const surface = resolveScaleSurfaces(tenantPrimaryColor, 'light');

    return createBrandGlobalStyles(resolved.palette, tenantPrimaryColor, {
      background: surface.page,
      ink: surface.ink,
      signature: surface.muted,
      card: surface.card,
    });
  }, [branding]);

  return <GlobalStyles styles={styles} />;
};

export default RestaurantBrandStyles;
