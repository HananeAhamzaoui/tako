import {
  Download,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";

import {
  getPassportStatus,
  getVisaStatus,
  getTicketStatus,
  getStatusClass,
} from "../customers/utils/documentUtils";

export default function DocumentTable({
  customers = [],
  documents = [],
  loading = false,
  documentType = "Document",
  documentKey = "",
  onDownload,
  downloadingId,
  onAdd,
  onEdit,
  onDelete,
  deletingId,
  onPreview,

  // =====================================================
  // PERMISSIONS
  // =====================================================

  canRead = false,
  canCreate = false,
  canUpdate = false,
  canDelete = false,
}) {
  // =====================================================
  // DOCUMENT TYPE LABEL
  // =====================================================

  const getDocumentTypeLabel = () => {
    const type = String(documentType).toLowerCase();

    if (type === "passport") {
      return "جواز السفر";
    }

    if (type === "visa") {
      return "التأشيرة";
    }

    if (type === "ticket") {
      return "التذكرة";
    }

    return "الوثيقة";
  };

  const documentLabel = getDocumentTypeLabel();

  // =====================================================
  // CUSTOMER ARABIC NAME
  // =====================================================

  const getArabicName = (customer) => {
    if (!customer) {
      return "غير معروف";
    }

    return (
      `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim() ||
      "غير معروف"
    );
  };

  // =====================================================
  // CUSTOMER FRENCH NAME
  // =====================================================

  const getFrenchName = (customer) => {
    if (!customer) {
      return "غير معروف";
    }

    return (
      `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim() ||
      "غير معروف"
    );
  };

  // =====================================================
  // GET CUSTOMER DOCUMENT
  // =====================================================

  const getCustomerDocument = (customer) => {
    if (!customer) {
      return null;
    }

    const type = String(documentType).toLowerCase();

    if (type === "passport") {
      return customer.passportId || null;
    }

    if (type === "visa") {
      return customer.visaId || null;
    }

    if (type === "ticket") {
      return customer.ticketId || null;
    }

    if (documentKey && customer[documentKey]) {
      return customer[documentKey];
    }

    if (Array.isArray(documents) && documents.length) {
      const customerId = String(customer._id || "");

      const document = documents.find((item) => {
        if (!item) {
          return false;
        }

        const documentCustomerId =
          typeof item.customerId === "object"
            ? item.customerId?._id ||
              item.customerId?.id ||
              ""
            : item.customerId || "";

        return String(documentCustomerId) === customerId;
      });

      return document || null;
    }

    return null;
  };

  // =====================================================
  // GET FILE
  // =====================================================

  const getDocumentFile = (document) => {
    if (!document) {
      return "";
    }

    return (
      document.image ||
      document.file ||
      document.fileUrl ||
      document.url ||
      document.path ||
      ""
    );
  };

  // =====================================================
  // HAS FILE
  // =====================================================

  const hasFile = (document) => {
    return Boolean(getDocumentFile(document));
  };

  // =====================================================
  // FILE NAME
  // =====================================================

  const getFileName = (document) => {
    const file = getDocumentFile(document);

    if (!file) {
      return "لا يوجد ملف";
    }

    const parts = String(file).split("/");

    return parts[parts.length - 1] || "وثيقة";
  };

  // =====================================================
  // PASSPORT NUMBER
  // =====================================================

  const getPassportNumber = (customer) => {
    if (!customer) {
      return "—";
    }

    const passport = customer.passportId;

    if (!passport) {
      return "—";
    }

    return (
      passport.number ||
      passport.passportNumber ||
      passport.passportNo ||
      passport.passportNum ||
      passport.passport_number ||
      "—"
    );
  };

  // =====================================================
  // CUSTOMER NOTES
  // =====================================================

  const getCustomerNotes = (customer) => {
    if (!customer) {
      return [];
    }

    const note = customer.note;

    if (Array.isArray(note)) {
      return note
        .map((item) => String(item || "").trim())
        .filter(Boolean);
    }

    if (typeof note === "string" && note.trim()) {
      return [note.trim()];
    }

    return [];
  };

  // =====================================================
  // STATUS
  // =====================================================

  const getStatus = (customer) => {
    const type = String(documentType).toLowerCase();

    const document = getCustomerDocument(customer);

    // ===================================================
    // PASSPORT
    // ===================================================

    if (type === "passport") {
      if (!document) {
        return {
          text: "غير مطلوب",
          color: "gray",
          required: false,
          issued: false,
          className: getStatusClass("gray"),
        };
      }

      const status = getPassportStatus(document);

      if (hasFile(document)) {
        return {
          ...status,
          text: "تم الإصدار",
          color: "green",
          required: true,
          issued: true,
          className: getStatusClass("green"),
        };
      }

      return {
        ...status,
        text: "في الانتظار",
        color: "yellow",
        required: true,
        issued: false,
        className: getStatusClass("yellow"),
      };
    }

    // ===================================================
    // VISA
    // ===================================================

    if (type === "visa") {
      const requiredByCustomer =
        customer?.visaRequired === true;

      if (!document) {
        if (!requiredByCustomer) {
          return {
            text: "غير مطلوبة",
            color: "gray",
            required: false,
            issued: false,
            className: getStatusClass("gray"),
          };
        }

        return {
          text: "في الانتظار",
          color: "yellow",
          required: true,
          issued: false,
          className: getStatusClass("yellow"),
        };
      }

      const status = getVisaStatus(document);

      if (hasFile(document)) {
        return {
          ...status,
          text: "تم الإصدار",
          color: "green",
          required: true,
          issued: true,
          className: getStatusClass("green"),
        };
      }

      return {
        ...status,
        text: "في الانتظار",
        color: "yellow",
        required: true,
        issued: false,
        className: getStatusClass("yellow"),
      };
    }

    // ===================================================
    // TICKET
    // ===================================================

    if (type === "ticket") {
      const requiredByCustomer =
        customer?.ticketRequired === true;

      if (!document) {
        if (!requiredByCustomer) {
          return {
            text: "غير مطلوبة",
            color: "gray",
            required: false,
            issued: false,
            className: getStatusClass("gray"),
          };
        }

        return {
          text: "في الانتظار",
          color: "yellow",
          required: true,
          issued: false,
          className: getStatusClass("yellow"),
        };
      }

      const status = getTicketStatus(document);

      if (hasFile(document)) {
        return {
          ...status,
          text: "تم الإصدار",
          color: "green",
          required: true,
          issued: true,
          className: getStatusClass("green"),
        };
      }

      return {
        ...status,
        text: "في الانتظار",
        color: "yellow",
        required: true,
        issued: false,
        className: getStatusClass("yellow"),
      };
    }

    // ===================================================
    // FALLBACK
    // ===================================================

    if (!document) {
      return {
        text: "غير مطلوب",
        color: "gray",
        required: false,
        issued: false,
        className: getStatusClass("gray"),
      };
    }

    if (hasFile(document)) {
      return {
        text: "تم الإصدار",
        color: "green",
        required: true,
        issued: true,
        className: getStatusClass("green"),
      };
    }

    return {
      text: "في الانتظار",
      color: "yellow",
      required: true,
      issued: false,
      className: getStatusClass("yellow"),
    };
  };

  // =====================================================
  // SHOW DOCUMENT
  // =====================================================

  const handleShowDocument = (document) => {
    console.log("SHOW DOCUMENT CLICKED:", document);

    if (!document) {
      console.log("NO DOCUMENT");
      return;
    }

    const file = getDocumentFile(document);

    console.log("DOCUMENT FILE:", file);

    if (!file) {
      console.log("DOCUMENT HAS NO FILE");
      return;
    }

    if (typeof onPreview !== "function") {
      console.error(
        "DocumentTable: onPreview prop is missing or is not a function.",
      );

      return;
    }

    console.log("Calling onPreview");

    onPreview(document);
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div
        className="
          flex
          min-h-[200px]
          items-center
          justify-center
          rounded-2xl
          border
          border-gray-200
          bg-white
        "
      >
        <Loader2
          size={26}
          className="animate-spin text-gray-400"
        />
      </div>
    );
  }

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="
        overflow-hidden
        rounded-2xl
        border
        border-gray-200
        bg-white
      "
    >
      {/* HEADER */}

      <div
        className="
          flex
          items-center
          justify-between
          gap-4
          border-b
          border-gray-200
          bg-gray-50
          px-5
          py-4
        "
      >
        <div className="flex items-center gap-2">
          <FileText
            size={18}
            className="text-gray-500"
          />

          <span className="text-sm font-semibold text-gray-700">
            {customers.length}{" "}
            {customers.length === 1
              ? "عميل"
              : "عملاء"}
          </span>
        </div>

        <span className="text-xs font-medium text-gray-400">
          {documentLabel}
        </span>
      </div>

      {/* EMPTY */}

      {!customers.length ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center">
          <UserRound
            size={38}
            className="mb-3 text-gray-300"
          />

          <p className="text-sm font-medium text-gray-600">
            لا يوجد عملاء
          </p>

          <p className="mt-1 text-xs text-gray-400">
            لم يتم العثور على عملاء لهذه الرحلة.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px]">
            <thead className="border-b border-gray-200 bg-white">
              <tr>
                <th
                  className="
                    px-5
                    py-4
                    text-right
                    text-xs
                    font-semibold
                    tracking-wide
                    text-gray-500
                  "
                >
                  الاسم الكامل بالعربية
                </th>

                <th
                  className="
                    px-5
                    py-4
                    text-right
                    text-xs
                    font-semibold
                    tracking-wide
                    text-gray-500
                  "
                >
                  الاسم الكامل بالفرنسية
                </th>

                <th
                  className="
                    px-5
                    py-4
                    text-right
                    text-xs
                    font-semibold
                    tracking-wide
                    text-gray-500
                  "
                >
                  رقم جواز السفر
                </th>

                <th
                  className="
                    px-5
                    py-4
                    text-right
                    text-xs
                    font-semibold
                    tracking-wide
                    text-gray-500
                  "
                >
                  الحالة
                </th>

                <th
                  className="
                    px-5
                    py-4
                    text-right
                    text-xs
                    font-semibold
                    tracking-wide
                    text-gray-500
                  "
                >
                  ملاحظات العميل
                </th>

                <th
                  className="
                    px-5
                    py-4
                    text-left
                    text-xs
                    font-semibold
                    tracking-wide
                    text-gray-500
                  "
                >
                  الإجراءات
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {customers.map((customer) => {
                const document =
                  getCustomerDocument(customer);

                const status = getStatus(customer);

                const customerNotes =
                  getCustomerNotes(customer);

                const required =
                  status?.required === true;

                const documentHasFile =
                  hasFile(document);

                const documentId = document?._id
                  ? String(document._id)
                  : null;

                const isDownloading =
                  documentId &&
                  downloadingId === documentId;

                const isDeleting =
                  documentId &&
                  deletingId === documentId;

                const showNoActions = !required;

                const showAdd =
                  required &&
                  document &&
                  !documentHasFile;

                const showDocumentActions =
                  required &&
                  document &&
                  documentHasFile;

                return (
                  <tr
                    key={customer._id}
                    className="transition hover:bg-gray-50"
                  >
                    {/* ARABIC NAME */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-full
                            bg-gray-100
                          "
                        >
                          <UserRound
                            size={17}
                            className="text-gray-500"
                          />
                        </div>

                        <div className="min-w-0">
                          <span
                            dir="rtl"
                            className="
                              block
                              truncate
                              text-sm
                              font-medium
                              text-gray-800
                            "
                          >
                            {getArabicName(customer)}
                          </span>

                          {customer._id && (
                            <span
                              dir="ltr"
                              className="
                                block
                                text-[10px]
                                text-gray-400
                              "
                            >
                              #
                              {String(
                                customer._id,
                              ).slice(-6)}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* FRENCH NAME */}

                    <td className="px-5 py-4">
                      <span
                        dir="ltr"
                        className="
                          block
                          max-w-[220px]
                          truncate
                          text-right
                          text-sm
                          font-medium
                          text-gray-800
                        "
                        title={getFrenchName(customer)}
                      >
                        {getFrenchName(customer)}
                      </span>
                    </td>

                    {/* PASSPORT NUMBER */}

                    <td className="px-5 py-4">
                      <span
                        dir="ltr"
                        className="
                          inline-flex
                          rounded-lg
                          border
                          border-gray-200
                          bg-gray-50
                          px-3
                          py-1.5
                          font-mono
                          text-xs
                          font-semibold
                          text-gray-700
                        "
                      >
                        {getPassportNumber(customer)}
                      </span>
                    </td>

                    {/* STATUS */}

                    <td className="px-5 py-4">
                      <span
                        className={`
                          inline-flex
                          max-w-[180px]
                          truncate
                          rounded-full
                          border
                          px-3
                          py-1
                          text-xs
                          font-medium
                          ${status.className}
                        `}
                        title={status.text}
                      >
                        {status.text}
                      </span>
                    </td>

                    {/* CUSTOMER NOTES */}

                    <td className="px-5 py-4">
                      {customerNotes.length > 0 ? (
                        <ul
                          className="
                            max-w-[300px]
                            list-disc
                            space-y-1
                            pr-5
                          "
                        >
                          {customerNotes.map(
                            (note, index) => (
                              <li
                                key={`${customer._id}-note-${index}`}
                                className="
                                  text-xs
                                  leading-5
                                  text-gray-600
                                "
                              >
                                {note}
                              </li>
                            ),
                          )}
                        </ul>
                      ) : (
                        <span className="text-xs text-gray-300">
                          لا توجد ملاحظات
                        </span>
                      )}
                    </td>

                    {/* ACTIONS */}

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-start gap-2">
                        {/* NOT REQUIRED */}

                        {showNoActions && (
                          <span className="text-xs text-gray-300">
                            —
                          </span>
                        )}

                        {/* ADD */}

                        {showAdd && canCreate && (
                          <button
                            type="button"
                            onClick={() =>
                              onAdd?.(
                                customer,
                                document,
                              )
                            }
                            disabled={
                              !document?._id ||
                              isDeleting
                            }
                            title={`إضافة ${documentLabel}`}
                            className="
                              inline-flex
                              items-center
                              gap-1.5
                              rounded-lg
                              bg-blue-600
                              px-3
                              py-2
                              text-xs
                              font-bold
                              text-white
                              transition
                              hover:bg-blue-700
                              active:scale-[0.98]
                              disabled:cursor-not-allowed
                              disabled:opacity-40
                            "
                          >
                            <Plus size={14} />
                            إضافة
                          </button>
                        )}

                        {/* EDIT */}

                        {showDocumentActions &&
                          canUpdate && (
                            <button
                              type="button"
                              onClick={() =>
                                onEdit?.(
                                  customer,
                                  document,
                                )
                              }
                              disabled={isDeleting}
                              title={`تعديل ${documentLabel}`}
                              className="
                                inline-flex
                                h-9
                                w-9
                                items-center
                                justify-center
                                rounded-lg
                                border
                                border-gray-200
                                bg-white
                                text-gray-500
                                transition
                                hover:border-blue-200
                                hover:bg-blue-50
                                hover:text-blue-600
                                disabled:cursor-not-allowed
                                disabled:opacity-40
                              "
                            >
                              <Pencil size={14} />
                            </button>
                          )}

                        {/* DOWNLOAD */}

                        {showDocumentActions &&
                          canRead && (
                            <button
                              type="button"
                              disabled={
                                !documentHasFile ||
                                isDownloading ||
                                isDeleting
                              }
                              onClick={() =>
                                onDownload?.(
                                  document,
                                )
                              }
                              title={`تحميل ${documentLabel}`}
                              className="
                                inline-flex
                                h-9
                                w-9
                                items-center
                                justify-center
                                rounded-lg
                                border
                                border-gray-200
                                bg-white
                                text-gray-500
                                transition
                                hover:border-gray-300
                                hover:bg-gray-50
                                hover:text-gray-700
                                disabled:cursor-not-allowed
                                disabled:opacity-40
                              "
                            >
                              {isDownloading ? (
                                <Loader2
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Download size={14} />
                              )}
                            </button>
                          )}

                        {/* SHOW DOCUMENT */}

                        {showDocumentActions &&
                          canRead && (
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() =>
                                handleShowDocument(
                                  document,
                                )
                              }
                              title={`عرض ${documentLabel}`}
                              className="
                                inline-flex
                                h-9
                                w-9
                                items-center
                                justify-center
                                rounded-lg
                                border
                                border-blue-200
                                bg-blue-50
                                text-blue-600
                                transition
                                hover:border-blue-300
                                hover:bg-blue-100
                                hover:text-blue-700
                                disabled:cursor-not-allowed
                                disabled:opacity-40
                              "
                            >
                              <FileText size={14} />
                            </button>
                          )}

                        {/* DELETE */}

                        {showDocumentActions &&
                          onDelete &&
                          canDelete && (
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() =>
                                onDelete?.(
                                  document,
                                )
                              }
                              title={`حذف ${documentLabel}`}
                              className="
                                inline-flex
                                h-9
                                w-9
                                items-center
                                justify-center
                                rounded-lg
                                border
                                border-red-100
                                bg-red-50
                                text-red-500
                                transition
                                hover:border-red-200
                                hover:bg-red-100
                                hover:text-red-600
                                disabled:cursor-not-allowed
                                disabled:opacity-40
                              "
                            >
                              {isDeleting ? (
                                <Loader2
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2 size={14} />
                              )}
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}