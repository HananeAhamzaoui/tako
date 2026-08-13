
import { useRef, useState } from "react";
import api from "../../api";

export default function CustomerCard({ customer }) {
  const [savingType, setSavingType] = useState(null);
  const [preview, setPreview] = useState(null);

  const passportInputRef = useRef(null);
  const visaInputRef = useRef(null);
  const ticketInputRef = useRef(null);

  // DOCUMENTS

  const passport = customer?.passportId;
  const visa = customer?.visaId;
  const ticket = customer?.ticketId;

  // HELPERS

  const getId = (value) => {
    if (!value) return null;

    if (typeof value === "object") {
      return value._id || null;
    }

    return value;
  };

  const getFileUrl = (image) => {
    if (!image) return "";

    if (
      image.startsWith("http://") ||
      image.startsWith("https://")
    ) {
      return image;
    }

    const baseURL =
      api.defaults.baseURL?.replace("/api", "") ||
      "http://localhost:5000";

    return `${baseURL}${
      image.startsWith("/") ? image : `/${image}`
    }`;
  };

  // VISA STATUS

  const getVisaStatus = () => {
    // NO VISA DOCUMENT = NOT REQUIRED

    if (!visa) {
      return {
        text: "التأشيرة غير مطلوبة",
        color: "yellow",
        required: false,
      };
    }

    // APPROVED

    if (visa.status === "approved") {
      if (!visa.image) {
        return {
          text: "تم إصدار التأشيرة",
          color: "yellow",
          required: true,
        };
      }

      return {
        text: "تم إصدار التأشيرة",
        color: "green",
        required: true,
      };
    }

    // PENDING

    return {
      text: "في انتظار التأشيرة",
      color: "red",
      required: true,
    };
  };

  // TICKET STATUS

  const getTicketStatus = () => {
    // NO TICKET DOCUMENT = NOT REQUIRED

    if (!ticket) {
      return {
        text: "التذكرة غير مطلوبة",
        color: "yellow",
        required: false,
      };
    }

    // APPROVED

    if (ticket.status === "approved") {
      if (!ticket.image) {
        return {
          text: "تم إصدار التذكرة",
          color: "yellow",
          required: true,
        };
      }

      return {
        text: "تم إصدار التذكرة",
        color: "green",
        required: true,
      };
    }

    // PENDING

    return {
      text: "في انتظار التذكرة",
      color: "red",
      required: true,
    };
  };

  const visaStatus = getVisaStatus();
  const ticketStatus = getTicketStatus();

  // PASSPORT STATUS

  const getPassportStatus = () => {
    // No passport OR passport number is empty
    if (!passport || !passport.number?.trim()) {
      return {
        text: "في انتظار الجواز",
        color: "red",
        canPreview: false,
        required: true,
      };
    }

    // Passport number exists but image is missing
    if (!passport.image) {
      return {
        text: passport.number,
        color: "yellow",
        canPreview: false,
        required: true,
      };
    }

    // Passport number + image exist
    return {
      text: passport.number,
      color: "green",
      canPreview: true,
      required: true,
    };
  };

  const passportStatus = getPassportStatus();

  // STATUS COLORS

  const getStatusClass = (color) => {
    switch (color) {
      case "red":
        return "bg-red-50 text-red-700 border-red-100";

      case "yellow":
        return "bg-yellow-50 text-yellow-700 border-yellow-100";

      case "green":
        return "bg-green-50 text-green-700 border-green-100";

      case "gray":
        return "bg-gray-50 text-gray-500 border-gray-100";

      default:
        return "bg-gray-50 text-gray-700 border-gray-100";
    }
  };

  // UPLOAD FILE

  const uploadDocumentFile = async (
    type,
    documentId,
    file
  ) => {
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

    const response = await api.post(
      endpoint,
      formData
    );

    console.log(
      `${type.toUpperCase()} UPLOAD RESPONSE:`,
      response.data
    );

    return response.data;
  };

  // PASSPORT

  const savePassport = async (file) => {
    try {
      setSavingType("passport");

      let passportId = getId(passport);

      // CREATE PASSPORT IF IT DOESN'T EXIST

      if (!passportId) {
        const response = await api.post(
          "/passports",
          {
            customerId: customer._id,
            number: "",
            expiryDate: "",
            image: "",
            note: "",
          }
        );

        passportId = response.data?._id;

        if (!passportId) {
          throw new Error(
            "تم إنشاء الجواز لكن لم يتم إرجاع معرّف الجواز"
          );
        }

        await api.put(
          `/customers/${customer._id}`,
          {
            passportId,
          }
        );
      }

      // UPLOAD FILE
      await uploadDocumentFile(
        "passport",
        passportId,
        file
      );

      window.location.reload();
    } catch (error) {
      console.error(
        "SAVE PASSPORT ERROR:",
        error.response?.data ||
          error.message
      );

      alert(
        error.response?.data?.message ||
          error.message ||
          "حدث خطأ أثناء رفع الجواز"
      );
    } finally {
      setSavingType(null);
    }
  };

  // VISA

  const saveVisa = async (file) => {
    try {
      setSavingType("visa");

      let visaId = getId(visa);

      // CREATE VISA

      if (!visaId) {
        const response = await api.post(
          "/visas",
          {
            customerId: customer._id,
            passportId: getId(passport),

            number: "",
            expiryDate: "",
            image: "",

            status: "approved",

            note: "",
          }
        );

        visaId = response.data?._id;

        if (!visaId) {
          throw new Error(
            "تم إنشاء التأشيرة لكن لم يتم إرجاع معرّف التأشيرة"
          );
        }

        await api.put(
          `/customers/${customer._id}`,
          {
            visaId,
          }
        );
      } else {
        // EXISTING VISA

        await api.put(
          `/visas/${visaId}`,
          {
            status: "approved",
          }
        );
      }

      // UPLOAD FILE

      await uploadDocumentFile(
        "visa",
        visaId,
        file
      );

      window.location.reload();
    } catch (error) {
      console.error(
        "SAVE VISA ERROR:",
        error.response?.data ||
          error.message
      );

      alert(
        error.response?.data?.message ||
          error.message ||
          "حدث خطأ أثناء رفع التأشيرة"
      );
    } finally {
      setSavingType(null);
    }
  };

  // TICKET

  const saveTicket = async (file) => {
    try {
      setSavingType("ticket");

      const tripId = getId(
        customer?.tripId
      );

      if (!tripId) {
        throw new Error(
          "لا يمكن إضافة التذكرة لأن العميل لا يملك رحلة"
        );
      }

      let ticketId = getId(ticket);

      // CREATE TICKET

      if (!ticketId) {
        const response = await api.post(
          "/tickets",
          {
            customerId: customer._id,
            status: "approved",
            image: "",
          }
        );

        ticketId = response.data?._id;

        if (!ticketId) {
          throw new Error(
            "تم إنشاء التذكرة لكن لم يتم إرجاع معرّف التذكرة"
          );
        }

        await api.put(
          `/customers/${customer._id}`,
          {
            ticketId,
          }
        );
      } else {
        // =================================================
        // EXISTING TICKET
        // =================================================

        await api.put(
          `/tickets/${ticketId}`,
          {
            status: "approved",
          }
        );
      }

      // =================================================
      // UPLOAD FILE
      // =================================================

      await uploadDocumentFile(
        "ticket",
        ticketId,
        file
      );

      window.location.reload();
    } catch (error) {
      console.error(
        "SAVE TICKET ERROR:",
        error.response?.data ||
          error.message
      );

      alert(
        error.response?.data?.message ||
          error.message ||
          "حدث خطأ أثناء رفع التذكرة"
      );
    } finally {
      setSavingType(null);
    }
  };

  // =====================================================
  // FILE SELECTED
  // =====================================================

  const handleFileSelected = async (
    type,
    event
  ) => {
    const file =
      event.target.files?.[0];

    // Allow selecting the same file again
    event.target.value = "";

    if (!file) return;

    if (type === "passport") {
      await savePassport(file);
      return;
    }

    if (type === "visa") {
      await saveVisa(file);
      return;
    }

    if (type === "ticket") {
      await saveTicket(file);
    }
  };

  // =====================================================
  // ADD DOCUMENT
  // =====================================================

  const addDocument = (type) => {
    if (savingType !== null) return;

    // =================================================
    // PASSPORT
    // =================================================

    if (type === "passport") {
      passportInputRef.current?.click();
      return;
    }

    // =================================================
    // VISA
    // Do nothing if visa is not required
    // =================================================

    if (type === "visa") {
      if (!visa) return;

      visaInputRef.current?.click();
      return;
    }

    // =================================================
    // TICKET
    // Do nothing if ticket is not required
    // =================================================

    if (type === "ticket") {
      if (!ticket) return;

      ticketInputRef.current?.click();
    }
  };

  // =====================================================
  // PREVIEW
  // =====================================================

  const openPreview = (
    type,
    image
  ) => {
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
  // DOCUMENT STATUS ITEM
  // =====================================================

  const DocumentStatus = ({
    type,
    status,
    image,
  }) => {
    const isSaving =
      savingType === type;

    const hasFile = !!image;

    // =================================================
    // IMPORTANT:
    // If Visa/Ticket is not required, don't show +
    // =================================================

    const isNotRequired =
      !status.required;

    return (
      <div className="flex min-w-0 flex-1 items-center gap-1.5">

        {/* ================================================= */}
        {/* STATUS / VIEW BUTTON */}
        {/* ================================================= */}

        <button
          type="button"
          disabled={
            isSaving || !hasFile
          }
          onClick={() => {
            if (hasFile) {
              openPreview(
                type,
                image
              );
            }
          }}
          className={`min-w-0 flex-1 rounded-md border px-2 py-1.5 text-right text-[10px] font-medium transition ${getStatusClass(
            status.color
          )} ${
            hasFile
              ? "cursor-pointer hover:opacity-80"
              : "cursor-default"
          }`}
        >
          <span className="block truncate">
            {status.text}
          </span>
        </button>

        {/* ================================================= */}
        {/* ADD / CHANGE BUTTON */}
        {/* Only show if document is required */}
        {/* ================================================= */}

        {!isNotRequired && (
          <button
            type="button"
            onClick={() =>
              addDocument(type)
            }
            disabled={
              savingType !== null
            }
            title={
              hasFile
                ? "تغيير الملف"
                : "إضافة"
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gray-900 text-[11px] font-medium text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? (
              <span className="text-[10px]">
                ...
              </span>
            ) : (
              <span>
                {hasFile
                  ? "↻"
                  : "+"}
              </span>
            )}
          </button>
        )}
      </div>
    );
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <>
      {/* ================================================= */}
      {/* HIDDEN FILE INPUTS */}
      {/* ================================================= */}

      <input
        ref={passportInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) =>
          handleFileSelected(
            "passport",
            e
          )
        }
      />

      <input
        ref={visaInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) =>
          handleFileSelected(
            "visa",
            e
          )
        }
      />

      <input
        ref={ticketInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) =>
          handleFileSelected(
            "ticket",
            e
          )
        }
      />

      {/* ================================================= */}
      {/* CUSTOMER CARD */}
      {/* ================================================= */}

      <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 shadow-sm">

        {/* ================================================= */}
        {/* CUSTOMER */}
        {/* ================================================= */}

        <div className="flex items-start gap-3">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-base shadow-sm">
            👤
          </div>

          <div className="min-w-0 flex-1">

            <h4 className="text-sm font-semibold text-gray-800">
              {customer.arFirstName}{" "}
              {customer.arLastName}
            </h4>

            <p className="mt-0.5 text-xs text-gray-500">
              {customer.frFirstName}{" "}
              {customer.frLastName}
            </p>

          </div>
        </div>

        {/* ================================================= */}
        {/* DOCUMENTS */}
        {/* ================================================= */}

        <div className="mt-3 flex flex-wrap gap-1.5">

          {/* ================================================= */}
          {/* PASSPORT */}
          {/* ================================================= */}

          <DocumentStatus
            type="passport"
            status={passportStatus}
            image={passport?.image}
          />

          {/* ================================================= */}
          {/* VISA */}
          {/* ================================================= */}

          <DocumentStatus
            type="visa"
            status={visaStatus}
            image={visa?.image}
          />

          {/* ================================================= */}
          {/* TICKET */}
          {/* ================================================= */}

          <DocumentStatus
            type="ticket"
            status={ticketStatus}
            image={ticket?.image}
          />

        </div>
      </div>

      {/* ================================================= */}
      {/* PREVIEW */}
      {/* ================================================= */}

      {preview && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={closePreview}
        >
          <div
            className="relative flex max-h-[90vh] max-w-5xl flex-col overflow-auto rounded-xl bg-white p-3 shadow-2xl"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* CLOSE */}

            <button
              type="button"
              onClick={closePreview}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-xl text-white hover:bg-black"
            >
              ×
            </button>

            {/* PREVIEW */}

            {preview.url
              .toLowerCase()
              .includes(".pdf") ? (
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

            {/* OPEN ORIGINAL */}

            <div className="mt-3 flex justify-center">

              <button
                type="button"
                onClick={() =>
                  window.open(
                    preview.url,
                    "_blank"
                  )
                }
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
