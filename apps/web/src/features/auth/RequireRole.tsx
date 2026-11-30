import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "@/components/atoms/Spinner";
import { useAuth } from "./AuthProvider";
import { can } from "./permissions";

/** Exige login; com `staff`, exige moderador ou admin. */
export function RequireRole({ staff = false }: { staff?: boolean }) {
  const { profile, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Spinner />;
  if (!profile) return <Navigate to="/entrar" state={{ from: loc.pathname }} replace />;
  if (staff && !can.openPanel(profile.role)) return <Navigate to="/feed" replace />;
  return <Outlet />;
}
