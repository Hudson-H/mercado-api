export function paginate<T extends { id?: string }>(
  items: T[],
  take: number,
  cursor?: string,
): T[] {
  const start = cursor ? items.findIndex((item) => item.id === cursor) + 1 : 0;

  return items.slice(start, start + take + 1);
}
