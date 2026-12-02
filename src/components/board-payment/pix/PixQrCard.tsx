'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Icon } from '@/components/ui';
import { fontFamilies, pxToRem, staticSurfaces, typographyTokens } from '@/theme';
import type { BoardChargePix } from '@/types/board-payment';
import { pixCopy } from './pix-copy';
import { pixMetrics } from './pix-metrics';

export type PixQrSize = keyof Pick<typeof pixMetrics.qr, 'phone' | 'panel' | 'fullscreen'>;

export interface PixQrCardProps {
  pix: BoardChargePix;
  size: PixQrSize;
  /** "QR code do Pix no valor de R$ …". */
  label: string;
}

const PNG_PREFIX = 'data:image/png;base64,';
const DATA_URI_PREFIX = 'data:';

// A moldura é branca nos dois esquemas: o app do banco não lê QR claro sobre fundo escuro.
const Frame = styled('div', {
  shouldForwardProp: prop => prop !== 'qrSize',
})<{ qrSize: PixQrSize }>(({ theme, qrSize }) => ({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  inlineSize: pixMetrics.qr[qrSize].size,
  blockSize: pixMetrics.qr[qrSize].size,
  padding: pixMetrics.qr[qrSize].padding,
  borderRadius: pixMetrics.qr[qrSize].radius,
  border: `${pixMetrics.qr.borderWidth}px solid ${theme.vars.palette.surface.line}`,
  backgroundColor: staticSurfaces.onInverse,
  maxInlineSize: '100%',
}));

const Image = styled('img')({
  inlineSize: '100%',
  blockSize: '100%',
  objectFit: 'contain',
  imageRendering: 'pixelated',
});

const Missing = styled('p')({
  ...typographyTokens.caption,
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: pixMetrics.qr.missingGap,
  textAlign: 'center',
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.qr.missingFontSize),
  color: staticSurfaces.inverse,
});

/** O `qr_code_base64` chega como data URI completa ou como base64 nu, e os dois viram a mesma imagem. */
function toImageSource(base64: string): string {
  return base64.startsWith(DATA_URI_PREFIX) ? base64 : `${PNG_PREFIX}${base64}`;
}

const PixQrCard: React.FC<PixQrCardProps> = ({ pix, size, label }) => {
  return (
    <Frame qrSize={size}>
      {pix.qr_code_base64 === null ? (
        <Missing>
          <Icon name="qr_code_2" size={pixMetrics.qr[size].size / pixMetrics.qr.missingIconRatio} />
          {pixCopy.qrMissing}
        </Missing>
      ) : (
        <Image src={toImageSource(pix.qr_code_base64)} alt={label} />
      )}
    </Frame>
  );
};

export default PixQrCard;
