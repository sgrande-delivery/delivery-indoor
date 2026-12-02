export interface PixStepText {
  before: string;
  strong?: string;
  after?: string;
}

export const pixCopy = {
  title: 'Pagar com Pix',
  closeLabel: 'Fechar e voltar para a conta',
  storeLine: (storeName: string | null, boardNumber: string | null) => {
    const board = boardNumber === null ? null : `Mesa ${boardNumber}`;

    return [storeName, board].filter((part): part is string => part !== null).join(' · ');
  },
  amountLabel: 'Valor do Pix',
  expiresIn: (clock: string) => `Expira em ${clock}`,
  confirmingWithBank: 'Confirmando com o banco…',
  qrHint: 'Mostre o QR para pagar de outro celular',
  qrAlt: (amount: string) => `QR code do Pix no valor de ${amount}`,
  qrMissing: 'Este Pix veio sem QR. Use o código copia e cola.',
  waiting: 'Aguardando pagamento…',
  waitingPhone: 'A conta da mesa atualiza sozinha quando o Pix cair.',
  waitingTablet: 'A conta da mesa atualiza sozinha quando o pagamento cair — ninguém precisa avisar o garçom.',
  stepsPhone: [
    { before: 'Copie o código Pix abaixo' },
    { before: 'No app do seu banco, escolha Pix › Copia e cola' },
    { before: 'Confira o valor e confirme' },
  ] satisfies PixStepText[],
  stepsTablet: [
    { before: 'Abra o app do seu banco' },
    { before: 'Escolha ', strong: 'Pix › Ler QR code' },
    { before: 'Confira o valor e confirme' },
  ] satisfies PixStepText[],
  fullscreenEyebrow: (boardNumber: string | null) => (boardNumber === null ? 'Pix' : `Mesa ${boardNumber} · Pix`),
  generatedAt: (clock: string) => `Cobrança gerada às ${clock}`,
  aimCamera: 'Aponte a câmera do seu celular',
  panelHint: 'Abra o app do banco › Pix › Ler QR code. A conta da mesa atualiza sozinha quando o pagamento cair.',
  codeFieldLabel: 'Código Pix copia e cola',
  copyCode: 'Copiar código Pix',
  copyCodeInstead: 'Copiar código em vez do QR',
  copyCodeShort: 'Copiar código',
  switchMethod: 'Trocar forma de pagamento',
  switchMethodShort: 'Trocar forma',
  generating: 'Gerando o seu Pix…',
  generatingNote: 'O código aparece aqui em instantes.',
  codeFailed: 'Não conseguimos gerar o código do Pix.',
  retry: 'Tentar de novo',
  expiredTitle: 'Este Pix expirou',
  expiredNote: 'Nada foi cobrado. Gere outro Pix para pagar.',
  generateAnother: (amount: string) => `Gerar outro Pix · ${amount}`,
} as const;
