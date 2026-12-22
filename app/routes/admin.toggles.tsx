import { useEffect, useState } from "react";
import { useI18n } from "~/lib/i18n";
import { pb, type ToggleDefRecord } from "~/lib/pb";

function slugify(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
}

export default function AdminTogglesPage() {
  const { t } = useI18n();
  const [rows, setRows] = useState<ToggleDefRecord[]>([]);
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    const list = await pb.collection("toggles").getFullList<ToggleDefRecord>({
      sort: "sort,label",
      batch: 200,
    });
    setRows(list);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await refresh();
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

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) return;
    setSaving(true);
    setError("");
    setOk("");
    try {
      const key = slugify(trimmed) || `toggle_${Date.now()}`;
      const maxSort = rows.reduce((m, r) => Math.max(m, r.sort || 0), -1);
      await pb.collection("toggles").create({
        key,
        label: trimmed,
        active: true,
        sort: maxSort + 1,
      });
      setLabel("");
      setOk(t("admin.togglesCreated"));
      await refresh();
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  }

  async function setActive(row: ToggleDefRecord, active: boolean) {
    setError("");
    setOk("");
    try {
      await pb.collection("toggles").update(row.id, { active });
      setRows((prev) =>
        prev.map((r) => (r.id === row.id ? { ...r, active } : r)),
      );
    } catch (err) {
      setError(String(err));
    }
  }

  async function rename(row: ToggleDefRecord, nextLabel: string) {
    const trimmed = nextLabel.trim();
    if (!trimmed || trimmed === row.label) return;
    setError("");
    try {
      const updated = await pb
        .collection("toggles")
        .update<ToggleDefRecord>(row.id, { label: trimmed });
      setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r)));
    } catch (err) {
      setError(String(err));
    }
  }

  async function remove(row: ToggleDefRecord) {
    if (!window.confirm(t("admin.togglesDeleteConfirm", { label: row.label }))) {
      return;
    }
    setError("");
    setOk("");
    try {
      await pb.collection("toggles").delete(row.id);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      setOk(t("admin.togglesDeleted"));
    } catch (err) {
      setError(String(err));
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="page-header">
        <h1>{t("admin.togglesTitle")}</h1>
        <p>{t("admin.togglesSubtitle")}</p>
      </header>

      {error ? (
        <div role="alert" className="alert alert-error text-sm">
          <span>{error}</span>
        </div>
      ) : null}
      {ok ? (
        <div role="alert" className="alert alert-success text-sm">
          <span>{ok}</span>
        </div>
      ) : null}

      <section className="panel">
        <div className="panel-body space-y-3">
          <h2 className="text-lg font-extrabold tracking-tight">
            {t("admin.togglesAdd")}
          </h2>
          <form onSubmit={onCreate} className="flex flex-wrap gap-2">
            <input
              className="input input-bordered w-full max-w-md"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t("admin.togglesLabelPlaceholder")}
            />
            <button
              className="btn btn-primary"
              type="submit"
              disabled={saving || !label.trim()}
            >
              {saving ? (
                <span className="loading loading-spinner loading-sm" />
              ) : null}
              {t("admin.togglesCreate")}
            </button>
          </form>
        </div>
      </section>

      <section className="panel overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t("admin.togglesActive")}</th>
              <th>{t("admin.togglesLabel")}</th>
              <th>{t("admin.togglesKey")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <input
                    type="checkbox"
                    className="toggle toggle-primary toggle-sm"
                    checked={Boolean(row.active)}
                    onChange={(e) => setActive(row, e.target.checked)}
                    aria-label={t("admin.togglesActiveAria", {
                      label: row.label,
                    })}
                  />
                </td>
                <td>
                  <input
                    className="input input-bordered input-sm w-full min-w-48"
                    defaultValue={row.label}
                    onBlur={(e) => rename(row, e.target.value)}
                  />
                </td>
                <td className="font-mono text-xs text-base-content/60">
                  {row.key}
                </td>
                <td className="text-right">
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs text-error"
                    onClick={() => remove(row)}
                  >
                    {t("admin.togglesDelete")}
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-base-content/60">
                  {t("admin.togglesEmpty")}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}
