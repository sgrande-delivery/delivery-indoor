'use client';

import React, { useRef } from 'react';
import { styled } from '@mui/material/styles';
import { usePaymentToastAnchor } from '@/providers/board-charge/payment-toast';
import { outcomeMetrics } from '../outcome/outcome-metrics';
import { pixMetrics } from '../pix/pix-metrics';

export type StepLayout = 'phone' | 'fullscreen' | 'panel';

export interface StepFrameProps {
  layout: StepLayout;
  /** Ações do pé: no celular é o rodapé fixo; nos tablets, o fim do corpo. */
  footer?: React.ReactNode;
  /** Centraliza o corpo no eixo vertical, para o que não é a espera (confirmação, recusa, expiração). */
  isCentered?: boolean;
  children: React.ReactNode;
}

interface LayoutProps {
  layout: StepLayout;
  isCentered: boolean;
}

const shouldForwardProp = (prop: string): boolean => prop !== 'layout' && prop !== 'isCentered';

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minBlockSize: 0,
  blockSize: '100%',
});

const Body = styled('div', { shouldForwardProp })<LayoutProps>(({ layout, isCentered }) => ({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minBlockSize: 0,
  overflowY: 'auto',
  scrollbarWidth: 'none',
  msOverflowStyle: 'none',
  '&::-webkit-scrollbar': {
    display: 'none',
  },
  ...(isCentered && { justifyContent: 'center' }),
  ...(layout === 'phone' && {
    gap: pixMetrics.phone.bodyGap,
    paddingBlockStart: pixMetrics.phone.bodyPaddingBlockStart,
    paddingBlockEnd: pixMetrics.phone.bodyPaddingBlockEnd,
    paddingInline: pixMetrics.phone.bodyPaddingInline,
  }),
  ...(layout === 'fullscreen' && {
    alignItems: 'center',
    justifyContent: 'center',
    gap: pixMetrics.fullscreen.bodyGap,
    paddingInline: pixMetrics.fullscreen.bodyPaddingInline,
    textAlign: 'center',
  }),
  ...(layout === 'panel' && {
    gap: pixMetrics.panel.gap,
    paddingBlockStart: pixMetrics.panel.paddingBlockStart,
    paddingInline: pixMetrics.panel.paddingInline,
    paddingBlockEnd: pixMetrics.panel.paddingBlockEnd,
  }),
  ...(layout !== 'phone' && isCentered && { paddingInline: outcomeMetrics.tablet.paddingInline }),
}));

const Footer = styled('div', { shouldForwardProp })<LayoutProps>(({ theme, layout }) => ({
  display: 'flex',
  flexDirection: 'column',
  flexShrink: 0,
  ...(layout === 'phone' && {
    gap: pixMetrics.phone.footerGap,
    paddingBlockStart: pixMetrics.phone.footerPaddingBlockStart,
    paddingBlockEnd: pixMetrics.phone.footerPaddingBlockEnd,
    paddingInline: pixMetrics.phone.bodyPaddingInline,
    backgroundColor: theme.vars.palette.surface.card,
    borderBlockStart: `1px solid ${theme.vars.palette.surface.line}`,
  }),
  ...(layout === 'fullscreen' && {
    alignItems: 'center',
    gap: pixMetrics.fullscreen.footerGap,
    paddingInline: pixMetrics.fullscreen.footerPaddingInline,
    paddingBlockEnd: pixMetrics.fullscreen.footerPaddingBlockEnd,
    '& > *': { maxInlineSize: '100%' },
  }),
  ...(layout === 'panel' && {
    gap: pixMetrics.panel.actionsGap,
    paddingInline: pixMetrics.panel.paddingInline,
    paddingBlockEnd: pixMetrics.panel.paddingBlockEnd,
  }),
}));

/**
 * A moldura comum dos estados da espera, uma por lugar: o corpo rola, e o pé (as ações) fica fixo no celular e no tablet
 * em pé. O que está dentro de cada estado é de quem o desenha.
 */
const StepFrame: React.FC<StepFrameProps> = ({ layout, footer, isCentered = false, children }) => {
  const footerRef = useRef<HTMLDivElement>(null);

  usePaymentToastAnchor(footerRef);

  return (
    <Root>
      <Body layout={layout} isCentered={isCentered}>
        {children}
      </Body>
      {footer !== undefined && (
        <Footer ref={footerRef} layout={layout} isCentered={isCentered}>
          {footer}
        </Footer>
      )}
    </Root>
  );
};

export default StepFrame;
