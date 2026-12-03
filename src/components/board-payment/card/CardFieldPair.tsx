'use client';

import { styled } from '@mui/material/styles';
import { checkoutMetrics } from '@/theme';

const { cardForm } = checkoutMetrics;

const CardFieldPair = styled('div')({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: cardForm.pairGap,
});

export default CardFieldPair;
