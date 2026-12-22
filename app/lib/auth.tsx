import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  activeRole,
  canAdmin,
  canTag,
  currentUser,
  ensureAuthSession,
  pb,
  userRoles,
  type UserRecord,
  type UserRole,
} from "./pb";

/**
 * Cache the auth record so getSnapshot() is referentially stable between
 * authStore changes. Returning a new object from getSnapshot causes React
 * to hit "Maximum update depth exceeded".
 */
let authSnapshot: UserRecord | null = currentUser();

function subscribe(onStoreChange: () => void) {
  return pb.authStore.onChange(() => {
    authSnapshot = currentUser();
    onStoreChange();
  });
}

let ensureAuthPromise: Promise<UserRecord | null> | null = null;

/** One-shot server check for this page load; expired/revoked tokens are cleared. */
export function ensureAuth(): Promise<UserRecord | null> {
  if (!ensureAuthPromise) {
    ensureAuthPromise = ensureAuthSession();
  }
  return ensureAuthPromise;
}

/**
 * Blocks the first paint of protected UI until the stored session is
 * validated (or cleared). Reload with an expired token lands on /login
 * without flashing empty admin/tagger pages.
 */
export function useAuthReady(): boolean {
  const [ready, setReady] = useState(() => !pb.authStore.token);

  useEffect(() => {
    let cancelled = false;
    void ensureAuth().finally(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return ready;
}

function getSnapshot(): UserRecord | null {
  return authSnapshot;
}

function getServerSnapshot(): UserRecord | null {
  return null;
}

/** Stable auth subscription — re-renders only when the auth store changes. */
export function useAuth(): UserRecord | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useAuthMeta() {
  const user = useAuth();
  const userId = user?.id ?? "";
  const role = (user?.role as UserRole | undefined) ?? null;

  return useMemo(() => {
    const current = authSnapshot;
    return {
      user: current,
      userId: current?.id ?? "",
      role: activeRole(current) as UserRole | null,
      roles: userRoles(current),
      isAdmin: canAdmin(current),
      isTagger: canTag(current),
    };
  }, [userId, role]);
}
