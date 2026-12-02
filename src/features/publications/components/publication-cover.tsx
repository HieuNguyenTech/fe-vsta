import { cn } from '@/lib/utils';
import type { PublicationKind } from '../kinds';

/** Cover of a publication: its image, or a plain VSTA cover while it has none. */
export function PublicationCover({
  url,
  title,
  kind,
  className
}: {
  url?: string;
  title: string;
  kind: PublicationKind;
  className?: string;
}) {
  if (url) {
    return (
      // Uploaded to the backend, whose host differs between environments.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={title}
        loading='lazy'
        className={cn('aspect-[3/4] rounded-md bg-vsta-bg-200 object-cover', className)}
      />
    );
  }

  const special = kind === 'special';
  return (
    <div
      aria-hidden
      className={cn(
        'flex aspect-[3/4] flex-col justify-end gap-1.5 rounded-md p-[10%]',
        special
          ? 'bg-vsta-accent-400 text-vsta-primary-900'
          : kind === 'report' || kind === 'reference'
            ? 'bg-vsta-primary-700 text-white'
            : 'bg-vsta-primary-900 text-white',
        className
      )}
    >
      <span
        className={cn('h-[3px] w-[28%]', special ? 'bg-vsta-primary-900' : 'bg-vsta-accent-400')}
      />
      <span className='text-[0.6em] font-semibold tracking-wider'>VSTA</span>
    </div>
  );
}
