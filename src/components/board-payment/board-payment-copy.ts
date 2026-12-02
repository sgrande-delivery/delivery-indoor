export const boardPaymentCopy = {
  title: 'Pagar conta',
  backLabel: 'Voltar para a conta',
  sectionLabel: 'Forma de pagamento',
  subtitle: (boardNumber: string, remaining: string | null) =>
    remaining === null ? `Mesa ${boardNumber}` : `Mesa ${boardNumber} · falta pagar ${remaining}`,
  loadFailed: 'Não conseguimos carregar as formas de pagamento.',
  refreshFailed: 'Não conseguimos atualizar o valor da conta.',
  withCode: (message: string, code: string) => `${message} ${code}`,
  routeErrorTitle: 'Não conseguimos carregar o pagamento',
  routeErrorDescription:
    'A conta continua aberta e nada foi cobrado. Verifique a conexão e tente de novo — ou chame o garçom.',
  noteStore: (storeName: string | null) =>
    storeName === null ? 'Opções online habilitadas pela loja' : `Opções online habilitadas pela ${storeName}`,
  noteSheet:
    'Opções online habilitadas pela loja. Este tablet é da mesa: nada de cartão salvo aqui, e carteira digital abre por QR no celular de quem paga.',
  noteColumn:
    'Opções online habilitadas pela loja. No tablet compartilhado, carteiras digitais abrem por QR no celular de quem paga.',
  noOnlineTitle: 'Pagamento pelo app indisponível',
  noOnlineDescription: 'A loja não aceita pagamento pelo app. Chame o garçom ou peça a conta para pagar na mesa.',
  paidTitle: 'Conta paga',
  paidDescription: 'Não há mais nada a pagar nesta mesa.',
  nothingDueTitle: 'Ainda não há nada para pagar',
  nothingDueDescription: 'Quando o primeiro pedido for lançado, a conta aparece aqui.',
  seeBill: 'Ver a conta da mesa',
  inProgress: (amount: string) =>
    `Há ${amount} em pagamento nesta mesa agora. Se for aprovado, o que falta pagar diminui.`,
} as const;
