'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import Icon from '@/components/ui/Icon';
import { IconName } from '@/components/ui/icon-names';
import { appTestingMetrics, pxToRem } from '@/theme';

export interface AppTestingSheetItemContent {
  icon: IconName;
  title: string;
  support: string;
}

export interface AppTestingSheetItemProps {
  item: AppTestingSheetItemContent;
}

const { list } = appTestingMetrics.sheet;

const Root = styled('li')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: list.itemGap,
  paddingBlock: list.itemPaddingBlock,
  paddingInline: list.itemPaddingInline,
  borderRadius: list.itemRadius,
  backgroundColor: theme.vars.palette.surface.field,
}));

const ItemIcon = styled(Icon)(({ theme }) => ({
  color: theme.vars.palette.primary.main,
}));

const Text = styled('div')({
  minWidth: 0,
  lineHeight: list.lineHeight,
});

const Title = styled('div')(({ theme }) => ({
  fontSize: pxToRem(list.titleFontSize),
  fontWeight: list.titleFontWeight,
  color: theme.vars.palette.surface.ink,
}));

const Support = styled('div')(({ theme }) => ({
  fontSize: pxToRem(list.supportFontSize),
  color: theme.vars.palette.surface.muted,
}));

const AppTestingSheetItem: React.FC<AppTestingSheetItemProps> = ({ item }) => {
  return (
    <Root>
      <ItemIcon name={item.icon} size={list.iconSize} />
      <Text>
        <Title>{item.title}</Title>
        <Support>{item.support}</Support>
      </Text>
    </Root>
  );
};

export default AppTestingSheetItem;
