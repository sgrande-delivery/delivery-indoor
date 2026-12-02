'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { QuantityStepper } from '@/components/ui';
import { touchTargetArea } from '@/helpers/touch-target';
import { fontFamilies, fontWeights, pxToRem } from '@/theme';
import { amountCopy } from './amount-copy';
import { amountMetrics } from './amount-metrics';
import { MAX_SPLIT_PEOPLE, MIN_SPLIT_PEOPLE } from './board-payment-amount';

export interface SplitPeopleStepperProps {
  people: number;
  onChange: (people: number) => void;
}

const Root = styled('div')({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: amountMetrics.stepperGap,
});

// o tamanho é o `xs` do carrinho; o alvo de 44 vem da área invisível de cada botão
const Stepper = styled(QuantityStepper)({
  '& button': touchTargetArea,
});

const Text = styled('span')(({ theme }) => ({
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(amountMetrics.stepperTextFontSize),
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.ink,
}));

/**
 * "Dividir entre": só quando o servidor não mandou o número de pessoas. O número fica na escolha e não vai a lugar nenhum:
 * a cobrança leva o valor e o modo, e a movimentação não é alterada.
 */
const SplitPeopleStepper: React.FC<SplitPeopleStepperProps> = ({ people, onChange }) => {
  return (
    <Root>
      <Text>{amountCopy.splitPeopleLabel}</Text>
      <Stepper
        size="xs"
        value={people}
        onChange={onChange}
        min={MIN_SPLIT_PEOPLE}
        max={MAX_SPLIT_PEOPLE}
        decreaseLabel={amountCopy.splitPeopleDecrease}
        increaseLabel={amountCopy.splitPeopleIncrease}
        aria-label={amountCopy.splitPeopleLabel}
      />
      <Text>{amountCopy.splitPeopleUnit}</Text>
    </Root>
  );
};

export default SplitPeopleStepper;
