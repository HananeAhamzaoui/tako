import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../api";

export default function AccountModal({ account, tripId, close, refresh }) {
  const [form, setForm] = useState(
    account || {
      type: "solo",

      tripId: tripId || "",

      responsibleCustomerId: null,

      phone: "",

      note: "",
    },
  );

  const [loading, setLoading] = useState(false);

  // =====================================================
  // LOAD ALL TRIPS
  // =====================================================

  const { data: trips = [] } = useQuery({
    queryKey: ["trips"],

    queryFn: async () => {
      const res = await api.get("/trips");

      return res.data;
    },
  });

  // =====================================================
  // LOAD ALL CUSTOMERS
  // =====================================================

  const { data: allCustomers = [] } = useQuery({
    queryKey: ["customers"],

    queryFn: async () => {
      const res = await api.get("/customers");

      return res.data;
    },
  });

  // =====================================================
  // CUSTOMERS OF THIS ACCOUNT
  // =====================================================

  const { data: accountCustomers = [] } = useQuery({
    queryKey: ["account-customers", account?._id],

    queryFn: async () => {
      const res = await api.get("/customers");

      return res.data.filter(
        (customer) =>
          String(customer.accountId?._id || customer.accountId) ===
          String(account._id),
      );
    },

    enabled: !!account?._id,
  });

  // =====================================================
  // TOTALS
  // =====================================================

  const programTotal = accountCustomers.reduce(
    (total, customer) => total + Number(customer.programPrice || 0),
    0,
  );

  const agreedTotal = accountCustomers.reduce(
    (total, customer) => total + Number(customer.agreedPrice || 0),
    0,
  );

  // =====================================================
  // CUSTOMER NAME
  // =====================================================

  const getCustomerName = (customer) => {
    if (!customer) {
      return "غير محدد";
    }

    const firstName = customer.frFirstName || customer.arFirstName || "";

    const lastName = customer.frLastName || customer.arLastName || "";

    return `${firstName} ${lastName}`.trim() || "بدون اسم";
  };

  // =====================================================
  // TRIP NAME
  // =====================================================

  const getTripName = (trip) => {
    if (!trip) {
      return "";
    }

    return trip.name || "رحلة بدون اسم";
  };

  // =====================================================
  // SAVE
  // =====================================================

  const save = async () => {
    if (!form.tripId) {
      alert("المرجو اختيار الرحلة");

      return;
    }

    if (!form.phone.trim()) {
      alert("المرجو إدخال رقم الهاتف");

      return;
    }

    try {
      setLoading(true);

      const data = {
        type: form.type,

        tripId: form.tripId,

        responsibleCustomerId: form.responsibleCustomerId || null,

        phone: form.phone,

        note: form.note,
      };

      if (account) {
        await api.put(`/accounts/${account._id}`, data);
      } else {
        await api.post("/accounts", data);
      }

      refresh();

      close();
    } catch (error) {
      console.error(error);

      alert(error.response?.data?.message || "حدث خطأ أثناء حفظ الحساب");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        dir="rtl"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
      >
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">
            {account ? "تعديل الحساب" : "إضافة حساب"}
          </h2>

          <button
            onClick={close}
            className="text-xl text-gray-400 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        {/* ================================================= */}
        {/* TRIP */}
        {/* ================================================= */}

        <div className="mb-3">
          <label className="mb-1 block text-sm text-gray-600">الرحلة</label>

          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={form.tripId}
            onChange={(e) =>
              setForm({
                ...form,
                tripId: e.target.value,
              })
            }
          >
            <option value="">اختر الرحلة</option>

            {trips.map((trip) => (
              <option key={trip._id} value={trip._id}>
                {getTripName(trip)}
              </option>
            ))}
          </select>
        </div>

        {/* ================================================= */}
        {/* RESPONSIBLE CUSTOMER */}
        {/* ================================================= */}

        <div className="mb-3">
          <label className="mb-1 block text-sm text-gray-600">المسؤول</label>

          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={form.responsibleCustomerId || ""}
            onChange={(e) =>
              setForm({
                ...form,
                responsibleCustomerId: e.target.value || null,
              })
            }
          >
            <option value="">اختر المسؤول</option>

            {allCustomers.map((customer) => (
              <option key={customer._id} value={customer._id}>
                {getCustomerName(customer)}
              </option>
            ))}
          </select>

          <p className="mt-1 text-xs text-gray-400">
            يمكن اختيار مسؤول من أي رحلة
          </p>
        </div>

        {/* ================================================= */}
        {/* TYPE */}
        {/* ================================================= */}

        <div className="mb-3">
          <label className="mb-1 block text-sm text-gray-600">نوع الحساب</label>

          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={form.type}
            onChange={(e) =>
              setForm({
                ...form,
                type: e.target.value,
              })
            }
          >
            <option value="family">عائلة</option>

            <option value="solo">فرد</option>
          </select>
        </div>

        {/* ================================================= */}
        {/* PHONE */}
        {/* ================================================= */}

        <div className="mb-3">
          <label className="mb-1 block text-sm text-gray-600">الهاتف</label>

          <input
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="0612345678"
            value={form.phone}
            onChange={(e) =>
              setForm({
                ...form,
                phone: e.target.value,
              })
            }
          />
        </div>

        {/* ================================================= */}
        {/* ACCOUNT CUSTOMERS / TOTALS */}
        {/* ================================================= */}

        {account && (
          <div className="mb-4 rounded-lg bg-gray-50 p-3">
            <div className="mb-3">
              <div className="mb-2 text-xs font-semibold text-gray-500">
                معتمرو الحساب
              </div>

              {accountCustomers.length === 0 ? (
                <div className="text-xs text-gray-400">
                  لا يوجد معتمرون في هذا الحساب
                </div>
              ) : (
                <div className="space-y-1">
                  {accountCustomers.map((customer) => (
                    <div
                      key={customer._id}
                      className="flex justify-between text-xs"
                    >
                      <span className="text-gray-700">
                        {getCustomerName(customer)}
                      </span>

                      <span className="text-gray-500">
                        {Number(customer.agreedPrice || 0).toLocaleString(
                          "fr-MA",
                        )}{" "}
                        DH
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 pt-3">
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-gray-500">مجموع أسعار البرامج</span>

                <span className="font-semibold">
                  {programTotal.toLocaleString("fr-MA")} DH
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-500">
                  مجموع الأسعار المتفق عليها
                </span>

                <span className="font-bold text-gray-900">
                  {agreedTotal.toLocaleString("fr-MA")} DH
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ================================================= */}
        {/* NOTE */}
        {/* ================================================= */}

        <div className="mb-5">
          <label className="mb-1 block text-sm text-gray-600">ملاحظة</label>

          <textarea
            className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm"
            rows="3"
            placeholder="ملاحظة..."
            value={form.note}
            onChange={(e) =>
              setForm({
                ...form,
                note: e.target.value,
              })
            }
          />
        </div>

        {/* ================================================= */}
        {/* BUTTONS */}
        {/* ================================================= */}

        <div className="flex gap-2">
          <button
            onClick={save}
            disabled={loading}
            className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? "جاري الحفظ..." : "حفظ"}
          </button>

          <button
            onClick={close}
            className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
