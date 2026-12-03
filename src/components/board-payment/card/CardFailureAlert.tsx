'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Button, Icon } from '@/components/ui';
import { checkoutMetrics, fontFamilies, pxToRem } from '@/theme';

export interface CardFailureAlertProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  isActionDisabled?: boolean;
}

const { cardFailure: metrics } = checkoutMetrics;

const Root = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: metrics.gap,
  padding: metrics.padding,
  borderRadius: metrics.radius,
  backgroundColor: `rgba(${theme.vars.palette.error.mainChannel} / ${metrics.backgroundOpacity})`,
}));

const Glyph = styled(Icon)(({ theme }) => ({
  color: theme.vars.palette.statusOnPage.dangerGlyph,
}));

const Content = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  flex: 1,
  minInlineSize: 0,
});

const Title = styled('p')(({ theme }) => ({
  margin: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(metrics.titleFontSize),
  fontWeight: metrics.titleWeight,
  lineHeight: metrics.titleLineHeight,
  color: theme.vars.palette.statusOnPage.dangerText,
}));

const Description = styled('p')(({ theme }) => ({
  margin: 0,
  marginBlockStart: metrics.textMarginBlockStart,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(metrics.textFontSize),
  lineHeight: metrics.textLineHeight,
  color: theme.vars.palette.surface.ink,
}));

const ActionSlot = styled('div')({
  marginBlockStart: metrics.gap,
});

/** A falha de tokenização: nenhuma cobrança nasceu, e a frase diz isso. A recusa da cobrança é outra tela. */
const CardFailureAlert: React.FC<CardFailureAlertProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  isActionDisabled = false,
}) => {
  return (
    <Root role="alert">
      <Glyph name="error" fill size={metrics.iconSize} />
      <Content>
        <Title>{title}</Title>
        <Description>{description}</Description>
        {actionLabel !== undefined && onAction !== undefined && (
          <ActionSlot>
            <Button variant="neutral" size="md" startIcon="refresh" disabled={isActionDisabled} onClick={onAction}>
              {actionLabel}
            </Button>
          </ActionSlot>
        )}
      </Content>
    </Root>
  );
};

export default CardFailureAlert;
