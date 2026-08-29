import { useEffect, useState } from "react";
import { Loader2, Upload, X, UserRound } from "lucide-react";

import api from "../../api";

export default function AddDocumentModal({
  type,
  tripId,
  onClose,
  onSaved,
}) {
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [saving, setSaving] = useState(false);

  const [customerId, setCustomerId] = useState("");

  const [passportNumber, setPassportNumber] = useState("");
  const [passportExpiryDate, setPassportExpiryDate] = useState("");

  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const isPassport = type === "passport";
  const isVisa = type === "visa";
  const isTicket = type === "ticket";

  const title = isPassport
    ? "إضافة جواز سفر"
    : isVisa
      ? "إضافة تأشيرة"
      : "إضافة تذكرة";

  const accept = isPassport
    ? "image/jpeg,image/jpg,image/png,image/webp"
    : "application/pdf";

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

        // =================================================
        // ONLY CUSTOMERS WITHOUT THIS DOCUMENT
        // =================================================

        const availableCustomers = filtered.filter((customer) => {
          if (isPassport) {
            return !customer?.passportId;
          }

          if (isVisa) {
            return !customer?.visaId;
          }

          if (isTicket) {
            return !customer?.ticketId;
          }

          return true;
        });

        setCustomers(availableCustomers);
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
  }, [tripId, type, isPassport, isVisa, isTicket]);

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
      throw new Error("لم يتم اختيار ملف.");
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
      setError("يرجى اختيار المعتمر.");
      return;
    }

    if (!file) {
      setError(
        isPassport
          ? "يرجى اختيار صورة الجواز."
          : "يرجى اختيار ملف PDF.",
      );
      return;
    }

    if (isPassport && !passportNumber.trim()) {
      setError("رقم الجواز مطلوب.");
      return;
    }

    try {
      setSaving(true);

      let documentId = null;

      // =================================================
      // PASSPORT
      // =================================================

      if (isPassport) {
        const response = await api.post("/passports", {
          customerId,

          number: passportNumber.trim().toUpperCase(),

          expiryDate: passportExpiryDate.trim(),

          image: "",

          note: "",
        });

        documentId =
          response.data?.passport?._id ||
          response.data?.data?._id ||
          response.data?._id;

        if (!documentId) {
          throw new Error(
            "تم إنشاء الجواز لكن لم يتم إرجاع معرّف الجواز.",
          );
        }

        await api.put(`/customers/${customerId}`, {
          passportId: documentId,
        });
      }

      // =================================================
      // VISA
      // =================================================

      if (isVisa) {
        const response = await api.post("/visas", {
          customerId,

          passportId: "",

          number: "",

          expiryDate: "",

          image: "",

          status: "approved",

          note: "",
        });

        documentId =
          response.data?.visa?._id ||
          response.data?.data?._id ||
          response.data?._id;

        if (!documentId) {
          throw new Error(
            "تم إنشاء التأشيرة لكن لم يتم إرجاع معرّف التأشيرة.",
          );
        }

        await api.put(`/customers/${customerId}`, {
          visaId: documentId,
        });
      }

      // =================================================
      // TICKET
      // =================================================

      if (isTicket) {
        const response = await api.post("/tickets", {
          customerId,

          status: "approved",

          image: "",
        });

        documentId =
          response.data?.ticket?._id ||
          response.data?.data?._id ||
          response.data?._id;

        if (!documentId) {
          throw new Error(
            "تم إنشاء التذكرة لكن لم يتم إرجاع معرّف التذكرة.",
          );
        }

        await api.put(`/customers/${customerId}`, {
          ticketId: documentId,
        });
      }

      // =================================================
      // UPLOAD
      // =================================================

      await uploadFile(type, documentId, file);

      // =================================================
      // SUCCESS
      // =================================================

      if (onSaved) {
        await onSaved();
      }

      onClose();
    } catch (error) {
      console.error(
        "ADD DOCUMENT ERROR:",
        error.response?.data || error.message,
      );

      setError(
        error.response?.data?.message ||
          error.response?.data?.error ||
          error.message ||
          "حدث خطأ أثناء إضافة الوثيقة.",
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
            <h2 className="text-lg font-extrabold text-slate-900">
              {title}
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              إضافة الوثيقة إلى أحد المعتمرين في الرحلة المحددة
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
          {/* CUSTOMER */}

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              المعتمر
            </label>

            <div className="relative">
              <UserRound
                size={17}
                className="
                  pointer-events-none
                  absolute
                  right-3
                  top-1/2
                  -translate-y-1/2
                  text-slate-400
                "
              />

              <select
                value={customerId}
                onChange={(event) => {
                  setCustomerId(event.target.value);
                  setError("");
                }}
                disabled={loadingCustomers || saving}
                className="
                  w-full
                  appearance-none
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  py-3
                  pl-4
                  pr-10
                  text-sm
                  font-medium
                  text-slate-700
                  outline-none
                  transition
                  focus:border-blue-500
                  focus:ring-2
                  focus:ring-blue-100
                  disabled:bg-slate-50
                "
              >
                <option value="">
                  {loadingCustomers
                    ? "جاري تحميل المعتمرين..."
                    : customers.length
                      ? "اختر المعتمر"
                      : "جميع المعتمرين لديهم هذه الوثيقة"}
                </option>

                {customers.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {getCustomerName(customer)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* PASSPORT NUMBER */}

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

          {/* FILE */}

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {isPassport ? "صورة الجواز" : "ملف الوثيقة"}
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
                  {file ? file.name : "اختر ملفاً"}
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
              disabled={
                saving ||
                loadingCustomers ||
                !customers.length
              }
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
              {saving && (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              )}

              {saving
                ? "جاري الحفظ..."
                : "إضافة الوثيقة"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}