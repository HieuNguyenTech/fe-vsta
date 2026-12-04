import { Icons } from '@/components/icons';
import { buttonStyles } from './primitives';

/**
 * Runs when a result appears: brings it into view and moves the focus to it, so it is not missed.
 * Declared outside the components so that it does not run again on every render.
 */
function reveal(node: HTMLElement | null) {
  if (!node) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  node.focus({ preventScroll: true });
  node.scrollIntoView({
    behavior: reduced ? 'auto' : 'smooth',
    block: 'center'
  });
}

/** Takes the place of the form once the application is sent. */
export function MembershipSuccess({
  title,
  message,
  actionLabel,
  onAction
}: {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div
      ref={reveal}
      role='status'
      tabIndex={-1}
      className='animate-in fade-in zoom-in-95 flex min-h-[420px] flex-col items-center justify-center gap-4 rounded-[8px] border border-vsta-primary-300 bg-vsta-secondary-50 p-6 text-center duration-500 outline-none motion-reduce:animate-none'
    >
      <span className='relative flex size-24 items-center justify-center'>
        <span
          aria-hidden
          className='animate-vsta-ripple absolute inset-0 rounded-full bg-vsta-primary-400 motion-reduce:hidden'
        />
        <span className='animate-vsta-pop relative flex size-24 items-center justify-center rounded-full bg-vsta-primary-500 text-vsta-bg-50 motion-reduce:animate-none'>
          <svg aria-hidden viewBox='0 0 24 24' fill='none' className='size-12'>
            <path
              d='M5 12.5l4.5 4.5L19 7.5'
              pathLength={1}
              stroke='currentColor'
              strokeWidth={2.5}
              strokeLinecap='round'
              strokeLinejoin='round'
              className='animate-vsta-draw [stroke-dasharray:1] motion-reduce:animate-none'
            />
          </svg>
        </span>
      </span>
      <div className='animate-in fade-in slide-in-from-bottom-4 fill-mode-both flex flex-col gap-2 delay-500 duration-500 motion-reduce:animate-none'>
        <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>{title}</h2>
        <p className='max-w-[440px] text-[15px]/[1.6] text-vsta-fg-700'>{message}</p>
      </div>
      <button
        type='button'
        onClick={onAction}
        className={buttonStyles({
          className: 'animate-in fade-in fill-mode-both delay-700 duration-500'
        })}
      >
        {actionLabel}
      </button>
    </div>
  );
}

/** Shown inside the form, which keeps its values. */
export function MembershipError({ title, message }: { title: string; message: string }) {
  return (
    <div
      ref={reveal}
      role='alert'
      tabIndex={-1}
      className='animate-vsta-shake flex items-start gap-3 rounded-[8px] border-2 border-vsta-danger-600 bg-vsta-danger-600/10 p-4 outline-none motion-reduce:animate-none'
    >
      <span className='animate-vsta-pop flex size-10 shrink-0 items-center justify-center rounded-full bg-vsta-danger-600 text-vsta-bg-50 motion-reduce:animate-none'>
        <Icons.warning aria-hidden className='size-5' />
      </span>
      <div className='flex min-w-0 flex-col gap-0.5'>
        <p className='text-[15px]/[1.5] font-bold text-vsta-danger-600'>{title}</p>
        <p className='text-sm/[1.6] text-vsta-fg-900'>{message}</p>
      </div>
    </div>
  );
}
