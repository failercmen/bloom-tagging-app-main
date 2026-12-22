import PocketBase, { type RecordModel } from "pocketbase";

const PB_URL = import.meta.env.VITE_POCKETBASE_URL || "http://127.0.0.1:8092";

export const pb = new PocketBase(PB_URL);
pb.autoCancellation(false);

// Drop expired JWT sessions immediately so the UI doesn't treat them as logged-in.
if (pb.authStore.token && !pb.authStore.isValid) {
  pb.authStore.clear();
}

pb.afterSend = (response, data) => {
  if (response.status === 401 && pb.authStore.token) {
    pb.authStore.clear();
  }
  return data;
};

export function logout() {
  pb.authStore.clear();
}

export type UserRole = "admin" | "tagger";

export type UserRecord = RecordModel & {
  email: string;
  name: string;
  role: UserRole;
  roles?: UserRole[];
};

export type CourseRecord = RecordModel & {
  course_id: number;
  course_name: string;
};

export type QuizRecord = RecordModel & {
  quiz_id: number;
  quiz_name: string;
  course: string;
};

export type QuestionRecord = RecordModel & {
  external_id: number;
  question: string;
  answers: string;
  correct_answer: string;
  question_type: string;
  n_responses: number;
  n_correct: number;
  n_incorrect: number;
  n_partial: number;
  pct_correct: number;
  pct_incorrect: number;
  pct_partial: number;
  error_rate: number;
  courses: string[];
  quizzes: string[];
};

export type AssignmentRecord = RecordModel & {
  question: string;
  tagger: string;
  status: "pending" | "done";
  assigned_by: string;
  source: "manual" | "course" | "quiz" | "";
  expand?: {
    question?: QuestionRecord;
    tagger?: UserRecord;
  };
};

export type BloomTagRecord = RecordModel & {
  assignment: string;
  question: string;
  tagger: string;
  bloom_level: string;
  notes: string;
  expand?: {
    question?: QuestionRecord;
    tagger?: UserRecord;
  };
};

export type ToggleDefRecord = RecordModel & {
  key: string;
  label: string;
  active: boolean;
  sort: number;
};

export type ToggleValueRecord = RecordModel & {
  assignment: string;
  question: string;
  tagger: string;
  toggle: string;
  on: boolean;
};

export function currentUser(): UserRecord | null {
  if (!pb.authStore.isValid) return null;
  const model = pb.authStore.record;
  if (!model) return null;
  return model as UserRecord;
}

/** Verify the stored token with the server; clear the session if it is no longer accepted. */
export async function ensureAuthSession(): Promise<UserRecord | null> {
  if (!pb.authStore.isValid) {
    if (pb.authStore.token) pb.authStore.clear();
    return null;
  }
  try {
    const refreshed = await pb.collection("users").authRefresh<UserRecord>();
    return refreshed.record;
  } catch {
    pb.authStore.clear();
    return null;
  }
}

export function userRoles(user: UserRecord | null | undefined): UserRole[] {
  if (!user) return [];
  const fromField = Array.isArray(user.roles) ? user.roles : [];
  const roles = fromField.length
    ? fromField
    : user.role
      ? [user.role]
      : [];
  // Admins can always tag unless explicitly stripped of tagger later.
  if (roles.includes("admin") && !roles.includes("tagger")) {
    return [...roles, "tagger"];
  }
  return roles;
}

export function hasRole(
  user: UserRecord | null | undefined,
  role: UserRole,
): boolean {
  return userRoles(user).includes(role);
}

export function canTag(user: UserRecord | null | undefined): boolean {
  return hasRole(user, "tagger");
}

export function canAdmin(user: UserRecord | null | undefined): boolean {
  return hasRole(user, "admin");
}

export function activeRole(user: UserRecord | null | undefined): UserRole | null {
  if (!user) return null;
  if (user.role === "admin" || user.role === "tagger") return user.role;
  const roles = userRoles(user);
  return roles[0] || null;
}

export async function switchActiveRole(role: UserRole): Promise<UserRecord> {
  const user = currentUser();
  if (!user) throw new Error("Not authenticated");
  if (!hasRole(user, role)) {
    throw new Error(`Role ${role} is not available for this user`);
  }
  await pb.collection("users").update<UserRecord>(user.id, { role });
  // Refresh auth so JWT claims (@request.auth.role) match the new active role.
  const refreshed = await pb.collection("users").authRefresh<UserRecord>();
  return refreshed.record;
}

export function requireUser(): UserRecord {
  const user = currentUser();
  if (!user) {
    throw new Response("Unauthorized", { status: 401 });
  }
  return user;
}

export function requireRole(role: UserRole): UserRecord {
  const user = requireUser();
  if (activeRole(user) !== role && !hasRole(user, role)) {
    throw new Response("Forbidden", { status: 403 });
  }
  return user;
}

export function splitAnswers(answers: string | undefined | null): string[] {
  if (!answers) return [];
  return answers
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}
