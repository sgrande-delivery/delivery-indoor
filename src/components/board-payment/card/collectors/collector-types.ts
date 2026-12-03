import type { ComponentType } from 'react';
import type { PaymentChannelCapability } from '@/types/board-payment';

export type CardSecureFieldName = 'number' | 'expiration_date' | 'cvv';

export interface CardHolder {
  name: string;
  document: string;
}

export interface CardCollectorInput {
  capability: PaymentChannelCapability;
  holder: CardHolder;
  /** Os primeiros dígitos, quando os campos do provedor já os informaram. */
  bin?: string;
}

/** Só o token e a bandeira saem do coletor: o número nunca passa pelo app. */
export interface CollectedCard {
  token: string;
  brand: string;
}

export interface CardFieldsProps {
  capability: PaymentChannelCapability;
  disabled: boolean;
  errors: Partial<Record<CardSecureFieldName, string>>;
  onValidityReset: (field: CardSecureFieldName) => void;
  onValidityChange: (field: CardSecureFieldName, message: string | null) => void;
  /** A bandeira se descobre pelo BIN, que só existe onde o número está: no campo do provedor. */
  onBinChange: (bin: string | null) => void;
  onLoadFailed: () => void;
}

export type CollectorFailureKind = 'denied' | 'offline' | 'generic' | 'unknown_brand';

export class CollectorError extends Error {
  readonly kind: CollectorFailureKind;

  constructor(kind: CollectorFailureKind) {
    super(kind);
    this.kind = kind;
  }
}

export interface CardCollector {
  kind: 'card';
  collect: (input: CardCollectorInput) => Promise<CollectedCard>;
  CardFields: ComponentType<CardFieldsProps>;
}
