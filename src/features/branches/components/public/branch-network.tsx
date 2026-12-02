import { getDictionary, getLocale } from '@/i18n/server';
import { localePath } from '@/i18n/routes';
import { getPublicBranches } from '../../server';
import { BranchNetworkList } from './branch-network-list';

export async function BranchNetwork() {
  const [{ memberPage: t }, branches, locale] = await Promise.all([
    getDictionary(),
    getPublicBranches(),
    getLocale()
  ]);

  if (!branches.length) {
    return <p className='text-[15px] text-vsta-fg-700'>{t.branches.empty}</p>;
  }

  const totalMembers = branches.reduce((total, branch) => total + branch.memberCount, 0);

  return (
    <div className='flex flex-col gap-7'>
      <div className='grid gap-3 sm:grid-cols-2'>
        <Stat value={branches.length} label={t.branches.totalBranches} />
        <Stat value={totalMembers} label={t.branches.totalMembers} />
      </div>

      <section className='flex flex-col gap-3' aria-labelledby='branch-list-title'>
        <h2 id='branch-list-title' className='text-xl font-bold text-vsta-fg-950'>
          {t.branches.listTitle}
        </h2>
        <BranchNetworkList
          branches={branches}
          branchPath={localePath(locale, 'members.branches')}
          labels={{
            search: t.branches.search,
            searchPlaceholder: t.branches.searchPlaceholder,
            noResults: t.branches.noResults,
            details: t.branches.details,
            memberCount: t.branches.memberCount
          }}
        />
      </section>

      <aside className='rounded-[10px] bg-vsta-bg-100 p-5'>
        <h2 className='font-bold text-vsta-fg-950'>{t.branches.roleTitle}</h2>
        <p className='mt-2 text-sm leading-6 text-vsta-fg-800'>{t.branches.roleDescription}</p>
      </aside>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className='rounded-[10px] border border-vsta-bg-300 bg-vsta-bg-50 px-4 py-3'>
      <p className='text-2xl font-bold text-vsta-primary-800'>{value}</p>
      <p className='text-xs text-vsta-fg-700'>{label}</p>
    </div>
  );
}
