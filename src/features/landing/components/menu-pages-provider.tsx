'use client';

import { createContext, useContext } from 'react';
import type { MenuPages } from '../constants/navigation';

const MenuPagesContext = createContext<MenuPages>({});

/** Hands the menu pages loaded on the server to Client Components. */
export function MenuPagesProvider({
  pages,
  children
}: {
  pages: MenuPages;
  children: React.ReactNode;
}) {
  return <MenuPagesContext.Provider value={pages}>{children}</MenuPagesContext.Provider>;
}

export function useMenuPages() {
  return useContext(MenuPagesContext);
}
