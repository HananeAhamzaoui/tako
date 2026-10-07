import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  swalSuccess,
  swalError,
  swalWarning,
} from "../../utils/swal";

import api from "../../api";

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
      return JSON.parse(
        localStorage.getItem("user") || "null",
      );
    } catch {
      return null;
    }
  })();

  const permissions = Array.isArray(
    user?.permissions,
  )
    ? user.permissions
    : Array.isArray(
      user?.role?.permissions,
    )
      ? user.role.permissions
      : [];

  const hasPermission = (key) =>
    permissions.some((item) =>
      typeof item === "string"
        ? item === key
        : item?.key === key,
    );

  const canUpdateAccounts =
    hasPermission("accounts.update");

  // =====================================================
  // NOTES NORMALIZATION
  // =====================================================

  const normalizeNotes = (note) => {
    if (Array.isArray(note)) {
      return note.filter(
        (item) =>
          typeof item === "string",
      );
    }

    if (
      typeof note === "string" &&
      note.trim()
    ) {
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

    note: normalizeNotes(
      account?.note,
    ),
  }));

  const [loading, setLoading] =
    useState(false);

  // =====================================================
  // LOAD ACCOUNT CUSTOMERS
  // =====================================================

  const {
    data: accountCustomers = [],
    isLoading: customersLoading,
  } = useQuery({
    queryKey: [
      "account-customers",
      account?._id,
    ],

    queryFn: async () => {
      const res =
        await api.get("/customers");

      const customers = Array.isArray(
        res.data,
      )
        ? res.data
        : [];

      return customers.filter(
        (customer) =>
          String(
            customer.accountId?._id ||
            customer.accountId,
          ) ===
          String(account._id),
      );
    },

    enabled: !!account?._id,
  });

  // =====================================================
  // CUSTOMER NAME
  // =====================================================

  const getCustomerName = (
    customer,
  ) => {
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
      `${firstName} ${lastName}`.trim() ||
      "بدون اسم"
    );
  };

  // =====================================================
  // ADD NOTE
  // =====================================================

  const addNote = () => {
    setForm((prev) => ({
      ...prev,
      note: [...prev.note, ""],
    }));
  };

  // =====================================================
  // UPDATE NOTE
  // =====================================================

  const updateNote = (
    index,
    value,
  ) => {
    setForm((prev) => ({
      ...prev,
      note: prev.note.map(
        (item, itemIndex) =>
          itemIndex === index
            ? value
            : item,
      ),
    }));
  };

  // =====================================================
  // REMOVE NOTE
  // =====================================================

  const removeNote = (
    index,
  ) => {
    setForm((prev) => ({
      ...prev,
      note: prev.note.filter(
        (_, itemIndex) =>
          itemIndex !== index,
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

      const cleanedNotes =
        form.note
          .filter(
            (note) =>
              typeof note ===
              "string" &&
              note.trim(),
          )
          .map((note) =>
            note.trim(),
          );

      const data = {
        type: form.type,

        tripId: form.tripId,

        responsibleCustomerId:
          form.responsibleCustomerId ||
          null,

        phone: form.phone.trim(),

        note: cleanedNotes,
      };

      await api.put(
        `/accounts/${account._id}`,
        data,
      );

      await swalSuccess("تم تحديث الحساب");

      refresh?.();
      close?.();
    } catch (error) {
      console.error(
        "UPDATE ACCOUNT ERROR:",
        error,
      );

      await swalError(
        "حدث خطأ",
        error.response?.data
          ?.message ||
        "حدث خطأ أثناء تحديث الحساب",
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        dir="rtl"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
      >
        {/* HEADER */}

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">
            تعديل الحساب
          </h2>

          <button
            type="button"
            onClick={close}
            className="text-xl text-gray-400 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        {/* RESPONSIBLE */}

        <div className="mb-4">
          <label className="mb-1 block text-sm text-gray-600">
            المسؤول
          </label>

          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={
              form.responsibleCustomerId ||
              ""
            }
            disabled={
              customersLoading ||
              !canUpdateAccounts
            }
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                responsibleCustomerId:
                  e.target.value ||
                  null,
              }))
            }
          >
            <option value="">
              بدون مسؤول
            </option>

            {accountCustomers.map(
              (customer) => (
                <option
                  key={customer._id}
                  value={customer._id}
                >
                  {getCustomerName(
                    customer,
                  )}
                </option>
              ),
            )}
          </select>

          <p className="mt-1 text-xs text-gray-400">
            يمكن اختيار المسؤول من أعضاء هذا الحساب فقط.
          </p>
        </div>

        {/* TYPE */}

        <div className="mb-4">
          <label className="mb-1 block text-sm text-gray-600">
            نوع الحساب
          </label>

          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={form.type}
            disabled={!canUpdateAccounts}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                type: e.target.value,
              }))
            }
          >
            <option value="family">
              عائلة
            </option>

            <option value="solo">
              فرد
            </option>
          </select>
        </div>

        {/* PHONE */}

        <div className="mb-4">
          <label className="mb-1 block text-sm text-gray-600">
            الهاتف
          </label>

          <input
            type="text"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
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

        {/* NOTES */}

        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm text-gray-600">
              الملاحظات
            </label>

            {canUpdateAccounts && (
              <button
                type="button"
                onClick={addNote}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                + إضافة ملاحظة
              </button>
            )}
          </div>

          {form.note.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-center text-xs text-gray-400">
              لا توجد ملاحظات
            </div>
          ) : (
            <div className="space-y-2">
              {form.note.map(
                (note, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2"
                  >
                    <span className="mt-2 text-xs font-semibold text-gray-400">
                      {index + 1}.
                    </span>

                    <textarea
                      rows={2}
                      value={note}
                      disabled={
                        !canUpdateAccounts
                      }
                      onChange={(e) =>
                        updateNote(
                          index,
                          e.target.value,
                        )
                      }
                      placeholder="اكتب الملاحظة..."
                      className="min-w-0 flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                    />

                    {canUpdateAccounts && (
                      <button
                        type="button"
                        onClick={() =>
                          removeNote(
                            index,
                          )
                        }
                        className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-500 hover:bg-red-50"
                        title="حذف الملاحظة"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ),
              )}
            </div>
          )}
        </div>

        {/* BUTTONS */}

        <div className="flex items-center justify-end gap-2 border-t pt-4">
          <button
            type="button"
            onClick={close}
            className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            إلغاء
          </button>

          {canUpdateAccounts && (
            <button
              type="button"
              onClick={save}
              disabled={loading}
              className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "جاري الحفظ..."
                : "حفظ التعديلات"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}