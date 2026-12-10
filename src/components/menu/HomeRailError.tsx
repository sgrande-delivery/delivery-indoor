'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import InlineError from '@/components/error/InlineError';
import { menuSectionMetrics } from '@/theme';
import { tabletGutter } from './tablet-gutter';

const RAIL_ERROR_MESSAGE = 'Não foi possível carregar esta seção.';

export interface HomeRailErrorProps {
  onRetry: () => void;
  /** Abaixo de um cabeçalho de seção, que já traz o respiro de baixo: o erro encosta nele como os cards. */
  belowHeader?: boolean;
}

interface SlotProps {
  belowHeader: boolean;
}

const Slot = styled('div', {
  shouldForwardProp: prop => prop !== 'belowHeader',
})<SlotProps>(
  ({ belowHeader }) => ({
    paddingBlockStart: belowHeader ? 0 : menuSectionMetrics.headerPaddingBlockStart,
    paddingInline: menuSectionMetrics.headerPaddingInline,
  }),
  tabletGutter('paddingInline')
);

const HomeRailError: React.FC<HomeRailErrorProps> = ({ onRetry, belowHeader = false }) => {
  return (
    <Slot belowHeader={belowHeader}>
      <InlineError message={RAIL_ERROR_MESSAGE} onRetry={onRetry} />
    </Slot>
  );
};

export default HomeRailError;
