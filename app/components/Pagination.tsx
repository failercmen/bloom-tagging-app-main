import { useI18n } from "~/lib/i18n";

export const PAGE_SIZE = 10;

export function pageCount(total: number, pageSize = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function slicePage<T>(
  items: T[],
  page: number,
  pageSize = PAGE_SIZE,
): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

export function Pagination({
  page,
  total,
  pageSize = PAGE_SIZE,
  onChange,
}: {
  page: number;
  total: number;
  pageSize?: number;
  onChange: (page: number) => void;
}) {
  const { t } = useI18n();
  if (total <= pageSize) return null;

  const pages = pageCount(total, pageSize);
  const safePage = Math.min(Math.max(1, page), pages);
  const from = (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300/70 px-4 py-3">
      <p className="text-sm text-base-content/60">
        {t("pagination.range", { from, to, total })}
      </p>
      <div className="join">
        <button
          type="button"
          className="btn btn-sm join-item btn-ghost"
          disabled={safePage <= 1}
          onClick={() => onChange(safePage - 1)}
        >
          {t("pagination.prev")}
        </button>
        <span className="btn btn-sm join-item btn-ghost pointer-events-none no-animation">
          {t("pagination.page", { page: safePage, pages })}
        </span>
        <button
          type="button"
          className="btn btn-sm join-item btn-ghost"
          disabled={safePage >= pages}
          onClick={() => onChange(safePage + 1)}
        >
          {t("pagination.next")}
        </button>
      </div>
    </div>
  );
}
