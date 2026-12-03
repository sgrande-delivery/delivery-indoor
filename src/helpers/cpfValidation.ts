export const CPF_LENGTH = 11;
const FIRST_CHECK_DIGIT_LENGTH = 9;
const SECOND_CHECK_DIGIT_LENGTH = 10;

function hasRepeatedDigits(cpf: string): boolean {
  return /^(\d)\1{10}$/.test(cpf);
}

function checkDigit(cpf: string, length: number): number {
  let sum = 0;

  for (let position = 1; position <= length; position += 1) {
    sum += parseInt(cpf.substring(position - 1, position), 10) * (length + 2 - position);
  }

  const rest = (sum * 10) % CPF_LENGTH;

  return rest >= 10 ? 0 : rest;
}

/** Espera só dígitos: quem chama é o `isCpfValid`, que já passou pelo `cpfDigits`. */
export function cpfValidation(cpf: string): boolean {
  if (cpf.length !== CPF_LENGTH || hasRepeatedDigits(cpf)) {
    return false;
  }

  if (checkDigit(cpf, FIRST_CHECK_DIGIT_LENGTH) !== parseInt(cpf.substring(9, 10), 10)) {
    return false;
  }

  return checkDigit(cpf, SECOND_CHECK_DIGIT_LENGTH) === parseInt(cpf.substring(10, 11), 10);
}
