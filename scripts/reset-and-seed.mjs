/**
 * Wipe app data, re-import questions CSV, create production users + assignments.
 *
 * Usage (from tagging/app or tagging):
 *   node scripts/reset-and-seed.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PocketBase from "pocketbase";
import Papa from "papaparse";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(APP_ROOT, "..");
const CSV = path.join(REPO_ROOT, "qa_analysis_output/questions_for_human_review.csv");
const PB_URL = process.env.VITE_POCKETBASE_URL || "http://127.0.0.1:8092";
const SUPERUSER_EMAIL = process.env.PB_SUPERUSER_EMAIL || "admin@example.com";
const SUPERUSER_PASS = process.env.PB_SUPERUSER_PASS || "changeme123456";
const DEFAULT_PASSWORD = process.env.SEED_USER_PASSWORD || "BloomTag2026!";

const USERS = [
  {
    email: "alessio.ferrato@uniroma3.it",
    name: "Alessio Ferrato",
    role: "admin",
    roles: ["admin", "tagger"],
  },
  {
    email: "carla.limongelli@uniroma3.it",
    name: "Carla Limongelli",
    role: "tagger",
    roles: ["tagger"],
  },
  {
    email: "sabrina.fagioli@uniroma3.it",
    name: "Sabrina Fagioli",
    role: "tagger",
    roles: ["tagger"],
  },
  {
    email: "stefano.mastandrea@uniroma3.it",
    name: "Stefano Mastandrea",
    role: "tagger",
    roles: ["tagger"],
  },
  {
    email: "davide.nardo@uniroma3.it",
    name: "Davide Nardo",
    role: "tagger",
    roles: ["tagger"],
  },
];

const FULL_ASSIGN_EMAILS = [
  "sabrina.fagioli@uniroma3.it",
  "stefano.mastandrea@uniroma3.it",
  "davide.nardo@uniroma3.it",
];
const CARLA_EMAIL = "carla.limongelli@uniroma3.it";
const CARLA_COUNT = 10;

function num(value, fallback = 0) {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function splitPipe(value) {
  if (!value) return [];
  return String(value)
    .split("|")
    .map((p) => p.trim())
    .filter(Boolean);
}

async function deleteAll(pb, collection) {
  let rows;
  try {
    rows = await pb.collection(collection).getFullList({ batch: 200 });
  } catch (err) {
    console.log(`  skip ${collection}: ${err?.status || err}`);
    return;
  }
  let n = 0;
  for (const row of rows) {
    try {
      await pb.collection(collection).delete(row.id);
      n += 1;
    } catch (err) {
      if (err?.status !== 404) throw err;
    }
  }
  console.log(`  cleared ${collection}: ${n}`);
}

async function importCsv(pb, text) {
  const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
  if (parsed.errors.length) {
    throw new Error(parsed.errors[0]?.message || "CSV parse error");
  }
  const rows = parsed.data.filter((r) => r.question_id && r.question);
  const courseMap = new Map();
  const quizMap = new Map();
  let courses = 0;
  let quizzes = 0;
  let questions = 0;
  const errors = [];

  for (const row of rows) {
    const ids = splitPipe(row.course_ids);
    const names = splitPipe(row.course_names);
    for (let i = 0; i < ids.length; i++) {
      const courseId = Number(ids[i]);
      if (!Number.isFinite(courseId) || courseMap.has(courseId)) continue;
      try {
        const created = await pb.collection("courses").create({
          course_id: courseId,
          course_name: names[i] || `Course ${courseId}`,
        });
        courseMap.set(courseId, created.id);
        courses += 1;
      } catch (err) {
        errors.push(`course ${courseId}: ${err}`);
      }
    }
  }

  for (const row of rows) {
    const qIds = splitPipe(row.quiz_ids);
    const qNames = splitPipe(row.quiz_names);
    const cIds = splitPipe(row.course_ids).map(Number);
    const firstCoursePb = cIds.map((id) => courseMap.get(id)).find(Boolean) || "";
    for (let i = 0; i < qIds.length; i++) {
      const quizId = Number(qIds[i]);
      if (!Number.isFinite(quizId) || quizMap.has(quizId)) continue;
      try {
        const created = await pb.collection("quizzes").create({
          quiz_id: quizId,
          quiz_name: qNames[i] || `Quiz ${quizId}`,
          course: firstCoursePb || undefined,
        });
        quizMap.set(quizId, created.id);
        quizzes += 1;
      } catch (err) {
        errors.push(`quiz ${quizId}: ${err}`);
      }
    }
  }

  for (const row of rows) {
    const externalId = Number(row.question_id);
    if (!Number.isFinite(externalId)) continue;
    const courseIds = splitPipe(row.course_ids)
      .map(Number)
      .map((id) => courseMap.get(id))
      .filter(Boolean);
    const quizIds = splitPipe(row.quiz_ids)
      .map(Number)
      .map((id) => quizMap.get(id))
      .filter(Boolean);
    try {
      await pb.collection("questions").create({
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
      });
      questions += 1;
      if (questions % 50 === 0) console.log(`  imported questions: ${questions}`);
    } catch (err) {
      errors.push(`question ${externalId}: ${err}`);
    }
  }

  return { courses, quizzes, questions, errors };
}

async function ensureToggle(pb) {
  const existing = await pb.collection("toggles").getFullList({ batch: 50 });
  if (existing.some((t) => t.key === "libro_aggiuntivo")) return;
  await pb.collection("toggles").create({
    key: "libro_aggiuntivo",
    label: "Libro aggiuntivo",
    active: true,
    sort: 0,
  });
  console.log("  seeded toggle libro_aggiuntivo");
}

async function main() {
  if (!fs.existsSync(CSV)) {
    throw new Error(`CSV not found: ${CSV}`);
  }

  const pb = new PocketBase(PB_URL);
  pb.autoCancellation(false);

  // Superuser bypasses collection API rules (needed for wipe/import/user create).
  console.log(`Auth as superuser ${SUPERUSER_EMAIL} @ ${PB_URL}`);
  await pb.collection("_superusers").authWithPassword(SUPERUSER_EMAIL, SUPERUSER_PASS);

  console.log("Clearing collections…");
  for (const name of [
    "toggle_values",
    "bloom_tags",
    "personal_tags",
    "assignments",
    "questions",
    "quizzes",
    "courses",
  ]) {
    await deleteAll(pb, name);
  }

  const users = await pb.collection("users").getFullList({ batch: 200 });
  for (const u of users) {
    await pb.collection("users").delete(u.id);
  }
  console.log(`  cleared users: ${users.length}`);

  await ensureToggle(pb);

  console.log("Importing CSV…");
  const csvText = fs.readFileSync(CSV, "utf8");
  const imported = await importCsv(pb, csvText);
  console.log(
    `  courses=${imported.courses} quizzes=${imported.quizzes} questions=${imported.questions} errors=${imported.errors.length}`,
  );
  if (imported.errors.length) {
    console.log("  first errors:", imported.errors.slice(0, 5));
  }

  const questionRows = await pb.collection("questions").getFullList({
    batch: 200,
    fields: "id,error_rate",
    sort: "-error_rate",
  });
  console.log(`Questions in DB: ${questionRows.length}`);

  console.log("Creating users…");
  const createdUsers = {};
  for (const spec of USERS) {
    const record = await pb.collection("users").create({
      email: spec.email,
      emailVisibility: true,
      password: DEFAULT_PASSWORD,
      passwordConfirm: DEFAULT_PASSWORD,
      name: spec.name,
      role: spec.role,
      roles: spec.roles,
      verified: true,
    });
    createdUsers[spec.email] = record;
    console.log(`  + ${spec.email} (${spec.role})`);
  }

  const assignerId = createdUsers["alessio.ferrato@uniroma3.it"].id;

  async function assignMany(taggerId, questionIds, source) {
    let created = 0;
    let skipped = 0;
    for (const questionId of questionIds) {
      try {
        await pb.collection("assignments").create({
          question: questionId,
          tagger: taggerId,
          status: "pending",
          assigned_by: assignerId,
          source,
        });
        created += 1;
      } catch {
        skipped += 1;
      }
    }
    return { created, skipped };
  }

  const allIds = questionRows.map((q) => q.id);
  const carlaIds = allIds.slice(0, CARLA_COUNT);

  console.log("Assigning…");
  for (const email of FULL_ASSIGN_EMAILS) {
    const r = await assignMany(createdUsers[email].id, allIds, "manual");
    console.log(`  ${email}: ${r.created} assigned (skipped ${r.skipped})`);
  }
  {
    const email = CARLA_EMAIL;
    const r = await assignMany(createdUsers[email].id, carlaIds, "manual");
    console.log(`  ${email}: ${r.created} assigned (skipped ${r.skipped})`);
  }

  console.log("\nDone.");
  console.log(`Password for all new accounts: ${DEFAULT_PASSWORD}`);
  console.log("Users:");
  for (const u of USERS) {
    console.log(`  ${u.email}  role=${u.role}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
