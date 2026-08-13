import { useEffect, useState } from "react";
import api from "../api";
import AccountTable from "../components/accounts/AccountTable";
import AccountModal from "../components/accounts/AccountModal";

export default function Accounts() {
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState("");

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const [refresh, setRefresh] = useState(false);

  // =====================================================
  // LOAD TRIPS
  // =====================================================

  const loadTrips = async () => {
    try {
      const res = await api.get("/trips");

      setTrips(res.data);
    } catch (error) {
      console.error("LOAD TRIPS ERROR:", error);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  // =====================================================
  // OPEN CREATE
  // =====================================================

  const openCreate = () => {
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
    setSelected(account);
    setOpen(true);
  };

  return (
    <div className="p-4" dir="rtl">
      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="mb-5 flex items-center justify-between gap-4">
        <h4 className="text-lg font-bold text-gray-800">الحسابات</h4>

        <button
          onClick={openCreate}
          disabled={!selectedTripId}
          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          + إضافة حساب
        </button>
      </div>

      {/* ================================================= */}
      {/* TRIP SELECT */}
      {/* ================================================= */}

      <div className="mb-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          اختر الرحلة
        </label>

        <select
          value={selectedTripId}
          onChange={(e) => {
            setSelectedTripId(e.target.value);

            // Close modal when changing trip
            setOpen(false);
            setSelected(null);
          }}
          className="w-full max-w-md rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black"
        >
          <option value="">-- اختر الرحلة --</option>

          {trips.map((trip) => (
            <option key={trip._id} value={trip._id}>
              {trip.name}
              {trip.startDate ? ` - ${trip.startDate}` : ""}
            </option>
          ))}
        </select>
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
          close={() => {
            setOpen(false);
            setSelected(null);
          }}
          refresh={() => setRefresh((prev) => !prev)}
        />
      )}
    </div>
  );
}
