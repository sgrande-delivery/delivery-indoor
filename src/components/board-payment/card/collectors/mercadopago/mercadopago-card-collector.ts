import type { MercadoPagoInstance } from '@/types/mercadopago';
import { CollectorError, type CardCollector, type CardCollectorInput, type CollectedCard } from '../collector-types';
import { classifyCardTokenRejection, reportCardTokenRejection } from './mercadopago-errors';
import MercadoPagoCardCollector from './MercadoPagoCardCollector';
import { getMercadoPago } from './use-mercadopago-sdk';

const DOCUMENT_TYPE = 'CPF';

// Melhor esforço: sem bandeira a cobrança ainda sai, e a falha daqui não pode derrubar a tokenização, que não se refaz.
async function resolveBrand(mercadoPago: MercadoPagoInstance, bin: string | undefined): Promise<string | undefined> {
  if (bin === undefined) {
    return undefined;
  }

  try {
    const methods = await mercadoPago.getPaymentMethods({ bin });

    return methods.results[0]?.id;
  } catch {
    return undefined;
  }
}

async function collect({ capability, holder, bin }: CardCollectorInput): Promise<CollectedCard> {
  if (capability.public_key === null) {
    throw new CollectorError('generic');
  }

  try {
    const mercadoPago = await getMercadoPago(capability.public_key, capability.environment);
    // a bandeira é obrigatória no corpo da cobrança, e vem antes do token para não gastar um que não poderia ser enviado
    const brand = await resolveBrand(mercadoPago, bin);

    if (brand === undefined) {
      throw new CollectorError('unknown_brand');
    }

    const token = await mercadoPago.fields.createCardToken({
      cardholderName: holder.name,
      identificationType: DOCUMENT_TYPE,
      identificationNumber: holder.document,
    });

    return { token: token.id, brand };
  } catch (error) {
    if (error instanceof CollectorError) {
      throw error;
    }

    const rejection = classifyCardTokenRejection(error);

    reportCardTokenRejection(rejection);
    throw new CollectorError(rejection.kind);
  }
}

export const mercadoPagoCardCollector: CardCollector = {
  kind: 'card',
  collect,
  CardFields: MercadoPagoCardCollector,
};
