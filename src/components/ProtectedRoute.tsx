import { Navigate, Outlet } from "react-router-dom";
import { authStore } from "../store/authStore";

export default function ProtectedRoute() {
  if (!authStore.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}