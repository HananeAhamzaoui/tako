import { useState } from "react";
import { Outlet } from "react-router-dom";
import {
  Plane,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Logout from "../auth/Logout";

function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-slate-100"
    >
      {/* =====================================================
          TOP HEADER
      ===================================================== */}

      <header
        className="
          fixed
          top-0
          left-0
          right-0
          h-20
          bg-white
          border-b
          border-slate-200
          shadow-sm
          z-40
          flex
          items-center
          justify-between
          px-6
        "
      >
        {/* =========================
            LOGO
        ========================= */}

        <div className="flex items-center gap-3">
          <div
            className="
              w-11
              h-11
              rounded-xl
              bg-gradient-to-br
              from-blue-600
              to-indigo-600
              flex
              items-center
              justify-center
              shadow-lg
              shadow-blue-200
            "
          >
            <Plane
              size={23}
              className="text-white"
            />
          </div>

          <div>
            <h1 className="text-lg font-bold text-slate-800">
              Tako Tours
            </h1>

            <p className="text-xs text-slate-400">
              نظام إدارة الرحلات
            </p>
          </div>
        </div>

        {/* =========================
            USER
        ========================= */}

        <div className="flex items-center gap-4">

          <div className="hidden sm:block text-left">
            <p className="text-sm font-semibold text-slate-700">
              {user?.username || "المستخدم"}
            </p>

            <p className="text-xs text-slate-400">
              مرحباً بك
            </p>
          </div>

          <div
            className="
              w-10
              h-10
              rounded-full
              bg-gradient-to-br
              from-blue-500
              to-indigo-600
              flex
              items-center
              justify-center
              text-white
              font-bold
            "
          >
            {user?.username?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="hidden sm:block">
            <Logout />
          </div>

          {/* Mobile menu */}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="
              lg:hidden
              w-10
              h-10
              rounded-xl
              bg-slate-100
              flex
              items-center
              justify-center
              text-slate-600
              hover:bg-slate-200
              transition
            "
          >
            {mobileOpen ? (
              <X size={21} />
            ) : (
              <Menu size={21} />
            )}
          </button>
        </div>
      </header>

      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <main
        className={`
          pt-20
          min-h-screen
          transition-all
          duration-300
          ${collapsed ? "mr-20" : "mr-64"}
        `}
      >
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default Layout;