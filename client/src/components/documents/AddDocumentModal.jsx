import { useEffect, useState } from "react";
import { Loader2, Upload, X, UserRound } from "lucide-react";

import api from "../../api";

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

  const [customerId, setCustomerId] = useState(selectedCustomerId || "");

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

  const accept = isPassport
    ? "image/jpeg,image/jpg,image/png,image/webp"
    : "application/pdf";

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
      setPassportNumber(document?.number || "");

      setPassportExpiryDate(
        document?.expiryDate ? String(document.expiryDate).slice(0, 10) : "",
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

        const allCustomers = response.data || [];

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
        console.error("GET CUSTOMERS ERROR:", error);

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

    if (frenchName) {
      return frenchName;
    }

    const arabicName =
      `${customer?.arFirstName || ""} ${customer?.arLastName || ""}`.trim();

    return arabicName || "معتمر بدون اسم";
  };

  // =====================================================
  // CURRENT CUSTOMER
  // =====================================================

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

    if (!selectedFile) {
      return;
    }

    setFile(selectedFile);
    setError("");
  };

  // =====================================================
  // UPLOAD FILE
  // =====================================================

  const uploadFile = async (documentType, documentId, selectedFile) => {
    if (!documentId) {
      throw new Error("معرّف الوثيقة غير موجود.");
    }

    if (!selectedFile) {
      return null;
    }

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

    if (saving) {
      return;
    }

    setError("");

    if (!customerId) {
      setError("المعتمر غير موجود.");
      return;
    }

    // ===================================================
    // NEVER CREATE A NEW DOCUMENT HERE
    // ===================================================

    if (!document?._id) {
      setError("الوثيقة غير موجودة. يجب إنشاء الوثيقة مع إنشاء المعتمر.");
      return;
    }

    // ===================================================
    // FILE REQUIRED ONLY IF THERE IS NO CURRENT FILE
    // ===================================================

    if (!file && !document?.image) {
      setError(
        isPassport ? "يرجى اختيار صورة الجواز." : "يرجى اختيار ملف PDF.",
      );
      return;
    }

    // ===================================================
    // PASSPORT VALIDATION
    // ===================================================

    if (isPassport && !passportNumber.trim()) {
      setError("رقم الجواز مطلوب.");
      return;
    }

    try {
      setSaving(true);

      const documentId = document._id;

      // =================================================
      // UPDATE EXISTING PASSPORT
      // =================================================

      if (isPassport) {
        await api.put(`/passports/${documentId}`, {
          customerId,

          number: passportNumber.trim().toUpperCase(),

          expiryDate: passportExpiryDate.trim(),
        });
      }

      // =================================================
      // UPDATE EXISTING VISA
      // =================================================

      if (isVisa) {
        await api.put(`/visas/${documentId}`, {
          customerId,
        });
      }

      // =================================================
      // UPDATE EXISTING TICKET
      // =================================================

      if (isTicket) {
        await api.put(`/tickets/${documentId}`, {
          customerId,
        });
      }

      // =================================================
      // UPLOAD / REPLACE FILE
      // =================================================

      if (file) {
        await uploadFile(type, documentId, file);
      }

      // =================================================
      // REFRESH
      // =================================================

      if (onSaved) {
        await onSaved();
      }

      // =================================================
      // CLOSE
      // =================================================

      onClose();
    } catch (error) {
      console.error(
        "SAVE DOCUMENT ERROR:",
        error.response?.data || error.message,
      );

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
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="
        fixed
        inset-0
        z-[100]
        flex
        items-center
        justify-center
        bg-slate-950/40
        p-4
        backdrop-blur-sm
      "
    >
      {/* BACKDROP */}

      <button
        type="button"
        onClick={() => {
          if (!saving) {
            onClose();
          }
        }}
        className="absolute inset-0 cursor-default"
        aria-label="close"
      />

      {/* MODAL */}

      <div
        className="
          relative
          z-10
          w-full
          max-w-lg
          overflow-hidden
          rounded-3xl
          border
          border-slate-200
          bg-white
          shadow-[0_25px_80px_rgba(15,23,42,0.2)]
        "
      >
        {/* HEADER */}

        <div
          className="
            flex
            items-center
            justify-between
            border-b
            border-slate-100
            px-6
            py-5
          "
        >
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>

            <p className="mt-1 text-xs text-slate-400">
              {isEdit
                ? "تعديل بيانات الوثيقة واستبدال الملف عند الحاجة"
                : "إضافة الوثيقة"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="
              flex
              h-9
              w-9
              items-center
              justify-center
              rounded-xl
              bg-slate-100
              text-slate-500
              transition
              hover:bg-slate-200
              disabled:opacity-40
            "
          >
            <X size={17} />
          </button>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* =================================================
              CUSTOMER - DISPLAY ONLY
          ================================================= */}

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              المعتمر
            </label>

            <div
              className="
                flex
                min-h-[48px]
                items-center
                gap-3
                rounded-xl
                border
                border-slate-200
                bg-slate-50
                px-4
              "
            >
              <span
                className="
                  flex
                  h-9
                  w-9
                  shrink-0
                  items-center
                  justify-center
                  rounded-lg
                  bg-white
                  text-slate-500
                  shadow-sm
                "
              >
                <UserRound size={17} />
              </span>

              <span className="truncate text-sm font-bold text-slate-700">
                {customerName}
              </span>
            </div>

          </div>

          {/* =================================================
              PASSPORT DATA
          ================================================= */}

          {isPassport && (
            <>
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  رقم الجواز
                </label>

                <input
                  type="text"
                  value={passportNumber}
                  onChange={(event) => {
                    setPassportNumber(event.target.value);
                    setError("");
                  }}
                  disabled={saving}
                  placeholder="مثال: AB123456"
                  className="
                    w-full
                    rounded-xl
                    border
                    border-slate-200
                    px-4
                    py-3
                    text-sm
                    font-medium
                    uppercase
                    outline-none
                    transition
                    focus:border-blue-500
                    focus:ring-2
                    focus:ring-blue-100
                  "
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  تاريخ انتهاء الجواز
                </label>

                <input
                  type="date"
                  value={passportExpiryDate}
                  onChange={(event) => {
                    setPassportExpiryDate(event.target.value);
                    setError("");
                  }}
                  disabled={saving}
                  className="
                    w-full
                    rounded-xl
                    border
                    border-slate-200
                    px-4
                    py-3
                    text-sm
                    font-medium
                    outline-none
                    transition
                    focus:border-blue-500
                    focus:ring-2
                    focus:ring-blue-100
                  "
                />
              </div>
            </>
          )}

          {/* =================================================
              CURRENT FILE
          ================================================= */}

          {document?.image && !file && (
            <div
              className="
                rounded-xl
                border
                border-green-100
                bg-green-50
                px-4
                py-3
              "
            >
              <p className="text-xs font-bold text-green-700">الملف الحالي</p>

              <p className="mt-1 truncate text-xs text-green-600">
                {document.image.split("/").pop()}
              </p>
            </div>
          )}

          {/* =================================================
              FILE
          ================================================= */}

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {file
                ? "استبدال الملف"
                : isPassport
                  ? "صورة الجواز"
                  : "ملف الوثيقة"}
            </label>

            <label
              className="
                flex
                cursor-pointer
                items-center
                gap-3
                rounded-2xl
                border-2
                border-dashed
                border-slate-200
                bg-slate-50
                px-4
                py-5
                transition
                hover:border-blue-300
                hover:bg-blue-50/40
              "
            >
              <span
                className="
                  flex
                  h-10
                  w-10
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  bg-white
                  text-blue-600
                  shadow-sm
                "
              >
                <Upload size={17} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-slate-700">
                  {file
                    ? file.name
                    : document?.image
                      ? "اختر ملفاً جديداً لاستبدال الحالي"
                      : "اختر ملفاً"}
                </span>

                <span className="mt-1 block text-xs text-slate-400">
                  {isPassport ? "JPG, PNG, WEBP" : "PDF فقط"}
                </span>
              </span>

              <input
                type="file"
                accept={accept}
                onChange={handleFileChange}
                disabled={saving}
                className="hidden"
              />
            </label>
          </div>

          {/* ERROR */}

          {error && (
            <div
              className="
                rounded-xl
                border
                border-red-100
                bg-red-50
                px-4
                py-3
                text-sm
                font-medium
                text-red-600
              "
            >
              {error}
            </div>
          )}

          {/* ACTIONS */}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="
                rounded-xl
                border
                border-slate-200
                bg-white
                px-5
                py-2.5
                text-sm
                font-bold
                text-slate-600
                transition
                hover:bg-slate-50
                disabled:opacity-40
              "
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={saving || loadingCustomers || !document?._id}
              className="
                inline-flex
                items-center
                gap-2
                rounded-xl
                bg-blue-600
                px-5
                py-2.5
                text-sm
                font-bold
                text-white
                shadow-sm
                transition
                hover:bg-blue-700
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {saving && <Loader2 size={16} className="animate-spin" />}

              {saving
                ? "جاري الحفظ..."
                : isEdit
                  ? "حفظ التعديلات"
                  : "إضافة الوثيقة"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
