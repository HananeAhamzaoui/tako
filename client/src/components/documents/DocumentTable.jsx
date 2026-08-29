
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
  documentKey = "passportId",
  onDownload,
  downloadingId,
  onAdd,
  onEdit,
  onDelete,
  deletingId,
}) {
  // =====================================================
  // CUSTOMER NAME
  // =====================================================

  const getCustomerName = (customer) => {
    if (!customer) {
      return "Unknown customer";
    }

    const frenchName =
      `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim();

    if (frenchName) {
      return frenchName;
    }

    const arabicName =
      `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim();

    return arabicName || "Unknown customer";
  };

  // =====================================================
  // FIND DOCUMENT FOR CUSTOMER
  // =====================================================

  const getCustomerDocument = (customer) => {
    if (!customer?._id) {
      return null;
    }

    // First: populated document from customer
    const populatedDocument = customer?.[documentKey];

    if (
      populatedDocument &&
      typeof populatedDocument === "object" &&
      populatedDocument._id
    ) {
      return populatedDocument;
    }

    // Otherwise: find document from documents collection
    return (
      documents.find(
        (document) =>
          String(document?.customerId?._id || document?.customerId) ===
          String(customer._id),
      ) || null
    );
  };

  // =====================================================
  // FILE NAME
  // =====================================================

  const getFileName = (document) => {
    if (!document?.image) {
      return "No file";
    }

    const parts = document.image.split("/");

    return parts[parts.length - 1] || "document";
  };

  // =====================================================
  // REAL FILE CHECK
  // =====================================================

  const hasFile = (document) => {
    if (!document) {
      return false;
    }

    return Boolean(
      document.image ||
        document.file ||
        document.fileUrl ||
        document.url ||
        document.path,
    );
  };

  // =====================================================
  // STATUS
  // =====================================================

  const getStatus = (customer) => {
    let status;

    const type = documentType.toLowerCase();

    // ===================================================
    // PASSPORT
    // ===================================================

    if (type === "passport") {
      status = getPassportStatus(customer);
    }

    // ===================================================
    // VISA
    // ===================================================

    else if (type === "visa") {
      status = getVisaStatus(customer);
    }

    // ===================================================
    // TICKET
    // ===================================================

    else if (type === "ticket") {
      status = getTicketStatus(customer);
    }

    // ===================================================
    // FALLBACK
    // ===================================================

    else {
      const document = getCustomerDocument(customer);

      if (!document) {
        return {
          text: "في الانتظار",
          color: "red",
          required: true,
          className: getStatusClass("red"),
        };
      }

      if (hasFile(document)) {
        return {
          text: "مكتملة",
          color: "green",
          required: true,
          className: getStatusClass("green"),
        };
      }

      return {
        text: "صادرة",
        color: "yellow",
        required: true,
        className: getStatusClass("yellow"),
      };
    }

    return {
      ...status,
      className: getStatusClass(status.color),
    };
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
        <Loader2 size={26} className="animate-spin text-gray-400" />
      </div>
    );
  }

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      {/* =================================================
          HEADER
      ================================================= */}

      <div className="flex items-center justify-between gap-4 border-b border-gray-200 bg-gray-50 px-5 py-4">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-gray-500" />

          <span className="text-sm font-semibold text-gray-700">
            {customers.length} customer
            {customers.length !== 1 ? "s" : ""}
          </span>
        </div>

        <span className="text-xs font-medium text-gray-400">
          {documentType}
        </span>
      </div>

      {/* =================================================
          EMPTY CUSTOMERS
      ================================================= */}

      {!customers.length ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center">
          <UserRound size={38} className="mb-3 text-gray-300" />

          <p className="text-sm font-medium text-gray-600">
            No customers found
          </p>

          <p className="mt-1 text-xs text-gray-400">
            No customers were found for this trip.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            {/* =================================================
                HEADER
            ================================================= */}

            <thead className="border-b border-gray-200 bg-white">
              <tr>
                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Customer
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  File
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Status
                </th>

                <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>

            {/* =================================================
                BODY
            ================================================= */}

            <tbody className="divide-y divide-gray-100">
              {customers.map((customer) => {
                const document = getCustomerDocument(customer);

                const status = getStatus(customer);

                const required = status?.required === true;

                const documentHasFile = hasFile(document);

                const hasDocument = Boolean(document);

                const isDownloading =
                  document &&
                  downloadingId === String(document._id);

                const isDeleting =
                  document &&
                  deletingId === String(document._id);

                // =================================================
                // REAL ACTION LOGIC
                // =================================================

                /*
                  CASE 1:
                  Document is NOT required.

                  => NO ACTIONS AT ALL.
                */

                const showNoActions = !required;

                /*
                  CASE 2:
                  Document IS required but there is NO FILE.

                  This includes:
                  - no document record
                  - document record exists but image is empty

                  => ADD
                */

                const showAdd = required && !documentHasFile;

                /*
                  CASE 3:
                  Required document HAS a real file.

                  => DOWNLOAD / EDIT / DELETE
                */

                const showDocumentActions = required && documentHasFile;

                return (
                  <tr
                    key={customer._id}
                    className="transition hover:bg-gray-50"
                  >
                    {/* =================================================
                        CUSTOMER
                    ================================================= */}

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
                          <span className="block truncate text-sm font-medium text-gray-800">
                            {getCustomerName(customer)}
                          </span>

                          {customer._id && (
                            <span className="block text-[10px] text-gray-400">
                              #{String(customer._id).slice(-6)}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* =================================================
                        FILE
                    ================================================= */}

                    <td className="px-5 py-4">
                      {documentHasFile ? (
                        <div className="flex items-center gap-2">
                          <FileText
                            size={17}
                            className="shrink-0 text-gray-500"
                          />

                          <span
                            className="max-w-[300px] truncate text-sm text-gray-700"
                            title={getFileName(document)}
                          >
                            {getFileName(document)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">
                          No file
                        </span>
                      )}
                    </td>

                    {/* =================================================
                        STATUS
                    ================================================= */}

                    <td className="px-5 py-4">
                      <span
                        className={`
                          inline-flex
                          rounded-full
                          border
                          px-3
                          py-1
                          text-xs
                          font-medium
                          ${status.className}
                        `}
                      >
                        {status.text}
                      </span>
                    </td>

                    {/* =================================================
                        ACTIONS
                    ================================================= */}

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">

                        {/* =================================================
                            NOT REQUIRED
                            NOTHING
                        ================================================= */}

                        {showNoActions && (
                          <span className="text-xs text-gray-300">
                            —
                          </span>
                        )}

                        {/* =================================================
                            REQUIRED BUT NOT ISSUED
                            ADD
                        ================================================= */}

                        {showAdd && (
                          <button
                            type="button"
                            onClick={() => onAdd?.(customer)}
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
                            "
                          >
                            <Plus size={14} />
                            Add
                          </button>
                        )}

                        {/* =================================================
                            ISSUED DOCUMENT
                            EDIT
                        ================================================= */}

                        {showDocumentActions && (
                          <button
                            type="button"
                            onClick={() => onEdit?.(document)}
                            disabled={isDeleting}
                            title={`Edit ${documentType}`}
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

                        {/* =================================================
                            ISSUED DOCUMENT
                            DOWNLOAD / SEE
                        ================================================= */}

                        {showDocumentActions && (
                          <button
                            type="button"
                            disabled={
                              !documentHasFile ||
                              isDownloading ||
                              isDeleting
                            }
                            onClick={() => onDownload?.(document)}
                            title={`View / Download ${documentType}`}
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

                        {/* =================================================
                            ISSUED DOCUMENT
                            DELETE FILE ONLY
                        ================================================= */}

                        {showDocumentActions && (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => onDelete?.(document)}
                            title={`Remove ${documentType} file`}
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