import Papa from "papaparse";
import {
  pb,
  type CourseRecord,
  type QuestionRecord,
  type QuizRecord,
} from "./pb";

export type ImportRow = {
  question_id: string;
  question: string;
  answers?: string;
  correct_answer?: string;
  question_type?: string;
  n_responses?: string;
  n_correct?: string;
  n_incorrect?: string;
  n_partial?: string;
  pct_correct?: string;
  pct_incorrect?: string;
  pct_partial?: string;
  error_rate?: string;
  course_ids?: string;
  course_names?: string;
  quiz_ids?: string;
  quiz_names?: string;
};

export type ImportResult = {
  courses: number;
  quizzes: number;
  questions: number;
  errors: string[];
};

function num(value: string | undefined, fallback = 0): number {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function splitPipe(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function parseQuestionsCsv(text: string): ImportRow[] {
  const parsed = Papa.parse<ImportRow>(text, {
    header: true,
    skipEmptyLines: true,
  });
  if (parsed.errors.length) {
    throw new Error(parsed.errors[0]?.message || "CSV parse error");
  }
  return parsed.data.filter((row) => row.question_id && row.question);
}

export async function importQuestionsCsv(text: string): Promise<ImportResult> {
  const rows = parseQuestionsCsv(text);
  const errors: string[] = [];

  const courseMap = new Map<number, string>(); // course_id -> pb id
  const quizMap = new Map<number, string>();

  const existingCourses = await pb.collection("courses").getFullList<CourseRecord>({
    batch: 200,
  });
  for (const c of existingCourses) courseMap.set(c.course_id, c.id);

  const existingQuizzes = await pb.collection("quizzes").getFullList<QuizRecord>({
    batch: 200,
  });
  for (const q of existingQuizzes) quizMap.set(q.quiz_id, q.id);

  let coursesUpserted = 0;
  let quizzesUpserted = 0;
  let questionsUpserted = 0;

  // Upsert courses from all rows
  for (const row of rows) {
    const ids = splitPipe(row.course_ids);
    const names = splitPipe(row.course_names);
    for (let i = 0; i < ids.length; i++) {
      const courseId = Number(ids[i]);
      if (!Number.isFinite(courseId)) continue;
      const courseName = names[i] || `Course ${courseId}`;
      if (courseMap.has(courseId)) continue;
      try {
        const created = await pb.collection("courses").create<CourseRecord>({
          course_id: courseId,
          course_name: courseName,
        });
        courseMap.set(courseId, created.id);
        coursesUpserted += 1;
      } catch (err) {
        errors.push(`course ${courseId}: ${String(err)}`);
      }
    }
  }

  // Upsert quizzes (link to first matching course when possible)
  for (const row of rows) {
    const qIds = splitPipe(row.quiz_ids);
    const qNames = splitPipe(row.quiz_names);
    const cIds = splitPipe(row.course_ids).map(Number);
    const firstCoursePb =
      cIds.map((id) => courseMap.get(id)).find(Boolean) || "";

    for (let i = 0; i < qIds.length; i++) {
      const quizId = Number(qIds[i]);
      if (!Number.isFinite(quizId) || quizMap.has(quizId)) continue;
      try {
        const created = await pb.collection("quizzes").create<QuizRecord>({
          quiz_id: quizId,
          quiz_name: qNames[i] || `Quiz ${quizId}`,
          course: firstCoursePb || undefined,
        });
        quizMap.set(quizId, created.id);
        quizzesUpserted += 1;
      } catch (err) {
        errors.push(`quiz ${quizId}: ${String(err)}`);
      }
    }
  }

  const existingQuestions = await pb
    .collection("questions")
    .getFullList<QuestionRecord>({ batch: 200, fields: "id,external_id" });
  const questionMap = new Map<number, string>();
  for (const q of existingQuestions) questionMap.set(q.external_id, q.id);

  for (const row of rows) {
    const externalId = Number(row.question_id);
    if (!Number.isFinite(externalId)) {
      errors.push(`invalid question_id: ${row.question_id}`);
      continue;
    }

    const courseIds = splitPipe(row.course_ids)
      .map(Number)
      .map((id) => courseMap.get(id))
      .filter((id): id is string => Boolean(id));
    const quizIds = splitPipe(row.quiz_ids)
      .map(Number)
      .map((id) => quizMap.get(id))
      .filter((id): id is string => Boolean(id));

    const payload = {
      external_id: externalId,
      question: row.question,
      answers: row.answers || "",
      correct_answer: row.correct_answer || "",
      question_type: row.question_type || "multichoice",
      n_responses: num(row.n_responses),
      n_correct: num(row.n_correct),
      n_incorrect: num(row.n_incorrect),
      n_partial: num(row.n_partial),
      pct_correct: num(row.pct_correct),
      pct_incorrect: num(row.pct_incorrect),
      pct_partial: num(row.pct_partial),
      error_rate: num(row.error_rate),
      courses: courseIds,
      quizzes: quizIds,
    };

    try {
      const existingId = questionMap.get(externalId);
      if (existingId) {
        await pb.collection("questions").update(existingId, payload);
      } else {
        const created = await pb.collection("questions").create(payload);
        questionMap.set(externalId, created.id);
      }
      questionsUpserted += 1;
    } catch (err) {
      errors.push(`question ${externalId}: ${String(err)}`);
    }
  }

  return {
    courses: coursesUpserted,
    quizzes: quizzesUpserted,
    questions: questionsUpserted,
    errors,
  };
}
