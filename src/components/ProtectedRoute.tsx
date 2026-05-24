import { Navigate, Outlet } from "react-router-dom";
import AppHeader from "./AppHeader";
import { authStore } from "../store/authStore";

export default function ProtectedRoute() {
  if (!authStore.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <AppHeader />
      <Outlet />
    </>
  );
}
