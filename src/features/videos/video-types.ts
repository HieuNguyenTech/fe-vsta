/** What a video is about; the same list as the backend. */
export const VIDEO_TYPES = ['report', 'event', 'technical', 'training', 'other'] as const;
export type VideoType = (typeof VIDEO_TYPES)[number];

/** `?type=` of the list: a listed type, or undefined for "all". */
export function parseVideoType(value: string | string[] | undefined) {
  const text = Array.isArray(value) ? value[0] : value;
  return VIDEO_TYPES.find((type) => type === text);
}
