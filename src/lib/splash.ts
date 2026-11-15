/** Opening durations include the reading hold, but not the final crossfade. */
export function splashDuration(seen: boolean, reducedMotion: boolean) {
  if (reducedMotion) return 500;
  return seen ? 2600 : 6200;
}
export const SPLASH_FADE_MS = 600;
export const SPLASH_SEEN_KEY = 'safqa-opening-seen-v2';
/** The tagline types letter by letter once the logo has settled. */
export const TAGLINE_TYPING = { first: { start: 3500, step: 95 }, short: { start: 900, step: 60 } } as const;
