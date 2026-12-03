'use client';

import React from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { Icon, type IconName } from '@/components/ui';
import { elevations, focusRing, fontFamilies, fontWeights, interactionOpacities, pxToRem } from '@/theme';
import { paymentOptionMetrics } from '../board-payment-metrics';
import type { PaymentPlacement } from './payment-methods';

export interface PaymentOptionCardProps {
  placement: PaymentPlacement;
  checked: boolean;
  /** Do grupo, por `resolveRadioTabIndex`: o `Tab` para uma vez no grupo e as setas andam dentro. */
  tabIndex: number;
  icon: IconName;
  title: string;
  support: string;
  disabled?: boolean;
  onSelect: () => void;
}

interface RootProps {
  placement: PaymentPlacement;
  isChecked: boolean;
}

const Root = styled(ButtonBase, {
  shouldForwardProp: prop => prop !== 'placement' && prop !== 'isChecked',
})<RootProps>(({ theme, placement, isChecked }) => {
  const metrics = paymentOptionMetrics[placement];
  const borderWidth = isChecked ? paymentOptionMetrics.selectedBorderWidth : paymentOptionMetrics.idleBorderWidth;
  const borderColor = isChecked ? theme.vars.palette.primary.main : theme.vars.palette.surface.line;

  return {
    display: 'flex',
    alignItems: 'center',
    gap: metrics.gap,
    inlineSize: '100%',
    minBlockSize: metrics.minBlockSize,
    paddingBlock: metrics.paddingBlock,
    paddingInline: metrics.paddingInline,
    textAlign: 'start',
    borderRadius: metrics.radius,
    border: `${borderWidth}px solid ${borderColor}`,
    backgroundColor:
      isChecked && metrics.variant === 'tile'
        ? `rgba(${theme.vars.palette.primary.mainChannel} / ${interactionOpacities.tint})`
        : theme.vars.palette.surface.card,
    boxShadow: isChecked ? elevations.md : 'none',
    transition: theme.transitions.create(['border-color', 'box-shadow', 'background-color']),
    '&.Mui-focusVisible': {
      outline: `${focusRing.width}px solid ${theme.vars.palette.surface.ink}`,
      outlineOffset: focusRing.insetOffset,
    },
    '&.Mui-disabled': {
      opacity: interactionOpacities.disabled,
    },
  };
});

const IconBox = styled('span', {
  shouldForwardProp: prop => prop !== 'placement' && prop !== 'isChecked',
})<RootProps>(({ theme, placement, isChecked }) => {
  const metrics = paymentOptionMetrics[placement];

  return {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    inlineSize: metrics.iconBoxSize,
    blockSize: metrics.iconBoxSize,
    borderRadius: metrics.iconBoxRadius,
    backgroundColor: theme.vars.palette.surface.field,
    color: isChecked ? theme.vars.palette.brand.text : theme.vars.palette.surface.ink,
  };
});

const Body = styled('span')({
  flex: 1,
  minInlineSize: 0,
  display: 'flex',
  flexDirection: 'column',
  lineHeight: paymentOptionMetrics.lineHeight,
});

const Title = styled('span', {
  shouldForwardProp: prop => prop !== 'placement',
})<{ placement: PaymentPlacement }>(({ theme, placement }) => ({
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(paymentOptionMetrics[placement].nameFontSize),
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.ink,
}));

const Support = styled('span', {
  shouldForwardProp: prop => prop !== 'placement',
})<{ placement: PaymentPlacement }>(({ theme, placement }) => ({
  marginBlockStart: paymentOptionMetrics.supportMarginBlockStart,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(paymentOptionMetrics[placement].supportFontSize),
  color: theme.vars.palette.surface.muted,
}));

const Radio = styled(Icon, {
  shouldForwardProp: prop => prop !== 'isChecked',
})<{ isChecked: boolean }>(({ theme, isChecked }) => ({
  flexShrink: 0,
  color: isChecked ? theme.vars.palette.primary.main : theme.vars.palette.surface.muted,
}));

/**
 * A forma de pagamento: linha com o rádio à direita no celular, tile sem rádio no tablet (a borda e o fundo dizem a
 * seleção). É `role="radio"` dentro de um `PaymentRadioGroup`, e o `aria-checked` é quem anuncia o estado; o rádio
 * desenhado é decoração. Indisponível continua lido pelo leitor de tela, com o motivo no apoio.
 */
const PaymentOptionCard: React.FC<PaymentOptionCardProps> = ({
  placement,
  checked,
  tabIndex,
  icon,
  title,
  support,
  disabled = false,
  onSelect,
}) => {
  const metrics = paymentOptionMetrics[placement];

  return (
    <Root
      role="radio"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : tabIndex}
      disabled={disabled}
      placement={placement}
      isChecked={checked}
      onClick={onSelect}
    >
      <IconBox placement={placement} isChecked={checked}>
        <Icon name={icon} size={metrics.iconSize} fill={checked} />
      </IconBox>
      <Body>
        <Title placement={placement}>{title}</Title>
        <Support placement={placement}>{support}</Support>
      </Body>
      {metrics.variant === 'row' && (
        <Radio
          name={checked ? 'radio_button_checked' : 'radio_button_unchecked'}
          size={paymentOptionMetrics.radioSize}
          fill={checked}
          isChecked={checked}
        />
      )}
    </Root>
  );
};

export default PaymentOptionCard;
