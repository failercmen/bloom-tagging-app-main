import { useState } from "react";
import { importQuestionsCsv, type ImportResult } from "~/lib/csvImport";
import { useI18n } from "~/lib/i18n";

export default function AdminImportPage() {
  const { t } = useI18n();
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onFile(file: File | null) {
    if (!file) return;
    setFileName(file.name);
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const text = await file.text();
      const imported = await importQuestionsCsv(text);
      setResult(imported);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <header className="page-header">
        <h1>{t("admin.importTitle")}</h1>
        <p>{t("admin.importSubtitle")}</p>
      </header>

      <div className="panel">
        <div className="panel-body space-y-4">
          <label className="flex cursor-pointer flex-col items-start gap-3 rounded-2xl border border-dashed border-primary/30 bg-primary/5 px-5 py-8 transition hover:border-primary/50 hover:bg-primary/10">
            <span className="text-sm font-semibold text-primary">
              {t("admin.csvFile")}
            </span>
            <input
              type="file"
              className="file-input file-input-bordered file-input-primary w-full max-w-md"
              accept=".csv,text/csv"
              onChange={(e) => onFile(e.target.files?.[0] || null)}
            />
            {fileName ? (
              <p className="text-sm text-base-content/60">
                {t("admin.selected", { name: fileName })}
              </p>
            ) : (
              <p className="text-sm text-base-content/50">
                questions_for_human_review.csv
              </p>
            )}
          </label>
          {loading ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="loading loading-spinner loading-sm text-primary" />
              {t("admin.importing")}
            </div>
          ) : null}
          {error ? (
            <div role="alert" className="alert alert-error">
              <span>{error}</span>
            </div>
          ) : null}
          {result ? (
            <div className="space-y-2">
              <div role="alert" className="alert alert-success">
                <span>
                  {t("admin.importSuccess", {
                    questions: result.questions,
                    courses: result.courses,
                    quizzes: result.quizzes,
                  })}
                </span>
              </div>
              {result.errors.length ? (
                <details className="collapse collapse-arrow border border-error/30 bg-error/5">
                  <summary className="collapse-title font-medium text-error">
                    {t("admin.importErrors", { count: result.errors.length })}
                  </summary>
                  <div className="collapse-content">
                    <ul className="list-disc pl-5 text-sm">
                      {result.errors.slice(0, 30).map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  </div>
                </details>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
