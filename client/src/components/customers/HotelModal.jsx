
import { useState } from "react";
import api from "../../api";

export default function HotelModal({ close, refresh }) {
  const [form, setForm] = useState({
    name: "",
    city: "",
    type: "اقتصادي",
    note: "",
  });

  const [loading, setLoading] = useState(false);

  const save = async () => {
    if (!form.name.trim()) {
      alert("أدخل اسم الفندق");
      return;
    }

    if (!form.city.trim()) {
      alert("أدخل المدينة");
      return;
    }

    try {
      setLoading(true);

      // HOTEL IS GLOBAL
      // No tripId is sent.

      await api.post("/hotels", {
        name: form.name.trim(),
        city: form.city.trim(),
        type: form.type,
        note: form.note.trim(),
      });

      await refresh();

      close();
    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
          "حدث خطأ أثناء إضافة الفندق"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
        dir="rtl"
      >
        {/* HEADER */}

        <div className="mb-5">
          <h2 className="text-xl font-bold text-gray-800">
            إضافة فندق
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            الفندق سيُضاف إلى قاعدة البيانات ويمكن استخدامه في أي رحلة.
          </p>
        </div>

        {/* FORM */}

        <div className="space-y-3">
          <input
            placeholder="اسم الفندق"
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value,
              })
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />

          <input
            placeholder="المدينة"
            value={form.city}
            onChange={(e) =>
              setForm({
                ...form,
                city: e.target.value,
              })
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />

          <select
            value={form.type}
            onChange={(e) =>
              setForm({
                ...form,
                type: e.target.value,
              })
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="اقتصادي">اقتصادي</option>
            <option value="متوسط">متوسط</option>
            <option value="سياحي">سياحي</option>
          </select>

          <textarea
            placeholder="ملاحظة الفندق"
            value={form.note}
            onChange={(e) =>
              setForm({
                ...form,
                note: e.target.value,
              })
            }
            rows="3"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />
        </div>

        {/* BUTTONS */}

        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={close}
            disabled={loading}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            إلغاء
          </button>

          <button
            onClick={save}
            disabled={loading}
            className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? "جاري الحفظ..." : "إضافة الفندق"}
          </button>
        </div>
      </div>
    </div>
  );
}