
import { Navigate } from "react-router-dom";

export default function RequirePermission({ permission, children }) {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const permissions = [
    ...(Array.isArray(user?.permissions) ? user.permissions : []),
    ...(Array.isArray(user?.role?.permissions)
      ? user.role.permissions
      : []),
  ];

  const hasPermission = permissions.some((item) => {
    const key = typeof item === "string" ? item : item?.key;
    return key === permission;
  });

  if (!hasPermission) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
