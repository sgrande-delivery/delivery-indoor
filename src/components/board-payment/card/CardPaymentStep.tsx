'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { styled } from '@mui/material/styles';
import { attendanceCopy } from '@/components/board/actions/attendance-copy';
import { Button } from '@/components/ui';
import { formatCents } from '@/helpers/money';
import { useBoardCharge, type StartChargeResult } from '@/providers/board-charge';
import { useBoardPayment } from '@/providers/board-payment';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import { typographyTokens } from '@/theme';
import { paymentCtaFor } from '../cta/payment-cta';
import { useStartCharge } from '../cta/use-start-charge';
import StepFrame, { type StepLayout } from '../steps/StepFrame';
import CardFailureAlert from './CardFailureAlert';
import CardPaymentForm from './CardPaymentForm';
import { cardCopy } from './card-copy';
import { cardFailureCopy, type CardFailureKind } from './card-failure';
import { cardMetrics } from './card-metrics';
import { CollectorError, type CollectedCard } from './collectors/collector-types';
import { useCardCapability } from './use-card-capability';
import { useCardPaymentForm } from './use-card-payment-form';

export interface CardPaymentStepProps {
  layout: StepLayout;
}

const Content = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: cardMetrics.contentGap,
  inlineSize: '100%',
  maxInlineSize: cardMetrics.contentMaxInlineSize,
  marginBlock: 'auto',
});

const Offline = styled('p')(({ theme }) => ({
  ...typographyTokens.caption,
  margin: 0,
  textAlign: 'center',
  color: theme.vars.palette.surface.muted,
}));

const FooterContent = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: cardMetrics.footerGap,
  inlineSize: '100%',
  maxInlineSize: cardMetrics.contentMaxInlineSize,
});

/**
 * O passo antes da cobrança: valida, tokeniza pelos campos do provedor e entrega o token ao `start`. O número nunca
 * passa por aqui. Nome e CPF vivem só neste componente, que desmonta com o passo. O cartão de uma criação sem resposta
 * mora no provider, junto da chave: a trava do retry sobrevive a fechar o passo e a girar o tablet.
 */
