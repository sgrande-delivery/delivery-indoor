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
