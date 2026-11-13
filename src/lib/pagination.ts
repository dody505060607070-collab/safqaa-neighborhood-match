export const PAGE_SIZE = 20;
export function paginate<T>(items: readonly T[], requested: number, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(pages, Math.max(1, Math.floor(requested) || 1));
  return { page, pages, items: items.slice((page - 1) * size, page * size) };
}