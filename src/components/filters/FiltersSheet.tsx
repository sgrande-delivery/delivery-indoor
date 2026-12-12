'use client';

import React, { useState } from 'react';
import { styled } from '@mui/material/styles';
import { Overlay } from '@/components/ui';
import { SearchFilters } from '@/helpers/search-params';
import { fontFamilies, pxToRem, sheetMetrics } from '@/theme';
import { SearchPendingSummary } from '@/types/search';
import CategoryFacetSection from './CategoryFacetSection';
import { filtersMetrics } from './filters-metrics';
import { FiltersSurface } from './filters-surface';
import FiltersActions from './FiltersActions';
import IngredientSection from './IngredientSection';
import OffersSection from './OffersSection';
import SortSection from './SortSection';
import TextAction from './TextAction';
import { usePendingCount } from './use-pending-count';
import { usePendingFilters } from './use-pending-filters';

const SHEET_TITLE = 'Filtros';
const CLEAR_LABEL = 'Limpar tudo';

export interface FiltersSheetProps {
  open: boolean;
  filters: SearchFilters;
  surface: FiltersSurface;
  /** O total e as categorias da lista que está na tela; `null` enquanto ela não chega. */
  appliedSummary: SearchPendingSummary | null;
  onApply: (filters: SearchFilters) => void;
  onClose: () => void;
}

// Fixo no topo do corpo rolável, para o "limpar tudo" seguir alcançável com a lista de ingredientes revelada.
const Header = styled('div')(({ theme }) => ({
  position: 'sticky',
  insetBlockStart: 0,
  zIndex: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: filtersMetrics.actions.gap,
  paddingBlockStart: filtersMetrics.header.paddingBlockStart,
  paddingInline: filtersMetrics.header.paddingInline,
  paddingBlockEnd: filtersMetrics.header.paddingBlockEnd,
  backgroundColor: theme.vars.palette.surface.page,
  borderBottom: `${sheetMetrics.borderWidth}px solid ${theme.vars.palette.surface.line}`,
}));

const Title = styled('h2')(({ theme }) => ({
  margin: 0,
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(filtersMetrics.header.titleFontSize),
  fontWeight: filtersMetrics.header.titleFontWeight,
  lineHeight: filtersMetrics.header.titleLineHeight,
  color: theme.vars.palette.surface.ink,
}));

const Body = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: filtersMetrics.body.sectionGap,
  paddingBlockStart: filtersMetrics.body.paddingBlockStart,
  paddingInline: filtersMetrics.body.paddingInline,
  paddingBlockEnd: filtersMetrics.body.paddingBlockEnd,
});

/**
 * A folha sobe pelo `Overlay` (ancorada embaixo no celular, painel centrado no tablet) e não consulta breakpoint. Ela
 * edita uma cópia pendente: nada vai para o endereço enquanto está aberta, `Cancelar`, `Esc`, o fundo e o arrastar
 * descartam pelo mesmo caminho, e o CTA promove tudo numa navegação só. O foco volta ao gatilho porque o `Modal` o
 * restaura ao fechar.
 */
const FiltersSheet: React.FC<FiltersSheetProps> = ({ open, filters, surface, appliedSummary, onApply, onClose }) => {
  const pending = usePendingFilters(filters, surface, onClose, onApply);
  const [wasOpen, setWasOpen] = useState(open);
  const count = usePendingCount({
    pending: pending.pending,
    applied: filters,
    appliedSummary,
    editableCategory: surface.editableCategory,
    enabled: open,
  });

  // O rascunho fica até a saída acabar, e este reset é a rede de segurança: reabrir sempre parte do aplicado.
  if (open !== wasOpen) {
    setWasOpen(open);

    if (open) {
      pending.reset();
    }
  }

  return (
    <Overlay
      open={open}
      onClose={pending.cancel}
      onExited={pending.reset}
      aria-label={SHEET_TITLE}
      footer={
        <FiltersActions
          total={count.total}
          noun={surface.countNoun}
          isCounting={count.isCounting}
          onCancel={pending.cancel}
          onConfirm={pending.apply}
        />
      }
    >
      <Header>
        <Title>{SHEET_TITLE}</Title>
        <TextAction label={CLEAR_LABEL} disabled={!pending.canClear} onClick={pending.clear} />
      </Header>
      <Body>
        {surface.editableCategory && count.categoryFacets.length > 0 && (
          <CategoryFacetSection
            facets={count.categoryFacets}
            categoryId={pending.pending.categoryId}
            onSelect={pending.setCategory}
          />
        )}
        <IngredientSection filters={pending.pending} onCycle={pending.cycleIngredient} />
        {surface.offers && <OffersSection isOn={pending.pending.onlyOffers} onToggle={pending.toggleOffers} />}
        <SortSection
          options={surface.sortOptions}
          sort={pending.pending.sort ?? surface.defaultSort}
          onSelect={pending.setSort}
        />
      </Body>
    </Overlay>
  );
};

export default FiltersSheet;
