import { Navigate, useLocation } from "react-router-dom";
import { internApi } from "../lib/api";
import InternLayout from "../pages/intern/InternLayout";
import { PanelLoading } from "../panel/ui";
import useSession from "./useSession";

const verifyIntern = () => internApi.me().then(() => true);

export default function InternProtectedRoute() {
  const location = useLocation();
  const { status } = useSession(verifyIntern, "/intern");

  if (status === "checking") return <PanelLoading full />;
  if (status === "denied") return <Navigate to="/intern/login" replace state={{ from: location.pathname }} />;
  return <InternLayout />;
}
