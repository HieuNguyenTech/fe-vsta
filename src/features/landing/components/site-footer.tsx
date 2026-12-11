import Link from 'next/link';
import { Icons } from '@/components/icons';
import { getAboutPages } from '@/features/introduction/server';
import { getSiteInfo } from '@/features/settings/server';
import { SOCIAL_LABELS, type SocialIcon } from '@/features/settings/social-links';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { NO_PAGE } from '../constants/navigation';
import { ContactDetails } from './contact-details';
import { LegalFileDialog } from './legal-file-dialog';
import { Logo } from './logo';
import { containerClass, focusRing } from './primitives';

const COLUMNS = [
  {
    id: 'association',
    links: [
      // The "about" pages are listed before these.
      { id: 'contact', route: 'contact' }
    ]
  },
  {
    id: 'data',
    links: [
      { id: 'lookup', route: 'varieties' },
      { id: 'legal', route: 'legal.library' },
      { id: 'science', route: 'science' },
      { id: 'media', route: 'library.photos' }
    ]
  },
  {
    id: 'members',
    links: [
      { id: 'directory', route: 'members.directory' },
      { id: 'branches', route: 'members.branches' },
      { id: 'benefits', route: 'members.benefits' },
      { id: 'join', route: 'members.join' }
    ]
  }
] as const;

const SOCIAL_ICON: Record<SocialIcon, typeof Icons.mail> = {
  facebook: Icons.brandFacebook,
  youtube: Icons.brandYoutube,
  tiktok: Icons.brandTiktok,
  instagram: Icons.brandInstagram,
  linkedin: Icons.brandLinkedin,
  zalo: Icons.chat,
  email: Icons.mail,
  phone: Icons.phone,
  website: Icons.globe
};

const linkClass = cn('rounded-[4px] hover:text-vsta-accent-400 hover:underline', focusRing);

const COMPANY_URL = 'https://goldseedtech.vn/';
const COMPANY_NAMES = ['Công ty TNHH Công nghệ Hạt Vàng', 'Golden Seed Technology Co., Ltd.'];

/** Links only the company name inside the copyright line; the rest stays plain text. */
function linkCompanyName(text: string) {
  const name = COMPANY_NAMES.find((candidate) => text.includes(candidate));
  if (!name) return text;
  const start = text.indexOf(name);
  return (
    <>
      {text.slice(0, start)}
      <a href={COMPANY_URL} target='_blank' rel='noopener noreferrer' className={linkClass}>
        {name}
      </a>
      {text.slice(start + name.length)}
    </>
  );
}

export async function SiteFooter() {
  const [locale, { common }, aboutPages, info] = await Promise.all([
    getLocale(),
    getDictionary(),
    getAboutPages(),
    getSiteInfo()
  ]);
  const t = common.footer;
  const aboutLinks = aboutPages.map((page) => ({
    label: page.name[locale],
    href: `${localePath(locale, 'about')}/${page.slug[locale]}`
  }));
  const socials = info.socialLinks.map((link) => ({
    label: link.icon === 'phone' ? t.phoneLabel : SOCIAL_LABELS[link.icon],
    icon: SOCIAL_ICON[link.icon],
    href: link.href || NO_PAGE
  }));

  return (
    <footer className='bg-vsta-primary-700 text-sm/[1.6]'>
      <div className='h-1 bg-vsta-accent-500' />
      <div className='h-1 bg-vsta-primary-500' />
      <div className={cn(containerClass, 'flex flex-col gap-8 pt-10 pb-6 lg:gap-10 lg:pt-14')}>
        <div className='flex flex-col gap-8 lg:flex-row lg:gap-12'>
          <div className='flex flex-col gap-4 lg:w-[376px] lg:shrink-0'>
            <Logo theme='dark' />
            <p className='text-base/[1.4] font-bold text-vsta-accent-200'>{info.slogan}</p>
            <p className='text-vsta-bg-200'>{info.about}</p>
            <div className='flex gap-2'>
              {socials.map((social, index) => (
                <a
                  key={index}
                  href={social.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  aria-label={social.label}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full border border-vsta-primary-500 text-vsta-bg-100 transition-colors hover:bg-vsta-primary-600',
                    focusRing
                  )}
                >
                  <social.icon className='size-4' />
                </a>
              ))}
            </div>
          </div>
          <div className='flex flex-1 flex-col gap-6 lg:flex-row lg:justify-between lg:gap-8 lg:self-start xl:pl-20'>
            {COLUMNS.map((column) => (
              <nav
                key={column.id}
                aria-label={t.columns[column.id].title}
                className='flex flex-col gap-3'
              >
                <h2 className='text-xs/[1.4] font-semibold tracking-[2px] text-vsta-accent-400 uppercase'>
                  {t.columns[column.id].title}
                </h2>
                <ul className='flex flex-col gap-3 text-vsta-bg-200'>
                  {[
                    ...(column.id === 'association' ? aboutLinks : []),
                    ...column.links.map((link) => ({
                      label: (t.columns[column.id].links as Record<string, string>)[link.id],
                      href: localePath(locale, link.route)
                    }))
                  ].map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <ContactDetails
          className='border-t border-vsta-primary-500 pt-6 text-vsta-bg-100'
          iconClassName='text-vsta-accent-400'
        />

        <div className='flex flex-col gap-2 border-t border-vsta-primary-500 pt-4 text-[13px]/[1.5] text-vsta-bg-300 lg:flex-row lg:justify-between'>
          <p>{linkCompanyName(info.copyright)}</p>
          <p>
            {(['terms', 'privacy'] as const).map((kind, index) => (
              <span key={kind}>
                {index > 0 && ' · '}
                {info.legalFiles[kind] ? (
                  <LegalFileDialog
                    label={t[kind]}
                    url={info.legalFiles[kind]}
                    className={cn(linkClass, 'cursor-pointer')}
                  />
                ) : (
                  <a href={NO_PAGE} className={linkClass}>
                    {t[kind]}
                  </a>
                )}
              </span>
            ))}
          </p>
        </div>
      </div>
    </footer>
  );
}
