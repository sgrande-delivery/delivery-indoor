'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Skeleton } from '@/components/ui';
import { menuHeroMetrics } from '@/theme';
import { tabletGutter } from './tablet-gutter';

const Wrapper = styled('div')(
  {
    paddingBlockStart: menuHeroMetrics.wrapperPaddingBlockStart,
    paddingInline: menuHeroMetrics.wrapperPaddingInline,
  },
  tabletGutter('paddingInline')
);

const MenuHeroSkeleton: React.FC = () => {
  return (
    <Wrapper aria-hidden>
      <Skeleton height={menuHeroMetrics.height} radius={menuHeroMetrics.radius} />
    </Wrapper>
  );
};

export default MenuHeroSkeleton;
