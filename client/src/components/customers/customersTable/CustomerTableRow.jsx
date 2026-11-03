import {
  Eye,
  Loader2,
  Pencil,
  Trash2,
  BedDouble,
} from "lucide-react";

import EmptyRoomSlotRow from "./EmptyRoomSlotRow";

// =====================================================
// PASSPORT EXPIRY COLOR
// =====================================================

const getPassportExpiryColor = (expiryDate) => {
  if (!expiryDate) return "text-slate-700";

  let year;
  let month;
  let day;

  const dateString = String(expiryDate).trim();

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    [year, month, day] = dateString.split("-").map(Number);
  }
  // DD/MM/YYYY
  else if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
    [day, month, year] = dateString.split("/").map(Number);
  } else {
    return "text-slate-700";
  }

  const expiry = new Date(year, month - 1, day);

  // Validate date
  if (
    expiry.getFullYear() !== year ||
    expiry.getMonth() !== month - 1 ||
    expiry.getDate() !== day
  ) {
    return "text-slate-700";
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sixMonthsFromToday = new Date(today);
  sixMonthsFromToday.setMonth(
    sixMonthsFromToday.getMonth() + 6
  );

  const oneYearFromToday = new Date(today);
  oneYearFromToday.setFullYear(
    oneYearFromToday.getFullYear() + 1
  );

  if (expiry < sixMonthsFromToday) {
    return "text-red-600";
  }

  if (expiry < oneYearFromToday) {
    return "text-yellow-600";
  }

  return "text-green-600";
};

