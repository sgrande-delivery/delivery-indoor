/** Centavos inteiros (RN-11): `payment-options`, cobrança e `board.charge_updated`. */
export type Cents = number;

export const PAYMENT_CHANNELS = [
  'card',
  'pix',
  'wallet_mercadopago',
  'wallet_picpay',
  'wallet_nupay',
  'wallet_googlepay',
  'payment_link',
] as const;

export type PaymentChannel = (typeof PAYMENT_CHANNELS)[number];

export type SplitMode = 'full' | 'equal' | 'custom';

/** A escolha de quanto pagar; o valor sai dela contra o saldo de agora, e nunca é guardado. */
export type AmountChoice = { mode: 'full' } | { mode: 'equal'; people: number } | { mode: 'custom'; digits: string };

/** As formas que o app desenha, na ordem do design. */
export type PaymentMethodKey = 'pix' | 'card' | 'wallet_googlepay' | 'wallet_nupay';
export type PaymentEnvironment = 'sandbox' | 'production';

export interface GooglePayTokenization {
  gateway: string;
  gateway_merchant_id: string;
  merchant_id: string;
  allowed_card_networks: string[];
  /** `gateway_not_homologated` e `googlepay_checklist_not_approved` hoje; qualquer entrada bloqueia o canal. */
  pending: string[];
}

export interface PaymentChannelCapability {
  channel: PaymentChannel;
  provider: string;
  environment: PaymentEnvironment;
  homologated: boolean;
  public_key: string | null;
  google_pay?: GooglePayTokenization;
}

export interface UnavailablePaymentChannel {
  channel: PaymentChannel;
  provider: string;
  /** `googlepay_gateway_not_configured` ou `googlepay_config_incomplete` hoje; qualquer outro valor é desconhecido. */
  reason: string;
}

/** `GET /boardMovements/{id}/payment-options` — delivery-api#1635. */
export interface BoardPaymentOptions {
  /** O total da conta (com a taxa), e não o que falta pagar. */
  amount_due: Cents;
  amount_paid: Cents;
  amount_pending: Cents;
  pax: number | null;
  channels: PaymentChannelCapability[];
  unavailable_channels: UnavailablePaymentChannel[];
}

export type BoardChargeStatus = 'pending' | 'paid' | 'refused' | 'expired' | 'canceled';

export type BoardChargeRefusalReason =
  | 'declined'
  | 'invalid_card_data'
  | 'card_not_accepted'
  | 'not_authorized'
  | 'unavailable'
  | 'temporarily_unavailable'
  | 'unknown';

export interface BoardChargePix {
  copy_paste: string;
  qr_code_base64: string | null;
}

/** `GET /boardMovements/{id}/charges/{chargeId}` — delivery-api#1636/#1763. Valores em centavos. */
export interface BoardCharge {
  id: string;
  /** Valor desconhecido passa intacto (RN-10 da #66) e é relido. */
  status: BoardChargeStatus | string;
  amount: Cents;
  expires_at: string | null;
  refusal_reason: BoardChargeRefusalReason | string | null;
  pix?: BoardChargePix;
  redirect_url?: string;
}

/** O 201 de `POST /charges`: o objeto, mais o que só sai na criação. */
export interface CreatedBoardCharge extends BoardCharge {
  amount_pending: Cents;
  cancel_token: string;
}

export type ChargeInstrument =
  | { kind: 'pix'; channel: 'pix' }
  | { kind: 'card'; channel: PaymentChannel; token: string; brand?: string }
  | { kind: 'wallet'; channel: PaymentChannel; token?: string };

export interface CreateBoardChargeBody {
  amount: Cents;
  split_mode: SplitMode;
  person: string;
  instrument: ChargeInstrument;
}

/** `board.charge_updated` — delivery-socket-api#66 revisada. */
export interface BoardChargeUpdatedPayload {
  charge_id: string;
  status: BoardChargeStatus | string;
  amount: Cents;
  expires_at: string | null;
}
