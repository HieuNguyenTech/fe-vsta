import { parseVideoUrl } from '../video-url';

/** Cover of a video: its thumbnail, a yellow play button and the length of the video. */
export function VideoThumbnail({
  url,
  title,
  duration
}: {
  url: string;
  title: string;
  /** Like `12:40`; left out when unknown. */
  duration?: string;
}) {
  const { thumbnail, kind } = parseVideoUrl(url);

  return (
    <div className='bg-muted group/cover relative aspect-video w-full overflow-hidden rounded-xl'>
      {thumbnail && (
        // Remote thumbnail of the video host: no need to proxy it through the image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnail}
          alt={title}
          loading='lazy'
          className='absolute inset-0 size-full object-cover transition-transform duration-300 group-hover/cover:scale-105'
        />
      )}
      {kind === 'file' && (
        // The first frame of the file is the cover.
        <video
          src={`${url}#t=0.5`}
          preload='metadata'
          muted
          playsInline
          className='absolute inset-0 size-full object-cover transition-transform duration-300 group-hover/cover:scale-105'
        />
      )}
      <span className='absolute inset-0 flex items-center justify-center'>
        <span className='bg-vsta-accent-400 flex size-14 items-center justify-center rounded-full shadow-md transition-transform group-hover/cover:scale-110'>
          <svg
            aria-hidden
            viewBox='0 0 24 24'
            className='text-vsta-fg-950 size-6'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            strokeLinejoin='round'
          >
            <path d='M8 5.5v13l11-6.5z' />
          </svg>
        </span>
      </span>
      {duration && (
        <span className='absolute bottom-3 left-3 rounded-md bg-black/70 px-2 py-0.5 text-[13px] font-semibold text-white tabular-nums'>
          {duration}
        </span>
      )}
    </div>
  );
}
