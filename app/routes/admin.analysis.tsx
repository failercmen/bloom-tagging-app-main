import { useEffect, useMemo, useState } from "react";
import { useI18n } from "~/lib/i18n";
import {
  pb,
  type BloomTagRecord,
  type QuestionRecord,
  type UserRecord,
} from "~/lib/pb";
import {
  bloomOrdinal,
  meanErrorByBloom,
  pairwiseKappas,
  pearsonCorrelation,
  spearmanCorrelation,
  type BloomErrorPoint,
} from "~/lib/stats";

export default function AdminAnalysisPage() {
  const { t } = useI18n();
  const [tags, setTags] = useState<BloomTagRecord[]>([]);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [tagRows, questionRows, userRows] = await Promise.all([
          pb.collection("bloom_tags").getFullList<BloomTagRecord>({
            expand: "tagger,question",
            batch: 200,
          }),
          pb.collection("questions").getFullList<QuestionRecord>({
            batch: 200,
          }),
          pb.collection("users").getFullList<UserRecord>({ batch: 200 }),
        ]);
        if (!cancelled) {
          setTags(tagRows);
          setQuestions(questionRows);
          setUsers(userRows);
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

  const qMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions],
  );
  const nameOf = useMemo(() => {
    const map = new Map(users.map((u) => [u.id, u.name || u.email]));
    return (id: string) => map.get(id) || id;
  }, [users]);

  const byQuestion = useMemo(() => {
    const map = new Map<string, { taggerId: string; level: string }[]>();
    for (const tag of tags) {
      const qid =
        typeof tag.question === "string"
          ? tag.question
          : (tag.expand?.question as QuestionRecord | undefined)?.id;
      if (!qid || !tag.bloom_level) continue;
      const arr = map.get(qid) || [];
      arr.push({ taggerId: tag.tagger, level: tag.bloom_level });
      map.set(qid, arr);
    }
    return map;
  }, [tags]);

  const pairs = useMemo(
    () => pairwiseKappas(byQuestion, nameOf),
    [byQuestion, nameOf],
  );

  const multiTagged = useMemo(
    () => [...byQuestion.values()].filter((v) => v.length >= 2).length,
    [byQuestion],
  );

  const points: BloomErrorPoint[] = useMemo(() => {
    const out: BloomErrorPoint[] = [];
    for (const tag of tags) {
      const qid =
        typeof tag.question === "string"
          ? tag.question
          : (tag.expand?.question as QuestionRecord | undefined)?.id;
      const q =
        (tag.expand?.question as QuestionRecord | undefined) ||
        (qid ? qMap.get(qid) : undefined);
      const ord = bloomOrdinal(tag.bloom_level);
      if (!q || ord == null) continue;
      out.push({
        questionId: q.id,
        bloom: tag.bloom_level,
        bloomOrd: ord,
        errorRate: q.error_rate || 0,
      });
    }
    return out;
  }, [tags, qMap]);

  // One point per question using mean bloom ordinal across taggers
  const questionAgg = useMemo(() => {
    const map = new Map<string, { ords: number[]; error: number }>();
    for (const p of points) {
      const row = map.get(p.questionId) || {
        ords: [],
        error: p.errorRate,
      };
      row.ords.push(p.bloomOrd);
      row.error = p.errorRate;
      map.set(p.questionId, row);
    }
    return [...map.entries()].map(([id, row]) => ({
      id,
      meanBloom:
        row.ords.reduce((s, v) => s + v, 0) / Math.max(row.ords.length, 1),
      error: row.error,
    }));
  }, [points]);

  const pearson = useMemo(
    () =>
      pearsonCorrelation(
        questionAgg.map((r) => r.meanBloom),
        questionAgg.map((r) => r.error),
      ),
    [questionAgg],
  );
  const spearman = useMemo(
    () =>
      spearmanCorrelation(
        questionAgg.map((r) => r.meanBloom),
        questionAgg.map((r) => r.error),
      ),
    [questionAgg],
  );

  const byBloom = useMemo(() => meanErrorByBloom(points), [points]);
  const meanKappa = useMemo(() => {
    const vals = pairs.map((p) => p.kappa).filter((k): k is number => k != null);
    if (!vals.length) return null;
    return vals.reduce((s, v) => s + v, 0) / vals.length;
  }, [pairs]);

  function fmt(n: number | null, digits = 3) {
    if (n == null || Number.isNaN(n)) return "—";
    return n.toFixed(digits);
  }

  return (
    <div className="space-y-5">
      <header className="page-header">
        <h1>{t("analysis.title")}</h1>
        <p>{t("analysis.subtitle")}</p>
      </header>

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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-tile">
          <div className="label">{t("analysis.tagged")}</div>
          <div className="value text-primary">{tags.length}</div>
        </div>
        <div className="stat-tile">
          <div className="label">{t("analysis.multiTagged")}</div>
          <div className="value text-primary">{multiTagged}</div>
        </div>
        <div className="stat-tile">
          <div className="label">{t("analysis.meanKappa")}</div>
          <div className="value text-primary">{fmt(meanKappa)}</div>
        </div>
        <div className="stat-tile">
          <div className="label">{t("analysis.pairs")}</div>
          <div className="value text-primary">{pairs.length}</div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-body space-y-3">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              {t("analysis.kappaTitle")}
            </h2>
            <p className="text-sm text-base-content/60">{t("analysis.kappaHint")}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("analysis.pair")}</th>
                  <th title={t("analysis.nHint")}>N</th>
                  <th>{t("analysis.agreement")}</th>
                  <th>κ</th>
                </tr>
              </thead>
              <tbody>
                {pairs.map((p) => (
                  <tr key={`${p.taggerA}-${p.taggerB}`}>
                    <td className="font-medium">
                      {p.taggerA} × {p.taggerB}
                    </td>
                    <td className="tabular-nums" title={t("analysis.nHint")}>
                      {p.n}
                    </td>
                    <td className="tabular-nums">
                      {Math.round(p.agreement * 100)}%
                    </td>
                    <td className="tabular-nums font-semibold">{fmt(p.kappa)}</td>
                  </tr>
                ))}
                {!loading && pairs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-base-content/60">
                      {t("analysis.kappaEmpty")}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-body space-y-3">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              {t("analysis.corrTitle")}
            </h2>
            <p className="text-sm text-base-content/60">{t("analysis.corrHint")}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="metric-tile">
              <div className="label">{t("analysis.pearson")}</div>
              <div className="value">{fmt(pearson)}</div>
            </div>
            <div className="metric-tile">
              <div className="label">{t("analysis.spearman")}</div>
              <div className="value">{fmt(spearman)}</div>
            </div>
            <div className="metric-tile">
              <div className="label" title={t("analysis.nHint")}>
                N
              </div>
              <div className="value">{questionAgg.length}</div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("tagger.bloomLevel")}</th>
                  <th title={t("analysis.nHint")}>N</th>
                  <th>{t("tagger.errorRate")}</th>
                </tr>
              </thead>
              <tbody>
                {byBloom.map((row) => (
                  <tr key={row.level}>
                    <td className="font-medium">{t(`bloom.${row.level}`)}</td>
                    <td className="tabular-nums">{row.n}</td>
                    <td className="tabular-nums">
                      {row.meanError == null
                        ? "—"
                        : `${Math.round(row.meanError * 100)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
