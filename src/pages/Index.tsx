import { Navigate } from "react-router-dom";
import { getSession } from "@/lib/session";

const Index = () => {
  const s = getSession();
  if (s?.role === "student") return <Navigate to="/student" replace />;
  if (s?.role === "admin") return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
};

export default Index;
