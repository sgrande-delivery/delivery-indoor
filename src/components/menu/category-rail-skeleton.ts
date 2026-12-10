import { priceTypeMetrics, productCardMetrics, productCardSizes } from '@/theme';

// A mesma soma de `homeRailSkeletonMetrics.cardHeight`, com o card `md` das trilhas de categoria. O card da mesa
// não tem o `+`, então o rodapé vale uma linha de preço.
export const categoryRailSkeletonCard = {
  width: productCardSizes.md.width,
  height:
    productCardSizes.md.mediaHeight +
    productCardSizes.md.bodyPaddingBlockStart +
    Math.round(productCardMetrics.nameFontSize * productCardMetrics.nameLineHeight * productCardMetrics.nameLines) +
    productCardMetrics.subtitleMarginBlockStart +
    Math.round(productCardMetrics.subtitleFontSize * productCardMetrics.subtitleLineHeight) +
    productCardSizes.md.footerMarginBlockStart +
    Math.round(priceTypeMetrics.fontSize * priceTypeMetrics.lineHeight) +
    productCardSizes.md.bodyPaddingBlockEnd,
} as const;
