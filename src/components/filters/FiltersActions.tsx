'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Button } from '@/components/ui';
import { interactionOpacities } from '@/theme';
import { filtersMetrics } from './filters-metrics';

const CANCEL_LABEL = 'Cancelar';
// Sem número o CTA continua aplicando, só não promete uma contagem que a consulta não trouxe.
const CONFIRM_FALLBACK = 'Ver resultados';

export interface FiltersActionsProps {
  total: number | null;
  noun: { one: string; other: string };
  isCounting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const numberFormatter = new Intl.NumberFormat('pt-BR');

export function formatConfirmLabel(total: number | null, noun: FiltersActionsProps['noun']): string {
  if (total === null) {
    return CONFIRM_FALLBACK;
  }

  return `Ver ${numberFormatter.format(total)} ${total === 1 ? noun.one : noun.other}`;
}

const Root = styled('div')({
  display: 'flex',
  gap: filtersMetrics.actions.gap,
});

const CancelAction = styled(Button)({
  flex: filtersMetrics.actions.cancelFlex,
});

// O número em revalidação é o anterior, não um palpite: a opacidade avisa que ele ainda vai mudar.
const ConfirmAction = styled(Button, {
  shouldForwardProp: prop => prop !== 'isCounting',
})<{ isCounting: boolean }>(({ isCounting }) => ({
  flex: filtersMetrics.actions.confirmFlex,
  opacity: isCounting ? interactionOpacities.loading : 1,
}));

const FiltersActions: React.FC<FiltersActionsProps> = ({ total, noun, isCounting, onCancel, onConfirm }) => {
  return (
    <Root>
      <CancelAction variant="neutral" size="lg" onClick={onCancel}>
        {CANCEL_LABEL}
      </CancelAction>
      <ConfirmAction size="lg" isCounting={isCounting} onClick={onConfirm}>
        {formatConfirmLabel(total, noun)}
      </ConfirmAction>
    </Root>
  );
};

export default FiltersActions;
