import { useMemo } from "react";
import { Navigate, Outlet } from "react-router";
import { AppNavbar } from "~/components/AppNavbar";
import { useAuthMeta } from "~/lib/auth";
import { useI18n } from "~/lib/i18n";

export default function AdminLayout() {
  const { user, role, isAdmin } = useAuthMeta();
  const { t } = useI18n();

  const items = useMemo(
    () => [
      { to: "/bloom", label: t("nav.bloom") },
      { to: "/admin", label: t("nav.progress"), end: true },
      { to: "/admin/analysis", label: t("nav.analysis") },
      { to: "/admin/assign", label: t("nav.assign") },
    ],
    [t],
  );

  const moreItems = useMemo(
    () => [
      { to: "/admin/import", label: t("nav.import") },
      { to: "/admin/toggles", label: t("nav.toggles") },
      { to: "/admin/users", label: t("nav.users") },
      { to: "/tagger", label: t("nav.taggerView") },
    ],
    [t],
  );

  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/tagger" replace />;
  if (role !== "admin") return <Navigate to="/tagger" replace />;

  return (
    <div className="min-h-screen">
      <AppNavbar
        showAdminBadge
        userLabel={user.name || user.email}
        items={items}
        moreItems={moreItems}
      />
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}
