import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  WalletCards,
  UserRound,
  Plane,
  ClipboardList,
  Ticket,
  FileCheck,
  BookOpen,
  History,
  ChevronLeft,
  ChevronRight,
  BedDouble,
  ContactRound,
} from "lucide-react";

function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const user = JSON.parse(localStorage.getItem("user"));

  const hasPermission = (permission) => {
    return user?.permissions?.includes(permission);
  };

  const navItems = [
    {
      label: "لوحة التحكم",
      path: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "الرحلات",
      path: "/trips",
      icon: Plane,
      permission: "trips.read",
    },
    {
      label: "البرامج",
      path: "/programs",
      icon: ClipboardList,
      permission: "programs.read",
    },
    {
      label: "المعتمرون",
      path: "/customers",
      icon: UserRound,
      permission: "customers.read",
    },
    {
      label: "الجوازات",
      path: "/documents/passports",
      icon: BookOpen,
      permission: "passports.read",
    },
    {
      label: "التذاكر",
      path: "/documents/tickets",
      icon: Ticket,
      permission: "tickets.read",
    },
    {
      label: "التأشيرات",
      path: "/documents/visas",
      icon: FileCheck,
      permission: "visas.read",
    },
    {
      label: "الحسابات",
      path: "/accounts",
      icon: WalletCards,
      permission: "accounts.read",
    },
    {
      label: "العملاء",
      path: "/sources",
      icon: ContactRound,
      permission: "sources.read",
    },
    {
      label: "الحجوزات",
      path: "/reservations",
      icon: BedDouble,
      permission: "reservations.read",
    },
    {
      label: "المستخدمون",
      path: "/users",
      icon: Users,
      permission: "users.read",
    },
    {
      label: "سجل النشاط",
      path: "/auditlogs",
      icon: History,
      permission: "auditLogs.read",
    },
  ];

  const visibleItems = navItems.filter(
    (item) => !item.permission || hasPermission(item.permission)
  );

  return (
    <>
      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <aside
        className={`
          fixed
          top-20
          right-0
          z-30
          h-[calc(100vh-5rem)]
          bg-white
          border-l
          border-slate-200
          shadow-lg
          transition-all
          duration-300
          flex
          flex-col
          ${ collapsed ? "w-20" : "w-64" }
          ${ mobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0" }
        `}
      >
        {/* =================================================
            MENU TITLE
        ================================================= */}

        <div className="px-4 pt-6 pb-3">
          {!collapsed && (
            <p className="px-3 text-[11px] font-bold text-slate-400">
              القائمة الرئيسية
            </p>
          )}
        </div>

        {/* =================================================
            NAVIGATION
        ================================================= */}

        <nav className="flex-1 overflow-y-auto px-3">
          <div className="space-y-1">
            {visibleItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `
                    group
                    relative
                    flex
                    items-center
                    gap-3
                    px-3
                    py-3
                    rounded-xl
                    transition-all
                    duration-200
                    ${
                      isActive
                        ? "bg-brand/10 text-brand"
                        : "text-slate-600 hover:bg-slate-50 hover:text-brand"
                    }

                    ${ collapsed ? "justify-center" : "" }
                  `}
                >
                  {({ isActive }) => (
                    <>
                      {/* Active indicator */}

                      {isActive && (
                        <span
                          className="
                            absolute
                            right-0
                            top-1/2
                            -translate-y-1/2
                            w-1
                            h-7
                            rounded-l-full
                            bg-brand
                          "
                        />
                      )}

                      {/* Icon */}

                      <Icon
                        size={20}
                        strokeWidth={isActive ? 2.5 : 2}
                        className="
                          flex-shrink-0
                          transition-transform
                          duration-200
                          group-hover:scale-110
                        "
                      />

                      {/* Label */}

                      {!collapsed && (
                        <span className="font-bold text-sm">
                          {item.label}
                        </span>
                      )}

                      {/* Tooltip */}

                      {collapsed && (
                        <div
                          className="
                            absolute
                            right-full
                            mr-3
                            px-3
                            py-2
                            rounded-lg
                            bg-slate-900
                            text-white
                            text-xs
                            whitespace-nowrap
                            opacity-0
                            pointer-events-none
                            group-hover:opacity-100
                            transition-opacity
                            shadow-lg
                            z-50
                          "
                        >
                          {item.label}
                        </div>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* =====================================================
            BOTTOM
        ===================================================== */}

        <div className="p-3 border-t border-slate-200">
          {!collapsed && (
            <div className="px-3 py-3 mb-2">
              <p className="text-xs font-semibold text-brand">
                Takotours
              </p>

              <p className="mt-1 text-[11px] text-slate-400">
                وكالة الأسفار والسياحة
              </p>
            </div>
          )}

          {/* Collapse */}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className={`
              w-full
              flex
              items-center
              gap-3
              px-3
              py-3
              rounded-xl
              text-slate-500
              hover:bg-slate-50
              hover:text-brand
              transition

              ${ collapsed ? "justify-center" : "" }
            `}
          >
            {collapsed ? (
              <ChevronLeft size={19} />
            ) : (
              <>
                <ChevronRight size={19} />

                <span className="text-sm font-medium">
                  تصغير القائمة
                </span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* =====================================================
          MOBILE OVERLAY
      ===================================================== */}

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="
            fixed
            inset-0
            bg-slate-900/40
            backdrop-blur-sm
            z-20
            lg:hidden
          "
        />
      )}
    </>
  );
}

export default Sidebar;