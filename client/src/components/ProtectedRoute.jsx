// src/components/ProtectedRoute.jsx
import { Navigate, useLocation } from "react-router-dom";
import AdminLayout from "../admin/layout/AdminLayout";
import { adminApi } from "../lib/api";
import { PanelLoading } from "../panel/ui";
import useSession from "./useSession";

const verifyAdmin = () => adminApi.getCurrentAdmin().then((res) => res?.admin);

export default function ProtectedRoute() {
  const location = useLocation();
  const { status, user } = useSession(verifyAdmin, "/admin");

  if (status === "checking") return <PanelLoading full />;
  if (status === "denied") return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  return <AdminLayout user={user} />;
}
