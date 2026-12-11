'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Overlay from '@/components/ui/Overlay';
import { appTestingMetrics, fontFamilies, pxToRem } from '@/theme';
import { AppTestingSheetItemContent } from './AppTestingSheetItem';
import AppTestingSheetList from './AppTestingSheetList';
import { SHEET_DESKTOP_MEDIA_QUERY } from './sheet-desktop-media-query';

const TITLE = 'Este app está em fase de testes';
const BODY = 'O restaurante ainda está ajustando o app. Enquanto isso:';
const CTA_LABEL = 'Entendi';

const ITEMS: AppTestingSheetItemContent[] = [
  { icon: 'receipt_long', title: 'Seu pedido vale', support: 'Ele vai para a cozinha e entra na conta da mesa' },
  {
    icon: 'credit_card',
    title: 'Pagamento pelo app é cobrado',
    support: 'O que você pagar por aqui é cobrado de verdade',
  },
  { icon: 'room_service', title: 'Na dúvida, chame o garçom', support: 'Ele confirma o pedido e a conta' },
];

export interface AppTestingSheetProps {
  open: boolean;
  onClose: () => void;
}

const { sheet } = appTestingMetrics;

const Content = styled('div')({
  paddingBlockStart: sheet.paddingBlockStart,
  paddingInline: sheet.paddingInline,
  paddingBlockEnd: sheet.paddingBlockEnd,
  fontFamily: fontFamilies.text,
  [SHEET_DESKTOP_MEDIA_QUERY]: {
    paddingBlockStart: sheet.desktop.paddingBlockStart,
    paddingInline: sheet.desktop.paddingInline,
  },
});

const IconBox = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  inlineSize: sheet.iconBox.size,
  blockSize: sheet.iconBox.size,
  borderRadius: sheet.iconBox.radius,
  backgroundColor: theme.vars.palette.secondary.main,
  color: theme.vars.palette.secondary.contrastText,
  [SHEET_DESKTOP_MEDIA_QUERY]: {
    inlineSize: sheet.desktop.iconBox.size,
    blockSize: sheet.desktop.iconBox.size,
    borderRadius: sheet.desktop.iconBox.radius,
  },
}));

const BoxIcon = styled(Icon)({
  [SHEET_DESKTOP_MEDIA_QUERY]: {
    fontSize: sheet.desktop.iconBox.iconSize,
  },
});

const Title = styled('h2')(({ theme }) => ({
  margin: 0,
  marginBlockStart: sheet.titleMarginBlockStart,
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(sheet.titleFontSize),
  fontWeight: sheet.titleFontWeight,
  lineHeight: sheet.titleLineHeight,
  color: theme.vars.palette.surface.ink,
  textWrap: 'balance',
  [SHEET_DESKTOP_MEDIA_QUERY]: {
    marginBlockStart: sheet.desktop.titleMarginBlockStart,
    fontSize: pxToRem(sheet.desktop.titleFontSize),
  },
}));

const Body = styled('p')(({ theme }) => ({
  margin: 0,
  marginBlockStart: sheet.bodyMarginBlockStart,
  fontSize: pxToRem(sheet.bodyFontSize),
  lineHeight: sheet.bodyLineHeight,
  color: theme.vars.palette.surface.muted,
  [SHEET_DESKTOP_MEDIA_QUERY]: {
    fontSize: pxToRem(sheet.desktop.bodyFontSize),
  },
}));

const CtaSlot = styled('div')({
  marginBlockStart: sheet.ctaMarginBlockStart,
  [SHEET_DESKTOP_MEDIA_QUERY]: {
    marginBlockStart: sheet.desktop.ctaMarginBlockStart,
  },
});

const AppTestingSheet: React.FC<AppTestingSheetProps> = ({ open, onClose }) => {
  return (
    <Overlay open={open} onClose={onClose} aria-label={TITLE}>
      <Content>
        <IconBox>
          <BoxIcon name="science" fill size={sheet.iconBox.iconSize} />
        </IconBox>
        <Title>{TITLE}</Title>
        <Body>{BODY}</Body>
        <AppTestingSheetList items={ITEMS} />
        <CtaSlot>
          <Button variant="inverse" size="lg" fullWidth onClick={onClose}>
            {CTA_LABEL}
          </Button>
        </CtaSlot>
      </Content>
    </Overlay>
  );
};

export default AppTestingSheet;
