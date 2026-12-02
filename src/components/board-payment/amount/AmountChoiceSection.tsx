'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { styled } from '@mui/material/styles';
import { typographyTokens } from '@/theme';
import type { BoardPaymentOptions } from '@/types/board-payment';
import { useBoardPayment } from '@/providers/board-payment';
import { boardPaymentMetrics } from '../board-payment-metrics';
import type { PaymentPlacement } from '../options/payment-methods';
import AmountOptionList from './AmountOptionList';
import AmountSegmentedControl from './AmountSegmentedControl';
import AmountSegments from './AmountSegments';
import CustomAmountField from './CustomAmountField';
import SplitPeopleStepper from './SplitPeopleStepper';
import {
  amountCopy,
  buildRowViews,
  buildSegmentViews,
  buildTrackItemViews,
  resolveAmountError,
  type AmountPreview,
} from './amount-copy';
import { equalShareCents, type AmountChoice, type SplitMode } from './board-payment-amount';
import { useResolvedAmount } from './use-resolved-amount';

export interface AmountChoiceSectionProps {
  options: BoardPaymentOptions;
  placement: PaymentPlacement;
}

const NAVIGATION_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];

const Root = styled('section')({
  display: 'flex',
  flexDirection: 'column',
  gap: boardPaymentMetrics.sectionGap,
});

const Label = styled('h2')(({ theme }) => ({
  ...typographyTokens.label,
  margin: 0,
  color: theme.vars.palette.surface.muted,
}));

/**
 * "Quanto você vai pagar?": a mesma escolha em três composições — linhas no celular, segmentos no tablet em pé e a trilha
 * no tablet deitado. O valor de cada opção sai do saldo de agora, a cada render.
 */
const AmountChoiceSection: React.FC<AmountChoiceSectionProps> = ({ options, placement }) => {
  const labelId = useId();
  const { amountChoice, setAmountChoice, isAmountAttempted, amountAttemptCount } = useBoardPayment();
  const { choice, resolved, remaining, people } = useResolvedAmount(options);
  const isNavigatingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);

  const isPeopleKnown = people.fromServer || amountChoice.mode === 'equal';
  const preview: AmountPreview = {
    full: remaining,
    equal: equalShareCents(remaining, people.people),
    custom: choice.mode === 'custom' && resolved.ok ? resolved.amount : null,
    people: people.people,
    isPeopleKnown,
    remaining,
  };

  // o contador é da seção, que não remonta com o campo: só um pedido novo foca, e nunca a montagem do campo
  useEffect(() => {
    if (focusRequest > 0) {
      inputRef.current?.focus();
    }
  }, [focusRequest]);

  // um CTA tocado com o valor bloqueado leva o foco ao campo, como o grupo pendente do cardápio: o erro é lido ali, a cada toque,
  // inclusive na repetição sem mudança. A montagem não conta, para o giro do tablet não abrir o teclado.
  const seenAttemptsRef = useRef(amountAttemptCount);

  useEffect(() => {
    if (amountAttemptCount > seenAttemptsRef.current) {
      inputRef.current?.focus();
    }

    seenAttemptsRef.current = amountAttemptCount;
  }, [amountAttemptCount]);

  function handleSelect(mode: SplitMode): void {
    // as setas só trocam a opção, e o foco fica no grupo; ir ao campo é de quem toca, Enter ou Espaço, com a opção
    // já marcada ou não (as setas sempre a marcam antes)
    if (mode === 'custom' && !isNavigatingRef.current) {
      setFocusRequest(previous => previous + 1);
    }

    if (mode === choice.mode) {
      return;
    }

    setAmountChoice(buildChoice(mode, people.people));
  }

  const error = choice.mode === 'custom' && !resolved.ok ? resolved : null;
  const visibleError =
    error !== null && (error.error === 'above_remaining' || isAmountAttempted)
      ? resolveAmountError(error.error, remaining)
      : null;

  return (
    <Root
      onKeyDownCapture={event => (isNavigatingRef.current = NAVIGATION_KEYS.includes(event.key))}
      onPointerDownCapture={() => (isNavigatingRef.current = false)}
    >
      <Label id={labelId}>{amountCopy.sectionLabel}</Label>
      {placement === 'page' && (
        <AmountOptionList
          views={buildRowViews(preview)}
          selected={choice.mode}
          labelledBy={labelId}
          onSelect={handleSelect}
        />
      )}
      {placement === 'sheet' && (
        <AmountSegments
          views={buildSegmentViews(preview)}
          selected={choice.mode}
          labelledBy={labelId}
          onSelect={handleSelect}
        />
      )}
      {placement === 'column' && (
        <AmountSegmentedControl
          views={buildTrackItemViews(preview)}
          selected={choice.mode}
          labelledBy={labelId}
          onSelect={handleSelect}
        />
      )}
      {choice.mode === 'equal' && !people.fromServer && (
        <SplitPeopleStepper
          people={people.people}
          onChange={next => setAmountChoice({ mode: 'equal', people: next })}
        />
      )}
      {choice.mode === 'custom' && (
        <CustomAmountField
          digits={choice.digits}
          onChange={digits => setAmountChoice({ mode: 'custom', digits })}
          error={visibleError}
          isErrorAnnounced={isAmountAttempted}
          inputRef={inputRef}
        />
      )}
    </Root>
  );
};

function buildChoice(mode: SplitMode, people: number): AmountChoice {
  if (mode === 'equal') {
    return { mode: 'equal', people };
  }

  return mode === 'custom' ? { mode: 'custom', digits: '' } : { mode: 'full' };
}

export default AmountChoiceSection;
