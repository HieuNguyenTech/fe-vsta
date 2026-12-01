import { PERMISSIONS } from '@/features/auth/permissions';
import type { DashboardDictionary } from '@/i18n/dashboard/config';
import type { NavGroup } from '@/types';

/**
 * Navigation configuration with RBAC support
 *
 * This configuration is used for both the sidebar navigation and Cmd+K bar.
 * Items are organized into groups, each rendered with a SidebarGroupLabel
 * (a group with an empty label renders without one).
 *
 * An item with `items` renders as a collapsible parent; its own `url` is only
 * used to highlight it, so every page must also be listed as a child.
 *
 * RBAC Access Control:
 * Each navigation item can have an `access` property that controls visibility.
 * Only `access.permission` is enforced (see `useFilteredNavGroups`); a parent
 * whose children are all filtered out is hidden too.
 */
export const getNavGroups = (t: DashboardDictionary['nav']): NavGroup[] => [
  {
    label: '',
    items: [
      {
        title: t.dashboard,
        url: '/dashboard/overview',
        icon: 'dashboard',
        shortcut: ['d', 'd'],
        items: []
      }
    ]
  },
  {
    label: t.groups.content,
    items: [
      {
        title: t.introduction,
        url: '/dashboard/introduction',
        icon: 'info',
        shortcut: ['g', 't'],
        items: [],
        access: { permission: PERMISSIONS.associationManage }
      },
      {
        title: t.banners,
        url: '/dashboard/banners',
        icon: 'media',
        shortcut: ['b', 'b'],
        items: [],
        access: { permission: PERMISSIONS.associationManage }
      },
      {
        title: t.blog,
        url: '/dashboard/blog',
        icon: 'post',
        access: { permission: PERMISSIONS.blogManage },
        items: [
          {
            title: t.allPosts,
            url: '/dashboard/blog',
            shortcut: ['b', 'v']
          },
          {
            title: t.categories,
            url: '/dashboard/blog/categories',
            shortcut: ['d', 'm']
          }
        ]
      },
      {
        title: t.events,
        url: '/dashboard/events',
        icon: 'calendar',
        access: { permission: PERMISSIONS.eventManage },
        items: [
          {
            title: t.allEvents,
            url: '/dashboard/events',
            shortcut: ['s', 'k']
          },
          {
            title: t.categories,
            url: '/dashboard/events/categories',
            shortcut: ['d', 's']
          }
        ]
      }
    ]
  },
  {
    label: t.groups.membership,
    items: [
      {
        title: t.applications,
        url: '/dashboard/members',
        icon: 'userPlus',
        shortcut: ['d', 'x'],
        items: [],
        access: { permission: PERMISSIONS.memberRead }
      },
      {
        title: t.members,
        url: '/dashboard/member-list',
        icon: 'badgeCheck',
        shortcut: ['h', 'v'],
        items: [],
        access: { permission: PERMISSIONS.memberRead }
      },
      {
        title: t.contacts,
        url: '/dashboard/contacts',
        icon: 'mail',
        shortcut: ['c', 'c'],
        items: [],
        access: { permission: PERMISSIONS.contactRead }
      }
    ]
  },
  {
    label: t.groups.data,
    items: [
      {
        title: t.varieties,
        url: '/dashboard/varieties',
        icon: 'sprout',
        shortcut: ['g', 'c'],
        items: [],
        access: { permission: PERMISSIONS.varietyRead }
      }
    ]
  },
  {
    label: t.groups.system,
    items: [
      {
        title: t.users,
        url: '/dashboard/users',
        icon: 'teams',
        shortcut: ['u', 'u'],
        items: [],
        access: { permission: PERMISSIONS.userRead }
      },
      {
        title: t.roles,
        url: '/dashboard/roles',
        icon: 'lock',
        shortcut: ['r', 'r'],
        items: [],
        access: { permission: PERMISSIONS.roleRead }
      },
      {
        title: t.settings,
        url: '/dashboard/settings',
        icon: 'settings',
        shortcut: ['s', 's'],
        items: [],
        access: { permission: PERMISSIONS.settingsManage }
      }
    ]
  }
];
