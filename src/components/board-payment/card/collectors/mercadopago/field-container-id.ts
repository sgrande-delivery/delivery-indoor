/** O `useId` do React devolve `:r3:`, e os dois-pontos não servem a um seletor de CSS nem ao `mount` do SDK. */
export function sanitizeFieldContainerId(value: string): string {
  return `mp-${value.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}
