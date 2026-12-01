'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useInfobar, type InfobarContent } from '@/components/ui/infobar';
import { cn } from '@/lib/utils';
import { useDashboardI18n } from '@/i18n/dashboard/provider';

interface InfoButtonProps extends Omit<React.ComponentProps<typeof Button>, 'content'> {
  content: InfobarContent;
  variant?: 'default' | 'ghost' | 'outline' | 'secondary' | 'destructive' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function InfoButton({
  content,
  className,
  variant = 'ghost',
  size = 'icon',
  ...props
}: InfoButtonProps) {
  const { setContent, setOpen } = useInfobar();
  const { t } = useDashboardI18n();

  // Set content on mount so the infobar has it ready, but don't force it open
  const onMount = React.useEffectEvent(() => setContent(content));

  React.useEffect(() => {
    onMount();
  }, []);

  const handleClick: React.ComponentProps<typeof Button>['onClick'] = (e) => {
    setContent(content);
    setOpen(true);
    props.onClick?.(e);
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={cn('shrink-0', className)}
      onClick={handleClick}
      aria-label={t.info.show}
      {...props}
    >
      <Icons.info className='h-4 w-4' />
      <span className='sr-only'>{t.info.show}</span>
    </Button>
  );
}
