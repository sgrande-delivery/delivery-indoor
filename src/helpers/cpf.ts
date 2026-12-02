import { CPF_LENGTH, cpfValidation } from './cpfValidation';
import type { InputMask } from './masked-input';

const FIRST_GROUP = 3;
const SECOND_GROUP = 6;
const THIRD_GROUP = 9;

export function cpfDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, CPF_LENGTH);
}

/** Parcial a cada tecla: devolve algo coerente para qualquer prefixo, e não só para os 11 dígitos. */
export function formatCpf(value: string): string {
  const digits = cpfDigits(value);
  const body = [
    digits.slice(0, FIRST_GROUP),
    digits.slice(FIRST_GROUP, SECOND_GROUP),
    digits.slice(SECOND_GROUP, THIRD_GROUP),
  ]
    .filter(Boolean)
    .join('.');
  const checkDigits = digits.slice(THIRD_GROUP);

  return checkDigits === '' ? body : `${body}-${checkDigits}`;
}

export function isCpfValid(value: string): boolean {
  const digits = cpfDigits(value);

  return digits.length === CPF_LENGTH && cpfValidation(digits);
}

export const CPF_MASK: InputMask = { digits: cpfDigits, format: formatCpf };
