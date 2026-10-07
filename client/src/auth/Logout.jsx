import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

function Logout() {
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  }

  return (
    <button
      type="button"
      onClick={logout}
      className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-accent/30 hover:bg-accent/5 hover:text-accent"
    >
      <LogOut size={16} />
      <span>خروج</span>
    </button>
  );
}

export default Logout;
