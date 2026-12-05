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
import { EmptyChart } from './empty-chart';
import type { MonthCount } from '../api/types';
import { monthLabels } from '../month-label';
import React from 'react';

const getChartConfig = (t: DashboardDictionary['overview']) =>
  ({
    applications: {
      label: t.applications,
      color: 'var(--chart-1)'
    },
    approvals: {
      label: t.approved,
      color: 'var(--chart-2)'
    }
  }) satisfies ChartConfig;

export function AreaGraph({
  applications,
  approvals
}: {
  applications: MonthCount[];
  approvals: MonthCount[];
}) {
  const {
    t: { overview: t }
  } = useDashboardI18n();
  const chartConfig = getChartConfig(t);
  const data = applications.map(({ month, total }, index) => ({
    month: monthLabels(month, t).full,
    applications: total,
    approvals: approvals[index]?.total ?? 0
  }));
  const shortByFull = new Map(
    applications.map(({ month }) => [monthLabels(month, t).full, monthLabels(month, t).short])
  );
  const isEmpty = data.every((item) => !item.applications && !item.approvals);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.areaTitle}</CardTitle>
        <CardDescription>{t.areaDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {isEmpty ? (
          <EmptyChart message={t.empty} />
        ) : (
          <ChartContainer config={chartConfig}>
            <AreaChart accessibilityLayer data={data}>
              <CartesianGrid vertical={false} strokeDasharray='3 3' />
              <XAxis
                dataKey='month'
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(month: string) => shortByFull.get(month) ?? month}
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <defs>
                <DottedBackgroundPattern config={chartConfig} />
              </defs>
              {/* Not stacked: an approved application is also counted as an application. */}
              <Area
                dataKey='applications'
                type='monotone'
                fill='url(#dotted-background-pattern-applications)'
                fillOpacity={0.4}
                stroke='var(--color-applications)'
                strokeWidth={0.8}
              />
              <Area
                dataKey='approvals'
                type='monotone'
                fill='url(#dotted-background-pattern-approvals)'
                fillOpacity={0.4}
                stroke='var(--color-approvals)'
                strokeWidth={0.8}
              />
            </AreaChart>
          </ChartContainer>
        )}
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
