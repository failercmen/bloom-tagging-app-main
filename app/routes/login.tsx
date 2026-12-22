import { useState } from "react";
import { Form, Navigate, useNavigate } from "react-router";
import { useAuth } from "~/lib/auth";
import { LanguageSwitch, useI18n } from "~/lib/i18n";
import { pb } from "~/lib/pb";

export default function LoginPage() {
  const user = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/tagger"}
        replace
      />
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const auth = await pb
        .collection("users")
        .authWithPassword(email.trim(), password);
      const role = (auth.record as { role?: string }).role;
      navigate(role === "admin" ? "/admin" : "/tagger", { replace: true });
    } catch {
      setError(t("login.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="w-full max-w-md">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-content shadow">
              B
            </div>
            <div>
              <p className="text-xl font-extrabold tracking-tight">
                {t("app.name")}
              </p>
              <p className="text-sm text-base-content/55">{t("login.subtitle")}</p>
            </div>
          </div>
          <LanguageSwitch />
        </div>

        <div className="panel">
          <div className="panel-body space-y-4">
            <h1 className="text-3xl font-extrabold tracking-tight">
              {t("login.title")}
            </h1>
            <Form onSubmit={onSubmit} className="space-y-3">
              <label className="form-control w-full">
                <div className="label py-1">
                  <span className="label-text font-medium">{t("login.email")}</span>
                </div>
                <input
                  type="email"
                  className="input input-bordered w-full"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label className="form-control w-full">
                <div className="label py-1">
                  <span className="label-text font-medium">
                    {t("login.password")}
                  </span>
                </div>
                <input
                  type="password"
                  className="input input-bordered w-full"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              {error ? (
                <div role="alert" className="alert alert-error text-sm">
                  <span>{error}</span>
                </div>
              ) : null}
              <button
                className="btn btn-primary btn-block mt-1"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : null}
                {loading ? t("login.submitting") : t("login.submit")}
              </button>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}
