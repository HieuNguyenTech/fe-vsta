'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import React from 'react';

const chartData = [
  { month: 0, desktop: 342, mobile: 245 },
  { month: 1, desktop: 876, mobile: 654 },
  { month: 2, desktop: 512, mobile: 387 },
  { month: 3, desktop: 629, mobile: 521 },
  { month: 4, desktop: 458, mobile: 412 },
  { month: 5, desktop: 781, mobile: 598 },
  { month: 6, desktop: 394, mobile: 312 },
  { month: 7, desktop: 925, mobile: 743 },
  { month: 8, desktop: 647, mobile: 489 },
  { month: 9, desktop: 532, mobile: 476 },
  { month: 10, desktop: 803, mobile: 687 },
  { month: 11, desktop: 271, mobile: 198 }
];

const getChartConfig = (t: DashboardDictionary['overview']) =>
  ({
    desktop: {
      label: t.desktop,
      color: 'var(--chart-1)'
    },
    mobile: {
      label: t.mobile,
      color: 'var(--chart-2)'
    }
  }) satisfies ChartConfig;

export function AreaGraph() {
  const {
    t: { overview: t }
  } = useDashboardI18n();
  const chartConfig = getChartConfig(t);
  const data = chartData.map((item) => ({ ...item, month: t.months[item.month] }));
  const formatTick = (month: string) => t.shortMonths[t.months.indexOf(month)];

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {t.areaTitle}
          <Badge variant='outline'>
            <Icons.trendingUp />
            -5.2%
          </Badge>
        </CardTitle>
        <CardDescription>{t.areaDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig}>
          <AreaChart accessibilityLayer data={data}>
            <CartesianGrid vertical={false} strokeDasharray='3 3' />
            <XAxis
              dataKey='month'
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={formatTick}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <defs>
              <DottedBackgroundPattern config={chartConfig} />
            </defs>
            <Area
              dataKey='mobile'
              type='natural'
              fill='url(#dotted-background-pattern-mobile)'
              fillOpacity={0.4}
              stroke='var(--color-mobile)'
              stackId='a'
              strokeWidth={0.8}
            />
            <Area
              dataKey='desktop'
              type='natural'
              fill='url(#dotted-background-pattern-desktop)'
              fillOpacity={0.4}
              stroke='var(--color-desktop)'
              stackId='a'
              strokeWidth={0.8}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const DottedBackgroundPattern = ({ config }: { config: ChartConfig }) => {
  const items = Object.fromEntries(
    Object.entries(config).map(([key, value]) => [key, value.color])
  );
  return (
    <>
      {Object.entries(items).map(([key, value]) => (
        <pattern
          key={key}
          id={`dotted-background-pattern-${key}`}
          x='0'
          y='0'
          width='7'
          height='7'
          patternUnits='userSpaceOnUse'
        >
          <circle cx='5' cy='5' r='1.5' fill={value} opacity={0.5}></circle>
        </pattern>
      ))}
    </>
  );
};
