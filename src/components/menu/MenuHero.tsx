'use client';

import React from 'react';
import Image from 'next/image';
import { keyframes } from '@emotion/react';
import { styled } from '@mui/material/styles';
import { fontFamilies, menuHeroMetrics, pxToRem, staticSurfaces } from '@/theme';
import { tabletGutter } from './tablet-gutter';

const OPEN_LABEL = 'Cozinha aberta';
const CLOSED_LABEL = 'Cozinha fechada';

/**
 * O banner da home: a capa do app num cartão com gradiente e, no canto, o chip do estado da cozinha.
 *
 * O chip diz se a **cozinha** recebe pedido, e não se a loja está aberta: é a mesma leitura que trava o envio
 * (`is_kitchen_open`), então chip e CTA não divergem. `isKitchenOpen === null` é "não sei" (ainda sem restaurante, ou a
 * leitura falhou) e não desenha chip, em vez de afirmar um estado.
 *
 * A capa chega por prop porque cada formato passa a sua. A `Cover` fica sem `priority` (lazy): a home monta este
 * banner uma vez por formato e esconde um por CSS, e o navegador não baixa imagem em `display: none`.
 * O banner não é link nem botão.
 */
export interface MenuHeroProps {
  /** A capa já escolhida para o formato; `null` deixa o cartão na superfície inversa. */
  coverUrl: string | null;
  /** `null` é "não sei": sem chip. */
  isKitchenOpen: boolean | null;
  /** O `sizes` do `next/image` para o formato em que este banner monta. */
  sizes: string;
}

interface ClosedStateProps {
  isClosed: boolean;
}

interface StatusProps {
  isOpen: boolean;
}

const pulse = keyframes({
  '0%': { transform: 'scale(1)', opacity: menuHeroMetrics.dot.pulseOpacity },
  '100%': { transform: `scale(${menuHeroMetrics.dot.pulseScale})`, opacity: 0 },
});

const Wrapper = styled('div')(
  {
    paddingBlockStart: menuHeroMetrics.wrapperPaddingBlockStart,
    paddingInline: menuHeroMetrics.wrapperPaddingInline,
  },
  tabletGutter('paddingInline')
);

const Card = styled('div')({
  position: 'relative',
  height: menuHeroMetrics.height,
  borderRadius: menuHeroMetrics.radius,
  overflow: 'hidden',
  backgroundColor: staticSurfaces.inverse,
  boxShadow: menuHeroMetrics.shadow,
});

const Cover = styled(Image, {
  shouldForwardProp: prop => prop !== 'isClosed',
})<ClosedStateProps>(({ isClosed }) => ({
  objectFit: 'cover',
  filter: isClosed ? `grayscale(${menuHeroMetrics.closedCoverGrayscale})` : undefined,
}));

const Overlay = styled('span')({
  position: 'absolute',
  inset: 0,
  background: menuHeroMetrics.overlay,
  pointerEvents: 'none',
});

const Status = styled('span', {
  shouldForwardProp: prop => prop !== 'isOpen',
})<StatusProps>(({ theme, isOpen }) => ({
  position: 'absolute',
  insetBlockStart: menuHeroMetrics.statusInset,
  insetInlineStart: menuHeroMetrics.statusInset,
  display: 'inline-flex',
  alignItems: 'center',
  gap: menuHeroMetrics.statusGap,
  paddingBlock: menuHeroMetrics.statusPaddingBlock,
  paddingInlineStart: isOpen ? menuHeroMetrics.statusPaddingInlineStart : menuHeroMetrics.statusPaddingInline,
  paddingInlineEnd: menuHeroMetrics.statusPaddingInline,
  borderRadius: menuHeroMetrics.statusRadius,
  backgroundColor: isOpen ? theme.vars.palette.secondary.main : theme.vars.palette.error.main,
  color: isOpen ? theme.vars.palette.secondary.contrastText : theme.vars.palette.common.white,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(menuHeroMetrics.statusFontSize),
  fontWeight: menuHeroMetrics.statusFontWeight,
  pointerEvents: 'none',
}));

const StatusDot = styled('span')({
  position: 'relative',
  display: 'inline-block',
  inlineSize: menuHeroMetrics.dot.size,
  blockSize: menuHeroMetrics.dot.size,
});

const StatusDotCore = styled('span')(({ theme }) => ({
  position: 'absolute',
  inset: 0,
  borderRadius: '50%',
  backgroundColor: theme.vars.palette.success.main,
}));

/**
 * O irmão que pulsa fica **atrás** do ponto fixo, como no desenho. Sem animação quando o sistema pede movimento
 * reduzido, e aí ele fica exatamente sob o ponto, invisível.
 */
const StatusDotPulse = styled(StatusDotCore)({
  animation: `${pulse} ${menuHeroMetrics.dot.durationMs}ms ease-out infinite`,
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
});

const MenuHero: React.FC<MenuHeroProps> = ({ coverUrl, isKitchenOpen, sizes }) => {
  return (
    <Wrapper>
      <Card>
        {coverUrl && <Cover src={coverUrl} alt="" fill sizes={sizes} isClosed={isKitchenOpen === false} />}
        <Overlay />
        {isKitchenOpen !== null && (
          <Status isOpen={isKitchenOpen}>
            {isKitchenOpen && (
              <StatusDot aria-hidden>
                <StatusDotPulse />
                <StatusDotCore />
              </StatusDot>
            )}
            {isKitchenOpen ? OPEN_LABEL : CLOSED_LABEL}
          </Status>
        )}
      </Card>
    </Wrapper>
  );
};

export default MenuHero;
