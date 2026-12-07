/**
 * Public links for the store listings. A store link stays null until that
 * store page is really live, so the site shows «قريبًا» instead of a dead link.
 */
import { SITE_URL } from './site';
export const SITE = SITE_URL;
export const SUPPORT_WHATSAPP = import.meta.env['VITE_SUPPORT_WHATSAPP'] || '';
export const APP_ID = "com.safqa.app";
export const STORE_LINKS: { android: string | null; ios: string | null } = {
  // Fill in once published: `https://play.google.com/store/apps/details?id=${APP_ID}`
  android: null,
  // Fill in once published: https://apps.apple.com/app/id<number>
  ios: null,
};
export const SUPPORT_URL = `${SITE}/contact`;
export const PRIVACY_URL = `${SITE}/legal`;
export const DOWNLOAD_URL = `${SITE}/app`;

export type Platform = "android" | "ios" | "other";
/** Which store fits this device (iPadOS reports itself as a Mac with touch). */
export function platformOf(userAgent: string, touchPoints = 0): Platform {
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && touchPoints > 1)) return "ios";
  return "other";
}
/** The live store page for this device, or null when it is not published yet. */
export function storeLinkFor(p: Platform, links = STORE_LINKS): string | null {
  return p === "android" ? links.android : p === "ios" ? links.ios : null;
}
