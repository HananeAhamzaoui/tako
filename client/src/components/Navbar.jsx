import { Link } from "react-router-dom";
import Logout from "../auth/Logout";

function Navbar() {
  const user = JSON.parse(localStorage.getItem("user"));

  const hasPermission = (permission) => {
    return user?.permissions?.includes(permission);
  };

  return (
    <nav className="bg-white shadow px-6 py-4 flex items-center gap-6">
      <Link to="/dashboard" className="text-gray-700 hover:text-blue-600">
        Dashboard
      </Link>

      {hasPermission("users.read") && (
        <Link to="/users" className="text-gray-700 hover:text-blue-600">
          Users
        </Link>
      )}

      {hasPermission("accounts.read") && (
        <Link to="/accounts" className="text-gray-700 hover:text-blue-600">
          الحسابات
        </Link>
      )}

      {hasPermission("customers.read") && (
        <Link to="/customers" className="text-gray-700 hover:text-blue-600">
          المعتمرين
        </Link>
      )}

      {hasPermission("trips.read") && (
        <Link to="/trips" className="text-gray-700 hover:text-blue-600">
          الرحلات
        </Link>
      )}

      {hasPermission("programs.read") && (
        <Link to="/programs" className="text-gray-700 hover:text-blue-600">
          البرامج
        </Link>
      )}

      {hasPermission("tickets.read") && (
        <Link
          to="/documents/tickets"
          className="text-gray-700 hover:text-blue-600"
        >
          التذاكر
        </Link>
      )}

      {hasPermission("visas.read") && (
        <Link
          to="/documents/visas"
          className="text-gray-700 hover:text-blue-600"
        >
          التأشيرات
        </Link>
      )}

      {hasPermission("passports.read") && (
        <Link
          to="/documents/passports"
          className="text-gray-700 hover:text-blue-600"
        >
          الجوازات
        </Link>
      )}

      {hasPermission("auditLogs.read") && (
        <Link to="/auditlogs" className="text-gray-700 hover:text-blue-600">
          سجل النشاط
        </Link>
      )}

      <div className="ml-auto flex items-center gap-4">
        <span className="font-semibold text-gray-700">{user?.username}</span>

        <Logout />
      </div>
    </nav>
  );
}

export default Navbar;
