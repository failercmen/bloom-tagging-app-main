import { Navigate } from "react-router";
import { useAuth } from "~/lib/auth";
import { activeRole } from "~/lib/pb";

export default function Home() {
  const user = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (activeRole(user) === "admin") return <Navigate to="/admin" replace />;
  return <Navigate to="/tagger" replace />;
}
