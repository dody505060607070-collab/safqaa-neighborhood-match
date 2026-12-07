import { SITE_URL } from './site';
export { SITE_URL } from './site';

/** Public, indexable pages. Everything else (accounts, dashboards, requests, admin) is noindex. */
export const PUBLIC_PATHS = ["/", "/welcome", "/about", "/legal", "/help/faq", "/partner", "/contract", "/contact", "/app", "/delete-account"] as const;

export const seo = (title: string, description: string, path?: (typeof PUBLIC_PATHS)[number]) => {
  const full = `${title} | صفقة SAFQA`;
  const meta: Array<Record<string, string>> = [
    { title: full },
    { name: "description", content: description },
    { property: "og:title", content: full },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
  if (!path) return { meta: [...meta, { name: "robots", content: "noindex, nofollow" }] };
  const url = `${SITE_URL}${path === "/" ? "" : path}`;
  return { meta: [...meta, { property: "og:url", content: url }], links: [{ rel: "canonical", href: url }] };
};
