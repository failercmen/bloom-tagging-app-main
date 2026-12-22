import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { TaggingTour } from "~/components/TaggingTour";
import { useAuth } from "~/lib/auth";
import { BLOOM_LEVELS, type BloomLevel } from "~/lib/bloom";
import { useI18n } from "~/lib/i18n";
import {
  pb,
  splitAnswers,
  type AssignmentRecord,
  type BloomTagRecord,
  type QuestionRecord,
  type ToggleDefRecord,
  type ToggleValueRecord,
} from "~/lib/pb";
import {
  orderPendingQueue,
  readPendingQueue,
  savePendingQueue,
} from "~/lib/taggingQueue";

export default function TaggerQuestionPage() {
  const { assignmentId = "" } = useParams();
  const user = useAuth();
  const userId = user?.id ?? "";
  const navigate = useNavigate();
  const { t } = useI18n();

  const [assignment, setAssignment] = useState<AssignmentRecord | null>(null);
  const [allAssignments, setAllAssignments] = useState<AssignmentRecord[]>([]);
  const [bloom, setBloom] = useState<BloomTagRecord | null>(null);
  const [level, setLevel] = useState<BloomLevel | "">("");
  const [notes, setNotes] = useState("");
  const [toggleDefs, setToggleDefs] = useState<ToggleDefRecord[]>([]);
  const [toggleValues, setToggleValues] = useState<
    Record<string, ToggleValueRecord | undefined>
  >({});
  const [toggleOn, setToggleOn] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const listCache = useRef<AssignmentRecord[]>([]);

  useEffect(() => {
    listCache.current = allAssignments;
  }, [allAssignments]);

  useEffect(() => {
    if (!userId || !assignmentId) return;

    let cancelled = false;
    setLoading(true);
    setError("");
    setAssignment(null);
    setBloom(null);
    setLevel("");
    setNotes("");
    setToggleValues({});
    setToggleOn({});

    (async () => {
      try {
        const cached = listCache.current;
        const needList =
          cached.length === 0 || !cached.some((a) => a.tagger === userId);

        const [current, list, defs] = await Promise.all([
          pb.collection("assignments").getOne<AssignmentRecord>(assignmentId, {
            expand: "question",
          }),
          needList
            ? pb.collection("assignments").getFullList<AssignmentRecord>({
                filter: `tagger = "${userId}"`,
                expand: "question",
                sort: "id",
                batch: 200,
              })
            : Promise.resolve(cached),
          pb.collection("toggles").getFullList<ToggleDefRecord>({
            filter: "active = true",
            sort: "sort,label",
            batch: 50,
          }),
        ]);
        if (cancelled) return;

        setAssignment(current);
        if (needList) setAllAssignments(list);
        setToggleDefs(defs);

        const [bloomRows, valueRows] = await Promise.all([
          pb.collection("bloom_tags").getFullList<BloomTagRecord>({
            filter: `assignment = "${current.id}"`,
            batch: 5,
          }),
          defs.length
            ? pb.collection("toggle_values").getFullList<ToggleValueRecord>({
                filter: `assignment = "${current.id}"`,
                batch: 50,
              })
            : Promise.resolve([] as ToggleValueRecord[]),
        ]);
        if (cancelled) return;

        const existing = bloomRows[0] || null;
        setBloom(existing);
        setLevel((existing?.bloom_level as BloomLevel) || "");
        setNotes(existing?.notes || "");

        const byToggle: Record<string, ToggleValueRecord | undefined> = {};
        const onMap: Record<string, boolean> = {};
        for (const def of defs) {
          const row = valueRows.find((v) => v.toggle === def.id);
          byToggle[def.id] = row;
          onMap[def.id] = Boolean(row?.on);
        }
        setToggleValues(byToggle);
        setToggleOn(onMap);
      } catch (err) {
        if (!cancelled) {
          setError(String(err));
          setAssignment(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [assignmentId, userId]);

  const question = assignment?.expand?.question as QuestionRecord | undefined;
  const options = useMemo(() => splitAnswers(question?.answers), [question]);
  const ready = Boolean(
    assignment && question && assignment.id === assignmentId && !loading,
  );

  /** Only unfinished items, in the same order as the list / Continua. */
  const pendingQueue = useMemo(() => {
    const pending = allAssignments.filter((a) => a.status === "pending");
    const preferred = readPendingQueue();
    if (preferred?.length) return orderPendingQueue(pending, preferred);
    // Fallback: hardest first (same default as the list).
    return [...pending].sort((a, b) => {
      const ea =
        (a.expand?.question as QuestionRecord | undefined)?.error_rate ?? -1;
      const eb =
        (b.expand?.question as QuestionRecord | undefined)?.error_rate ?? -1;
      return eb - ea;
    });
  }, [allAssignments]);

  useEffect(() => {
    if (pendingQueue.length) {
      savePendingQueue(pendingQueue.map((a) => a.id));
    }
  }, [pendingQueue]);

  const nav = useMemo(() => {
    const idx = pendingQueue.findIndex((a) => a.id === assignmentId);
    return {
      idx,
      prev: idx > 0 ? pendingQueue[idx - 1] : null,
      next:
        idx >= 0 && idx < pendingQueue.length - 1
          ? pendingQueue[idx + 1]
          : idx < 0 && pendingQueue.length
            ? pendingQueue[0]
            : null,
      done: allAssignments.filter((a) => a.status === "done").length,
      total: allAssignments.length,
      remaining: pendingQueue.length,
      current: idx >= 0 ? idx + 1 : 0,
    };
  }, [allAssignments, assignmentId, pendingQueue]);

  function togglesDirty() {
    return toggleDefs.some((def) => {
      const current = Boolean(toggleOn[def.id]);
      const saved = Boolean(toggleValues[def.id]?.on);
      return current !== saved;
    });
  }

  async function saveToggles(): Promise<boolean> {
    if (!user || !assignment || !question) return false;
    const nextValues: Record<string, ToggleValueRecord | undefined> = {
      ...toggleValues,
    };
    for (const def of toggleDefs) {
      const on = Boolean(toggleOn[def.id]);
      const existing = toggleValues[def.id];
      if (existing) {
        if (Boolean(existing.on) !== on) {
          nextValues[def.id] = await pb
            .collection("toggle_values")
            .update<ToggleValueRecord>(existing.id, { on });
        }
      } else if (on) {
        nextValues[def.id] = await pb
          .collection("toggle_values")
          .create<ToggleValueRecord>({
            assignment: assignment.id,
            question: question.id,
            tagger: user.id,
            toggle: def.id,
            on: true,
          });
      }
    }
    setToggleValues(nextValues);
    return true;
  }

  async function saveBloom(
    markDone: boolean,
    options: { advance?: boolean } = {},
  ): Promise<boolean> {
    if (!user || !assignment || !question || !level) {
      setError(t("tagger.selectBloom"));
      return false;
    }
    const { advance = false } = options;
    const queueIdx = pendingQueue.findIndex((a) => a.id === assignment.id);
    const nextPending =
      queueIdx >= 0
        ? pendingQueue[queueIdx + 1] || null
        : pendingQueue[0] || null;

    setSaving(true);
    setError("");
    try {
      const payload = {
        assignment: assignment.id,
        question: question.id,
        tagger: user.id,
        bloom_level: level,
        notes,
      };
      let saved: BloomTagRecord;
      if (bloom) {
        saved = await pb.collection("bloom_tags").update(bloom.id, payload);
      } else {
        saved = await pb.collection("bloom_tags").create(payload);
      }
      setBloom(saved);
      await saveToggles();

      if (markDone && assignment.status !== "done") {
        const updated = await pb.collection("assignments").update(assignment.id, {
          status: "done",
        });
        setAssignment({ ...assignment, ...updated });
        setAllAssignments((rows) =>
          rows.map((row) =>
            row.id === assignment.id ? { ...row, status: "done" } : row,
          ),
        );
        if (advance) {
          if (nextPending && nextPending.id !== assignment.id) {
            navigate(`/tagger/q/${nextPending.id}`);
          } else {
            navigate("/tagger");
          }
        }
      }
      return true;
    } catch (err) {
      setError(String(err));
      return false;
    } finally {
      setSaving(false);
    }
  }

  function isDirty() {
    const bloomDirty =
      Boolean(level) &&
      (level !== (bloom?.bloom_level || "") || notes !== (bloom?.notes || ""));
    return bloomDirty || (Boolean(level) && togglesDirty());
  }

  async function goToAssignment(targetId: string | null | undefined) {
    if (!targetId || saving) return;
    if (isDirty()) {
      const ok = await saveBloom(true, { advance: false });
      if (!ok) return;
    }
    navigate(`/tagger/q/${targetId}`);
  }

  if (!ready || !assignment || !question) {
    if (!loading && error) {
      return (
        <main className="page">
          <div className="panel">
            <div className="panel-body space-y-3">
              <div role="alert" className="alert alert-error">
                <span>{error || t("tagger.notFound")}</span>
              </div>
              <Link className="btn btn-outline w-fit" to="/tagger">
                {t("tagger.backList")}
              </Link>
            </div>
          </div>
        </main>
      );
    }
    return (
      <main className="page flex justify-center py-16">
        <span className="loading loading-spinner loading-lg text-primary" />
      </main>
    );
  }

  const currentAssignment = assignment;
  const currentQuestion = question;
  const pct = nav.total ? Math.round((nav.done / nav.total) * 100) : 0;

  return (
    <main className="page !py-2 sm:!py-3">
      <TaggingTour />
      <div className="tagging-layout">
        {/* Sticky top: ‹ | SALVA | › */}
        <div className="panel tagging-actions" data-tour="actions">
          <div className="space-y-1.5 px-2.5 py-2 sm:px-3.5">
            <div className="flex min-w-0 items-center gap-2">
              <Link
                className="btn btn-ghost btn-square btn-xs h-7 w-7 min-h-7 shrink-0"
                to="/tagger"
                aria-label={t("tagger.backList")}
                title={t("tagger.backList")}
              >
                ←
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-baseline justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-base-content/80">
                    {t("tagger.progressDetail", {
                      current: nav.current || (nav.remaining ? 1 : 0),
                      remaining: nav.remaining,
                    })}
                  </span>
                  <span className="shrink-0 text-[11px] text-base-content/50">
                    {t("tagger.progressDone", {
                      done: nav.done,
                      total: nav.total,
                    })}
                  </span>
                </div>
                <progress
                  className="progress progress-primary mt-1 h-1 w-full"
                  value={pct}
                  max={100}
                />
              </div>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] items-center gap-1.5">
              <button
                className="btn btn-outline btn-sm h-9 min-h-9 w-full min-w-0 px-2 text-sm"
                type="button"
                disabled={!nav.prev || saving}
                onClick={() => goToAssignment(nav.prev?.id)}
              >
                {t("tagger.back")}
              </button>
              <button
                className="btn btn-primary btn-sm h-9 min-h-9 w-full min-w-0 px-2 text-sm font-semibold"
                type="button"
                disabled={saving || !level}
                onClick={() => saveBloom(true, { advance: true })}
              >
                {saving ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : null}
                {saving ? t("tagger.saving") : t("tagger.saveNext")}
              </button>
            </div>
            {error ? (
              <div role="alert" className="alert alert-error py-1.5 text-xs">
                <span className="break-words">{error}</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Row 2: Domanda | Bloom */}
        <div className="tagging-row">
          <section className="panel" data-tour="question">
            <div className="panel-body space-y-2">
              <h1 className="text-[15px] font-extrabold leading-snug tracking-tight sm:text-lg">
                {currentQuestion.question}
              </h1>

              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
                  {t("tagger.options")}
                </p>
                <ul className="grid grid-cols-2 gap-1.5">
                  {options.map((opt) => {
                    const correct = opt === currentQuestion.correct_answer;
                    return (
                      <li
                        key={opt}
                        className={`option-chip h-full break-words ${
                          correct
                            ? "option-chip-correct"
                            : "border-base-300 bg-base-100"
                        }`}
                      >
                        {opt}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="metric-grid">
                <div className="metric-tile" title={t("tagger.responses")}>
                  <div className="label">{t("tagger.responsesShort")}</div>
                  <div className="value">{currentQuestion.n_responses || 0}</div>
                </div>
                <div className="metric-tile">
                  <div className="label">{t("tagger.correctPct")}</div>
                  <div className="value text-success">
                    {Math.round((currentQuestion.pct_correct || 0) * 100)}%
                  </div>
                </div>
                <div className="metric-tile">
                  <div className="label">{t("tagger.errorRateShort")}</div>
                  <div className="value text-error">
                    {Math.round((currentQuestion.error_rate || 0) * 100)}%
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="panel" data-tour="bloom">
            <div className="panel-body space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <h2 className="text-sm font-extrabold tracking-tight">
                  {t("tagger.bloomLevel")}
                </h2>
                <span className="hidden text-[10px] font-medium text-base-content/50 sm:inline">
                  {t("tagger.bloomRevised")}
                </span>
              </div>
              <div className="bloom-grid">
                {BLOOM_LEVELS.map((bloomLevel, index) => (
                  <label
                    key={bloomLevel}
                    className={`bloom-option${level === bloomLevel ? " is-selected" : ""}`}
                  >
                    <span className="flex items-start gap-1.5">
                      <span className="bloom-num">{index + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <input
                            type="radio"
                            className="radio radio-primary radio-xs"
                            name="bloom"
                            value={bloomLevel}
                            checked={level === bloomLevel}
                            onChange={() => setLevel(bloomLevel)}
                          />
                          <span className="text-xs font-semibold leading-tight sm:text-sm">
                            {t(`bloom.${bloomLevel}`)}
                          </span>
                        </span>
                        <span className="bloom-desc mt-0.5 block text-[10px] leading-snug text-base-content/60 sm:text-[11px]">
                          {t(`bloom.${bloomLevel}.desc`)}
                        </span>
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Row 3: Toggle | Note */}
        <div className="tagging-row">
          <section className="panel" data-tour="toggles">
            <div className="panel-body space-y-1.5">
              <h2 className="text-sm font-extrabold tracking-tight">
                {t("tagger.toggles")}
              </h2>
              {toggleDefs.length === 0 ? (
                <p className="text-xs text-base-content/55">
                  {t("tagger.togglesEmpty")}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {toggleDefs.map((def) => (
                    <li
                      key={def.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-base-300 bg-base-200 px-2.5 py-1.5"
                    >
                      <span className="min-w-0 text-sm font-medium leading-snug">
                        {def.label}
                      </span>
                      <input
                        type="checkbox"
                        className="toggle toggle-primary toggle-sm shrink-0"
                        checked={Boolean(toggleOn[def.id])}
                        onChange={(e) =>
                          setToggleOn((prev) => ({
                            ...prev,
                            [def.id]: e.target.checked,
                          }))
                        }
                        aria-label={def.label}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-body">
              <label className="form-control w-full">
                <div className="label py-0 pb-1">
                  <span className="label-text text-sm font-extrabold tracking-tight">
                    {t("tagger.notes")}
                  </span>
                </div>
                <textarea
                  className="textarea textarea-bordered textarea-sm w-full"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
