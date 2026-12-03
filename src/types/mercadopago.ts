export interface MercadoPagoFieldError {
  message: string;
  cause: string;
}

export interface MercadoPagoValidityEvent {
  errorMessages: MercadoPagoFieldError[];
}

export type MercadoPagoSecureFieldType = 'cardNumber' | 'expirationDate' | 'securityCode';

export interface MercadoPagoSecureFieldOptions {
  placeholder?: string;
  style?: Record<string, string>;
  srLabel?: string;
  ariaRequired?: boolean;
}

/** Os primeiros dígitos: é só com eles que a bandeira se descobre no navegador. */
export interface MercadoPagoBinEvent {
  bin: string;
}

export interface MercadoPagoSecureFieldUpdate {
  placeholder?: string;
  invalid?: boolean;
}

export interface MercadoPagoSecureField {
  mount: (containerId: string) => MercadoPagoSecureField;
  unmount: () => void;
  update: (properties: MercadoPagoSecureFieldUpdate) => void;
  on: ((event: 'validityChange', callback: (event: MercadoPagoValidityEvent) => void) => void) &
    ((event: 'binChange', callback: (event: MercadoPagoBinEvent) => void) => void) &
    ((event: 'ready', callback: () => void) => void);
}

export interface MercadoPagoCardTokenInput {
  cardholderName: string;
  identificationType: string;
  identificationNumber: string;
}

export interface MercadoPagoCardToken {
  id: string;
}

export interface MercadoPagoPaymentMethod {
  id: string;
}

export interface MercadoPagoPaymentMethods {
  results: MercadoPagoPaymentMethod[];
}

export interface MercadoPagoInstance {
  getPaymentMethods: (input: { bin: string }) => Promise<MercadoPagoPaymentMethods>;
  fields: {
    create: (type: MercadoPagoSecureFieldType, options?: MercadoPagoSecureFieldOptions) => MercadoPagoSecureField;
    createCardToken: (input: MercadoPagoCardTokenInput) => Promise<MercadoPagoCardToken>;
  };
}

export type MercadoPagoConstructor = new (publicKey: string, options?: { locale?: string }) => MercadoPagoInstance;

declare global {
  interface Window {
    MercadoPago?: MercadoPagoConstructor;
  }
}
