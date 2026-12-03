import type React from 'react';

/**
 * O `tabIndex` de um item num grupo de rádio com foco itinerante: o `Tab` para uma vez no grupo — no item marcado, ou
 * no primeiro quando nenhum está — e as setas andam dentro dele (WAI-ARIA `radiogroup`).
 */
export function resolveRadioTabIndex(isChecked: boolean, hasSelection: boolean, index: number): number {
  if (hasSelection) {
    return isChecked ? 0 : -1;
  }

  return index === 0 ? 0 : -1;
}

const NEXT_KEYS = ['ArrowDown', 'ArrowRight'];
const PREVIOUS_KEYS = ['ArrowUp', 'ArrowLeft'];
const RADIO_SELECTOR = '[role="radio"]:not([aria-disabled="true"])';

function resolveTargetIndex(key: string, current: number, count: number): number | null {
  if (NEXT_KEYS.includes(key)) {
    return (current + 1) % count;
  }

  if (PREVIOUS_KEYS.includes(key)) {
    return (current - 1 + count) % count;
  }

  if (key === 'Home') {
    return 0;
  }

  if (key === 'End') {
    return count - 1;
  }

  return null;
}

/**
 * As setas andam e selecionam, como o rádio nativo: move o foco para o vizinho que não está desabilitado e dispara o
 * clique dele. Serve a todo `radiogroup` de cartões, o das formas de pagamento e o de quanto pagar.
 */
export function handleRadioGroupKeyDown(event: React.KeyboardEvent<HTMLElement>): void {
  const radios = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(RADIO_SELECTOR));
  const currentIndex = radios.findIndex(radio => radio === event.target);

  if (currentIndex === -1) {
    return;
  }

  const targetIndex = resolveTargetIndex(event.key, currentIndex, radios.length);

  if (targetIndex === null) {
    return;
  }

  event.preventDefault();
  radios[targetIndex].focus();
  radios[targetIndex].click();
}
