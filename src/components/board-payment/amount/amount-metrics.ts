import { controlRadii, radii, spacingScale } from '@/theme';

// As medidas dos artboards `Conta · celular · pagar pelo app` (a linha é a do `paymentOptionMetrics.page`),
// `Pagamento · tablet em pé · valor e forma` e `Main` que o tema não tem. Cor, sombra e raio de cartão vêm do tema.
export const amountMetrics = {
  rowValueFontSize: 14,
  rowRadioSize: 20,
  // o tablet em pé: `.seg` com `min-height: 76px; gap: 3px` e três lado a lado com `gap: 12px`
  segmentMinBlockSize: 76,
  segmentRadius: radii.md,
  segmentGap: 3,
  segmentsGap: 12,
  segmentValueFontSize: 17,
  segmentLabelFontSize: 13,
  segmentPaddingInline: 14,
  // o tablet deitado: trilha `field` de raio 14 com respiro 4, e itens de 48
  trackRadius: controlRadii.md,
  trackPadding: 4,
  trackGap: 4,
  trackItemBlockSize: 48,
  trackItemRadius: controlRadii.sm,
  trackItemPaddingInline: 4,
  trackItemFontSize: 12.5,
  trackItemSupportFontSize: 11,
  // "Dividir entre" e o campo, abaixo das opções
  stepperGap: spacingScale.xs,
  stepperTextFontSize: 13,
  fieldGap: 6,
  fieldPrefixGap: 6,
  // o resumo do tablet em pé: `field`, raio 18, `padding: 16px 18px; gap: 10px`
  summaryRadius: 18,
  summaryPaddingBlock: 16,
  summaryPaddingInline: 18,
  summaryGap: 10,
  summaryFontSize: 13.5,
  summaryTotalFontSize: 15,
  // o "Você paga agora" do rodapé do celular
  payNowFontSize: 12,
  payNowValueFontSize: 20,
} as const;
