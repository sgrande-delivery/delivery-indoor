'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Skeleton } from '@/components/ui';
import { homeHeaderMetrics, homeHeaderSkeletonMetrics } from '@/theme';

const Root = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: homeHeaderMetrics.gap,
  paddingBlockStart: homeHeaderMetrics.paddingBlockStart,
  paddingInline: homeHeaderMetrics.paddingInline,
  paddingBlockEnd: homeHeaderMetrics.paddingBlockEnd,
});

const Text = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: homeHeaderSkeletonMetrics.textGap,
});

/**
 * O lugar do `HomeHeader`: o círculo do logo com o anel somado (`content-box` no real) e duas barras
 * com a altura da linha do nome e da descrição, enquanto a marca não resolveu.
 */
const HomeHeaderSkeleton: React.FC = () => {
  return (
    <Root aria-hidden>
      <Skeleton variant="circle" width={homeHeaderSkeletonMetrics.logoSize} />
      <Text>
        <Skeleton width={homeHeaderSkeletonMetrics.barWidth} height={homeHeaderSkeletonMetrics.nameHeight} />
        <Skeleton width={homeHeaderSkeletonMetrics.barWidth} height={homeHeaderSkeletonMetrics.descriptionHeight} />
      </Text>
    </Root>
  );
};

export default HomeHeaderSkeleton;