export default function CustomerTableRow({
  customer,
  customerId,

  room,
  roomId,
  roomStyle,
  roomCapacity,
  roomRelation,
  roomStat,

  hotelName,
  programName,
  notes,

  arabicFirstName,
  arabicLastName,
  frenchFirstName,
  frenchLastName,

  passportNumber,
  passportExpiry,
  passportComplete,

  sourceName,
  sourcePhone,

  responsibleName,
  accountPhone,

  visa,
  ticket,

  canUpdateCustomer,
  canDeleteCustomer,

  selected,
  selectable,
  canSelect,

  deleting,
  loadingInfo,

  onToggleSelect,
  onEdit,
  onInfo,
  onTripRoom,
  onDelete,
  onPreview,

  canCreateCustomer,
  onAddCustomer,

  emptySlots,
  tripId,

  DocumentStatus,
}) {
  return (
    <>
      {/* =================================================
          CUSTOMER ROW
      ================================================= */}

      <tr
        className={`group border-b ${roomStyle?.border || "border-slate-200"
          } ${roomStyle?.row ||
          "bg-white hover:bg-slate-50"
          }`}
      >
        {/* SELECT */}

        <td
          className={`sticky right-0 z-10 px-3 py-3 ${roomStyle?.sticky || "bg-white"
            }`}
        >
          {canSelect && selectable && (
            <input
              type="checkbox"
              checked={selected}
              onChange={onToggleSelect}
              className="h-4 w-4 rounded border-slate-300"
            />
          )}
        </td>

        {/* ARABIC FIRST NAME */}

        <td className="px-3 py-3 text-sm text-slate-700">
          {arabicFirstName || "—"}
        </td>

        {/* ARABIC LAST NAME */}

        <td className="px-3 py-3 text-sm text-slate-700">
          {arabicLastName || "—"}
        </td>

        {/* FRENCH FIRST NAME */}

        <td
          className="px-3 py-3 text-sm text-slate-700"
          dir="ltr"
        >
          {frenchFirstName || "—"}
        </td>

        {/* FRENCH LAST NAME */}

        <td
          className="px-3 py-3 text-sm text-slate-700"
          dir="ltr"
        >
          {frenchLastName || "—"}
        </td>

        {/* PASSPORT */}

        <td className="px-3 py-3 text-sm">
          {passportComplete ? (
            <span
              className="font-medium text-slate-700"
              dir="ltr"
            >
              {passportNumber}
            </span>
          ) : (
            <span className="font-medium text-red-500">
              في انتظار الجواز
            </span>
          )}
        </td>

        {/* PASSPORT EXPIRY */}

        <td className="px-3 py-3 text-sm">
          <span
            className={`font-semibold ${getPassportExpiryColor(
              passportExpiry,
            )}`}
          >
            {passportExpiry || "—"}
          </span>
        </td>

        {/* CLIENT */}

        <td className="px-3 py-3 text-sm text-slate-700">
          <div>
            {sourceName || "—"}
          </div>

          {sourcePhone && (
            <div
              className="text-xs text-slate-500"
              dir="ltr"
            >
              {sourcePhone}
            </div>
          )}
        </td>

        {/* ACCOUNT */}

        <td className="px-3 py-3 text-sm text-slate-700">
          <div>
            {responsibleName || "—"}
          </div>

          {accountPhone && (
            <div
              className="text-xs text-slate-500"
              dir="ltr"
            >
              {accountPhone}
            </div>
          )}
        </td>

        {/* ROOM CAPACITY */}

        <td className="px-3 py-3 text-sm text-slate-700">
          {roomCapacity || "—"}
        </td>

        {/* RELATION */}

        <td className="px-3 py-3 text-sm text-slate-700">
          {roomRelation || "—"}
        </td>

        {/* HOTEL */}

        <td className="px-3 py-3 text-sm text-slate-700">
          {hotelName || "—"}
        </td>

        {/* PROGRAM */}

        <td className="px-3 py-3 text-sm text-slate-700">
          {programName || "—"}
        </td>

        {/* NOTES */}

        <td className="px-3 py-3 text-sm text-slate-700">
          {notes?.length ? (
            <div className="max-w-[280px] whitespace-pre-wrap">
              {notes.join(" // ")}
            </div>
          ) : (
            "—"
          )}
        </td>

        {/* VISA */}

        <td className="px-3 py-3">
          <DocumentStatus
            type="visa"
            label="التأشيرة"
            required={customer?.visaRequired}
            image={visa?.image}
            isSaving={false}
            onAdd={undefined}
            onPreview={onPreview}
            canUpdate={canUpdateCustomer}
          />
        </td>

        {/* TICKET */}

        <td className="px-3 py-3">
          <DocumentStatus
            type="ticket"
            label="التذكرة"
            required={customer?.ticketRequired}
            image={ticket?.image}
            isSaving={false}
            onAdd={undefined}
            onPreview={onPreview}
            canUpdate={canUpdateCustomer}
          />
        </td>

        {/* ACTIONS */}

        <td className="px-3 py-3">
          <div className="flex items-center justify-end gap-1">
            {canUpdateCustomer && (
              <button
                type="button"
                onClick={onEdit}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-slate-800"
                title="تعديل"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onInfo}
              disabled={loadingInfo}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              title="المعلومات"
            >
              {loadingInfo ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>

            {canUpdateCustomer && (
              <button
                type="button"
                onClick={onTripRoom}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-slate-800"
                title="الغرفة"
              >
                <BedDouble className="h-4 w-4" />
              </button>
            )}

            {canDeleteCustomer && (
              <button
                type="button"
                onClick={onDelete}
                disabled={deleting}
                className="rounded-lg p-2 text-red-500 transition hover:bg-white hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                title="حذف"
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        </td>
      </tr>

      {/* =================================================
          EMPTY ROOM SLOTS
      ================================================= */}

      {canCreateCustomer && emptySlots > 0 && (
        <>
          {Array.from({
            length: emptySlots,
          }).map((_, slotIndex) => (
            <EmptyRoomSlotRow
              key={`${customerId}-empty-${slotIndex}`}
              roomStyle={roomStyle}
              onAddCustomer={onAddCustomer}
            />
          ))}
        </>
      )}
    </>
  );
}