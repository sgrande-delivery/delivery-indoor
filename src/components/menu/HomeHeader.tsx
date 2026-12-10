'use client';

import React from 'react';
import Image from 'next/image';
import { styled } from '@mui/material/styles';
import AppTestingBadge from '@/components/app-testing/AppTestingBadge';
import { fontFamilies, homeHeaderMetrics, pxToRem } from '@/theme';

const LOGO_SIZES = `${homeHeaderMetrics.logoSize}px`;

export interface HomeHeaderProps {
  title: string | null;
  description: string | null;
  /** A miniatura da marca (`logoThumbUrl`): o círculo tem 46px. */
  logoUrl: string | null;
  /** `null` é "não sei": o anel fica neutro. */
  isKitchenOpen: boolean | null;
}

interface LogoFrameProps {
  isKitchenOpen: boolean | null;
}

const Root = styled('header')({
  display: 'flex',
  alignItems: 'center',
  gap: homeHeaderMetrics.gap,
  paddingBlockStart: homeHeaderMetrics.paddingBlockStart,
  paddingInline: homeHeaderMetrics.paddingInline,
  paddingBlockEnd: homeHeaderMetrics.paddingBlockEnd,
});

// `content-box` de propósito: o porquê está no JSDoc de `homeHeaderMetrics`.
const LogoFrame = styled('span', {
  shouldForwardProp: prop => prop !== 'isKitchenOpen',
})<LogoFrameProps>(({ theme, isKitchenOpen }) => {
  let ringColor = theme.vars.palette.surface.line;

  if (isKitchenOpen === true) {
    ringColor = theme.vars.palette.success.main;
  } else if (isKitchenOpen === false) {
    ringColor = theme.vars.palette.error.main;
  }

  return {
    position: 'relative',
    display: 'block',
    flexShrink: 0,
    boxSizing: 'content-box',
    inlineSize: homeHeaderMetrics.logoSize,
    blockSize: homeHeaderMetrics.logoSize,
    borderRadius: homeHeaderMetrics.logoRadius,
    borderWidth: homeHeaderMetrics.logoBorderWidth,
    borderStyle: 'solid',
    borderColor: ringColor,
    overflow: 'hidden',
    backgroundColor: theme.vars.palette.surface.card,
  };
});

const Logo = styled(Image)({
  objectFit: 'cover',
});

const Text = styled('div')({
  flex: 1,
  minWidth: 0,
  lineHeight: homeHeaderMetrics.textLineHeight,
});

const NameRow = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: homeHeaderMetrics.nameGap,
});

const Name = styled('h1')(({ theme }) => ({
  margin: 0,
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(homeHeaderMetrics.nameFontSize),
  fontWeight: homeHeaderMetrics.nameFontWeight,
  color: theme.vars.palette.surface.ink,
}));

const Description = styled('div')(({ theme }) => ({
  marginBlockStart: homeHeaderMetrics.descriptionMarginBlockStart,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(homeHeaderMetrics.descriptionFontSize),
  color: theme.vars.palette.surface.muted,
}));

/**
 * O cabeçalho de identidade da home, só no celular, e quem o esconde no tablet é o `PhoneOnly` do
 * pai: lá a `TableTopBar` já mostra o logo e o nome. O logo é a miniatura da marca, sem `priority` —
 * com o cabeçalho em `display: none` no tablet, a imagem não pode ser baixada lá. O anel tem três
 * estados: verde com a cozinha aberta, vermelho com ela fechada e neutro quando não se sabe. O selo `Teste`
 * ao lado do nome só monta em app em testes.
 *
 * O nome é o `<h1>` da página, e a imagem vai com `alt=""` porque o nome está ao lado. Sem `logoUrl`
 * o círculo fica vazio, sem placeholder; sem `title` ou `description`, a linha respectiva não monta.
 */
const HomeHeader: React.FC<HomeHeaderProps> = ({ title, description, logoUrl, isKitchenOpen }) => {
  return (
    <Root>
      <LogoFrame isKitchenOpen={isKitchenOpen}>
        {logoUrl && <Logo src={logoUrl} alt="" fill sizes={LOGO_SIZES} />}
      </LogoFrame>
      <Text>
        {title && (
          <NameRow>
            <Name>{title}</Name>
            <AppTestingBadge />
          </NameRow>
        )}
        {description && <Description>{description}</Description>}
      </Text>
    </Root>
  );
};

export default HomeHeader;
