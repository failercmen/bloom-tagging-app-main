const STORAGE_KEY = "bloom-tagging-pending-queue";

export function savePendingQueue(ids: string[]) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function readPendingQueue(): string[] | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : null;
  } catch {
    return null;
  }
}

/** Order pending assignments using saved list order, then leftovers. */
export function orderPendingQueue<T extends { id: string }>(
  pending: T[],
  preferredIds: string[] | null,
): T[] {
  if (!preferredIds?.length) return pending;
  const byId = new Map(pending.map((row) => [row.id, row]));
  const ordered: T[] = [];
  for (const id of preferredIds) {
    const row = byId.get(id);
    if (row) {
      ordered.push(row);
      byId.delete(id);
    }
  }
  for (const row of byId.values()) ordered.push(row);
  return ordered;
}
