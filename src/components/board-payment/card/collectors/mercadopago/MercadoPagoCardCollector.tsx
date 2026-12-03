'use client';

import React, { useEffect, useId, useMemo, useRef } from 'react';
import type { MercadoPagoSecureField, MercadoPagoSecureFieldType } from '@/types/mercadopago';
import CardFieldPair from '../../CardFieldPair';
import type { CardFieldsProps, CardSecureFieldName } from '../collector-types';
import SecureField from '../SecureField';
import { sanitizeFieldContainerId } from './field-container-id';
import { translateFieldCause } from './mercadopago-errors';
import { readFieldStyle } from './read-field-style';
import { useMercadoPagoSdk } from './use-mercadopago-sdk';

interface SecureFieldSpec {
  name: CardSecureFieldName;
  type: MercadoPagoSecureFieldType;
  label: string;
  placeholder: string;
}

const NUMBER_SPEC: SecureFieldSpec = {
  name: 'number',
  type: 'cardNumber',
  label: 'Número do cartão',
  placeholder: '•••• •••• •••• ••••',
};
const EXPIRATION_SPEC: SecureFieldSpec = {
  name: 'expiration_date',
  type: 'expirationDate',
  label: 'Validade',
  placeholder: 'MM/AA',
};
const CVV_SPEC: SecureFieldSpec = { name: 'cvv', type: 'securityCode', label: 'CVV', placeholder: '123' };
const SPECS: SecureFieldSpec[] = [NUMBER_SPEC, EXPIRATION_SPEC, CVV_SPEC];

const MercadoPagoCardCollector: React.FC<CardFieldsProps> = ({
  capability,
  disabled,
  errors,
  onValidityReset,
  onValidityChange,
  onBinChange,
  onLoadFailed,
}) => {
  const { mercadoPago, isError } = useMercadoPagoSdk(capability);
  const numberId = sanitizeFieldContainerId(useId());
  const expirationId = sanitizeFieldContainerId(useId());
  const cvvId = sanitizeFieldContainerId(useId());
  const containerIds: Record<CardSecureFieldName, string> = useMemo(
    () => ({ number: numberId, expiration_date: expirationId, cvv: cvvId }),
    [numberId, expirationId, cvvId]
  );
  const callbacks = useRef({ onValidityReset, onValidityChange, onBinChange, onLoadFailed });
  const mounted = useRef<Partial<Record<CardSecureFieldName, MercadoPagoSecureField>>>({});

  useEffect(() => {
    callbacks.current = { onValidityReset, onValidityChange, onBinChange, onLoadFailed };
  });

  useEffect(() => {
    if (isError) {
      callbacks.current.onLoadFailed();
    }
  }, [isError]);

  useEffect(() => {
    if (mercadoPago === null) {
      return;
    }

    const fields = SPECS.map(spec => {
      const field = mercadoPago.fields.create(spec.type, {
        placeholder: spec.placeholder,
        style: readFieldStyle(containerIds[spec.name]),
        srLabel: spec.label,
        ariaRequired: true,
      });

      field.on('ready', () => callbacks.current.onValidityReset(spec.name));
      field.on('validityChange', event => {
        const cause = event.errorMessages[0]?.cause;
        const hasError = event.errorMessages.length > 0;

        callbacks.current.onValidityChange(spec.name, hasError ? translateFieldCause(spec.name, cause) : null);
      });

      if (spec.name === 'number') {
        field.on('binChange', event => callbacks.current.onBinChange(event.bin || null));
      }

      field.mount(containerIds[spec.name]);
      mounted.current[spec.name] = field;

      return field;
    });

    return () => {
      fields.forEach(field => field.unmount());
      mounted.current = {};
      callbacks.current.onBinChange(null);
      SPECS.forEach(spec => callbacks.current.onValidityReset(spec.name));
    };
  }, [mercadoPago, containerIds]);

  useEffect(() => {
    SPECS.forEach(spec => {
      mounted.current[spec.name]?.update({ invalid: errors[spec.name] !== undefined });
    });
  }, [errors, mercadoPago]);

  function renderField(spec: SecureFieldSpec): React.ReactElement {
    return (
      <SecureField
        label={spec.label}
        containerId={containerIds[spec.name]}
        error={errors[spec.name]}
        disabled={disabled}
      />
    );
  }

  return (
    <>
      {renderField(NUMBER_SPEC)}
      <CardFieldPair>
        {renderField(EXPIRATION_SPEC)}
        {renderField(CVV_SPEC)}
      </CardFieldPair>
    </>
  );
};

export default MercadoPagoCardCollector;
