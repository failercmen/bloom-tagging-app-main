import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { PAGE_SIZE, Pagination, slicePage } from "~/components/Pagination";
import { useAuth } from "~/lib/auth";
import { useI18n } from "~/lib/i18n";
import {
  pb,
  splitAnswers,
  type AssignmentRecord,
  type QuestionRecord,
} from "~/lib/pb";
import { savePendingQueue } from "~/lib/taggingQueue";

type SortColumn = "status" | "error" | "n";
type SortDir = "asc" | "desc";

function SortTh({
  label,
  title,
  active,
  dir,
  onClick,
}: {
  label: string;
  title?: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
}) {
  return (
    <th>
      <button
        type="button"
        className={`sort-th ${active ? "sort-th-active" : ""}`}
        title={title}
        onClick={onClick}
      >
        <span>{label}</span>
        <span className="sort-th-icon" aria-hidden>
          {active ? (dir === "asc" ? "↑" : "↓") : "↕"}
        </span>
      </button>
    </th>
  );
}

export default function TaggerListPage() {
  const user = useAuth();
  const userId = user?.id ?? "";
  const { t } = useI18n();
  const [assignments, setAssignments] = useState<AssignmentRecord[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sortColumn, setSortColumn] = useState<SortColumn>("error");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const rows = await pb.collection("assignments").getFullList<AssignmentRecord>({
          filter: `tagger = "${userId}"`,
          expand: "question",
          sort: "status,-id",
          batch: 200,
        });
        if (!cancelled) setAssignments(rows);
      } catch (err) {
        if (!cancelled) setError(String(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const progress = useMemo(() => {
    const total = assignments.length;
    const done = assignments.filter((a) => a.status === "done").length;
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  }, [assignments]);

  function toggleSort(column: SortColumn) {
    setPage(1);
    if (sortColumn === column) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      return;
    }
    setSortColumn(column);
    setSortDir(column === "status" ? "asc" : "desc");
  }

  const sorted = useMemo(() => {
    const rows = [...assignments];
    const mul = sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      const qa = a.expand?.question as QuestionRecord | undefined;
      const qb = b.expand?.question as QuestionRecord | undefined;

      if (sortColumn === "status") {
        if (a.status !== b.status) {
          const statusCmp = a.status === "pending" ? -1 : 1;
          return mul * statusCmp;
        }
        return (qb?.error_rate ?? 0) - (qa?.error_rate ?? 0);
      }

      if (sortColumn === "n") {
        const na = qa?.n_responses ?? -1;
        const nb = qb?.n_responses ?? -1;
        if (na !== nb) return mul * (na - nb);
        return (qb?.error_rate ?? 0) - (qa?.error_rate ?? 0);
      }

      const ea = qa?.error_rate ?? -1;
      const eb = qb?.error_rate ?? -1;
      if (ea !== eb) return mul * (ea - eb);
      if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
      return 0;
    });
    return rows;
  }, [assignments, sortColumn, sortDir]);

  const pendingOnly = useMemo(
    () => sorted.filter((a) => a.status === "pending"),
    [sorted],
  );
  const firstPending = pendingOnly[0];
  const pageRows = useMemo(() => slicePage(sorted, page), [sorted, page]);

  useEffect(() => {
    savePendingQueue(pendingOnly.map((a) => a.id));
  }, [pendingOnly]);

  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
    if (page > maxPage) setPage(maxPage);
  }, [sorted.length, page]);

  return (
    <main className="page space-y-5">
      <div className="panel">
        <div className="panel-body space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">
                {t("tagger.listTitle")}
              </h1>
              <p className="text-base-content/60">
                {t("tagger.progressSummary", progress)}
              </p>
            </div>
            {firstPending ? (
              <Link
                className="btn btn-primary btn-lg h-14 min-h-14 px-8 text-base font-bold"
                to={`/tagger/q/${firstPending.id}`}
              >
                {t("tagger.continue")}
              </Link>
            ) : null}
          </div>
          <progress
            className="progress progress-primary w-full"
            value={progress.pct}
            max={100}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
        </div>
      ) : null}

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <SortTh
                  label={t("tagger.status")}
                  active={sortColumn === "status"}
                  dir={sortDir}
                  onClick={() => toggleSort("status")}
                />
                <th>{t("tagger.question")}</th>
                <SortTh
                  label={t("tagger.errorRate")}
                  title={t("tagger.errorRateHint")}
                  active={sortColumn === "error"}
                  dir={sortDir}
                  onClick={() => toggleSort("error")}
                />
                <SortTh
                  label={t("tagger.responses")}
                  active={sortColumn === "n"}
                  dir={sortDir}
                  onClick={() => toggleSort("n")}
                />
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((a) => {
                const q = a.expand?.question as QuestionRecord | undefined;
                const options = splitAnswers(q?.answers);
                return (
                  <tr key={a.id} className="hover:bg-base-200/40 align-top">
                    <td className="w-28">
                      <span
                        className={`status-badge ${
                          a.status === "done" ? "badge-success" : "badge-warning"
                        }`}
                      >
                        {a.status === "done"
                          ? t("tagger.done")
                          : t("tagger.pending")}
                      </span>
                    </td>
                    <td className="max-w-2xl whitespace-normal">
                      <div className="font-medium">{q?.question || a.question}</div>
                      {options.length ? (
                        <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-sm text-base-content/70 sm:grid-cols-2">
                          {options.map((opt) => {
                            const correct = opt === q?.correct_answer;
                            return (
                              <li
                                key={opt}
                                className={
                                  correct
                                    ? "font-medium text-success"
                                    : undefined
                                }
                              >
                                <span className="mr-1 text-base-content/35">•</span>
                                {opt}
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}
                    </td>
                    <td className="tabular-nums">
                      {q ? `${Math.round((q.error_rate || 0) * 100)}%` : "—"}
                    </td>
                    <td className="tabular-nums">
                      {q?.n_responses ?? "—"}
                    </td>
                    <td className="text-right">
                      <Link
                        className="btn btn-sm btn-ghost"
                        to={`/tagger/q/${a.id}`}
                      >
                        {t("tagger.open")}
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!loading && assignments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-base-content/60">
                    {t("tagger.empty")}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={sorted.length} onChange={setPage} />
      </div>
    </main>
  );
}
