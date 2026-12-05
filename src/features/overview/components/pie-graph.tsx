'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { LabelList, Pie, PieChart } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { EmptyChart } from './empty-chart';
import type { MemberReport } from '../api/types';

export function PieGraph({ byField }: { byField: MemberReport['byField'] }) {
  const {
    t: { overview: t, members }
  } = useDashboardI18n();
  const data = byField.map(({ field, total }, index) => {
    const key: NonNullable<typeof field> | 'unknown' = field ?? 'unknown';
    return {
      field: key,
      total,
      fill: `var(--color-${key})`,
      color: `var(--chart-${(index % 5) + 1})`
    };
  });
  const chartConfig: ChartConfig = {
    total: { label: t.membersUnit },
    ...Object.fromEntries(
      data.map(({ field, color }) => [
        field,
        {
          label: field === 'unknown' ? t.unknownField : members.fields[field],
          color
        }
      ])
    )
  };

  return (
    <Card className='flex h-full flex-col'>
      <CardHeader className='items-center pb-0'>
        <CardTitle>{t.pieTitle}</CardTitle>
        <CardDescription>{t.pieDescription}</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-1 items-center justify-center pb-0'>
        {data.length === 0 ? (
          <EmptyChart message={t.empty} />
        ) : (
          <ChartContainer
            config={chartConfig}
            className='[&_.recharts-text]:fill-background mx-auto aspect-square max-h-[300px] min-h-[250px]'
          >
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey='field' hideLabel />} />
              <Pie
                data={data}
                nameKey='field'
                innerRadius={30}
                dataKey='total'
                radius={10}
                cornerRadius={8}
                paddingAngle={4}
              >
                <LabelList
                  dataKey='total'
                  stroke='none'
                  fontSize={12}
                  fontWeight={500}
                  fill='currentColor'
                  formatter={(value) => String(value ?? '')}
                />
              </Pie>
              <ChartLegend content={<ChartLegendContent nameKey='field' className='flex-wrap' />} />
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
