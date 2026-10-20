import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  X,
  UserRound,
  UsersRound,
  Phone,
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  Save,
  Pencil,
  LoaderCircle,
  BriefcaseBusiness,
} from "lucide-react";

import {
  swalSuccess,
  swalError,
  swalWarning,
} from "../../utils/swal";

import api from "../../api";

// =====================================================
// BRAND COLORS
// =====================================================

const ORANGE = "#D17146";
const BLUE = "#2E72A8";

// =====================================================
// COMPONENT
// =====================================================

export default function AccountModal({
  account,
  close,
  refresh,
}) {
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
      typeof item === "string"
        ? item === key
        : item?.key === key,
    );

  const canUpdateAccounts = hasPermission("accounts.update");

  // =====================================================
  // NOTES NORMALIZATION
  // =====================================================

  const normalizeNotes = (note) => {
    if (Array.isArray(note)) {
      return note.filter(
        (item) => typeof item === "string",
      );
    }

    if (typeof note === "string" && note.trim()) {
      return [note];
    }

    return [];
  };

  // =====================================================
  // FORM
  // =====================================================

  const [form, setForm] = useState(() => ({
    type: account?.type || "solo",

    tripId:
      account?.tripId?._id ||
      account?.tripId ||
      "",

    responsibleCustomerId:
      account?.responsibleCustomerId?._id ||
      account?.responsibleCustomerId ||
      null,

    phone: account?.phone || "",

    note: normalizeNotes(account?.note),
  }));

  const [loading, setLoading] = useState(false);

  // =====================================================
  // LOAD ACCOUNT CUSTOMERS
  // =====================================================

  const {
    data: accountCustomers = [],
    isLoading: customersLoading,
  } = useQuery({
    queryKey: ["account-customers", account?._id],

    queryFn: async () => {
      const res = await api.get("/customers");

      const customers = Array.isArray(res.data)
        ? res.data
        : [];

      return customers.filter(
        (customer) =>
          String(
            customer.accountId?._id ||
            customer.accountId,
          ) === String(account._id),
      );
    },

    enabled: !!account?._id,
  });

  // =====================================================
  // CUSTOMER NAME
  // =====================================================

  const getCustomerName = (customer) => {
    if (!customer) {
      return "غير محدد";
    }

    const firstName =
      customer.frFirstName ||
      customer.arFirstName ||
      "";

    const lastName =
      customer.frLastName ||
      customer.arLastName ||
      "";

    return (
      `${ firstName } ${ lastName } `.trim() ||
      "بدون اسم"
    );
  };

  // =====================================================
  // NOTES
  // =====================================================

  const addNote = () => {
    setForm((prev) => ({
      ...prev,
      note: [...prev.note, ""],
    }));
  };

  const updateNote = (index, value) => {
    setForm((prev) => ({
      ...prev,
      note: prev.note.map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    }));
  };

  const removeNote = (index) => {
    setForm((prev) => ({
      ...prev,
      note: prev.note.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  // =====================================================
  // SAVE
  // =====================================================

  const save = async () => {
    if (!canUpdateAccounts) {
      return;
    }

    if (!account?._id) {
      return;
    }

    if (!form.phone.trim()) {
      await swalWarning(
        "رقم الهاتف مطلوب",
        "المرجو إدخال رقم الهاتف",
      );

      return;
    }

    try {
      setLoading(true);

      const cleanedNotes = form.note
        .filter(
          (note) =>
            typeof note === "string" &&
            note.trim(),
        )
        .map((note) => note.trim());

      const data = {
        type: form.type,
        tripId: form.tripId,
        responsibleCustomerId:
          form.responsibleCustomerId || null,
        phone: form.phone.trim(),
        note: cleanedNotes,
      };

      await api.put(`/accounts/${ account._id }`, data);

      await swalSuccess("تم تحديث الحساب");

      refresh?.();
      close?.();
    } catch (error) {
      console.error("UPDATE ACCOUNT ERROR:", error);

      await swalError(
        "حدث خطأ",
        error.response?.data?.message ||
          "حدث خطأ أثناء تحديث الحساب",
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // STYLES
  // =====================================================

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#2e72a8] focus:ring-4 focus:ring-[#2e72a8]/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-[3px] sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          close?.();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">

        {/* =================================================
            HEADER
        ================================================= */}

        <div
          className="relative shrink-0 overflow-hidden px-5 py-5 sm:px-6"
          style={{
            background:
              "linear-gradient(135deg, #2E72A8 0%, #245780 100%)",
          }}
        >
          <div className="pointer-events-none absolute -left-10 -top-14 h-36 w-36 rounded-full bg-white/[0.07]" />

          <div className="pointer-events-none absolute -bottom-16 right-24 h-32 w-32 rounded-full bg-[#D17146]/25" />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white shadow-inner ring-1 ring-white/20">
                <BriefcaseBusiness size={23} strokeWidth={1.8} />
              </div>

              <div className="min-w-0">
                <h2 className="text-lg font-bold text-white sm:text-xl">
                  تعديل الحساب
                </h2>

                <p className="mt-1 text-xs text-white/75 sm:text-sm">
                  إدارة بيانات الحساب والمسؤول والملاحظات
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={close}
              disabled={loading}
              aria-label="إغلاق"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          <div className="relative mt-4 flex items-center gap-2 border-t border-white/15 pt-3 text-xs text-white/80">
            <Pencil size={14} />
            <span>
              {canUpdateAccounts
                ? "يمكنك تعديل بيانات الحساب"
                : "وضع القراءة فقط"}
            </span>
          </div>
        </div>

        {/* =================================================
            FORM CONTENT
        ================================================= */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-5 p-5 sm:p-6">

            {/* RESPONSIBLE */}

            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-5 flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${ BLUE } 12`,
                    color: BLUE,
                  }}
                >
                  <UserRound size={20} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    المسؤول عن الحساب
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    اختيار المسؤول من أعضاء الحساب
                  </p>
                </div>
              </div>

              <label className={labelClass}>
                المسؤول
              </label>

              <div className="relative">
                <UsersRound
                  size={18}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  className={`${ inputClass } pr - 11`}
                  value={form.responsibleCustomerId || ""}
                  disabled={
                    customersLoading ||
                    !canUpdateAccounts
                  }
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      responsibleCustomerId:
                        e.target.value || null,
                    }))
                  }
                >
                  <option value="">
                    بدون مسؤول
                  </option>

                  {accountCustomers.map((customer) => (
                    <option
                      key={customer._id}
                      value={customer._id}
                    >
                      {getCustomerName(customer)}
                    </option>
                  ))}
                </select>
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-400">
                {customersLoading
                  ? "جارٍ تحميل أعضاء الحساب..."
                  : "يمكن اختيار المسؤول من أعضاء هذا الحساب فقط."}
              </p>
            </section>

            {/* ACCOUNT DETAILS */}

            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-5 flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${ ORANGE } 15`,
                    color: ORANGE,
                  }}
                >
                  <BriefcaseBusiness size={20} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    بيانات الحساب
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    نوع الحساب ورقم الهاتف
                  </p>
                </div>
              </div>

              <div className="space-y-4">

                {/* TYPE */}

                <div>
                  <label className={labelClass}>
                    نوع الحساب
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={!canUpdateAccounts}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          type: "solo",
                        }))
                      }
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition disabled:cursor-not-allowed ${
                        form.type === "solo"
                          ? "border-[#2e72a8] bg-[#2e72a8]/[0.07] text-[#2e72a8] ring-2 ring-[#2e72a8]/10"
                          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                      } `}
                    >
                      <UserRound size={17} />
                      فرد
                    </button>

                    <button
                      type="button"
                      disabled={!canUpdateAccounts}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          type: "family",
                        }))
                      }
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition disabled:cursor-not-allowed ${
                        form.type === "family"
                          ? "border-[#d17146] bg-[#d17146]/[0.07] text-[#b85d35] ring-2 ring-[#d17146]/10"
                          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                      } `}
                    >
                      <UsersRound size={17} />
                      عائلة
                    </button>
                  </div>
                </div>

                {/* PHONE */}

                <div>
                  <label className={labelClass}>
                    رقم الهاتف
                  </label>

                  <div className="relative">
                    <Phone
                      size={18}
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="text"
                      dir="ltr"
                      className={`${ inputClass } pr - 11 text - right`}
                      placeholder="0612345678"
                      value={form.phone}
                      disabled={!canUpdateAccounts}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* NOTES */}

            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${ ORANGE } 15`,
                      color: ORANGE,
                    }}
                  >
                    <FileText size={20} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      الملاحظات
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      معلومات إضافية عن الحساب
                    </p>
                  </div>
                </div>

                {canUpdateAccounts && (
                  <button
                    type="button"
                    onClick={addNote}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-95"
                    style={{
                      backgroundColor: BLUE,
                    }}
                  >
                    <Plus size={15} />
                    إضافة
                  </button>
                )}
              </div>

              {form.note.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center">
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                    <FileText size={20} />
                  </div>

                  <p className="text-sm font-medium text-slate-500">
                    لا توجد ملاحظات
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    يمكنك إضافة ملاحظة عند الحاجة
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {form.note.map((note, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs font-bold text-slate-500">
                          <span
                            className="flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold"
                            style={{
                              backgroundColor: `${ BLUE } 12`,
                              color: BLUE,
                            }}
                          >
                            {index + 1}
                          </span>
                          الملاحظة {index + 1}
                        </span>

                        {canUpdateAccounts && (
                          <button
                            type="button"
                            onClick={() => removeNote(index)}
                            title="حذف الملاحظة"
                            aria-label={`حذف الملاحظة ${ index + 1 } `}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-100 bg-white text-red-500 transition hover:border-red-200 hover:bg-red-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>

                      <textarea
                        rows={2}
                        value={note}
                        disabled={!canUpdateAccounts}
                        onChange={(e) =>
                          updateNote(index, e.target.value)
                        }
                        placeholder="اكتب الملاحظة هنا..."
                        className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#2e72a8] focus:ring-4 focus:ring-[#2e72a8]/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
          <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
            <Save size={15} />

            <span>
              {canUpdateAccounts
                ? "احفظ التغييرات عند الانتهاء"
                : "عرض بيانات الحساب"}
            </span>
          </div>

          <div className="mr-auto flex items-center gap-2">
            <button
              type="button"
              onClick={close}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
            >
              إلغاء
            </button>

            {canUpdateAccounts && (
              <button
                type="button"
                onClick={save}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60 sm:px-5"
                style={{
                  backgroundColor: BLUE,
                }}
              >
                {loading ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                    جارٍ الحفظ...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />
                    حفظ التعديلات
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}