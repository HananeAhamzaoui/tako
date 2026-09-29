
import { useState } from "react";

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
  const canCreateAccounts = hasPermission("accounts.create");

  // =====================================================
  // STATE
  // =====================================================

  const [selectedTripId, setSelectedTripId] = useState("");

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const [refresh, setRefresh] = useState(false);

  // =====================================================
  // OPEN CREATE
  // =====================================================

  const openCreate = () => {
    if (!canCreateAccounts) {
      return;
    }

    if (!selectedTripId) {
      alert("المرجو اختيار الرحلة أولا");
      return;
    }

    setSelected(null);
    setOpen(true);
  };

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
      <div dir="rtl" className="p-6">
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-600">
            ليس لديك صلاحية لعرض الحسابات
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div className="p-4" dir="rtl">
      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="mb-5 flex items-center justify-between gap-4">
        <h4 className="text-lg font-bold text-gray-800">
          الحسابات
        </h4>

        {canCreateAccounts && (
          <button
            type="button"
            onClick={openCreate}
            disabled={!selectedTripId}
            className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            + إضافة حساب
          </button>
        )}
      </div>

      {/* ================================================= */}
      {/* TRIP SELECT */}
      {/* ================================================= */}

      <div className="mb-5">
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

      {/* ================================================= */}
      {/* ACCOUNTS */}
      {/* ================================================= */}

      {selectedTripId ? (
        <AccountTable
          tripId={selectedTripId}
          refresh={refresh}
          setRefresh={setRefresh}
          onEdit={openEdit}
        />
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
          المرجو اختيار رحلة لعرض الحسابات
        </div>
      )}

      {/* ================================================= */}
      {/* ACCOUNT MODAL */}
      {/* ================================================= */}

      {open && (
        <AccountModal
          account={selected}
          tripId={selectedTripId}
          close={closeModal}
          refresh={() => setRefresh((prev) => !prev)}
        />
      )}
    </div>
  );
}