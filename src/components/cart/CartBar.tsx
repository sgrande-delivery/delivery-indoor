'use client';

import React from 'react';
import ButtonBase, { ExtendButtonBase } from '@mui/material/ButtonBase';
import { keyframes } from '@emotion/react';
import { styled } from '@mui/material/styles';
import { Icon } from '@/components/ui';
import { cartBarMetrics, focusRing, fontFamilies, pxToRem } from '@/theme';
import { CartBarSummary, STILL_PULSE_KEY } from './describe-cart-bar';

export interface CartBarProps {
  summary: CartBarSummary;
  href: string;
  /** Muda a cada aumento de quantidade; remonta a linha de quantidade para repetir o pop. */
  pulseKey?: number;
  linkComponent?: React.ElementType;
}

interface RootTypeMap {
  props: object;
  defaultComponent: 'button';
}

interface ItemsProps {
  isPulsing: boolean;
}

const pop = keyframes({
  '0%': { transform: 'scale(.4)', opacity: 0 },
  '60%': { transform: 'scale(1.15)' },
  '100%': { transform: 'scale(1)', opacity: 1 },
});

const REDUCED_MOTION = '@media (prefers-reduced-motion: reduce)';

const Root = styled(ButtonBase)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-start',
  textAlign: 'start',
  inlineSize: '100%',
  blockSize: cartBarMetrics.blockSize,
  gap: cartBarMetrics.gap,
  paddingInlineStart: cartBarMetrics.paddingInlineStart,
  paddingInlineEnd: cartBarMetrics.paddingInlineEnd,
  borderRadius: cartBarMetrics.radius,
  backgroundColor: theme.vars.palette.primary.main,
  color: theme.vars.palette.primary.contrastText,
  boxShadow: `${cartBarMetrics.shadow} rgba(${theme.vars.palette.primary.mainChannel} / ${cartBarMetrics.shadowOpacity})`,
  fontFamily: fontFamilies.text,
  textDecoration: 'none',
  '&.Mui-focusVisible': {
    outline: `${cartBarMetrics.focusRingWidth}px solid ${theme.vars.palette.secondary.main}`,
    outlineOffset: focusRing.offset,
  },
})) as ExtendButtonBase<RootTypeMap>;

const IconBox = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 'none',
  inlineSize: cartBarMetrics.iconBoxSize,
  blockSize: cartBarMetrics.iconBoxSize,
  borderRadius: cartBarMetrics.iconBoxRadius,
  backgroundColor: `rgba(${theme.vars.palette.primary.contrastTextChannel} / ${cartBarMetrics.iconBoxWashOpacity})`,
}));

const Body = styled('span')({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minInlineSize: 0,
  gap: cartBarMetrics.rowGap,
});

const Label = styled('span')({
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(cartBarMetrics.labelFontSize),
  fontWeight: cartBarMetrics.labelFontWeight,
  lineHeight: 1.2,
});

const Total = styled('span')({
  flexShrink: 0,
  whiteSpace: 'nowrap',
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(cartBarMetrics.totalFontSize),
  fontWeight: cartBarMetrics.totalFontWeight,
});

const Items = styled('span', {
  shouldForwardProp: prop => prop !== 'isPulsing',
})<ItemsProps>(({ isPulsing }) => ({
  display: 'block',
  fontSize: pxToRem(cartBarMetrics.itemsFontSize),
  fontWeight: cartBarMetrics.itemsFontWeight,
  animation: isPulsing ? `${pop} ${cartBarMetrics.popDurationMs}ms ${cartBarMetrics.popEasing} both` : 'none',
  [REDUCED_MOTION]: {
    animation: 'none',
  },
}));

/**
 * Apresentação pura da barra da sacola: recebe o que desenhar (`describeCartBar`) e não sabe o que é
 * `useCart`; quem liga a barra ao estado é o shell.
 *
 * É âncora de uma peça só, para o toque valer na barra inteira e `Ctrl`+clique abrir em nova aba. A cor
 * sobre a primária é `contrastText`: o tenant tem primária própria e a tinta que passa 4,5:1 sobre ela
 * varia.
 *
 * Não anima a própria entrada nem anuncia a quantidade: o `rise` é do embrulho do shell e a região
 * `aria-live` é a do shell. O pop só roda com `pulseKey` acima do sentinela, para a primeira leitura
 * depois de um reload aparecer parada.
 */
const CartBar: React.FC<CartBarProps> = ({ summary, href, pulseKey = STILL_PULSE_KEY, linkComponent }) => (
  <Root href={href} LinkComponent={linkComponent} aria-label={summary.accessibleLabel}>
    <IconBox aria-hidden>
      <Icon name="shopping_bag" fill size={cartBarMetrics.iconSize} />
    </IconBox>
    <Body>
      <Label>Ver sacola</Label>
      <Items key={pulseKey} isPulsing={pulseKey > STILL_PULSE_KEY}>
        {summary.itemsLabel}
      </Items>
    </Body>
    <Total>{summary.totalLabel}</Total>
  </Root>
);

export default CartBar;
