'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { appTestingMetrics } from '@/theme';
import AppTestingSheetItem, { AppTestingSheetItemContent } from './AppTestingSheetItem';
import { SHEET_DESKTOP_MEDIA_QUERY } from './sheet-desktop-media-query';

export interface AppTestingSheetListProps {
  items: readonly AppTestingSheetItemContent[];
}

const { sheet } = appTestingMetrics;

const Root = styled('ul')({
  display: 'flex',
  flexDirection: 'column',
  gap: sheet.list.gap,
  marginBlockStart: sheet.list.marginBlockStart,
  [SHEET_DESKTOP_MEDIA_QUERY]: {
    marginBlockStart: sheet.desktop.listMarginBlockStart,
  },
});

const AppTestingSheetList: React.FC<AppTestingSheetListProps> = ({ items }) => {
  return (
    <Root>
      {items.map(item => (
        <AppTestingSheetItem key={item.icon} item={item} />
      ))}
    </Root>
  );
};

export default AppTestingSheetList;
