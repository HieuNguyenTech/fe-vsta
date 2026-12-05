'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { Bar, BarChart, XAxis } from 'recharts';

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

const getChartConfig = (t: DashboardDictionary['overview']) =>
  ({
    posts: {
      label: t.posts,
      color: 'var(--chart-1)'
    },
    events: {
      label: t.events,
      color: 'var(--chart-2)'
    }
  }) satisfies ChartConfig;

export function BarGraph({
  posts,
  events
}: {
  /** `null` when the user may not read them. */
  posts: MonthCount[] | null;
  events: MonthCount[] | null;
}) {
  const {
    t: { overview: t }
  } = useDashboardI18n();
  const chartConfig = getChartConfig(t);
  const data = (posts ?? events ?? []).map(({ month }, index) => ({
    month: monthLabels(month, t).full,
    short: monthLabels(month, t).short,
    posts: posts?.[index]?.total,
    events: events?.[index]?.total
  }));
  const isEmpty = data.every((item) => !item.posts && !item.events);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.barTitle}</CardTitle>
        <CardDescription>{t.barDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {isEmpty ? (
          <EmptyChart message={t.empty} />
        ) : (
          <ChartContainer config={chartConfig}>
            <BarChart accessibilityLayer data={data}>
              <rect
                x='0'
                y='0'
                width='100%'
                height='85%'
                fill='url(#default-multiple-pattern-dots)'
              />
              <defs>
                <DottedBackgroundPattern />
              </defs>
              <XAxis dataKey='short' tickLine={false} tickMargin={10} axisLine={false} />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    indicator='dashed'
                    labelFormatter={(_, payload) => payload[0]?.payload.month}
                  />
                }
              />
              {posts && (
                <Bar
                  dataKey='posts'
                  fill='var(--color-posts)'
                  shape={<CustomHatchedBar isHatched={false} />}
                  radius={4}
                />
              )}
              {events && (
                <Bar
                  dataKey='events'
                  fill='var(--color-events)'
                  shape={<CustomHatchedBar />}
                  radius={4}
                />
              )}
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

const CustomHatchedBar = (
  props: React.SVGProps<SVGRectElement> & {
    dataKey?: string;
    isHatched?: boolean;
  }
) => {
  const { fill, x, y, width, height, dataKey } = props;

  const isHatched = props.isHatched ?? true;

  return (
    <>
      <rect
        rx={4}
        x={x}
        y={y}
        width={width}
        height={height}
        stroke='none'
        fill={isHatched ? `url(#hatched-bar-pattern-${dataKey})` : fill}
      />
      <defs>
        <pattern
          key={dataKey}
          id={`hatched-bar-pattern-${dataKey}`}
          x='0'
          y='0'
          width='5'
          height='5'
          patternUnits='userSpaceOnUse'
          patternTransform='rotate(-45)'
        >
          <rect width='10' height='10' opacity={0.5} fill={fill}></rect>
          <rect width='1' height='10' fill={fill}></rect>
        </pattern>
      </defs>
    </>
  );
};
const DottedBackgroundPattern = () => {
  return (
    <pattern
      id='default-multiple-pattern-dots'
      x='0'
      y='0'
      width='10'
      height='10'
      patternUnits='userSpaceOnUse'
    >
      <circle className='dark:text-muted/40 text-muted' cx='2' cy='2' r='1' fill='currentColor' />
    </pattern>
  );
};
