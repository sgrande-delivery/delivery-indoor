'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Icon } from '@/components/ui';
import { fontFamilies, fontWeights, pxToRem, radii } from '@/theme';
import { formatCountdown } from './format-countdown';
import { pixCopy } from './pix-copy';
import { pixMetrics } from './pix-metrics';
import { useCountdown } from './use-countdown';

export type PixExpiryPillTone = 'warn' | 'outline';

export interface PixExpiryPillProps {
  expiresAt: string | null;
  tone?: PixExpiryPillTone;
  /** "Expira em 09:42" ou só "09:42", como o artboard do tablet em pé. */
  hasLabel?: boolean;
}

const Root = styled('span', {
  shouldForwardProp: prop => prop !== 'tone',
})<{ tone: PixExpiryPillTone }>(({ theme, tone }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: pixMetrics.pill.gap,
  paddingBlock: pixMetrics.pill.paddingBlock,
  paddingInline: pixMetrics.pill.paddingInline,
  borderRadius: radii.pill,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.pill.fontSize),
  fontWeight: fontWeights.extraBold,
  fontVariantNumeric: 'tabular-nums',
  ...(tone === 'warn'
    ? {
        backgroundColor: theme.vars.palette.toneOnCard.badge.open.background,
        color: theme.vars.palette.toneOnCard.badge.open.text,
      }
    : {
        blockSize: pixMetrics.fullscreen.timerHeight,
        boxSizing: 'border-box',
        paddingInline: pixMetrics.fullscreen.timerPaddingInline,
        fontSize: pxToRem(pixMetrics.fullscreen.timerFontSize),
        backgroundColor: theme.vars.palette.surface.card,
        border: `${pixMetrics.qr.borderWidth}px solid ${theme.vars.palette.surface.line}`,
        color: theme.vars.palette.surface.ink,
      }),
}));

/**
 * A contagem do Pix. É cosmética (RN-06): em zero ela não declara expirado, só diz que está confirmando com o banco,
 * enquanto a cobrança é relida. Sem data legível a pílula some.
 */
const PixExpiryPill: React.FC<PixExpiryPillProps> = ({ expiresAt, tone = 'warn', hasLabel = true }) => {
  const { remainingMs } = useCountdown(expiresAt);

  if (remainingMs === null) {
    return null;
  }

  const isZero = remainingMs === 0;
  const clock = formatCountdown(remainingMs);
  const text = isZero ? pixCopy.confirmingWithBank : hasLabel ? pixCopy.expiresIn(clock) : clock;
  const iconSize = tone === 'warn' ? pixMetrics.pill.iconSize : pixMetrics.fullscreen.timerIconSize;

  return (
    <Root role="timer" tone={tone}>
      <Icon name="timer" size={iconSize} />
      {text}
    </Root>
  );
};

export default PixExpiryPill;
