/** Opening durations include the reading hold, but not the final crossfade. */
export function splashDuration(seen: boolean, reducedMotion: boolean) {
  if (reducedMotion) return 500;
  return seen ? 1000 : 4400;
}
export const SPLASH_FADE_MS = 350;
export const SPLASH_SEEN_KEY = 'safqa-opening-seen-v1';