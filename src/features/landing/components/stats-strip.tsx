import { Icons } from '@/components/icons';
import { formatOptionalCount } from '@/i18n/format';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import {
  getHomeLegalDocuments,
  getHomeMembers,
  getHomeResearchProjects,
  getVarietyTotal
} from '../server';
import { CountUp } from './count-up';
import { containerClass, Eyebrow, Responsive } from './primitives';

const STATS = [
  { id: 'varieties', icon: Icons.sprout },
  { id: 'documents', icon: Icons.scale },
  { id: 'members', icon: Icons.building },
  { id: 'projects', icon: Icons.flask }
] as const;

export async function StatsStrip() {
  const [locale, t, varieties, documents, members, projects] = await Promise.all([
    getLocale(),
    getDictionary(),
    getVarietyTotal(),
    getHomeLegalDocuments(),
    getHomeMembers(),
    getHomeResearchProjects()
  ]);
  const values = {
    varieties,
    documents: documents?.length,
    members: members?.meta.total,
    projects: projects?.length
  };

  return (
    <section id='thong-ke' className='scroll-mt-[74px] border-b border-vsta-bg-200 py-8 lg:py-10'>
      <div className={cn(containerClass, 'flex flex-col gap-4 lg:gap-6')}>
        <div>
          <h2>
            <Eyebrow>
              <Responsive full={t.home.stats.heading} short={t.home.stats.shortHeading} />
            </Eyebrow>
          </h2>
        </div>
        <ul className='grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6'>
          {STATS.map((stat) => (
            <li
              key={stat.id}
              className='flex flex-col items-start gap-3 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-5'
            >
              <span className='flex size-9 items-center justify-center rounded-[6px] bg-vsta-primary-100 text-vsta-primary-700'>
                <stat.icon className='size-5' />
              </span>
              <span className='text-[32px]/none font-bold text-vsta-primary-800'>
                {typeof values[stat.id] === 'number' ? (
                  <CountUp value={values[stat.id] as number} locale={locale} />
                ) : (
                  formatOptionalCount(values[stat.id], locale)
                )}
              </span>
              <span className='min-h-[45px] text-base/[1.4] font-bold text-vsta-fg-950'>
                <Responsive
                  full={t.home.stats.items[stat.id].label}
                  short={t.home.stats.items[stat.id].shortLabel}
                />
              </span>
              <span className='text-[13px]/[1.5] text-vsta-fg-700'>
                <Responsive
                  full={t.home.stats.items[stat.id].note}
                  short={t.home.stats.items[stat.id].shortNote}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
