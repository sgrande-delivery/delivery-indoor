'use client';

import React from 'react';
import Link from 'next/link';
import { styled } from '@mui/material/styles';
import { categoryRouteHref } from '@/routes/app-routes';
import { tabletShellMediaQuery } from '@/components/shell/shell-metrics';
import { categoryRailMetrics, spacingScale } from '@/theme';
import { tabletGutter } from './tablet-gutter';
import { MenuCategory } from '@/types/menu-category';
import MenuCategoryChip from './MenuCategoryChip';

const RAIL_LABEL = 'Categorias do cardápio';

export interface MenuCategoryRailProps {
  /** Já visíveis (`selectVisibleCategories`). */
  categories: MenuCategory[];
  currentCategoryId: number | null;
  /** O que abre a trilha, antes das categorias: o botão Filtros da categoria. */
  leading?: React.ReactNode;
  /** A chip de busca do tablet. */
  trailing?: React.ReactNode;
}

interface RailProps {
  isEmpty: boolean;
}

// Sem categoria, só a chip de busca do tablet sobrevive; no celular a trilha vazia não deixa nem a faixa de respiro.
const Rail = styled('nav', {
  shouldForwardProp: prop => prop !== 'isEmpty',
})<RailProps>(
  ({ isEmpty }) => ({
    display: isEmpty ? 'none' : 'flex',
    alignItems: 'center',
    gap: categoryRailMetrics.gap,
    paddingBlockStart: categoryRailMetrics.paddingBlockStart,
    paddingBlockEnd: categoryRailMetrics.paddingBlockEnd,
    paddingInline: categoryRailMetrics.paddingInline,
    overflowX: 'auto',
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
    '&::-webkit-scrollbar': {
      display: 'none',
    },
    [`@media ${tabletShellMediaQuery}`]: {
      display: 'flex',
      paddingBlock: spacingScale.md,
    },
  }),
  // Argumento à parte, e não espalhado no objeto: a chave `@media` do gutter é a mesma do bloco acima e o apagaria.
  tabletGutter('paddingInline')
);

/**
 * As chips **navegam** (não alternam): cada uma é um `Link` para a listagem da categoria, e só a aberta leva
 * `current`. O contrato não traz ícone de categoria, e mapear nome para ícone no cliente seria inventar dado do tenant.
 */
const MenuCategoryRail: React.FC<MenuCategoryRailProps> = ({ categories, currentCategoryId, leading, trailing }) => {
  // A trilha some só quando não há nada para mostrar: a chip de busca do tablet (`trailing`) sobrevive a uma loja sem
  // categoria visível.
  if (categories.length === 0 && trailing === undefined) {
    return null;
  }

  return (
    <Rail aria-label={RAIL_LABEL} isEmpty={categories.length === 0}>
      {leading}
      {categories.map(category => (
        <MenuCategoryChip
          key={category.id}
          component={Link}
          href={categoryRouteHref(category.id)}
          label={category.name}
          current={category.id === currentCategoryId}
        />
      ))}
      {trailing}
    </Rail>
  );
};

export default MenuCategoryRail;
