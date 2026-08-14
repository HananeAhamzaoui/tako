import { useRef, useState } from "react";
import api from "../../api";

export default function CustomerCard({ customer }) {
  // =====================================================
  // SAVING / UI STATES
  // =====================================================

  const [savingType, setSavingType] = useState(null);
  const [savingConfirmed, setSavingConfirmed] = useState(false);
  const [preview, setPreview] = useState(null);

  // =====================================================
  // PASSPORT FORM
  // =====================================================

  const [showPassportForm, setShowPassportForm] = useState(false);
  const [passportNumberInput, setPassportNumberInput] = useState("");
  const [passportFile, setPassportFile] = useState(null);
  const [passportFormError, setPassportFormError] = useState("");

  // =====================================================
  // FILE INPUTS
  // =====================================================

  const passportInputRef = useRef(null);
  const visaInputRef = useRef(null);
  const ticketInputRef = useRef(null);

  // =====================================================
  // DOCUMENTS
  // =====================================================

  const passport = customer?.passportId;
  const visa = customer?.visaId;
  const ticket = customer?.ticketId;

  // =====================================================
  // HELPERS
  // =====================================================

  const getId = (value) => {
    if (!value) return null;

    if (typeof value === "object") {
      return value._id || null;
    }

    return value;
  };

  const getFileUrl = (image) => {
    if (!image) return "";

    if (image.startsWith("http://") || image.startsWith("https://")) {
      return image;
    }

    const baseURL =
      api.defaults.baseURL?.replace("/api", "") || "http://localhost:5000";

    return `${baseURL}${image.startsWith("/") ? image : `/${image}`}`;
  };

  // =====================================================
  // VISA STATUS
  // =====================================================

  const getVisaStatus = () => {
    if (!visa) {
      return {
        text: "غير مطلوبة",
        color: "yellow",
        required: false,
      };
    }

    if (visa.status === "approved") {
      if (!visa.image) {
        return {
          text: "صادرة",
          color: "yellow",
          required: true,
        };
      }

      return {
        text: "مكتملة",
        color: "green",
        required: true,
      };
    }

    return {
      text: "في الانتظار",
      color: "red",
      required: true,
    };
  };

  // =====================================================
  // TICKET STATUS
  // =====================================================

  const getTicketStatus = () => {
    if (!ticket) {
      return {
        text: "غير مطلوبة",
        color: "yellow",
        required: false,
      };
    }

    if (ticket.status === "approved") {
      if (!ticket.image) {
        return {
          text: "صادرة",
          color: "yellow",
          required: true,
        };
      }

      return {
        text: "مكتملة",
        color: "green",
        required: true,
      };
    }

    return {
      text: "في الانتظار",
      color: "red",
      required: true,
    };
  };

  // =====================================================
  // PASSPORT STATUS
  // =====================================================

  const getPassportStatus = () => {
    // No passport OR passport exists but number is empty
    if (!passport || !passport.number?.trim()) {
      return {
        text: "في الانتظار",
        color: "red",
        required: true,
      };
    }

    // Passport number exists but file does not
    if (!passport.image) {
      return {
        text: passport.number,
        color: "yellow",
        required: true,
      };
    }

    // Passport complete
    return {
      text: passport.number,
      color: "green",
      required: true,
    };
  };

  const visaStatus = getVisaStatus();
  const ticketStatus = getTicketStatus();
  const passportStatus = getPassportStatus();

  // =====================================================
  // STATUS STYLE
  // =====================================================

  const getStatusClass = (color) => {
    switch (color) {
      case "red":
        return "bg-red-50 text-red-600 border-red-100";

      case "yellow":
        return "bg-amber-50 text-amber-600 border-amber-100";

      case "green":
        return "bg-emerald-50 text-emerald-600 border-emerald-100";

      default:
        return "bg-gray-50 text-gray-500 border-gray-100";
    }
  };

  // =====================================================
  // CONFIRMED
  // =====================================================

  const toggleConfirmed = async () => {
    if (savingConfirmed) return;

    try {
      setSavingConfirmed(true);

      await api.put(`/customers/${customer._id}`, {
        confirmed: !customer.confirmed,
      });

      window.location.reload();
    } catch (error) {
      console.error(
        "UPDATE CONFIRMED ERROR:",
        error.response?.data || error.message,
      );

      alert(
        error.response?.data?.message || "حدث خطأ أثناء تحديث حالة التأكيد",
      );
    } finally {
      setSavingConfirmed(false);
    }
  };

  // =====================================================
  // UPLOAD DOCUMENT FILE
  // =====================================================

  const uploadDocumentFile = async (type, documentId, file) => {
    if (!documentId) {
      throw new Error("معرّف الوثيقة غير موجود");
    }

    if (!file) {
      throw new Error("لم يتم اختيار ملف");
    }

    const formData = new FormData();

    formData.append("file", file);

    let endpoint;

    switch (type) {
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
        throw new Error("نوع الوثيقة غير صحيح");
    }

    const response = await api.post(endpoint, formData);

    return response.data;
  };

  // =====================================================
  // OPEN PASSPORT FORM
  // =====================================================

  const openPassportForm = () => {
    if (savingType !== null) return;

    setPassportFormError("");

    // If passport already has a number,
    // don't need the form.
    // User can directly replace the file.
    if (passport && passport.number && passport.number.trim()) {
      passportInputRef.current?.click();
      return;
    }

    // If passport exists but number is empty,
    // pre-fill nothing and show form.
    setPassportNumberInput(passport?.number || "");

    setPassportFile(null);

    // Reset hidden file input
    if (passportInputRef.current) {
      passportInputRef.current.value = "";
    }

    setShowPassportForm(true);
  };

  // =====================================================
  // CLOSE PASSPORT FORM
  // =====================================================

  const closePassportForm = () => {
    if (savingType === "passport") return;

    setShowPassportForm(false);
    setPassportNumberInput("");
    setPassportFile(null);
    setPassportFormError("");

    if (passportInputRef.current) {
      passportInputRef.current.value = "";
    }
  };

  // =====================================================
  // PASSPORT FILE SELECTED FROM FORM
  // =====================================================

  const handlePassportFileForForm = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setPassportFile(file);
    setPassportFormError("");
  };

  // =====================================================
  // SAVE PASSPORT
  // =====================================================

  const savePassport = async (file, passportNumber = "") => {
    try {
      setSavingType("passport");

      const cleanNumber = passportNumber.trim();

      // -------------------------------------------------
      // NUMBER REQUIRED
      // -------------------------------------------------

      if (!cleanNumber) {
        throw new Error("رقم الجواز مطلوب");
      }

      // -------------------------------------------------
      // FILE REQUIRED
      // -------------------------------------------------

      if (!file) {
        throw new Error("يرجى اختيار ملف الجواز");
      }

      let passportId = getId(passport);

      // -------------------------------------------------
      // CREATE PASSPORT IF IT DOES NOT EXIST
      // -------------------------------------------------

      if (!passportId) {
        const response = await api.post("/passports", {
          customerId: customer._id,

          number: cleanNumber,

          expiryDate: "",

          image: "",

          note: "",
        });

        passportId = response.data?._id;

        if (!passportId) {
          throw new Error("تم إنشاء الجواز لكن لم يتم إرجاع معرّف الجواز");
        }

        // Link passport to customer
        await api.put(`/customers/${customer._id}`, {
          passportId,
        });
      } else {
        // -------------------------------------------------
        // PASSPORT ALREADY EXISTS BUT NUMBER WAS EMPTY
        // -------------------------------------------------

        if (!passport?.number || passport.number.trim() !== cleanNumber) {
          await api.put(`/passports/${passportId}`, {
            number: cleanNumber,
          });
        }
      }

      // -------------------------------------------------
      // UPLOAD PASSPORT FILE
      // -------------------------------------------------

      await uploadDocumentFile("passport", passportId, file);

      // -------------------------------------------------
      // CLOSE FORM
      // -------------------------------------------------

      setShowPassportForm(false);
      setPassportNumberInput("");
      setPassportFile(null);
      setPassportFormError("");

      // -------------------------------------------------
      // REFRESH
      // -------------------------------------------------

      window.location.reload();
    } catch (error) {
      console.error(
        "SAVE PASSPORT ERROR:",
        error.response?.data || error.message,
      );

      setPassportFormError(
        error.response?.data?.message ||
          error.message ||
          "حدث خطأ أثناء حفظ الجواز",
      );

      alert(
        error.response?.data?.message ||
          error.message ||
          "حدث خطأ أثناء حفظ الجواز",
      );
    } finally {
      setSavingType(null);
    }
  };

  // =====================================================
  // SUBMIT PASSPORT FORM
  // =====================================================

  const submitPassportForm = async (event) => {
    event.preventDefault();

    if (savingType !== null) return;

    setPassportFormError("");

    const cleanNumber = passportNumberInput.trim();

    // -------------------------------------------------
    // VALIDATE NUMBER
    // -------------------------------------------------

    if (!cleanNumber) {
      setPassportFormError("يرجى إدخال رقم الجواز");
      return;
    }

    // -------------------------------------------------
    // VALIDATE FILE
    // -------------------------------------------------

    if (!passportFile) {
      setPassportFormError("يرجى اختيار ملف الجواز");
      return;
    }

    await savePassport(passportFile, cleanNumber);
  };

  // =====================================================
  // VISA
  // =====================================================

  const saveVisa = async (file) => {
    try {
      setSavingType("visa");

      let visaId = getId(visa);

      if (!visaId) {
        const response = await api.post("/visas", {
          customerId: customer._id,

          passportId: getId(passport),

          number: "",

          expiryDate: "",

          image: "",

          status: "approved",

          note: "",
        });

        visaId = response.data?._id;

        if (!visaId) {
          throw new Error("تم إنشاء التأشيرة لكن لم يتم إرجاع معرّف التأشيرة");
        }

        await api.put(`/customers/${customer._id}`, {
          visaId,
        });
      } else {
        await api.put(`/visas/${visaId}`, {
          status: "approved",
        });
      }

      await uploadDocumentFile("visa", visaId, file);

      window.location.reload();
    } catch (error) {
      console.error("SAVE VISA ERROR:", error.response?.data || error.message);

      alert(
        error.response?.data?.message ||
          error.message ||
          "حدث خطأ أثناء رفع التأشيرة",
      );
    } finally {
      setSavingType(null);
    }
  };

  // =====================================================
  // TICKET
  // =====================================================

  const saveTicket = async (file) => {
    try {
      setSavingType("ticket");

      const tripId = getId(customer?.tripId);

      if (!tripId) {
        throw new Error("لا يمكن إضافة التذكرة لأن العميل لا يملك رحلة");
      }

      let ticketId = getId(ticket);

      if (!ticketId) {
        const response = await api.post("/tickets", {
          customerId: customer._id,

          status: "approved",

          image: "",
        });

        ticketId = response.data?._id;

        if (!ticketId) {
          throw new Error("تم إنشاء التذكرة لكن لم يتم إرجاع معرّف التذكرة");
        }

        await api.put(`/customers/${customer._id}`, {
          ticketId,
        });
      } else {
        await api.put(`/tickets/${ticketId}`, {
          status: "approved",
        });
      }

      await uploadDocumentFile("ticket", ticketId, file);

      window.location.reload();
    } catch (error) {
      console.error(
        "SAVE TICKET ERROR:",
        error.response?.data || error.message,
      );

      alert(
        error.response?.data?.message ||
          error.message ||
          "حدث خطأ أثناء رفع التذكرة",
      );
    } finally {
      setSavingType(null);
    }
  };

  // =====================================================
  // FILE SELECTED
  // =====================================================

  const handleFileSelected = async (type, event) => {
    const file = event.target.files?.[0];

    // Allow selecting the same file again
    event.target.value = "";

    if (!file) return;

    // =================================================
    // PASSPORT
    // =================================================

    if (type === "passport") {
      // If passport form is currently open,
      // DON'T save yet.
      // Just put the selected file into the form.
      if (showPassportForm) {
        setPassportFile(file);
        setPassportFormError("");
        return;
      }

      // Passport already exists → replace its file directly
      await savePassport(file, passport?.number || "");

      return;
    }

    // =================================================
    // VISA
    // =================================================

    if (type === "visa") {
      await saveVisa(file);
      return;
    }

    // =================================================
    // TICKET
    // =================================================

    if (type === "ticket") {
      await saveTicket(file);
    }
  };

  // =====================================================
  // ADD DOCUMENT
  // =====================================================

  const addDocument = (type) => {
    if (savingType !== null) {
      return;
    }

    // =================================================
    // PASSPORT
    // =================================================

    if (type === "passport") {
      openPassportForm();
      return;
    }

    // =================================================
    // VISA
    // =================================================

    if (type === "visa") {
      if (!visa) return;

      visaInputRef.current?.click();
      return;
    }

    // =================================================
    // TICKET
    // =================================================

    if (type === "ticket") {
      if (!ticket) return;

      ticketInputRef.current?.click();
    }
  };

  // =====================================================
  // PREVIEW
  // =====================================================

  const openPreview = (type, image) => {
    if (!image) return;

    setPreview({
      type,
      url: getFileUrl(image),
    });
  };

  const closePreview = () => {
    setPreview(null);
  };

  // =====================================================
  // DOCUMENT ITEM
  // =====================================================

  const DocumentStatus = ({ type, label, status, image }) => {
    const isSaving = savingType === type;

    const hasFile = !!image;

    const isNotRequired = !status.required;

    return (
      <div className="flex min-w-0 flex-1 items-center gap-1">
        {/* =================================================
            DOCUMENT STATUS
        ================================================= */}

        <button
          type="button"
          disabled={isSaving || !hasFile}
          onClick={() => {
            if (hasFile) {
              openPreview(type, image);
            }
          }}
          className={`min-w-0 flex-1 rounded-lg border px-2 py-1.5 text-right transition ${getStatusClass(
            status.color,
          )} ${hasFile ? "cursor-pointer hover:opacity-80" : "cursor-default"}`}
        >
          <div className="flex items-center gap-1.5">
            <span className="shrink-0 text-[9px] opacity-60">{label}</span>

            <span className="truncate text-[9px] font-semibold">
              {status.text}
            </span>
          </div>
        </button>

        {/* =================================================
            ADD / CHANGE BUTTON
        ================================================= */}

        {!isNotRequired && (
          <button
            type="button"
            onClick={() => addDocument(type)}
            disabled={savingType !== null}
            title={hasFile ? "تغيير الملف" : "إضافة"}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-[11px] font-bold text-white transition hover:bg-gray-700 disabled:opacity-50"
          >
            {isSaving ? "..." : hasFile ? "↻" : "+"}
          </button>
        )}
      </div>
    );
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <>
      {/* =================================================
          HIDDEN PASSPORT INPUT
      ================================================= */}

      <input
        ref={passportInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) => handleFileSelected("passport", e)}
      />

      {/* =================================================
          HIDDEN VISA INPUT
      ================================================= */}

      <input
        ref={visaInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) => handleFileSelected("visa", e)}
      />

      {/* =================================================
          HIDDEN TICKET INPUT
      ================================================= */}

      <input
        ref={ticketInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) => handleFileSelected("ticket", e)}
      />

      {/* =================================================
          CUSTOMER CARD
      ================================================= */}

      <div className="rounded-xl border border-gray-200 bg-white p-3 transition hover:border-gray-300 hover:shadow-sm">
        {/* =================================================
            TOP
        ================================================= */}

        <div className="flex items-start gap-2.5">
          {/* AVATAR */}

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm">
            👤
          </div>

          {/* CUSTOMER INFO */}

          <div className="min-w-0 flex-1">
            {/* NAME + TOGGLE */}

            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <h4 className="text-xs font-bold text-gray-800">
                  {customer.arFirstName} {customer.arLastName}
                </h4>

                <span className="text-[9px] text-gray-300">•</span>

                <p className="text-[10px] text-gray-500">
                  {customer.frFirstName} {customer.frLastName}
                </p>
              </div>

              {/* CONFIRMED TOGGLE */}

              <button
                type="button"
                onClick={toggleConfirmed}
                disabled={savingConfirmed}
                title={customer.confirmed ? "المعتمر مؤكد" : "المعتمر غير مؤكد"}
                className={`relative flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                  customer.confirmed ? "bg-emerald-500" : "bg-gray-300"
                } disabled:opacity-50`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    customer.confirmed ? "translate-x-5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            {/* CONFIRMED LABEL */}

            <div className="mt-1">
              <span
                className={`inline-flex rounded-md px-1.5 py-0.5 text-[8px] font-medium ${
                  customer.confirmed
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-amber-50 text-amber-600"
                }`}
              >
                {customer.confirmed ? "مؤكد" : "غير مؤكد"}
              </span>
            </div>

            {/* NOTE */}

            {customer.note && (
              <div className="mt-1.5 rounded-md bg-yellow-50 px-2 py-1 text-[9px] text-yellow-700">
                📝 {customer.note}
              </div>
            )}
          </div>
        </div>

        {/* =================================================
            DOCUMENTS
        ================================================= */}

        <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          <DocumentStatus
            type="passport"
            label="الجواز"
            status={passportStatus}
            image={passport?.image}
          />

          <DocumentStatus
            type="visa"
            label="التأشيرة"
            status={visaStatus}
            image={visa?.image}
          />

          <DocumentStatus
            type="ticket"
            label="التذكرة"
            status={ticketStatus}
            image={ticket?.image}
          />
        </div>
      </div>

      {/* =================================================
          PASSPORT FORM MODAL
      ================================================= */}

      {showPassportForm && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            if (savingType !== "passport") {
              closePassportForm();
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER */}

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-800">
                  إضافة الجواز
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  أدخل رقم الجواز واختر ملف الجواز
                </p>
              </div>

              <button
                type="button"
                disabled={savingType === "passport"}
                onClick={closePassportForm}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-lg text-gray-500 hover:bg-gray-200 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            {/* FORM */}

            <form onSubmit={submitPassportForm}>
              {/* PASSPORT NUMBER */}

              <div className="mb-4">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  رقم الجواز
                </label>

                <input
                  type="text"
                  value={passportNumberInput}
                  onChange={(e) => {
                    setPassportNumberInput(e.target.value);
                    setPassportFormError("");
                  }}
                  placeholder="مثال: MA123456"
                  autoFocus
                  disabled={savingType === "passport"}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-gray-400 focus:bg-white"
                />
              </div>

              {/* FILE */}

              <div className="mb-4">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  ملف الجواز
                </label>

                <button
                  type="button"
                  disabled={savingType === "passport"}
                  onClick={() => passportInputRef.current?.click()}
                  className="flex w-full items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-5 text-center transition hover:border-gray-400 hover:bg-gray-100 disabled:opacity-50"
                >
                  {passportFile ? (
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-emerald-600">
                        ✓ تم اختيار الملف
                      </div>

                      <div className="mt-1 max-w-full truncate text-xs text-gray-500">
                        {passportFile.name}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-2xl">📄</div>

                      <div className="mt-1 text-xs font-semibold text-gray-700">
                        اختر ملف الجواز
                      </div>

                      <div className="mt-1 text-[10px] text-gray-400">
                        صورة أو PDF
                      </div>
                    </div>
                  )}
                </button>
              </div>

              {/* ERROR */}

              {passportFormError && (
                <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-600">
                  {passportFormError}
                </div>
              )}

              {/* BUTTONS */}

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={savingType === "passport"}
                  onClick={closePassportForm}
                  className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  disabled={savingType !== null}
                  className="flex-1 rounded-xl bg-gray-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingType === "passport" ? "جاري الحفظ..." : "حفظ الجواز"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================
          PREVIEW
      ================================================= */}

      {preview && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={closePreview}
        >
          <div
            className="relative flex max-h-[90vh] max-w-5xl flex-col overflow-auto rounded-2xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* CLOSE */}

            <button
              type="button"
              onClick={closePreview}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-xl text-white hover:bg-black"
            >
              ×
            </button>

            {/* FILE */}

            {preview.url.toLowerCase().includes(".pdf") ? (
              <iframe
                src={preview.url}
                title={preview.type}
                className="h-[80vh] w-[80vw] rounded-lg"
              />
            ) : (
              <img
                src={preview.url}
                alt={preview.type}
                className="max-h-[85vh] max-w-full rounded-lg object-contain"
              />
            )}

            {/* OPEN FILE */}

            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => window.open(preview.url, "_blank")}
                className="rounded-lg bg-gray-900 px-4 py-2 text-xs font-medium text-white hover:bg-gray-800"
              >
                فتح الملف
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
