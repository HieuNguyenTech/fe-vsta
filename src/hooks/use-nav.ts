'use client';

import { useMemo } from 'react';
import { useAuth } from '@/features/auth/components/auth-provider';
import type { NavItem, NavGroup } from '@/types';

type Can = ReturnType<typeof useAuth>['can'];

// Only `access.permission` is supported. A parent left with no visible children is dropped.
function filterItems(items: NavItem[], can: Can): NavItem[] {
  return items
    .filter((item) => !item.access?.permission || can(item.access.permission))
    .flatMap((item) => {
      if (!item.items?.length) return [item];
      const children = filterItems(item.items, can);
      return children.length > 0 ? [{ ...item, items: children }] : [];
    });
}

export function useFilteredNavItems(items: NavItem[]) {
  const { can } = useAuth();
  return useMemo(() => filterItems(items, can), [items, can]);
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const { can } = useAuth();
  return useMemo(
    () =>
      groups
        .map((group) => ({ ...group, items: filterItems(group.items, can) }))
        .filter((group) => group.items.length > 0),
    [groups, can]
  );
}
