import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./auth-context.jsx";

export function RequireAccess() {
  const { session } = useAuth();
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (session.purpose !== "access") {
    return <Navigate to="/cambiar-contrasena" replace />;
  }
  return <Outlet />;
}

export function RequirePasswordChange() {
  const { session } = useAuth();
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  if (session.purpose === "access") {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
