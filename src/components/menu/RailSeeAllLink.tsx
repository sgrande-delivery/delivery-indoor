'use client';

import React from 'react';
import Link from 'next/link';
import { styled } from '@mui/material/styles';
import Icon from '@/components/ui/Icon';
import {
  controlSizes,
  focusRing,
  fontFamilies,
  HOVER_MEDIA_QUERY,
  homeSectionMetrics,
  productCardMetrics,
  pxToRem,
  radii,
  spacingScale,
} from '@/theme';

const LINK_WIDTH = 120;

const Root = styled(Link)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: spacingScale.xs,
  paddingInline: spacingScale.sm,
  width: LINK_WIDTH,
  flexShrink: 0,
  boxSizing: 'border-box',
  borderRadius: productCardMetrics.radius,
  backgroundColor: theme.vars.palette.surface.card,
  boxShadow: productCardMetrics.shadow,
  textDecoration: 'none',
  [HOVER_MEDIA_QUERY]: {
    '&:hover': {
      backgroundColor: theme.vars.palette.surface.field,
    },
  },
  // Os cards vizinhos respondem ao toque pelo ripple; sem isto, o item fica parado até a rota trocar.
  '&:active': {
    backgroundColor: theme.vars.palette.surface.field,
  },
  '&:focus-visible': {
    outline: `${focusRing.width}px solid ${theme.vars.palette.surface.ink}`,
    outlineOffset: -focusRing.offset,
  },
}));

const Circle = styled('span')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: controlSizes.md.height,
  height: controlSizes.md.height,
  borderRadius: radii.pill,
  backgroundColor: theme.vars.palette.brand.soft,
  color: theme.vars.palette.brand.onSoft,
}));

const Label = styled('span')(({ theme }) => ({
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(homeSectionMetrics.linkFontSize),
  fontWeight: homeSectionMetrics.linkFontWeight,
  lineHeight: homeSectionMetrics.linkLineHeight,
  color: theme.vars.palette.brand.text,
  textAlign: 'center',
}));

export interface RailSeeAllLinkProps {
  href: string;
  label: string;
  describedBy: string;
}

const RailSeeAllLink: React.FC<RailSeeAllLinkProps> = ({ href, label, describedBy }) => {
  return (
    <Root href={href} aria-describedby={describedBy}>
      <Circle>
        <Icon name="arrow_forward" size={controlSizes.md.iconSize} />
      </Circle>
      <Label>{label}</Label>
    </Root>
  );
};

export default RailSeeAllLink;
