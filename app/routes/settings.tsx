import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { AppNavbar } from "~/components/AppNavbar";
import { useAuth } from "~/lib/auth";
import { LanguageSwitch, useI18n } from "~/lib/i18n";
import {
  activeRole,
  canAdmin,
  hasRole,
  pb,
  switchActiveRole,
  userRoles,
  type UserRole,
} from "~/lib/pb";

export default function SettingsPage() {
  const user = useAuth();
  const userId = user?.id ?? "";
  const { t } = useI18n();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [roles, setRoles] = useState<UserRole[]>(["tagger"]);
  const [active, setActive] = useState<UserRole | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setRoles(userRoles(user));
    setActive(activeRole(user));
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps -- sync once per user id

  const isAdminView = canAdmin(user) && activeRole(user) === "admin";

  const navItems = useMemo(() => {
    if (isAdminView) {
      return [
        { to: "/bloom", label: t("nav.bloom") },
        { to: "/admin", label: t("nav.progress"), end: true },
        { to: "/admin/analysis", label: t("nav.analysis") },
        { to: "/admin/assign", label: t("nav.assign") },
      ];
    }
    return [
      { to: "/bloom", label: t("nav.bloom") },
      { to: "/tagger", label: t("nav.myQuestions"), end: true },
    ];
  }, [isAdminView, t]);

  const moreItems = useMemo(() => {
    if (!isAdminView) return [];
    return [
      { to: "/admin/import", label: t("nav.import") },
      { to: "/admin/toggles", label: t("nav.toggles") },
      { to: "/admin/users", label: t("nav.users") },
      { to: "/tagger", label: t("nav.taggerView") },
    ];
  }, [isAdminView, t]);

  if (!user) return <Navigate to="/login" replace />;

  const available = userRoles(user);
  const multiRole = available.length > 1;

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const payload: Record<string, unknown> = { name: name.trim() };
      if (password) {
        if (password !== passwordConfirm) {
          throw new Error(t("settings.passwordMismatch"));
        }
        if (password.length < 8) {
          throw new Error(t("settings.passwordShort"));
        }
        payload.oldPassword = oldPassword;
        payload.password = password;
        payload.passwordConfirm = passwordConfirm;
      }
      if (canAdmin(user) && roles.length) {
        payload.roles = roles;
        if (!roles.includes(active || user.role)) {
          payload.role = roles[0];
        }
      }
      const updated = await pb.collection("users").update(user.id, payload);
      pb.authStore.save(pb.authStore.token, updated);
      setOldPassword("");
      setPassword("");
      setPasswordConfirm("");
      setMessage(t("settings.saved"));
      if (active && active !== updated.role && hasRole(updated as never, active)) {
        await switchActiveRole(active);
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  }

  async function onActiveChange(next: UserRole) {
    setActive(next);
    if (!hasRole(user, next)) return;
    try {
      await switchActiveRole(next);
      navigate(next === "admin" ? "/admin" : "/tagger");
    } catch (err) {
      setError(String(err));
    }
  }

  return (
    <div className="min-h-screen">
      <AppNavbar
        showAdminBadge={canAdmin(user)}
        userLabel={user.name || user.email}
        items={navItems}
        moreItems={moreItems}
      />
      <main className="page space-y-5">
        <header className="page-header">
          <h1>{t("settings.title")}</h1>
          <p>{t("settings.subtitle")}</p>
        </header>

        <section className="panel">
          <div className="panel-body space-y-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">
                {t("settings.language")}
              </h2>
              <p className="text-sm text-base-content/55">
                {t("settings.languageHint")}
              </p>
            </div>
            <LanguageSwitch />
          </div>
        </section>

        <form className="panel" onSubmit={saveProfile}>
          <div className="panel-body space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="form-control w-full">
                <div className="label py-1">
                  <span className="label-text font-medium">{t("admin.name")}</span>
                </div>
                <input
                  className="input input-bordered w-full"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <label className="form-control w-full">
                <div className="label py-1">
                  <span className="label-text font-medium">{t("admin.email")}</span>
                </div>
                <input
                  className="input input-bordered w-full"
                  value={user.email}
                  disabled
                />
              </label>
            </div>

            {multiRole ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">{t("settings.activeRole")}</p>
                <div className="segmented flex w-fit">
                  {available.map((role) => (
                    <button
                      key={role}
                      type="button"
                      className={`btn ${active === role ? "btn-primary" : "btn-ghost"}`}
                      onClick={() => onActiveChange(role)}
                    >
                      {t(`role.${role}`)}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-base-content/55">
                  {t("settings.activeRoleHint")}
                </p>
              </div>
            ) : (
              <p className="text-sm text-base-content/60">
                {t("settings.singleRole", {
                  role: t(`role.${available[0] || "tagger"}`),
                })}
              </p>
            )}

            <div className="divider my-1">{t("settings.passwordSection")}</div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="form-control w-full">
                <div className="label py-1">
                  <span className="label-text font-medium">
                    {t("settings.oldPassword")}
                  </span>
                </div>
                <input
                  type="password"
                  className="input input-bordered w-full"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </label>
              <label className="form-control w-full">
                <div className="label py-1">
                  <span className="label-text font-medium">
                    {t("settings.newPassword")}
                  </span>
                </div>
                <input
                  type="password"
                  className="input input-bordered w-full"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
              <label className="form-control w-full">
                <div className="label py-1">
                  <span className="label-text font-medium">
                    {t("settings.confirmPassword")}
                  </span>
                </div>
                <input
                  type="password"
                  className="input input-bordered w-full"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
            </div>

            <button className="btn btn-primary w-fit" type="submit" disabled={saving}>
              {saving ? (
                <span className="loading loading-spinner loading-sm" />
              ) : null}
              {t("settings.save")}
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
        </form>
      </main>
    </div>
  );
}
