import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Plane, Menu, X } from "lucide-react";

import Sidebar from "../components/Sidebar";
import Logout from "../auth/Logout";

function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50">
      <header className="fixed top-0 right-0 left-0 z-40 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-brand/25">
            <Plane size={23} strokeWidth={2.2} />
          </div>

          <div>
            <h1 className="text-lg font-black tracking-tight text-slate-800">
              Takotours
            </h1>

            <p className="text-xs text-slate-400">وكالة الأسفار والسياحة</p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden text-left sm:block">
            <p className="text-sm font-semibold text-slate-700">
              {user?.username || "المستخدم"}
            </p>

            <p className="text-xs text-slate-400">مرحباً بك</p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-bold text-white shadow-md shadow-brand/20">
            {user?.username?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="hidden sm:block">
            <Logout />
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-brand/10 hover:text-brand lg:hidden"
          >
            {mobileOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <main
        className={`min-h-screen pt-20 transition-all duration-300 ${
          collapsed ? "mr-20" : "mr-64"
        }`}
      >
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
