'use client';

import React from 'react';
import { keyframes } from '@emotion/react';
import { styled } from '@mui/material/styles';
import { Icon } from '@/components/ui';
import { REDUCED_MOTION_QUERY } from '@/helpers/reduced-motion';
import { pixMetrics } from './pix-metrics';

export interface PixSpinnerProps {
  size: number;
}

const spin = keyframes({ to: { transform: 'rotate(360deg)' } });

const Root = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  flexShrink: 0,
  color: theme.vars.palette.primary.main,
  animation: `${spin} ${pixMetrics.spinnerDurationMs}ms linear infinite`,
  [`@media ${REDUCED_MOTION_QUERY}`]: {
    animation: 'none',
  },
}));

const PixSpinner: React.FC<PixSpinnerProps> = ({ size }) => {
  return (
    <Root>
      <Icon name="progress_activity" size={size} />
    </Root>
  );
};

export default PixSpinner;
