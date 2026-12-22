import { useEffect, useMemo, useState } from "react";
import { PAGE_SIZE, Pagination, slicePage } from "~/components/Pagination";
import { useI18n } from "~/lib/i18n";
import {
  canTag,
  currentUser,
  pb,
  splitAnswers,
  type CourseRecord,
  type QuestionRecord,
  type QuizRecord,
  type UserRecord,
} from "~/lib/pb";

type Mode = "questions" | "course" | "quiz";

function toggleId(prev: string[], id: string): string[] {
  return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
}

function CheckList<T extends { id: string }>({
  items,
  selected,
  onToggle,
  getLabel,
  emptyLabel,
}: {
  items: T[];
  selected: string[];
  onToggle: (id: string) => void;
  getLabel: (item: T) => string;
  emptyLabel: string;
}) {
  if (!items.length) {
    return <p className="text-sm text-base-content/55">{emptyLabel}</p>;
  }
  return (
    <div className="max-h-56 overflow-auto rounded-xl border border-base-300/70">
      <ul className="divide-y divide-base-300/60">
        {items.map((item) => {
          const checked = selected.includes(item.id);
          return (
            <li key={item.id}>
              <label className="flex cursor-pointer items-start gap-2.5 px-3 py-2 hover:bg-base-200/50">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary checkbox-sm mt-0.5"
                  checked={checked}
                  onChange={() => onToggle(item.id)}
                />
                <span className="text-sm leading-snug">{getLabel(item)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function AdminAssignPage() {
  const admin = currentUser();
  const { t } = useI18n();
  const [taggers, setTaggers] = useState<UserRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [quizzes, setQuizzes] = useState<QuizRecord[]>([]);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [taggerIds, setTaggerIds] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>("questions");
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [quizIds, setQuizIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [users, courseRows, quizRows, questionRows] = await Promise.all([
          pb.collection("users").getFullList<UserRecord>({
            sort: "name",
            batch: 200,
          }),
          pb.collection("courses").getFullList<CourseRecord>({
            sort: "course_name",
            batch: 200,
          }),
          pb.collection("quizzes").getFullList<QuizRecord>({
            sort: "quiz_name",
            batch: 200,
          }),
          pb.collection("questions").getFullList<QuestionRecord>({
            sort: "-error_rate",
            batch: 200,
          }),
        ]);
        if (cancelled) return;
        const assignable = users.filter((u) => canTag(u));
        setTaggers(assignable);
        setCourses(courseRows);
        setQuizzes(quizRows);
        setQuestions(questionRows);
        const me = currentUser()?.id;
        if (me && assignable.some((u) => u.id === me)) {
          setTaggerIds([me]);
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

  const filteredQuestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return questions;
    return questions.filter((item) => item.question.toLowerCase().includes(q));
  }, [questions, query]);

  const pageQuestions = useMemo(
    () => slicePage(filteredQuestions, page),
    [filteredQuestions, page],
  );

  useEffect(() => {
    setPage(1);
  }, [query]);

  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
    if (page > maxPage) setPage(maxPage);
  }, [filteredQuestions.length, page]);

  const questionIdsForMode = useMemo(() => {
    if (mode === "questions") return selected;
    if (mode === "course") {
      if (!courseIds.length) return [];
      const set = new Set(courseIds);
      return questions
        .filter((q) => (q.courses || []).some((c) => set.has(c)))
        .map((q) => q.id);
    }
    if (!quizIds.length) return [];
    const set = new Set(quizIds);
    return questions
      .filter((q) => (q.quizzes || []).some((quiz) => set.has(quiz)))
      .map((q) => q.id);
  }, [mode, selected, courseIds, quizIds, questions]);

  async function assignQuestionIds(questionIds: string[], source: Mode) {
    if (!admin || !taggerIds.length) {
      setError(t("admin.selectTagger"));
      return;
    }
    if (!questionIds.length) {
      setError(t("admin.noQuestions"));
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    let created = 0;
    let skipped = 0;
    try {
      for (const taggerId of taggerIds) {
        for (const questionId of questionIds) {
          try {
            await pb.collection("assignments").create({
              question: questionId,
              tagger: taggerId,
              status: "pending",
              assigned_by: admin.id,
              source: source === "questions" ? "manual" : source,
            });
            created += 1;
          } catch {
            skipped += 1;
          }
        }
      }
      setMessage(
        t("admin.assignResult", {
          created,
          skipped,
          taggers: taggerIds.length,
          questions: questionIds.length,
        }),
      );
      if (mode === "questions") setSelected([]);
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  }

  async function onAssign() {
    await assignQuestionIds(questionIdsForMode, mode);
  }

  return (
    <div className="space-y-5">
      <header className="page-header">
        <h1>{t("admin.assignTitle")}</h1>
        <p>{t("admin.assignSubtitle")}</p>
      </header>

      {loading ? (
        <div className="flex justify-center py-8">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : null}

      <div className="panel">
        <div className="panel-body space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-base-content/50">
              {t("admin.assignBy")}
            </p>
            <div className="segmented flex w-full max-w-2xl flex-wrap">
              {(
                [
                  ["questions", t("admin.assignQuestions")],
                  ["course", t("admin.assignCourse")],
                  ["quiz", t("admin.assignQuiz")],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`btn flex-1 ${mode === value ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => setMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  {t("admin.taggersSelect")}{" "}
                  <span className="font-normal text-base-content/50">
                    ({taggerIds.length})
                  </span>
                </p>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => setTaggerIds(taggers.map((u) => u.id))}
                  >
                    {t("admin.selectAll")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => setTaggerIds([])}
                  >
                    {t("admin.clearSelection")}
                  </button>
                  {admin && canTag(admin) ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() =>
                        setTaggerIds((prev) =>
                          prev.includes(admin.id) ? prev : [...prev, admin.id],
                        )
                      }
                    >
                      {t("admin.assignSelf")}
                    </button>
                  ) : null}
                </div>
              </div>
              <CheckList
                items={taggers}
                selected={taggerIds}
                onToggle={(id) => setTaggerIds((prev) => toggleId(prev, id))}
                getLabel={(user) => `${user.name} (${user.email})`}
                emptyLabel={t("admin.noTaggers")}
              />
            </div>

            {mode === "course" ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    {t("admin.coursesSelect")}{" "}
                    <span className="font-normal text-base-content/50">
                      ({courseIds.length})
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => setCourseIds(courses.map((c) => c.id))}
                    >
                      {t("admin.selectAll")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => setCourseIds([])}
                    >
                      {t("admin.clearSelection")}
                    </button>
                  </div>
                </div>
                <CheckList
                  items={courses}
                  selected={courseIds}
                  onToggle={(id) => setCourseIds((prev) => toggleId(prev, id))}
                  getLabel={(course) => course.course_name}
                  emptyLabel={t("admin.noCourses")}
                />
                <p className="text-xs text-base-content/55">
                  {t("admin.assignPreview", {
                    questions: questionIdsForMode.length,
                    taggers: taggerIds.length,
                  })}
                </p>
              </div>
            ) : null}

            {mode === "quiz" ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    {t("admin.quizzesSelect")}{" "}
                    <span className="font-normal text-base-content/50">
                      ({quizIds.length})
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => setQuizIds(quizzes.map((q) => q.id))}
                    >
                      {t("admin.selectAll")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => setQuizIds([])}
                    >
                      {t("admin.clearSelection")}
                    </button>
                  </div>
                </div>
                <CheckList
                  items={quizzes}
                  selected={quizIds}
                  onToggle={(id) => setQuizIds((prev) => toggleId(prev, id))}
                  getLabel={(quiz) => quiz.quiz_name}
                  emptyLabel={t("admin.noQuizzes")}
                />
                <p className="text-xs text-base-content/55">
                  {t("admin.assignPreview", {
                    questions: questionIdsForMode.length,
                    taggers: taggerIds.length,
                  })}
                </p>
              </div>
            ) : null}

            {mode === "questions" ? (
              <div className="rounded-xl border border-dashed border-base-300/80 bg-base-200/30 px-4 py-3 text-sm text-base-content/65">
                {t("admin.assignPreview", {
                  questions: selected.length,
                  taggers: taggerIds.length,
                })}
              </div>
            ) : null}
          </div>

          <button
            className="btn btn-primary w-fit"
            type="button"
            disabled={saving}
            onClick={onAssign}
          >
            {saving ? (
              <span className="loading loading-spinner loading-sm" />
            ) : null}
            {saving ? t("admin.assigning") : t("admin.assign")}
          </button>
          {message ? (
            <div role="alert" className="alert alert-success">
              <span>{message}</span>
            </div>
          ) : null}
          {error ? (
            <div role="alert" className="alert alert-error">
              <span>{error}</span>
            </div>
          ) : null}
        </div>
      </div>

      {mode === "questions" ? (
        <div className="panel">
          <div className="panel-body space-y-3">
            <label className="form-control w-full max-w-xl">
              <div className="label py-1">
                <span className="label-text font-medium">
                  {t("admin.filterQuestions")}
                </span>
              </div>
              <input
                className="input input-bordered w-full"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("admin.searchPlaceholder")}
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-base-content/60">
                {t("admin.selectedCount", {
                  selected: selected.length,
                  showing: filteredQuestions.length,
                })}
              </p>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() =>
                    setSelected(filteredQuestions.map((q) => q.id))
                  }
                >
                  {t("admin.selectAll")}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setSelected([])}
                >
                  {t("admin.clearSelection")}
                </button>
              </div>
            </div>
            <div className="max-h-[420px] overflow-auto rounded-xl border border-base-300/70">
              <table className="data-table table-sm">
                <thead className="sticky top-0 z-10 bg-base-100">
                  <tr>
                    <th></th>
                    <th>{t("tagger.question")}</th>
                    <th title={t("tagger.errorRateHint")}>
                      {t("tagger.errorRate")}
                    </th>
                    <th>{t("tagger.responses")}</th>
                  </tr>
                </thead>
                <tbody>
                  {pageQuestions.map((q) => {
                    const options = splitAnswers(q.answers);
                    return (
                      <tr key={q.id} className="hover:bg-base-200/40 align-top">
                        <td>
                          <input
                            type="checkbox"
                            className="checkbox checkbox-primary checkbox-sm"
                            checked={selected.includes(q.id)}
                            onChange={() =>
                              setSelected((prev) => toggleId(prev, q.id))
                            }
                          />
                        </td>
                        <td className="max-w-xl whitespace-normal">
                          <div className="font-medium">{q.question}</div>
                          {options.length ? (
                            <ul className="mt-1 grid grid-cols-1 gap-x-3 gap-y-0.5 text-xs text-base-content/65 sm:grid-cols-2">
                              {options.map((opt) => {
                                const correct = opt === q.correct_answer;
                                return (
                                  <li
                                    key={opt}
                                    className={
                                      correct
                                        ? "font-medium text-success"
                                        : undefined
                                    }
                                  >
                                    <span className="mr-1 text-base-content/35">
                                      •
                                    </span>
                                    {opt}
                                  </li>
                                );
                              })}
                            </ul>
                          ) : null}
                        </td>
                        <td className="tabular-nums">
                          {Math.round((q.error_rate || 0) * 100)}%
                        </td>
                        <td className="tabular-nums">{q.n_responses}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              total={filteredQuestions.length}
              onChange={setPage}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
