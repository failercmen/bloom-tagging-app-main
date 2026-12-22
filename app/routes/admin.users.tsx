import { useEffect, useState } from "react";
import { useI18n } from "~/lib/i18n";
import { pb, userRoles, type UserRecord, type UserRole } from "~/lib/pb";

export default function AdminUsersPage() {
  const { t } = useI18n();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState<UserRole[]>(["tagger"]);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRoles, setEditRoles] = useState<UserRole[]>([]);
  const [editPassword, setEditPassword] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  async function refresh() {
    const rows = await pb.collection("users").getFullList<UserRecord>({
      sort: "name",
      batch: 200,
    });
    setUsers(rows);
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

  function toggleCreateRole(role: UserRole) {
    setRoles((prev) => {
      if (prev.includes(role)) {
        const next = prev.filter((r) => r !== role);
        return next.length ? next : prev;
      }
      return [...prev, role];
    });
  }

  function toggleEditRole(role: UserRole) {
    setEditRoles((prev) => {
      if (prev.includes(role)) {
        const next = prev.filter((r) => r !== role);
        return next.length ? next : prev;
      }
      return [...prev, role];
    });
  }

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setOk("");
    try {
      const active: UserRole = roles.includes("admin") ? "admin" : "tagger";
      await pb.collection("users").create({
        name: name.trim(),
        email: email.trim(),
        password,
        passwordConfirm: password,
        role: active,
        roles,
        emailVisibility: true,
      });
      setName("");
      setEmail("");
      setPassword("");
      setRoles(["tagger"]);
      setOk(t("admin.userCreated"));
      await refresh();
    } catch (err) {
      setError(String(err));
    }
  }

  function startEdit(user: UserRecord) {
    setEditingId(user.id);
    setEditRoles(userRoles(user));
    setEditPassword("");
    setError("");
    setOk("");
  }

  async function saveEdit(user: UserRecord) {
    setSavingEdit(true);
    setError("");
    setOk("");
    try {
      const payload: Record<string, unknown> = {
        roles: editRoles,
      };
      if (!editRoles.includes(user.role)) {
        payload.role = editRoles.includes("admin") ? "admin" : editRoles[0];
      }
      if (editPassword) {
        if (editPassword.length < 8) {
          throw new Error(t("settings.passwordShort"));
        }
        payload.password = editPassword;
        payload.passwordConfirm = editPassword;
      }
      await pb.collection("users").update(user.id, payload);
      setEditingId(null);
      setEditPassword("");
      setOk(t("admin.userUpdated"));
      await refresh();
    } catch (err) {
      setError(String(err));
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="space-y-5">
      <header className="page-header">
        <h1>{t("admin.usersTitle")}</h1>
        <p>{t("admin.usersSubtitle")}</p>
      </header>

      <form className="panel" onSubmit={onCreate}>
        <div className="panel-body space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                type="email"
                className="input input-bordered w-full"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="form-control w-full">
              <div className="label py-1">
                <span className="label-text font-medium">{t("admin.password")}</span>
              </div>
              <input
                type="password"
                className="input input-bordered w-full"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </label>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">{t("admin.roles")}</p>
            <div className="flex flex-wrap gap-3">
              {(["tagger", "admin"] as UserRole[]).map((role) => (
                <label key={role} className="label cursor-pointer gap-2 justify-start">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-primary checkbox-sm"
                    checked={roles.includes(role)}
                    onChange={() => toggleCreateRole(role)}
                  />
                  <span className="label-text">{t(`role.${role}`)}</span>
                </label>
              ))}
            </div>
            <p className="mt-1 text-sm text-base-content/55">{t("admin.rolesHint")}</p>
          </div>
          <button className="btn btn-primary w-fit" type="submit">
            {t("admin.createUser")}
          </button>
          {ok ? (
            <div role="alert" className="alert alert-success">
              <span>{ok}</span>
            </div>
          ) : null}
          {error ? (
            <div role="alert" className="alert alert-error">
              <span>{error}</span>
            </div>
          ) : null}
        </div>
      </form>

      <div className="panel overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-8">
            <span className="loading loading-spinner loading-md text-primary" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("admin.name")}</th>
                  <th>{t("admin.email")}</th>
                  <th>{t("admin.roles")}</th>
                  <th>{t("settings.activeRole")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const available = userRoles(u);
                  const editing = editingId === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-base-200/40 align-top">
                      <td className="font-medium">{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        {editing ? (
                          <div className="flex flex-col gap-1">
                            {(["tagger", "admin"] as UserRole[]).map((role) => (
                              <label
                                key={role}
                                className="label cursor-pointer gap-2 justify-start py-0"
                              >
                                <input
                                  type="checkbox"
                                  className="checkbox checkbox-primary checkbox-xs"
                                  checked={editRoles.includes(role)}
                                  onChange={() => toggleEditRole(role)}
                                />
                                <span className="label-text text-sm">
                                  {t(`role.${role}`)}
                                </span>
                              </label>
                            ))}
                            <input
                              type="password"
                              className="input input-bordered input-sm mt-2"
                              placeholder={t("settings.newPassword")}
                              value={editPassword}
                              onChange={(e) => setEditPassword(e.target.value)}
                            />
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {available.map((role) => (
                              <span
                                key={role}
                                className={`status-badge ${
                                  role === "admin" ? "badge-primary" : "badge-ghost"
                                }`}
                              >
                                {t(`role.${role}`)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="status-badge badge-ghost">
                          {t(`role.${u.role}`)}
                        </span>
                      </td>
                      <td className="text-right">
                        {editing ? (
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={savingEdit}
                              onClick={() => saveEdit(u)}
                            >
                              {t("settings.save")}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setEditingId(null)}
                            >
                              {t("admin.cancel")}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => startEdit(u)}
                          >
                            {t("admin.edit")}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
