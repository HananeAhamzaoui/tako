
import { useState } from "react";

import {
  WalletCards,
  ChevronLeft,
  ShieldAlert,
  Plane,
  Users,
  CreditCard,
  Sparkles,
  ArrowLeft,
} from "lucide-react";

import TripSelect from "../components/TripSelect";
import AccountTable from "../components/accounts/AccountTable";
import AccountModal from "../components/accounts/AccountModal";

// =====================================================
// PERMISSIONS
// =====================================================

const user = (() => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
})();

const permissions = Array.isArray(user?.permissions)
  ? user.permissions
  : Array.isArray(user?.role?.permissions)
    ? user.role.permissions
    : [];

const hasPermission = (key) =>
  permissions.some((item) =>
    typeof item === "string" ? item === key : item?.key === key,
  );

// =====================================================
// COMPONENT
// =====================================================

export default function Accounts() {
  const canReadAccounts = hasPermission("accounts.read");

  // =====================================================
  // STATE
  // =====================================================

  const [selectedTripId, setSelectedTripId] = useState("");

  const [open, setOpen] = useState(false);

  const [selected, setSelected] = useState(null);

  const [refresh, setRefresh] = useState(false);

  // =====================================================
  // OPEN EDIT
  // =====================================================

  const openEdit = (account) => {
    if (!account) {
      return;
    }

    setSelected(account);
    setOpen(true);
  };

  // =====================================================
  // CLOSE MODAL
  // =====================================================

  const closeModal = () => {
    setOpen(false);
    setSelected(null);
  };

  // =====================================================
  // NO READ PERMISSION
  // =====================================================

  if (!canReadAccounts) {
    return (
      <div
        dir="rtl"
        className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-[1700px]">
          <section className="overflow-hidden rounded-[28px] border border-red-100 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
            <div className="h-1.5 bg-gradient-to-l from-red-400 to-red-600" />

            <div className="flex min-h-[360px] flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[24px] bg-red-50 text-red-500">
                <ShieldAlert size={34} strokeWidth={1.7} />
              </div>

              <h2 className="mt-5 text-lg font-extrabold text-slate-800">
                لا يمكن الوصول إلى الحسابات
              </h2>

              <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
                ليس لديك الصلاحية المطلوبة لعرض الحسابات والمدفوعات.
                يرجى التواصل مع المسؤول للحصول على صلاحية الوصول.
              </p>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50 px-4 py-2 text-xs font-bold text-red-600">
                <ShieldAlert size={15} />
                الوصول غير متاح
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1700px] space-y-6">
        {/* =================================================
            HERO
        ================================================= */}

        <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] p-6 text-white shadow-[0_16px_45px_rgba(46,114,168,0.20)] sm:p-8">
          <div className="pointer-events-none absolute -left-16 -top-24 -z-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" />

          <div className="pointer-events-none absolute -bottom-28 right-[30%] -z-10 h-72 w-72 rounded-full bg-[#D17146]/20 blur-3xl" />

          <div className="pointer-events-none absolute right-12 top-0 -z-10 h-40 w-40 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute right-20 top-8 -z-10 h-24 w-24 rounded-full border border-white/10" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-inner backdrop-blur-sm">
                <WalletCards size={28} strokeWidth={1.8} />
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-blue-50">
                    <Sparkles size={12} />
                    الإدارة المالية
                  </span>

                  {selectedTripId && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F5B08E]" />
                      الرحلة محددة
                    </span>
                  )}
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  الحسابات والمدفوعات
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-7 text-blue-50/90">
                  إدارة الحسابات المالية للعملاء، ومتابعة المدفوعات
                  والأعضاء المرتبطين بكل رحلة من مكان واحد.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <CreditCard size={20} />
              </div>

              <div>
                <p className="text-xs font-medium text-blue-100">
                  نطاق الإدارة
                </p>
                <p className="mt-1 text-sm font-extrabold text-white">
                  الحسابات حسب الرحلة
                </p>
              </div>
            </div>
          </div>

          <div className="relative mt-7 grid grid-cols-1 gap-3 border-t border-white/15 pt-5 sm:grid-cols-2">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <Plane size={17} />
              </div>

              <div>
                <p className="text-xs font-medium text-blue-100">
                  الرحلة الحالية
                </p>

                <p className="mt-0.5 text-sm font-bold">
                  {selectedTripId ? "تم اختيار الرحلة" : "بانتظار اختيار الرحلة"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <Users size={17} />
              </div>

              <div>
                <p className="text-xs font-medium text-blue-100">
                  عرض الحسابات
                </p>

                <p className="mt-0.5 text-sm font-bold">
                  {selectedTripId ? "الحسابات المرتبطة بالرحلة" : "اختر رحلة للمتابعة"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            TRIP SELECT
        ================================================= */}

        <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2E72A8]">
              <Plane size={19} />
            </div>

            <div>
              <h2 className="text-sm font-extrabold text-slate-800">
                اختيار الرحلة
              </h2>

              <p className="mt-1 text-xs leading-5 text-slate-400">
                حدد الرحلة لعرض الحسابات والمدفوعات والأعضاء المرتبطين بها.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <TripSelect
              tripId={selectedTripId}
              setTripId={(tripId) => {
                setSelectedTripId(tripId);

                // Close modal when changing trip
                setOpen(false);
                setSelected(null);
              }}
            />
          </div>
        </section>

        {/* =================================================
            ACCOUNTS / EMPTY STATE
        ================================================= */}

        {selectedTripId ? (
          <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#2E72A8]">
                  <WalletCards size={22} />
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    حسابات الرحلة
                  </h2>

                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    عرض وإدارة الحسابات المالية المرتبطة بالرحلة المحددة.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600">
                  <Plane size={15} className="text-[#2E72A8]" />
                  حسب الرحلة المحددة
                </span>

                <span className="inline-flex items-center gap-2 rounded-xl border border-orange-100 bg-orange-50 px-3 py-2 text-xs font-bold text-[#B65D38]">
                  <CreditCard size={15} />
                  الإدارة المالية
                </span>
              </div>
            </div>

            <div className="h-px bg-gradient-to-l from-[#2E72A8]/30 via-slate-100 to-[#D17146]/30" />

            <div className="p-3 sm:p-5">
              <AccountTable
                tripId={selectedTripId}
                refresh={refresh}
                setRefresh={setRefresh}
                onEdit={openEdit}
              />
            </div>
          </section>
        ) : (
          <section className="flex min-h-[340px] flex-col items-center justify-center rounded-[26px] border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
            <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[24px] bg-blue-50 text-[#2E72A8]">
              <WalletCards size={34} strokeWidth={1.6} />
            </div>

            <h2 className="mt-5 text-base font-extrabold text-slate-800">
              اختر رحلة للبدء
            </h2>

            <p className="mt-2 max-w-md text-sm leading-7 text-slate-400">
              يرجى اختيار رحلة من القائمة أعلاه لعرض الحسابات والمدفوعات
              والأعضاء المرتبطين بها.
            </p>

            <div className="mt-5 flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-[#B65D38]">
              <span className="h-2 w-2 rounded-full bg-[#D17146]" />
              اختر رحلة للمتابعة
              <ChevronLeft size={14} />
            </div>
          </section>
        )}

        {/* =================================================
            ACCOUNT EDIT MODAL
        ================================================= */}

        {open && selected && (
          <AccountModal
            account={selected}
            close={closeModal}
            refresh={() => setRefresh((prev) => !prev)}
          />
        )}
      </div>
    </div>
  );
}
