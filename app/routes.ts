import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),
  route("settings", "routes/settings.tsx"),
  route("bloom", "routes/bloom.tsx"),
  layout("routes/tagger.tsx", [
    route("tagger", "routes/tagger._index.tsx"),
    route("tagger/q/:assignmentId", "routes/tagger.q.$assignmentId.tsx"),
  ]),
  layout("routes/admin.tsx", [
    route("admin", "routes/admin._index.tsx"),
    route("admin/analysis", "routes/admin.analysis.tsx"),
    route("admin/import", "routes/admin.import.tsx"),
    route("admin/assign", "routes/admin.assign.tsx"),
    route("admin/users", "routes/admin.users.tsx"),
    route("admin/toggles", "routes/admin.toggles.tsx"),
  ]),
] satisfies RouteConfig;
