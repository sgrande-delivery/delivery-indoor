/** Os dígitos são o dado e o texto é a tela: `format` desenha parcialmente, porque roda a cada tecla. */
export interface InputMask {
  digits: (value: string) => string;
  format: (value: string) => string;
}

export function countDigits(value: string): number {
  return value.replace(/\D/g, '').length;
}

/** Logo depois do enésimo dígito: contar dígitos, e não caracteres, é o que faz o cursor sobreviver aos separadores. */
export function caretAfterDigits(value: string, digitCount: number): number {
  if (digitCount <= 0) {
    return 0;
  }

  let seen = 0;

  for (let index = 0; index < value.length; index += 1) {
    if (/\d/.test(value[index])) {
      seen += 1;

      if (seen === digitCount) {
        return index + 1;
      }
    }
  }

  return value.length;
}

/**
 * O corpo do `onChange` de um campo mascarado:
 * 1. apagar um separador apaga o dígito antes dele, senão o backspace trava no `.` e no `-`;
 * 2. o valor do DOM é reescrito no próprio evento, porque o texto formatado pode ser igual ao do estado e não haver render;
 * 3. o cursor é reposto por contagem de dígitos.
 */
export function applyInputMask(input: HTMLInputElement, previousValue: string, mask: InputMask): string {
  const typed = input.value;
  const caret = input.selectionStart ?? typed.length;
  const isDeleting = typed.length < previousValue.length;

  let digits = mask.digits(typed);
  let digitsBeforeCaret = countDigits(typed.slice(0, caret));

  if (isDeleting && digits === mask.digits(previousValue) && digitsBeforeCaret > 0) {
    digits = `${digits.slice(0, digitsBeforeCaret - 1)}${digits.slice(digitsBeforeCaret)}`;
    digitsBeforeCaret -= 1;
  }

  const formatted = mask.format(digits);
  const nextCaret = caretAfterDigits(formatted, digitsBeforeCaret);

  input.value = formatted;
  input.setSelectionRange(nextCaret, nextCaret);

  return formatted;
}
