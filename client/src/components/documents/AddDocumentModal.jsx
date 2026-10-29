
import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  FileCheck2,
  FileImage,
  FileText,
  Loader2,
  ShieldCheck,
  Ticket,
  Upload,
  UserRound,
  X,
} from "lucide-react";

import api from "../../api";

// =====================================================
// BRAND COLORS
// =====================================================

const ORANGE = "#d17146";
const BLUE = "#2e72a8";

// =====================================================
// DATE HELPERS
// =====================================================

const parseDateInput = (value) => {
  if (!value) return null;

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  return Number.isNaN(date.getTime()) ? null : date;
};

const addMonths = (date, months) => {
  const result = new Date(date);
  const originalDay = result.getDate();

  result.setDate(1);
  result.setMonth(result.getMonth() + months);

  const lastDayOfMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();

  result.setDate(Math.min(originalDay, lastDayOfMonth));

  return result;
};

const getPassportExpiryStatus = (expiryDate) => {
  if (!expiryDate) return null;

  const expiry = parseDateInput(expiryDate);

  if (!expiry) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sixMonthsFromToday = addMonths(today, 6);
  const oneYearFromToday = addMonths(today, 12);

  if (expiry < today) {
    return {
      type: "expired",
      message: "جواز السفر منتهي الصلاحية",
      className: "border-red-200 bg-red-50 text-red-600",
    };
  }

  if (expiry < sixMonthsFromToday) {
    return {
      type: "danger",
      message: "تنبيه: جواز السفر سينتهي خلال أقل من 6 أشهر",
      className: "border-red-200 bg-red-50 text-red-600",
    };
  }

  if (expiry < oneYearFromToday) {
    return {
      type: "warning",
      message: "جواز السفر ساري، لكن تنتهي صلاحيته خلال أقل من سنة",
      className: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  return {
    type: "valid",
    message: "جواز السفر ساري الصلاحية",
    className: "border-emerald-200 bg-emerald-50 text-emerald-600",
  };
};

// =====================================================
// COMPONENT
// =====================================================

export default function AddDocumentModal({
  type,
  tripId,
  selectedCustomerId = "",
  document = null,
  onClose,
  onSaved,
}) {
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [saving, setSaving] = useState(false);

  const [customerId, setCustomerId] = useState(
    selectedCustomerId || "",
  );

  const [passportNumber, setPassportNumber] = useState("");
  const [passportExpiryDate, setPassportExpiryDate] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const isPassport = type === "passport";
  const isVisa = type === "visa";
  const isTicket = type === "ticket";
  const isEdit = Boolean(document?._id);

  const title = isPassport
    ? isEdit
      ? "تعديل جواز السفر"
      : "إضافة جواز السفر"
    : isVisa
      ? isEdit
        ? "تعديل التأشيرة"
        : "إضافة التأشيرة"
      : isEdit
        ? "تعديل التذكرة"
        : "إضافة التذكرة";

  const subtitle = isPassport
    ? "إدارة بيانات جواز السفر وصورته"
    : isVisa
      ? "إدارة ملف التأشيرة الخاص بالمعتمر"
      : "إدارة ملف تذكرة السفر الخاصة بالمعتمر";

  const DocumentIcon = isPassport
    ? FileImage
    : isVisa
      ? ShieldCheck
      : Ticket;

  const accept = isPassport
    ? "image/jpeg,image/jpg,image/png,image/webp"
    : "application/pdf";

  const passportExpiryStatus = isPassport
    ? getPassportExpiryStatus(passportExpiryDate)
    : null;

  // =====================================================
  // INITIALIZE
  // =====================================================

  useEffect(() => {
    const existingCustomerId =
      document?.customerId?._id ||
      document?.customerId ||
      selectedCustomerId ||
      "";

    setCustomerId(existingCustomerId);

    if (isPassport) {
      setPassportNumber(
        document?.number ||
        document?.passportNumber ||
        "",
      );

      setPassportExpiryDate(
        document?.expiryDate
          ? String(document.expiryDate).slice(0, 10)
          : "",
      );
    } else {
      setPassportNumber("");
      setPassportExpiryDate("");
    }

    setFile(null);
    setError("");
  }, [document, selectedCustomerId, isPassport]);

  // =====================================================
  // GET CUSTOMERS
  // =====================================================

  useEffect(() => {
    const fetchCustomers = async () => {
      if (!tripId) {
        setCustomers([]);
        setLoadingCustomers(false);
        return;
      }

      try {
        setLoadingCustomers(true);
        setError("");

        const response = await api.get("/customers");

        const allCustomers = Array.isArray(response.data)
          ? response.data
          : [];

        const filtered = allCustomers.filter((customer) => {
          const customerTripId =
            customer?.tripId?._id ||
            customer?.tripId ||
            customer?.accountId?.tripId?._id ||
            customer?.accountId?.tripId ||
            "";

          return String(customerTripId) === String(tripId);
        });

        setCustomers(filtered);
      } catch (error) {
        setError(
          error.response?.data?.message ||
          error.message ||
          "تعذر تحميل المعتمرين.",
        );
      } finally {
        setLoadingCustomers(false);
      }
    };

    fetchCustomers();
  }, [tripId]);

  // =====================================================
  // CUSTOMER NAME
  // =====================================================

  const getCustomerName = (customer) => {
    const frenchName =
      `${customer?.frFirstName || ""} ${customer?.frLastName || ""}`.trim();

    if (frenchName) return frenchName;

    const arabicName =
      `${customer?.arFirstName || ""} ${customer?.arLastName || ""}`.trim();

    return arabicName || "معتمر بدون اسم";
  };

  const selectedCustomer = customers.find(
    (customer) => String(customer?._id) === String(customerId),
  );

  const customerName = selectedCustomer
    ? getCustomerName(selectedCustomer)
    : loadingCustomers
      ? "جاري تحميل بيانات المعتمر..."
      : "المعتمر غير معروف";

  // =====================================================
  // FILE
  // =====================================================

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setFile(selectedFile);
    setError("");
  };

  // =====================================================
  // UPLOAD FILE
  // =====================================================

  const uploadFile = async (
    documentType,
    documentId,
    selectedFile,
  ) => {
    if (!documentId) {
      throw new Error("معرّف الوثيقة غير موجود.");
    }

    if (!selectedFile) return null;

    const formData = new FormData();
    formData.append("file", selectedFile);

    let endpoint;

    switch (documentType) {
      case "passport":
        endpoint = `/documents/passport/${documentId}/file`;
        break;

      case "visa":
        endpoint = `/documents/visa/${documentId}/file`;
        break;

      case "ticket":
        endpoint = `/documents/ticket/${documentId}/file`;
        break;

      default:
        throw new Error("نوع الوثيقة غير صحيح.");
    }

    const response = await api.post(endpoint, formData);

    return response.data;
  };

  // =====================================================
  // SAVE
  // =====================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (!customerId) {
      setError("المعتمر غير موجود.");
      return;
    }

    if (!document?._id) {
      setError(
        "الوثيقة غير موجودة. يجب إنشاء الوثيقة مع إنشاء المعتمر.",
      );
      return;
    }

    // PASSPORT VALIDATION

    if (isPassport) {
      const number = passportNumber.trim();
      const expiry = passportExpiryDate.trim();

      const hasImage = Boolean(file || document?.image);

      if (!number) {
        setError("رقم الجواز مطلوب.");
        return;
      }

      if (!expiry) {
        setError("تاريخ انتهاء الجواز مطلوب.");
        return;
      }

      if (!hasImage) {
        setError("صورة الجواز مطلوبة.");
        return;
      }

      const expiryDate = parseDateInput(expiry);

      if (!expiryDate) {
        setError("تاريخ انتهاء الجواز غير صحيح.");
        return;
      }
    }

    // VISA / TICKET VALIDATION

    if (!isPassport && !file && !document?.image) {
      setError("يرجى اختيار ملف الوثيقة.");
      return;
    }

    try {
      setSaving(true);

      const documentId = document._id;

      if (isPassport) {
        await api.put(`/passports/${documentId}`, {
          customerId,
          number: passportNumber.trim().toUpperCase(),
          expiryDate: passportExpiryDate.trim(),
        });
      }

      if (isVisa) {
        await api.put(`/visas/${documentId}`, {
          customerId,
        });
      }

      if (isTicket) {
        await api.put(`/tickets/${documentId}`, {
          customerId,
        });
      }

      if (file) {
        await uploadFile(type, documentId, file);
      }

      if (onSaved) {
        await onSaved();
      }

      onClose();
    } catch (error) {
      setError(
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "حدث خطأ أثناء حفظ الوثيقة.",
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // SHARED STYLES
  // =====================================================

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#2e72a8] focus:ring-4 focus:ring-[#2e72a8]/10 disabled:cursor-not-allowed disabled:opacity-60";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
    >
      {/* BACKDROP */}

      <button
        type="button"
        onClick={() => {
          if (!saving) onClose();
        }}
        className="absolute inset-0 cursor-default"
        aria-label="إغلاق"
      />

      {/* MODAL */}

      <div className="relative z-10 flex w-full max-w-xl max-h-[92vh] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">

        {/* =================================================
            HEADER
        ================================================= */}

        <div
          className="relative shrink-0 overflow-hidden px-6 py-5"
          style={{
            background:
              "linear-gradient(135deg, #2e72a8 0%, #245f8d 100%)",
          }}
        >
          <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-white/10" />

          <div className="pointer-events-none absolute -bottom-20 right-20 h-36 w-36 rounded-full bg-[#d17146]/20" />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/20">
                <DocumentIcon
                  size={24}
                  strokeWidth={1.8}
                  className="text-white"
                />
              </div>

              <div className="min-w-0 text-right">
                <h2 className="text-xl font-bold text-white">
                  {title}
                </h2>

                <p className="mt-1 text-sm text-white/75">
                  {subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="إغلاق"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">

            {/* =================================================
                CUSTOMER SECTION
            ================================================= */}

            <section>
              <div className="mb-4 flex items-center gap-3">

                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${BLUE}12`,
                    color: BLUE,
                  }}
                >
                  <UserRound size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    معلومات المعتمر
                  </h3>

                  <p className="text-xs text-slate-400">
                    المعتمر المرتبط بهذه الوثيقة
                  </p>
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  المعتمر
                </label>

                <div className="flex min-h-[48px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5">

                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm"
                    style={{ color: BLUE }}
                  >
                    {loadingCustomers ? (
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                    ) : (
                      <UserRound size={17} />
                    )}
                  </div>

                  <span className="min-w-0 truncate text-sm font-semibold text-slate-700">
                    {customerName}
                  </span>
                </div>
              </div>
            </section>

            {/* =================================================
                PASSPORT INFORMATION
            ================================================= */}

            {isPassport && (
              <section>
                <div className="mb-4 flex items-center gap-3">

                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${ORANGE}15`,
                      color: ORANGE,
                    }}
                  >
                    <FileText size={18} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      بيانات جواز السفر
                    </h3>

                    <p className="text-xs text-slate-400">
                      رقم الجواز وتاريخ انتهاء الصلاحية
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                  <div className="grid gap-4 sm:grid-cols-2">

                    {/* PASSPORT NUMBER */}

                    <div>
                      <label className={labelClass}>
                        رقم الجواز
                      </label>

                      <input
                        type="text"
                        dir="ltr"
                        value={passportNumber}
                        onChange={(event) => {
                          setPassportNumber(event.target.value);
                          setError("");
                        }}
                        disabled={saving}
                        placeholder="AB123456"
                        className={`${inputClass} text-left font-semibold uppercase`}
                      />
                    </div>

                    {/* EXPIRY DATE */}

                    <div>
                      <label className={labelClass}>
                        تاريخ انتهاء الجواز
                      </label>

                      <div className="relative">
                        <CalendarDays
                          size={18}
                          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          type="date"
                          value={passportExpiryDate}
                          onChange={(event) => {
                            setPassportExpiryDate(event.target.value);
                            setError("");
                          }}
                          disabled={saving}
                          className={`${inputClass} pr-11`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* EXPIRY STATUS */}

                  {passportExpiryStatus && (
                    <div
                      className={`mt-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-xs font-semibold ${passportExpiryStatus.className}`}
                    >
                      {passportExpiryStatus.type === "valid" ? (
                        <CheckCircle2
                          size={18}
                          className="shrink-0"
                        />
                      ) : (
                        <AlertCircle
                          size={18}
                          className="shrink-0"
                        />
                      )}

                      <span className="leading-5">
                        {passportExpiryStatus.message}
                      </span>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* =================================================
                DOCUMENT FILE
            ================================================= */}

            <section>
              <div className="mb-4 flex items-center gap-3">

                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${BLUE}12`,
                    color: BLUE,
                  }}
                >
                  <Upload size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    {isPassport
                      ? "صورة جواز السفر"
                      : "ملف الوثيقة"}
                  </h3>

                  <p className="text-xs text-slate-400">
                    {isPassport
                      ? "إرفاق صورة واضحة لجواز السفر"
                      : "إرفاق الوثيقة بصيغة PDF"}
                  </p>
                </div>
              </div>

              {/* CURRENT FILE */}

              {document?.image && !file && (
                <div className="mb-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600">
                    <FileCheck2 size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-emerald-700">
                      الملف الحالي محفوظ
                    </p>

                    <p
                      dir="auto"
                      className="mt-1 truncate text-xs text-emerald-600"
                    >
                      {document.image.split("/").pop()}
                    </p>
                  </div>

                  <CheckCircle2
                    size={18}
                    className="shrink-0 text-emerald-600"
                  />
                </div>
              )}

              {/* FILE UPLOAD */}

              <label
                className={`group flex items-center gap-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-5 py-6 transition hover:border-[#2e72a8]/40 hover:bg-[#2e72a8]/[0.03] ${saving
                  ? "cursor-not-allowed opacity-60"
                  : "cursor-pointer"
                  }`}
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm transition group-hover:bg-[#2e72a8]/10"
                  style={{ color: BLUE }}
                >
                  <Upload size={22} strokeWidth={1.8} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-700">
                    {file
                      ? file.name
                      : document?.image
                        ? "اختر ملفًا جديدًا لاستبدال الحالي"
                        : "اختر ملفًا للرفع"}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {isPassport
                      ? "JPG, PNG, WEBP"
                      : "PDF فقط"}
                  </p>
                </div>

                <div
                  className="hidden shrink-0 rounded-xl px-3 py-2 text-xs font-bold sm:block"
                  style={{
                    backgroundColor: `${BLUE}12`,
                    color: BLUE,
                  }}
                >
                  استعراض
                </div>

                <input
                  type="file"
                  accept={accept}
                  onChange={handleFileChange}
                  disabled={saving}
                  className="hidden"
                />
              </label>

              {/* SELECTED FILE */}

              {file && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#2e72a8]/15 bg-[#2e72a8]/[0.04] px-4 py-3">

                  <div className="flex min-w-0 items-center gap-2">
                    <CheckCircle2
                      size={17}
                      className="shrink-0 text-[#2e72a8]"
                    />

                    <span className="truncate text-xs font-semibold text-slate-700">
                      {file.name}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    disabled={saving}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                    aria-label="إزالة الملف المحدد"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </section>

            {/* =================================================
                ERROR
            ================================================= */}

            {error && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">

                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>
              </div>
            )}
          </div>

          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4">

            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <DocumentIcon size={15} />

              <span>
                {isEdit
                  ? "تعديل بيانات الوثيقة"
                  : "إضافة وثيقة جديدة"}
              </span>
            </div>

            <div className="mr-auto flex items-center gap-3">

              {/* CANCEL */}

              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                إلغاء
              </button>

              {/* SAVE */}

              <button
                type="submit"
                disabled={
                  saving ||
                  loadingCustomers ||
                  !document?._id
                }
                className="flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  backgroundColor: BLUE,
                }}
              >
                {saving ? (
                  <>
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    جارٍ الحفظ...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />

                    {isEdit
                      ? "حفظ التعديلات"
                      : "إضافة الوثيقة"}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
