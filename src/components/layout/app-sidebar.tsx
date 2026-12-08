'use client';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar
} from '@/components/ui/sidebar';
import { getNavGroups } from '@/config/nav-config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import type { NavGroup, NavItem } from '@/types';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icons } from '@/components/icons';
import { useAuth } from '@/features/auth/components/auth-provider';
import { signOut } from '@/features/auth/sign-out';
import { AccountDialog } from '@/features/account/components/account-dialog';
import { usePendingApprovals } from '@/features/approvals/use-pending-approvals';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useMemo, useState } from 'react';

export default function AppSidebar({
  navGroups,
  logoHref = '/dashboard/overview'
}: {
  navGroups?: NavGroup[];
  logoHref?: string;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useDashboardI18n();
  const [accountOpen, setAccountOpen] = useState(false);
  const configuredGroups = useMemo(() => navGroups ?? getNavGroups(t.nav), [navGroups, t]);
  const filteredGroups = useFilteredNavGroups(configuredGroups);
  // `/portal` is a prefix of `/portal/varieties`: only the longest matching link is active
  const activeLeafUrl = useMemo(
    () =>
      filteredGroups
        .flatMap((group) => group.items)
        .filter((item) => (item.items ?? []).length === 0 && isActivePath(pathname, item.url))
        .reduce<string | null>(
          (best, item) => (!best || item.url.length > best.length ? item.url : best),
          null
        ),
    [filteredGroups, pathname]
  );

  return (
    <Sidebar collapsible='icon'>
      <SidebarHeader>
        <SidebarMenu className='group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-1'>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href={logoHref} aria-label='Vietnam Seed Dashboard' />}
              size='lg'
              tooltip='Vietnam Seed'
            >
              <Image
                src='/vietnamseed-logo.jpg'
                alt='Vietnam Seed'
                width={263}
                height={193}
                className='size-8 shrink-0 rounded-md object-cover'
              />
              <span className='truncate font-semibold'>Vietnam Seed</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className='overflow-x-hidden'>
        {filteredGroups.map((group) => (
          <SidebarGroup key={group.label || 'ungrouped'} className='py-1'>
            {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
            <SidebarMenu className='group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-1'>
              {group.items.map((item) => (
                <NavMainItem
                  key={item.title}
                  item={item}
                  pathname={pathname}
                  activeLeafUrl={activeLeafUrl}
                />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu className='group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-1'>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size='lg'
                    className='data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground'
                  />
                }
              >
                <Icons.account className='size-4' />
                <div className='grid flex-1 text-left text-sm leading-tight'>
                  <span className='truncate font-semibold'>{user.name}</span>
                  <span className='truncate text-xs'>{user.email}</span>
                </div>
                <Icons.chevronsDown className='ml-auto size-4' />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className='w-(--anchor-width) min-w-56 rounded-lg'
                side='bottom'
                align='end'
                sideOffset={4}
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel className='truncate'>{user.email}</DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => setAccountOpen(true)}>
                    <Icons.settings className='mr-2 h-4 w-4' />
                    {t.account.menu}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => signOut(t.layout.signOutFailed)}>
                    <Icons.logout className='mr-2 h-4 w-4' />
                    {t.layout.signOut}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <AccountDialog open={accountOpen} onOpenChange={setAccountOpen} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function isActivePath(pathname: string, url: string) {
  return pathname === url || (url !== '/' && pathname.startsWith(`${url}/`));
}

// Children can nest (`/blog` and `/blog/categories`), so the longest matching url wins
function getActiveChildUrl(pathname: string, children: NavItem[]) {
  return children
    .filter((child) => isActivePath(pathname, child.url))
    .reduce<string | null>(
      (best, child) => (!best || child.url.length > best.length ? child.url : best),
      null
    );
}

function NavMainItem({
  item,
  pathname,
  activeLeafUrl
}: {
  item: NavItem;
  pathname: string;
  activeLeafUrl: string | null;
}) {
  const { state, isMobile } = useSidebar();
  const Icon = item.icon ? Icons[item.icon] : Icons.logo;
  const children = item.items ?? [];
  const activeChildUrl = getActiveChildUrl(pathname, children);
  const hasActiveChild = activeChildUrl !== null;
  const [isOpen, setIsOpen] = useState(item.isActive || hasActiveChild);
  const [wasActive, setWasActive] = useState(hasActiveChild);

  // Open the group when navigation lands on one of its pages, without forcing it to stay open
  if (hasActiveChild !== wasActive) {
    setWasActive(hasActiveChild);
    if (hasActiveChild) setIsOpen(true);
  }

  if (children.length === 0) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          render={<Link href={item.url} aria-label={item.title} />}
          tooltip={item.title}
          isActive={item.url === activeLeafUrl}
        >
          <Icon />
          <span>{item.title}</span>
        </SidebarMenuButton>
        {item.badge === 'pendingApprovals' && <PendingApprovalsBadge />}
      </SidebarMenuItem>
    );
  }

  // The icon rail hides sub-items, so a group opens its links in a menu to the right instead
  if (state === 'collapsed' && !isMobile) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                tooltip={item.title}
                isActive={hasActiveChild}
                className='data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground'
              />
            }
          >
            <Icon />
            <span>{item.title}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side='right'
            align='start'
            sideOffset={8}
            className='w-auto min-w-48'
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {children.map((child) => {
                const ChildIcon = child.icon ? Icons[child.icon] : null;
                const active = child.url === activeChildUrl;
                return (
                  <DropdownMenuItem
                    key={child.title}
                    render={
                      <Link
                        href={child.url}
                        aria-label={child.title}
                        aria-current={active ? 'page' : undefined}
                      />
                    }
                    className={active ? 'bg-accent text-accent-foreground font-medium' : undefined}
                  >
                    {ChildIcon && <ChildIcon />}
                    {child.title}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        type='button'
        tooltip={item.title}
        isActive={hasActiveChild && !isOpen}
        className='group/collapsible'
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        {item.icon && <Icon />}
        <span>{item.title}</span>
        <Icons.chevronRight
          className={cn('ml-auto transition-transform duration-200', isOpen && 'rotate-90')}
        />
      </SidebarMenuButton>
      {isOpen && (
        <SidebarMenuSub>
          {children.map((child) => (
            <SidebarMenuSubItem key={child.title}>
              <SidebarMenuSubButton
                render={<Link href={child.url} aria-label={child.title} />}
                isActive={child.url === activeChildUrl}
              >
                <span>{child.title}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  );
}

function PendingApprovalsBadge() {
  const { t } = useDashboardI18n();
  const { total } = usePendingApprovals();

  if (total === 0) return null;

  return (
    <SidebarMenuBadge
      aria-label={interpolate(t.approvals.waiting, { count: total })}
      className='bg-destructive rounded-full text-white peer-hover/menu-button:text-white peer-data-active/menu-button:text-white'
    >
      {total > 99 ? '99+' : total}
    </SidebarMenuBadge>
  );
}
