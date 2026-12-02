'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { elevations, fontFamilies, fontWeights, pxToRem, radii } from '@/theme';
import { pixCopy } from './pix-copy';
import { pixMetrics } from './pix-metrics';
import PixSpinner from './PixSpinner';

export type PixWaitingVariant = 'card' | 'pill' | 'field';

export interface PixWaitingNoteProps {
  variant: PixWaitingVariant;
}

const Root = styled('div', {
  shouldForwardProp: prop => prop !== 'variant',
})<{ variant: PixWaitingVariant }>(({ theme, variant }) => {
  if (variant === 'card') {
    return {
      display: 'flex',
      alignItems: 'center',
      flexShrink: 0,
      gap: pixMetrics.phone.waitingGap,
      paddingBlock: pixMetrics.phone.waitingPaddingBlock,
      paddingInline: pixMetrics.phone.waitingPaddingInline,
      borderRadius: pixMetrics.phone.waitingRadius,
      backgroundColor: theme.vars.palette.surface.card,
      boxShadow: elevations.sm,
    };
  }

  if (variant === 'pill') {
    return {
      display: 'inline-flex',
      alignItems: 'center',
      gap: pixMetrics.fullscreen.waitingGap,
      paddingBlock: pixMetrics.fullscreen.waitingPaddingBlock,
      paddingInline: pixMetrics.fullscreen.waitingPaddingInline,
      borderRadius: radii.pill,
      backgroundColor: theme.vars.palette.surface.card,
      border: `${pixMetrics.qr.borderWidth}px solid ${theme.vars.palette.surface.line}`,
    };
  }

  return {
    display: 'flex',
    alignItems: 'center',
    gap: pixMetrics.panel.waitingGap,
    padding: pixMetrics.panel.waitingPadding,
    borderRadius: pixMetrics.panel.waitingRadius,
    backgroundColor: theme.vars.palette.surface.field,
  };
});

const Texts = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  lineHeight: 1.4,
  textAlign: 'start',
});

const Title = styled('span', {
  shouldForwardProp: prop => prop !== 'variant',
})<{ variant: PixWaitingVariant }>(({ theme, variant }) => ({
  fontFamily: fontFamilies.text,
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.ink,
  fontSize: pxToRem(
    variant === 'card'
      ? pixMetrics.phone.waitingTitleFontSize
      : variant === 'pill'
        ? pixMetrics.fullscreen.waitingFontSize
        : pixMetrics.panel.waitingFontSize
  ),
}));

const Note = styled('span')(({ theme }) => ({
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(pixMetrics.phone.waitingNoteFontSize),
  color: theme.vars.palette.surface.muted,
}));

/**
 * "Aguardando pagamento…". É região viva (`role="status"`) porque é o que muda de significado quando a espera acaba, e o
 * cartão do celular leva a promessa de que a conta atualiza sozinha.
 */
const PixWaitingNote: React.FC<PixWaitingNoteProps> = ({ variant }) => {
  const spinnerSize =
    variant === 'card'
      ? pixMetrics.phone.waitingSpinnerSize
      : variant === 'pill'
        ? pixMetrics.fullscreen.waitingSpinnerSize
        : pixMetrics.panel.waitingSpinnerSize;

  return (
    <Root variant={variant}>
      <PixSpinner size={spinnerSize} />
      <Texts>
        <Title variant={variant} role="status">
          {pixCopy.waiting}
        </Title>
        {variant === 'card' && <Note>{pixCopy.waitingPhone}</Note>}
      </Texts>
    </Root>
  );
};

export default PixWaitingNote;
