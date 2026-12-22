import { useEffect } from "react";
import { Navigate } from "react-router";
import { logout } from "~/lib/pb";

export default function LogoutPage() {
  useEffect(() => {
    logout();
  }, []);
  return <Navigate to="/login" replace />;
}
