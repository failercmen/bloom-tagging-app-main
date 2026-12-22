import { useEffect, useState } from "react";
import { useI18n } from "~/lib/i18n";
import {
  canTag,
  pb,
  type AssignmentRecord,
  type UserRecord,
} from "~/lib/pb";

type ProgressRow = {
  user: UserRecord;
  total: number;
  done: number;
  pending: number;
  pct: number;
  lastUpdated: string;
};

export default function AdminProgressPage() {
  const { t } = useI18n();
  const [rows, setRows] = useState<ProgressRow[]>([]);
  const [totals, setTotals] = useState({
    questions: 0,
    assignments: 0,
    taggers: 0,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [allUsers, assignments, questions] = await Promise.all([
          pb.collection("users").getFullList<UserRecord>({
            sort: "name",
            batch: 200,
          }),
          pb.collection("assignments").getFullList<AssignmentRecord>({
            batch: 200,
          }),
          pb.collection("questions").getList(1, 1),
        ]);
        const users = allUsers.filter((u) => canTag(u));

        const byUser = users.map((user) => {
          const mine = assignments.filter((a) => a.tagger === user.id);
          const done = mine.filter((a) => a.status === "done").length;
          const total = mine.length;
          const lastUpdated =
            mine
              .map((a) => a.updated)
              .sort()
              .at(-1) || "—";
          return {
            user,
            total,
            done,
            pending: total - done,
            pct: total ? Math.round((done / total) * 100) : 0,
            lastUpdated,
          };
        });

        if (!cancelled) {
          setRows(byUser);
          setTotals({
            questions: questions.totalItems,
            assignments: assignments.length,
            taggers: users.length,
          });
        }
      } catch (err) {
        if (!cancelled) setError(String(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-5">
      <header className="page-header">
        <h1>{t("admin.progressTitle")}</h1>
        <p>{t("admin.progressSubtitle")}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Summary label={t("admin.questions")} value={totals.questions} />
        <Summary label={t("admin.assignments")} value={totals.assignments} />
        <Summary label={t("admin.taggers")} value={totals.taggers} />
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
                <th>{t("admin.tagger")}</th>
                <th>{t("admin.done")}</th>
                <th>{t("admin.pending")}</th>
                <th>{t("admin.total")}</th>
                <th>{t("admin.pct")}</th>
                <th>{t("admin.lastUpdate")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.user.id} className="hover:bg-base-200/40">
                  <td>
                    <div className="font-medium">{row.user.name}</div>
                    <div className="text-sm text-base-content/60">
                      {row.user.email}
                    </div>
                  </td>
                  <td className="tabular-nums">{row.done}</td>
                  <td className="tabular-nums">{row.pending}</td>
                  <td className="tabular-nums">{row.total}</td>
                  <td className="min-w-36">
                    <div className="mb-1 text-sm font-medium tabular-nums">
                      {row.pct}%
                    </div>
                    <progress
                      className="progress progress-primary h-2 w-full"
                      value={row.pct}
                      max={100}
                    />
                  </td>
                  <td className="text-sm text-base-content/60">
                    {row.lastUpdated === "—"
                      ? "—"
                      : new Date(row.lastUpdated).toLocaleString()}
                  </td>
                </tr>
              ))}
              {!loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-base-content/60">
                    {t("admin.noTaggers")}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat-tile">
      <div className="label">{label}</div>
      <div className="value text-primary">{value}</div>
    </div>
  );
}
