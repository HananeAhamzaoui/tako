import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../../api";

export default function CustomerModal({ tripId, room, close }) {
  const queryClient = useQueryClient();

  const [accountMode, setAccountMode] = useState("existing");
  const [saving, setSaving] = useState(false);

  // ============================================
  // CUSTOMER FORM
  // ============================================

  const [form, setForm] = useState({
    arFirstName: "",
    arLastName: "",

    frFirstName: "",
    frLastName: "",

    note: "",

    accountId: "",

    programId: "",
    programPrice: 0,
    agreedPrice: "",

    passportNumber: "",
    passportExpiryDate: "",

    visaRequired: true,
    ticketRequired: true,
  });

  // ============================================
  // NEW ACCOUNT
  // ============================================

  const [newAccount, setNewAccount] = useState({
    type: "solo",
    phone: "",
    note: "",
  });

  // ============================================
  // ACCOUNTS
  // ============================================

  const { data: accounts = [], isLoading: accountsLoading } = useQuery({
    queryKey: ["accounts"],

    queryFn: async () => {
      const res = await api.get("/accounts");
      return res.data;
    },
  });

  // ============================================
  // PROGRAMS
  // ============================================

  const { data: programs = [], isLoading: programsLoading } = useQuery({
    queryKey: ["programs", tripId],

    queryFn: async () => {
      const res = await api.get("/programs");

      return res.data.filter((program) =>
        program.tripIds?.some((id) => String(id?._id || id) === String(tripId)),
      );
    },

    enabled: !!tripId,
  });

  // ============================================
  // SELECTED PROGRAM
  // ============================================

  const selectedProgram = programs.find(
    (program) => String(program._id) === String(form.programId),
  );

  // ============================================
  // FORM UPDATE
  // ============================================

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // ============================================
  // PROGRAM CHANGE
  // ============================================

  const handleProgramChange = (programId) => {
    const program = programs.find(
      (item) => String(item._id) === String(programId),
    );

    const price = Number(program?.price || 0);

    setForm((prev) => ({
      ...prev,

      programId,

      // Default program price from Program
      programPrice: price,

      // Default agreed price = program price
      agreedPrice: price,
    }));
  };

  // ============================================
  // NEW ACCOUNT UPDATE
  // ============================================

  const updateNewAccount = (field, value) => {
    setNewAccount((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // ============================================
  // SELECTED ACCOUNT
  // ============================================

  const selectedAccount = accounts.find(
    (account) => String(account._id) === String(form.accountId),
  );

  // ============================================
  // SAVE
  // ============================================

  const save = async () => {
    if (saving) return;

    // ==========================================
    // VALIDATION
    // ==========================================

    if (!form.arFirstName.trim()) {
      alert("أدخل الاسم العربي");
      return;
    }

    if (!form.arLastName.trim()) {
      alert("أدخل النسب العربي");
      return;
    }

    if (!room?._id) {
      alert("الغرفة غير محددة");
      return;
    }

    if (!tripId) {
      alert("الرحلة غير محددة");
      return;
    }

    if (!form.programId) {
      alert("اختر البرنامج");
      return;
    }

    if (accountMode === "existing" && !form.accountId) {
      alert("اختر الحساب");
      return;
    }

    if (accountMode === "new" && !newAccount.phone.trim()) {
      alert("أدخل هاتف ولي الأمر");
      return;
    }

    // ==========================================
    // PROGRAM PRICE
    // ==========================================

    const programPrice = Number(form.programPrice);

    if (!Number.isFinite(programPrice) || programPrice < 0) {
      alert("أدخل سعر البرنامج بشكل صحيح");
      return;
    }

    // ==========================================
    // AGREED PRICE
    // ==========================================

    const agreedPrice = Number(form.agreedPrice);

    if (!Number.isFinite(agreedPrice) || agreedPrice < 0) {
      alert("أدخل السعر المتفق عليه بشكل صحيح");
      return;
    }

    // ==========================================
    // SAVE
    // ==========================================

    try {
      setSaving(true);

      const payload = {
        arFirstName: form.arFirstName.trim(),

        arLastName: form.arLastName.trim(),

        frFirstName: form.frFirstName.trim(),

        frLastName: form.frLastName.trim(),

        note: form.note.trim(),

        tripId,

        roomId: room._id,

        // ======================================
        // PROGRAM
        // ======================================

        // FIX:
        // Previously this was:
        // programId,
        //
        // but no variable named programId existed.
        programId: form.programId,

        // Customer-specific program price
        programPrice,

        // Customer-specific agreed price
        agreedPrice,

        // ======================================
        // PASSPORT
        // ======================================

        passport: {
          number: form.passportNumber.trim(),

          expiryDate: form.passportExpiryDate,
        },

        // ======================================
        // DOCUMENT REQUIREMENTS
        // ======================================

        visaRequired: form.visaRequired,

        ticketRequired: form.ticketRequired,
      };

      // ========================================
      // EXISTING ACCOUNT
      // ========================================

      if (accountMode === "existing") {
        payload.accountId = form.accountId;
      }

      // ========================================
      // NEW ACCOUNT
      // ========================================

      if (accountMode === "new") {
        payload.createAccount = true;

        payload.account = {
          type: newAccount.type,

          phone: newAccount.phone.trim(),

          note: newAccount.note.trim(),
        };
      }

      console.log("CREATE CUSTOMER PAYLOAD:", payload);

      // ========================================
      // CREATE
      // ========================================

      await api.post("/customers", payload);

      // ========================================
      // REFRESH CUSTOMERS
      // ========================================

      await queryClient.invalidateQueries({
        queryKey: ["customers", tripId],
      });

      // ========================================
      // REFRESH ACCOUNTS
      // ========================================

      await queryClient.invalidateQueries({
        queryKey: ["accounts"],
      });

      close();
    } catch (error) {
      console.error(
        "CREATE CUSTOMER ERROR:",
        error.response?.data || error.message,
      );

      alert(error.response?.data?.message || "حدث خطأ أثناء إضافة المعتمر");
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // ROOM
  // ============================================

  const capacity = Number(room?.capacity || 0);

  const occupied = room?.customers?.length || 0;

  const isFull = capacity > 0 && occupied >= capacity;

  // ============================================
  // UI
  // ============================================

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      dir="rtl"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        {/* HEADER */}

        <div className="mb-5 border-b border-gray-100 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-800">إضافة معتمر</h2>

              <div className="mt-2 flex flex-wrap gap-2 text-sm text-gray-500">
                <span className="rounded-md bg-gray-100 px-2 py-1">
                  غرفة {room?.number || "-"}
                </span>

                <span className="rounded-md bg-gray-100 px-2 py-1">
                  {room?.type || "-"}
                </span>

                <span
                  className={`rounded-md px-2 py-1 ${
                    isFull
                      ? "bg-red-100 text-red-600"
                      : "bg-green-100 text-green-600"
                  }`}
                >
                  {occupied} / {capacity}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-lg text-gray-500 transition hover:bg-gray-200 disabled:opacity-50"
            >
              ×
            </button>
          </div>

          {isFull && (
            <p className="mt-2 text-xs text-orange-600">
              الغرفة ممتلئة، ولكن يمكنك إضافة معتمر إضافي.
            </p>
          )}
        </div>

        {/* CUSTOMER INFORMATION */}

        <div className="space-y-3">
          <h4 className="font-semibold text-gray-700">معلومات المعتمر</h4>

          <input
            type="text"
            placeholder="الاسم العربي"
            value={form.arFirstName}
            onChange={(e) => updateForm("arFirstName", e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />

          <input
            type="text"
            placeholder="النسب العربي"
            value={form.arLastName}
            onChange={(e) => updateForm("arLastName", e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />

          <input
            type="text"
            placeholder="Prénom"
            value={form.frFirstName}
            onChange={(e) => updateForm("frFirstName", e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />

          <input
            type="text"
            placeholder="Nom"
            value={form.frLastName}
            onChange={(e) => updateForm("frLastName", e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />
        </div>

        {/* PROGRAM + PRICE */}

        <div className="mt-6 border-t border-gray-100 pt-5">
          <h4 className="mb-3 font-semibold text-gray-700">البرنامج والسعر</h4>

          {/* PROGRAM */}

          <select
            value={form.programId}
            onChange={(e) => handleProgramChange(e.target.value)}
            disabled={programsLoading}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-500 disabled:bg-gray-100"
          >
            <option value="">
              {programsLoading ? "جاري تحميل البرامج..." : "اختر البرنامج"}
            </option>

            {programs.map((program) => (
              <option key={program._id} value={program._id}>
                برنامج {program.number} - {program.name} -{" "}
                {Number(program.price || 0).toLocaleString("fr-MA")} DH
              </option>
            ))}
          </select>

          {/* PROGRAM PRICE */}

          <div className="mt-3">
            <label className="mb-1 block text-sm text-gray-600">
              سعر البرنامج
            </label>

            <input
              type="number"
              min="0"
              step="0.01"
              value={form.programPrice}
              onChange={(e) => updateForm("programPrice", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
              placeholder="سعر البرنامج"
            />

            <p className="mt-1 text-xs text-gray-400">
              يتم اقتراح سعر البرنامج تلقائياً، ويمكنك تعديله.
            </p>
          </div>

          {/* AGREED PRICE */}

          <div className="mt-3">
            <label className="mb-1 block text-sm text-gray-600">
              السعر المتفق عليه
            </label>

            <input
              type="number"
              min="0"
              step="0.01"
              value={form.agreedPrice}
              onChange={(e) => updateForm("agreedPrice", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
              placeholder="السعر المتفق عليه"
            />

            <p className="mt-1 text-xs text-gray-400">
              السعر النهائي الذي سيدفعه المعتمر.
            </p>
          </div>
        </div>

        {/* ACCOUNT */}

        <div className="mt-6 border-t border-gray-100 pt-5">
          <h4 className="mb-3 font-semibold text-gray-700">الحساب</h4>

          <select
            value={accountMode}
            onChange={(e) => setAccountMode(e.target.value)}
            className="mb-3 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-500"
          >
            <option value="existing">حساب موجود</option>

            <option value="new">حساب جديد</option>
          </select>

          {/* EXISTING ACCOUNT */}

          {accountMode === "existing" && (
            <div className="space-y-3">
              <select
                value={form.accountId}
                onChange={(e) => updateForm("accountId", e.target.value)}
                disabled={accountsLoading}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-500 disabled:bg-gray-100"
              >
                <option value="">
                  {accountsLoading ? "جاري تحميل الحسابات..." : "اختر الحساب"}
                </option>

                {accounts.map((account) => (
                  <option key={account._id} value={account._id}>
                    {account.type === "family" ? "عائلة" : "فرد"} -{" "}
                    {account.phone}
                  </option>
                ))}
              </select>

              {selectedAccount && (
                <div className="rounded-lg bg-gray-50 p-3">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>السعر الحالي للحساب</span>

                    <span>
                      {Number(selectedAccount.agreedPrice || 0).toLocaleString(
                        "fr-MA",
                      )}{" "}
                      DH
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between text-sm font-semibold text-gray-800">
                    <span>بعد إضافة هذا المعتمر</span>

                    <span>
                      {(
                        Number(selectedAccount.agreedPrice || 0) +
                        Number(form.agreedPrice || 0)
                      ).toLocaleString("fr-MA")}{" "}
                      DH
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* NEW ACCOUNT */}

          {accountMode === "new" && (
            <div className="space-y-3 rounded-lg bg-gray-50 p-3">
              <select
                value={newAccount.type}
                onChange={(e) => updateNewAccount("type", e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-500"
              >
                <option value="solo">فرد</option>

                <option value="family">عائلة</option>
              </select>

              <input
                type="tel"
                placeholder="هاتف ولي الأمر"
                value={newAccount.phone}
                onChange={(e) => updateNewAccount("phone", e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-500"
              />

              <div className="rounded-lg bg-white p-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">إجمالي الحساب</span>

                  <span className="font-bold text-gray-800">
                    {Number(form.agreedPrice || 0).toLocaleString("fr-MA")} DH
                  </span>
                </div>
              </div>

              <textarea
                placeholder="ملاحظة الحساب"
                value={newAccount.note}
                onChange={(e) => updateNewAccount("note", e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-500"
                rows={2}
              />
            </div>
          )}
        </div>

        {/* PASSPORT */}

        <div className="mt-6 border-t border-gray-100 pt-5">
          <h4 className="mb-3 font-semibold text-gray-700">الجواز</h4>

          <input
            type="text"
            placeholder="رقم الجواز (اختياري)"
            value={form.passportNumber}
            onChange={(e) => updateForm("passportNumber", e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />

          <input
            type="date"
            value={form.passportExpiryDate}
            onChange={(e) => updateForm("passportExpiryDate", e.target.value)}
            className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
          />
        </div>

        {/* DOCUMENT REQUIREMENTS */}

        <div className="mt-6 border-t border-gray-100 pt-5">
          <h4 className="mb-3 font-semibold text-gray-700">متطلبات الرحلة</h4>

          <label className="mb-1 block text-sm text-gray-600">التأشيرة</label>

          <select
            value={form.visaRequired ? "required" : "not_required"}
            onChange={(e) =>
              updateForm("visaRequired", e.target.value === "required")
            }
            className="mb-4 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="required">مطلوبة</option>

            <option value="not_required">غير مطلوبة</option>
          </select>

          <label className="mb-1 block text-sm text-gray-600">التذكرة</label>

          <select
            value={form.ticketRequired ? "required" : "not_required"}
            onChange={(e) =>
              updateForm("ticketRequired", e.target.value === "required")
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="required">مطلوبة</option>

            <option value="not_required">غير مطلوبة</option>
          </select>
        </div>

        {/* CUSTOMER NOTE */}

        <div className="mt-5">
          <textarea
            placeholder="ملاحظة المعتمر"
            value={form.note}
            onChange={(e) => updateForm("note", e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
            rows={3}
          />
        </div>

        {/* BUTTONS */}

        <div className="mt-6 flex justify-start gap-2">
          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {saving ? "جاري الحفظ..." : "حفظ المعتمر"}
          </button>
        </div>
      </div>
    </div>
  );
}
