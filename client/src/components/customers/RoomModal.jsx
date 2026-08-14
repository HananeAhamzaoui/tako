import { useState } from "react";
import api from "../../api";

export default function RoomModal({
  hotel,
  close,
  refresh,
}) {
  const [room, setRoom] = useState({
    type: "رجال",
    capacity: "1",
    note: "",
  });

  const [saving, setSaving] = useState(false);

  const updateRoom = (field, value) => {
    setRoom((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const save = async () => {
    if (saving) return;

    if (!hotel?._id) {
      alert("الفندق غير موجود");
      return;
    }

    const capacity = Number(room.capacity);

    if (
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      capacity > 5
    ) {
      alert("اختر سعة الغرفة بشكل صحيح");
      return;
    }

    try {
      setSaving(true);

      await api.post("/rooms", {
        hotelId: hotel._id,
        type: room.type,
        capacity,
        note: room.note.trim(),
      });

      await refresh();

      close();
    } catch (error) {
      console.error(
        "CREATE ROOM ERROR:",
        error.response?.data || error.message,
      );

      alert(
        error.response?.data?.message ||
          "حدث خطأ أثناء إضافة الغرفة",
      );
    } finally {
      setSaving(false);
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
            إضافة غرفة
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            الفندق:{" "}
            <span className="font-medium text-gray-700">
              {hotel?.name || "-"}
            </span>
          </p>

          <p className="mt-1 text-xs text-gray-400">
            رقم الغرفة سيتم إنشاؤه تلقائياً
          </p>
        </div>

        {/* ROOM */}

        <div className="space-y-3">
          <h4 className="font-semibold text-gray-700">
            معلومات الغرفة
          </h4>

          {/* TYPE */}

          <select
            value={room.type}
            onChange={(e) =>
              updateRoom(
                "type",
                e.target.value,
              )
            }
            disabled={saving}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:bg-gray-100"
          >
            <option value="عائلة">
              عائلة
            </option>

            <option value="رجال">
              رجال
            </option>

            <option value="نساء">
              نساء
            </option>
          </select>

          {/* CAPACITY */}

          <select
            value={room.capacity}
            onChange={(e) =>
              updateRoom(
                "capacity",
                e.target.value,
              )
            }
            disabled={saving}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:bg-gray-100"
          >
            <option value="1">
              1 شخص
            </option>

            <option value="2">
              2 أشخاص
            </option>

            <option value="3">
              3 أشخاص
            </option>

            <option value="4">
              4 أشخاص
            </option>

            <option value="5">
              5 أشخاص
            </option>
          </select>

          {/* NOTE */}

          <textarea
            placeholder="ملاحظة الغرفة"
            value={room.note}
            onChange={(e) =>
              updateRoom(
                "note",
                e.target.value,
              )
            }
            disabled={saving}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
            rows={2}
          />
        </div>

        {/* BUTTONS */}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {saving
              ? "جاري الحفظ..."
              : "إضافة الغرفة"}
          </button>
        </div>
      </div>
    </div>
  );
}