import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { NavLink } from "react-router";
import { useAuthMeta } from "~/lib/auth";
import { useI18n } from "~/lib/i18n";

export type NavItem = {
  to: string;
  label: string;
  end?: boolean;
};

function NavLinks({
  items,
  onNavigate,
  stacked = false,
}: {
  items: NavItem[];
  onNavigate?: () => void;
  stacked?: boolean;
}) {
  return (
    <div className={stacked ? "flex flex-col gap-0.5" : "flex items-center gap-0.5"}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            [
              "nav-link",
              stacked ? "nav-link-stacked" : "",
              isActive ? "nav-link-active" : "",
            ]
              .filter(Boolean)
              .join(" ")
          }
        >
          {item.label}
        </NavLink>
      ))}
    </div>
  );
}

function MenuDropdown({
  label,
  children,
  align = "end",
}: {
  label: ReactNode;
  children: ReactNode;
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className={`nav-menu-trigger ${open ? "nav-menu-trigger-open" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
        <span className="nav-caret" aria-hidden>
          ▾
        </span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className={`nav-menu ${align === "start" ? "left-0" : "right-0"}`}
        >
          <div onClick={() => setOpen(false)}>{children}</div>
        </div>
      ) : null}
    </div>
  );
}

export function AppNavbar({
  items,
  moreItems = [],
  userLabel,
  showAdminBadge = false,
}: {
  items: NavItem[];
  moreItems?: NavItem[];
  userLabel: string;
  showAdminBadge?: boolean;
}) {
  const { t } = useI18n();
  const { role } = useAuthMeta();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="app-navbar">
      <div className="navbar-shell">
        <div className="flex min-w-0 items-center gap-3">
          <NavLink to={role === "admin" ? "/admin" : "/tagger"} className="navbar-brand">
            <span className="navbar-mark">B</span>
            <span className="min-w-0 leading-tight">
              <span className="flex items-center gap-2">
                <span className="truncate text-sm font-extrabold tracking-tight sm:text-base">
                  {t("app.name")}
                </span>
                {showAdminBadge ? (
                  <span className="badge badge-primary badge-sm shrink-0">
                    {t("app.adminBadge")}
                  </span>
                ) : null}
              </span>
              <span className="hidden truncate text-xs text-base-content/50 sm:block">
                {userLabel}
                {role ? ` · ${t(`role.${role}`)}` : ""}
              </span>
            </span>
          </NavLink>
        </div>

        <nav className="navbar-primary" aria-label="Main">
          <NavLinks items={items} />
          {moreItems.length ? (
            <MenuDropdown label={t("nav.more")} align="start">
              {moreItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  role="menuitem"
                  className={({ isActive }) =>
                    `nav-menu-item ${isActive ? "nav-menu-item-active" : ""}`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </MenuDropdown>
          ) : null}
        </nav>

        <div className="navbar-actions">
          <MenuDropdown
            label={
              <span className="flex items-center gap-2">
                <span className="navbar-avatar" aria-hidden>
                  {(userLabel || "?").slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-36 truncate text-sm font-medium lg:inline">
                  {userLabel}
                </span>
              </span>
            }
          >
            <NavLink to="/settings" role="menuitem" className="nav-menu-item">
              {t("nav.settings")}
            </NavLink>
            <NavLink to="/logout" role="menuitem" className="nav-menu-item nav-menu-item-danger">
              {t("nav.logout")}
            </NavLink>
          </MenuDropdown>

          <button
            type="button"
            className="btn btn-ghost btn-sm lg:hidden"
            aria-expanded={mobileOpen}
            aria-label={t("nav.menu")}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="navbar-mobile lg:hidden">
          <NavLinks
            items={[...items, ...moreItems]}
            stacked
            onNavigate={() => setMobileOpen(false)}
          />
          <div className="mt-2 flex flex-col gap-0.5 border-t border-base-300/70 pt-2">
            <NavLink
              to="/settings"
              className="nav-link nav-link-stacked"
              onClick={() => setMobileOpen(false)}
            >
              {t("nav.settings")}
            </NavLink>
            <NavLink
              to="/logout"
              className="nav-link nav-link-stacked"
              onClick={() => setMobileOpen(false)}
            >
              {t("nav.logout")}
            </NavLink>
          </div>
        </div>
      ) : null}
    </header>
  );
}
