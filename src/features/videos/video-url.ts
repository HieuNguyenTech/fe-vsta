export type VideoSource =
  | { kind: 'youtube'; id: string; embedUrl: string; thumbnail: string }
  | { kind: 'vimeo'; id: string; embedUrl: string; thumbnail?: undefined }
  | { kind: 'file'; embedUrl: string; thumbnail?: undefined }
  | { kind: 'link'; embedUrl?: undefined; thumbnail?: undefined };

const YOUTUBE_ID = /^[\w-]{11}$/;

/** Tells what a pasted link is, and how to play it on the page. */
export function parseVideoUrl(value: string): VideoSource {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { kind: 'link' };
  }
  const host = url.hostname.replace(/^www\.|^m\./, '');

  let youtubeId: string | undefined;
  if (host === 'youtu.be') youtubeId = url.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, kind, id] = url.pathname.split('/');
    youtubeId =
      url.pathname === '/watch'
        ? (url.searchParams.get('v') ?? undefined)
        : ['embed', 'shorts', 'live'].includes(kind)
          ? id
          : undefined;
  }
  if (youtubeId && YOUTUBE_ID.test(youtubeId)) {
    return {
      kind: 'youtube',
      id: youtubeId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`,
      thumbnail: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
    };
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = url.pathname.split('/').find((part) => /^\d+$/.test(part));
    if (id) {
      return { kind: 'vimeo', id, embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1` };
    }
  }

  // A file kept by the backend's media library, or any link to a video file.
  const uploaded = /\/media\/[a-f\d]{24}\/file$/i.test(url.pathname);
  if (uploaded || /\.(mp4|webm|ogg|mov)$/i.test(url.pathname)) {
    return { kind: 'file', embedUrl: value };
  }
  return { kind: 'link' };
}
