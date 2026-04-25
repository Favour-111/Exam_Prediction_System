import { Navigate, Outlet, useLocation } from "react-router-dom";
import useStore from "../store/useStore";
import { useEffect } from "react";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, authInitialized, initializeAuth, user } = useStore();
  const location = useLocation();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (!authInitialized) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user?.role)
  ) {
    return <Navigate to="/questions" replace />;
  }

  return children || <Outlet />;
};

export default ProtectedRoute;
