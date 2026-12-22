import { useMemo } from "react";
import { Navigate, Outlet } from "react-router";
import { AppNavbar } from "~/components/AppNavbar";
import { useAuthMeta } from "~/lib/auth";
import { useI18n } from "~/lib/i18n";

export default function TaggerLayout() {
  const { user, isTagger } = useAuthMeta();
  const { t } = useI18n();

  const items = useMemo(
    () => [
      { to: "/bloom", label: t("nav.bloom") },
      { to: "/tagger", label: t("nav.myQuestions"), end: true },
    ],
    [t],
  );

  if (!user) return <Navigate to="/login" replace />;
  if (!isTagger) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen">
      <AppNavbar userLabel={user.name || user.email} items={items} />
      <Outlet />
    </div>
  );
}
