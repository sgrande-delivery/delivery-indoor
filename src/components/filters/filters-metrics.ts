import { controlRadii, controlSizes, fontWeights, radii, spacingScale } from '@/theme';

// O que o tema não tem para a folha de filtros: tokens do tema onde há, e os valores do protótipo onde não há.
export const filtersMetrics = {
  trigger: {
    paddingInline: spacingScale.md,
    fontSize: 14,
    fontWeight: fontWeights.bold,
  },
  header: {
    paddingBlockStart: spacingScale.xs,
    paddingInline: 20,
    paddingBlockEnd: 12,
    titleFontSize: 22,
    titleFontWeight: fontWeights.extraBold,
    titleLineHeight: 1.2,
    actionFontSize: 13,
    actionFontWeight: fontWeights.bold,
    actionPaddingInline: 4,
  },
  body: {
    paddingBlockStart: 20,
    paddingInline: 20,
    paddingBlockEnd: spacingScale.lg,
    sectionGap: spacingScale.lg,
  },
  section: {
    gap: 12,
    labelFontSize: 11,
    labelFontWeight: fontWeights.bold,
    labelLetterSpacing: '0.06em',
    legendFontSize: 12,
  },
  chip: {
    minBlockSize: controlSizes.md.height,
    paddingInline: spacingScale.md,
    fontSize: 13,
    gap: 6,
  },
  reveal: {
    minBlockSize: controlSizes.md.height,
    paddingInline: 4,
    fontSize: 13,
    fontWeight: fontWeights.extraBold,
    radius: radii.sm,
  },
  ingredientField: {
    blockSize: controlSizes.lg.height,
    paddingInline: spacingScale.md,
    radius: controlRadii.md,
    iconSize: 20,
    gap: 10,
    fontSize: 14,
    fontWeight: fontWeights.medium,
  },
  ingredientsPreview: 9,
  skeletonChips: 6,
  skeletonChipBlockSize: controlSizes.md.height,
  skeletonChipInlineSize: 88,
  actions: {
    gap: spacingScale.sm + 4,
    cancelFlex: 1,
    confirmFlex: 1.5,
  },
} as const;
