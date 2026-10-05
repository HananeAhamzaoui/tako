import { useState } from "react";
import {
  WalletCards,
  ChevronLeft,
  ShieldAlert,
} from "lucide-react";

import TripSelect from "../components/TripSelect";
import AccountTable from "../components/accounts/AccountTable";
import AccountModal from "../components/accounts/AccountModal";

export default function Accounts() {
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
        className="min-h-full bg-slate-50 p-4 sm:p-6"
      >
        <div className="mx-auto max-w-7xl">
          <div className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
            <div className="h-1.5 bg-red-500" />

            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                <ShieldAlert size={28} />
              </div>

              <h2 className="text-base font-bold text-slate-800">
                لا يمكن الوصول إلى الحسابات
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                ليس لديك الصلاحية المطلوبة لعرض الحسابات.
              </p>
            </div>
          </div>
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
      className="min-h-full bg-slate-50 p-3 sm:p-4 lg:p-6"
    >
      <div className="mx-auto max-w-[1700px]">

        {/* ================================================= */}
        {/* PAGE HEADER */}
        {/* ================================================= */}

        <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-1.5 bg-[#2E72A8]" />

          <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#2E72A8]/10 text-[#2E72A8]">
                <WalletCards size={25} strokeWidth={2.2} />
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-800">
                  الحسابات
                </h1>

                <p className="mt-0.5 text-sm text-slate-500">
                  إدارة الحسابات والمدفوعات الخاصة بالرحلات
                </p>
              </div>
            </div>

            <div className="hidden items-center gap-2 rounded-xl bg-[#D17146]/10 px-3 py-2 sm:flex">
              <span className="h-2 w-2 rounded-full bg-[#D17146]" />

              <span className="text-xs font-semibold text-[#A9542F]">
                إدارة مالية
              </span>
            </div>
          </div>
        </div>

        {/* ================================================= */}
        {/* TRIP SELECT */}
        {/* ================================================= */}

        <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-[#D17146]" />

              <h2 className="text-sm font-bold text-slate-700">
                اختيار الرحلة
              </h2>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              اختر الرحلة لعرض الحسابات المرتبطة بها
            </p>
          </div>

          <div className="p-4 sm:p-5">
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
        </div>

        {/* ================================================= */}
        {/* ACCOUNTS */}
        {/* ================================================= */}

        {selectedTripId ? (
          <div className="overflow-hidden rounded-2xl">
            <AccountTable
              tripId={selectedTripId}
              refresh={refresh}
              setRefresh={setRefresh}
              onEdit={openEdit}
            />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="h-1 bg-[#D17146]" />

            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2E72A8]/10 text-[#2E72A8]">
                <WalletCards size={30} strokeWidth={1.8} />
              </div>

              <h3 className="text-base font-bold text-slate-700">
                اختر رحلة للبدء
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                المرجو اختيار رحلة من القائمة أعلاه لعرض الحسابات
                والمدفوعات والأعضاء المرتبطين بها.
              </p>

              <div className="mt-5 flex items-center gap-2 rounded-full bg-[#2E72A8]/5 px-4 py-2 text-xs font-medium text-[#2E72A8]">
                <ChevronLeft size={14} />
                <span>اختر رحلة من الأعلى</span>
              </div>
            </div>
          </div>
        )}

        {/* ================================================= */}
        {/* ACCOUNT EDIT MODAL */}
        {/* ================================================= */}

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