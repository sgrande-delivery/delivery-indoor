'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { attendanceCopy } from '@/components/board/actions/attendance-copy';
import { typographyTokens } from '@/theme';

const Root = styled('p')(({ theme }) => ({
  ...typographyTokens.caption,
  margin: 0,
  textAlign: 'center',
  color: theme.vars.palette.surface.muted,
  textWrap: 'pretty',
}));

/**
 * A frase de offline, no lugar do CTA: o app nunca promete pagar sem rede. Quem monta o rodapé só o põe com a rede fora,
 * porque online ele não tem outro conteúdo.
 */
const BoardPaymentFooter: React.FC = () => {
  return <Root role="status">{attendanceCopy.payOffline}</Root>;
};

export default BoardPaymentFooter;