const CardPaymentStep: React.FC<CardPaymentStepProps> = ({ layout }) => {
  const formId = useId();
  const { cardStep, closeCardStep, setCardBusy } = useBoardPayment();
  const { unresolvedCard, discardUnresolvedCard } = useBoardCharge();
  const startCharge = useStartCharge();
  const isOffline = useIsOffline();
  const cardCapability = useCardCapability();
  const [isBusy, setIsBusy] = useState(false);
  const [loadFailure, setLoadFailure] = useState<CardFailureKind | null>(null);
  const [tokenFailure, setTokenFailure] = useState<CardFailureKind | null>(null);
  const [fieldsKey, setFieldsKey] = useState(0);
  const [bin, setBin] = useState<string | null>(null);
  const isBusyRef = useRef(false);
  const form = useCardPaymentForm(isBusy);
  const isLocked = unresolvedCard !== null;

  useEffect(() => {
    setCardBusy(isBusy);

    return () => setCardBusy(false);
  }, [isBusy, setCardBusy]);

  const handleLoadFailed = useCallback((): void => {
    setLoadFailure(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'load_failed');
  }, []);

  if (cardStep === null) {
    return null;
  }

  const { person, shownAmount } = cardStep;
  const baseCta = paymentCtaFor('card', formatCents(shownAmount));
  const cta =
    baseCta !== null && unresolvedCard !== null
      ? { ...baseCta, label: cardCopy.retryAmount(formatCents(unresolvedCard.amount)) }
      : baseCta;
  const shownFailure = loadFailure ?? tokenFailure;
  const failureCopy = shownFailure === null ? null : cardFailureCopy[shownFailure];
  const isPayBlocked = isOffline || cardCapability === null || (loadFailure !== null && !isLocked);

  function handleResult(result: StartChargeResult): void {
    if (
      result.kind === 'created' ||
      result.kind === 'invalid' ||
      result.kind === 'balance_changed' ||
      result.kind === 'held_unavailable' ||
      result.kind === 'state_changed' ||
      result.kind === 'table_gone'
    ) {
      closeCardStep();
    }
  }

  async function collectCard(): Promise<CollectedCard | null> {
    const holder = form.validate();

    if (holder === null || cardCapability === null) {
      return null;
    }

    try {
      return await cardCapability.collector.collect({
        capability: cardCapability.capability,
        holder: { name: holder.holderName, document: holder.document },
        ...(bin === null ? {} : { bin }),
      });
    } catch (error) {
      const kind = error instanceof CollectorError ? error.kind : 'generic';

      setTokenFailure(kind);

      if (kind === 'denied') {
        form.markDenied();
        setFieldsKey(current => current + 1);
      }

      return null;
    }
  }

  async function handlePay(): Promise<void> {
    if (isBusyRef.current || cta === null || isPayBlocked) {
      return;
    }

    isBusyRef.current = true;
    setIsBusy(true);
    setTokenFailure(null);

    try {
      const card = unresolvedCard ?? (await collectCard());

      if (card === null) {
        return;
      }

      await startCharge({
        cta,
        person,
        shownAmount,
        instrument: {
          kind: 'card',
          channel: 'card',
          token: card.token,
          brand: card.brand,
        },
        onResult: handleResult,
      });
    } finally {
      isBusyRef.current = false;
      setIsBusy(false);
    }
  }

  function handleUseAnotherCard(): void {
    discardUnresolvedCard();
    closeCardStep();
  }

  function handleRetryLoad(): void {
    setLoadFailure(null);
    setFieldsKey(current => current + 1);
  }

  const secureFields =
    cardCapability === null || loadFailure !== null ? null : (
      <cardCapability.collector.CardFields
        key={fieldsKey}
        capability={cardCapability.capability}
        disabled={isBusy || isLocked}
        errors={form.errors}
        onValidityReset={form.resetSecureFieldValidity}
        onValidityChange={form.setSecureFieldValidity}
        onBinChange={setBin}
        onLoadFailed={handleLoadFailed}
      />
    );

  return (
    <StepFrame
      layout={layout}
      footer={
        cta === null ? undefined : (
          <FooterContent>
            <Button
              type="submit"
              form={formId}
              size="lg"
              fullWidth
              startIcon={cta.icon}
              loading={isBusy}
              disabled={isPayBlocked}
            >
              {cta.label}
            </Button>
            {isOffline && <Offline role="status">{attendanceCopy.payOffline}</Offline>}
          </FooterContent>
        )
      }
    >
      <Content>
        {isLocked && (
          <CardFailureAlert
            title={cardCopy.unconfirmedTitle}
            description={cardCopy.unconfirmedText}
            actionLabel={cardCopy.useAnotherCard}
            onAction={handleUseAnotherCard}
            isActionDisabled={isBusy}
          />
        )}
        {!isLocked && failureCopy !== null && (
          <CardFailureAlert
            title={failureCopy.title}
            description={failureCopy.description}
            {...(loadFailure !== null ? { actionLabel: cardCopy.retry, onAction: handleRetryLoad } : {})}
          />
        )}
        {cardCapability === null && (
          <CardFailureAlert title={cardCopy.unavailable} description={cardCopy.unavailableText} />
        )}
        <CardPaymentForm
          formId={formId}
          values={form.values}
          errors={form.errors}
          inputRefs={form.inputRefs}
          secureFields={secureFields}
          isSubmitting={isBusy || isLocked}
          isShared={layout !== 'phone'}
          onHolderNameChange={form.setHolderName}
          onDocumentChange={form.handleDocumentChange}
          onSubmit={() => void handlePay()}
        />
      </Content>
    </StepFrame>
  );
};

export default CardPaymentStep;
