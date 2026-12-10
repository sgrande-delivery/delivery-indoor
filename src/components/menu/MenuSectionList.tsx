'use client';

import React from 'react';
import { MenuCategory } from '@/types/menu-category';
import MenuSection from './MenuSection';

export interface MenuSectionListProps {
  categories: MenuCategory[];
  scrollerRef: React.RefObject<HTMLElement | null>;
}

const MenuSectionList: React.FC<MenuSectionListProps> = ({ categories, scrollerRef }) => {
  return (
    <>
      {categories.map(category => (
        <MenuSection key={category.id} category={category} scrollerRef={scrollerRef} />
      ))}
    </>
  );
};

export default MenuSectionList;
