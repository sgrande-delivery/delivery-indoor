'use client';

import React from 'react';
import Image from 'next/image';
import { styled } from '@mui/material/styles';
import { appOfflineMetrics, overlayMediaQuery } from '@/theme';

const LOGO_SIZES = `${appOfflineMetrics.desktop.logoSize}px`;
const DESKTOP_MEDIA_QUERY = `@media ${overlayMediaQuery}`;

interface AppOfflineLogoProps {
  logoUrl: string | null;
}

// `content-box` de propósito, a convenção do `HomeHeader`: `width: 84` + `border: 2` da fonte são 84
// de imagem dentro de um anel de 2, não 80. O cinza é do desenho — `grayscale(1)` e `opacity: .7`
// dizem "parado" sem uma cor de status.
const Frame = styled('span')(({ theme }) => ({
  position: 'relative',
  display: 'block',
  flexShrink: 0,
  boxSizing: 'content-box',
  inlineSize: appOfflineMetrics.logo.size,
  blockSize: appOfflineMetrics.logo.size,
  borderRadius: '50%',
  borderWidth: appOfflineMetrics.logo.borderWidth,
  borderStyle: 'solid',
  borderColor: theme.vars.palette.surface.line,
  overflow: 'hidden',
  backgroundColor: theme.vars.palette.surface.card,
  filter: 'grayscale(1)',
  opacity: appOfflineMetrics.logo.opacity,
  [DESKTOP_MEDIA_QUERY]: {
    inlineSize: appOfflineMetrics.desktop.logoSize,
    blockSize: appOfflineMetrics.desktop.logoSize,
  },
}));

const Logo = styled(Image)({
  objectFit: 'cover',
});

// Sem logo não há círculo vazio nem placeholder (RF-02). A imagem vai com `alt=""`: o `<h1>` ao
// lado já diz o nome.
const AppOfflineLogo: React.FC<AppOfflineLogoProps> = ({ logoUrl }) => {
  if (!logoUrl) {
    return null;
  }

  return (
    <Frame>
      <Logo src={logoUrl} alt="" fill sizes={LOGO_SIZES} priority />
    </Frame>
  );
};

export default AppOfflineLogo;
