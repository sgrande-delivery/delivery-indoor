import { formatCents } from '@/helpers/money';
import type { Cents } from '@/types/board-payment';
import type { AmountError, ResolvedAmount, SplitMode } from './board-payment-amount';

export const amountCopy = {
  sectionLabel: 'Quanto você vai pagar?',
  fullTitle: 'Tudo que falta',
  fullSupport: 'Fecha a conta da mesa',
  equalTitle: 'Dividir igualmente',
  customTitle: 'Outro valor',
  customSupport: 'Ex.: só o que você consumiu',
  customHint: 'digitar',
  segmentFull: 'Tudo',
  segmentEqual: 'Dividir',
  splitPeopleLabel: 'Dividir entre',
  splitPeopleUnit: 'pessoas',
  splitPeopleDecrease: 'Menos uma pessoa',
  splitPeopleIncrease: 'Mais uma pessoa',
  fieldLabel: 'Valor que você vai pagar',
  fieldPlaceholder: '0,00',
  fieldPrefix: 'R$',
  summaryTotal: 'Total da conta',
  summaryPaid: 'Já pago',
  summaryPay: 'Você vai pagar',
  payNow: 'Você paga agora',
  noValue: '—',
  errors: {
    empty: 'Digite o valor que você vai pagar.',
    zero: 'O valor precisa ser maior que zero.',
  },
  aboveRemaining: (remaining: string) => `O valor passa do que falta pagar (${remaining}).`,
  splitSupport: (remaining: string, count: number) => `${remaining} ÷ ${count} pessoas`,
  splitSegment: (count: number) => `Dividir ÷ ${count}`,
  splitTrack: (count: number | null) => (count === null ? '÷ pessoas' : `÷ ${count} pessoas`),
} as const;

export function resolveAmountError(error: AmountError, remaining: Cents): string {
  return error === 'above_remaining' ? amountCopy.aboveRemaining(formatCents(remaining)) : amountCopy.errors[error];
}

/** O valor que a opção anuncia: o da própria opção, ou o travessão quando ela ainda não tem valor (o digitado, vazio ou fora da faixa). */
export function formatResolved(resolved: ResolvedAmount): string {
  return resolved.ok ? formatCents(resolved.amount) : amountCopy.noValue;
}

export interface AmountPreview {
  full: Cents;
  equal: Cents;
  /** O que o cliente digitou, e `null` enquanto a opção não está marcada ou o valor não vale. */
  custom: Cents | null;
  people: number;
  /** O número só é conhecido quando o servidor o mandou ou o cliente o escolheu. */
  isPeopleKnown: boolean;
  remaining: Cents;
}

export interface AmountRowView {
  mode: SplitMode;
  title: string;
  support: string;
  value: string;
}

export interface AmountSegmentView {
  mode: SplitMode;
  /** Em cima. */
  value: string;
  /** Embaixo. */
  label: string;
}

export interface AmountTrackItemView {
  mode: SplitMode;
  title: string;
  support: string;
}

function formatCustom(preview: AmountPreview): string {
  return preview.custom === null ? amountCopy.noValue : formatCents(preview.custom);
}

/** Celular: três linhas, e só a primeira diz "fecha a conta da mesa" (RN-02). */
export function buildRowViews(preview: AmountPreview): AmountRowView[] {
  return [
    {
      mode: 'full',
      title: amountCopy.fullTitle,
      support: amountCopy.fullSupport,
      value: formatCents(preview.full),
    },
    {
      mode: 'equal',
      title: amountCopy.equalTitle,
      support: amountCopy.splitSupport(formatCents(preview.remaining), preview.people),
      value: formatCents(preview.equal),
    },
    {
      mode: 'custom',
      title: amountCopy.customTitle,
      support: amountCopy.customSupport,
      value: formatCustom(preview),
    },
  ];
}

/** Tablet em pé: o valor em cima e o rótulo embaixo. */
export function buildSegmentViews(preview: AmountPreview): AmountSegmentView[] {
  return [
    { mode: 'full', value: formatCents(preview.full), label: amountCopy.segmentFull },
    { mode: 'equal', value: formatCents(preview.equal), label: amountCopy.splitSegment(preview.people) },
    { mode: 'custom', value: amountCopy.customTitle, label: amountCopy.customHint },
  ];
}

/** Tablet deitado: o controle segmentado; sem o número de pessoas, "÷ pessoas". */
export function buildTrackItemViews(preview: AmountPreview): AmountTrackItemView[] {
  return [
    { mode: 'full', title: amountCopy.segmentFull, support: formatCents(preview.full) },
    {
      mode: 'equal',
      title: amountCopy.segmentEqual,
      support: amountCopy.splitTrack(preview.isPeopleKnown ? preview.people : null),
    },
    { mode: 'custom', title: amountCopy.customTitle, support: amountCopy.customHint },
  ];
}
