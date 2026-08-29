import {
  UserRound,
  Pencil,
  Eye,
  BedDouble,
  Trash2,
  Check,
  CircleAlert,
  Hotel,
  Users,
} from "lucide-react";

export default function CustomersTable({
  customers = [],
  onEdit,
  onInfo,
  onChangeTripRoom,
  onDelete,
}) {
  // =====================================================
  // HELPERS
  // =====================================================

  const getFullArabicName = (customer) => {
    return `${customer?.arFirstName || ""} ${
      customer?.arLastName || ""
    }`.trim();
  };

  const getFullFrenchName = (customer) => {
    return `${customer?.frFirstName || ""} ${
      customer?.frLastName || ""
    }`.trim();
  };

  const getHotelName = (hotel) => {
    if (!hotel) return "-";

    return (
      hotel?.name ||
      hotel?.hotelName ||
      hotel?.title ||
      hotel?.arName ||
      hotel?.frName ||
      "-"
    );
  };

  const getRoomNumber = (room) => {
    return room?.number || room?.roomNumber || "-";
  };

  // =====================================================
  // EMPTY
  // =====================================================

  if (!customers.length) {
    return (
      <div
        dir="rtl"
        className="
          flex
          flex-col
          items-center
          justify-center
          rounded-3xl
          border
          border-dashed
          border-slate-200
          bg-white
          px-6
          py-16
          text-center
        "
      >
        <div
          className="
            flex
            h-16
            w-16
            items-center
            justify-center
            rounded-2xl
            bg-slate-50
            text-slate-300
          "
        >
          <Users size={28} />
        </div>

        <h3 className="mt-4 text-sm font-black text-slate-700">
          لا يوجد معتمرون
        </h3>

        <p className="mt-1 text-xs text-slate-400">
          لا توجد بيانات معتمرين لعرضها في الجدول.
        </p>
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
        rounded-3xl
        border
        border-slate-200
        bg-white
        shadow-[0_6px_24px_rgba(15,23,42,0.04)]
      "
    >
      {/* =================================================
          TABLE WRAPPER
      ================================================= */}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] border-collapse">
          {/* =================================================
              HEADER
          ================================================= */}

          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80">
              <th className="px-4 py-3 text-right text-[10px] font-black text-slate-500">
                المعتمر
              </th>

              <th className="px-4 py-3 text-right text-[10px] font-black text-slate-500">
                الاسم بالفرنسية
              </th>

              <th className="px-4 py-3 text-right text-[10px] font-black text-slate-500">
                الفندق
              </th>

              <th className="px-4 py-3 text-center text-[10px] font-black text-slate-500">
                الغرفة
              </th>

              <th className="px-4 py-3 text-center text-[10px] font-black text-slate-500">
                التأكيد
              </th>

              <th className="px-4 py-3 text-center text-[10px] font-black text-slate-500">
                الوثائق
              </th>

              <th className="px-4 py-3 text-center text-[10px] font-black text-slate-500">
                الإجراءات
              </th>
            </tr>
          </thead>

          {/* =================================================
              BODY
          ================================================= */}

          <tbody>
            {customers.map((item, index) => {
              const customer = item?.customer || {};
              const hotel = item?.hotel || null;
              const room = item?.room || null;

              const fullArabicName =
                getFullArabicName(customer) || "معتمر بدون اسم";

              const fullFrenchName = getFullFrenchName(customer) || "-";

              const isConfirmed = Boolean(customer?.confirmed);

              const passport = customer?.passportId;
              const visa = customer?.visaId;
              const ticket = customer?.ticketId;

              const passportComplete = !!passport?.number && !!passport?.image;

              const visaComplete = !!visa?.image;
              const ticketComplete = !!ticket?.image;

              const documentsCount = [
                passportComplete,
                visaComplete,
                ticketComplete,
              ].filter(Boolean).length;

              return (
                <tr
                  key={customer?._id || `${room?._id || "room"}-${index}`}
                  className="
                    border-b
                    border-slate-100
                    transition-colors
                    last:border-b-0
                    hover:bg-slate-50/70
                  "
                >
                  {/* =================================================
                      CUSTOMER
                  ================================================= */}

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`
                          flex
                          h-9
                          w-9
                          shrink-0
                          items-center
                          justify-center
                          rounded-xl
                          ${
                            isConfirmed
                              ? "bg-blue-50 text-blue-600"
                              : "bg-slate-100 text-slate-500"
                          }
                        `}
                      >
                        <UserRound size={16} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold text-slate-900">
                          {fullArabicName}
                        </p>

                        {customer?.phone && (
                          <p className="mt-0.5 text-[9px] text-slate-400">
                            {customer.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* =================================================
                      FRENCH NAME
                  ================================================= */}

                  <td className="px-4 py-3">
                    <span className="text-[10px] font-medium text-slate-500">
                      {fullFrenchName}
                    </span>
                  </td>

                  {/* =================================================
                      HOTEL
                  ================================================= */}

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-orange-500">
                        <Hotel size={13} />
                      </div>

                      <span className="max-w-[220px] truncate text-[10px] font-bold text-slate-700">
                        {getHotelName(hotel)}
                      </span>
                    </div>
                  </td>

                  {/* =================================================
                      ROOM
                  ================================================= */}

                  <td className="px-4 py-3 text-center">
                    <span
                      className="
                        inline-flex
                        items-center
                        gap-1.5
                        rounded-lg
                        border
                        border-blue-100
                        bg-blue-50
                        px-2.5
                        py-1.5
                        text-[10px]
                        font-bold
                        text-blue-600
                      "
                    >
                      <BedDouble size={12} />

                      {getRoomNumber(room)}
                    </span>
                  </td>

                  {/* =================================================
                      CONFIRMATION
                  ================================================= */}

                  <td className="px-4 py-3 text-center">
                    <span
                      className={`
                        inline-flex
                        items-center
                        gap-1
                        rounded-full
                        px-2.5
                        py-1
                        text-[9px]
                        font-bold
                        ${
                          isConfirmed
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-amber-50 text-amber-600"
                        }
                      `}
                    >
                      {isConfirmed ? (
                        <Check size={10} strokeWidth={3} />
                      ) : (
                        <CircleAlert size={10} />
                      )}

                      {isConfirmed ? "مؤكد" : "بانتظار التأكيد"}
                    </span>
                  </td>

                  {/* =================================================
                      DOCUMENTS
                  ================================================= */}

                  <td className="px-4 py-3 text-center">
                    <span
                      className={`
                        inline-flex
                        items-center
                        rounded-full
                        px-2.5
                        py-1
                        text-[9px]
                        font-bold
                        ${
                          documentsCount === 3
                            ? "bg-emerald-50 text-emerald-600"
                            : documentsCount > 0
                              ? "bg-orange-50 text-orange-600"
                              : "bg-red-50 text-red-600"
                        }
                      `}
                    >
                      {documentsCount} / 3
                    </span>
                  </td>

                  {/* =================================================
                      ACTIONS
                  ================================================= */}

                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      {/* INFO */}

                      <button
                        type="button"
                        onClick={() => onInfo?.(customer)}
                        title="عرض المعلومات"
                        className="
                          flex
                          h-8
                          w-8
                          items-center
                          justify-center
                          rounded-lg
                          border
                          border-slate-200
                          bg-white
                          text-slate-500
                          transition
                          hover:border-slate-300
                          hover:bg-slate-50
                          hover:text-slate-700
                        "
                      >
                        <Eye size={14} />
                      </button>

                      {/* EDIT */}

                      <button
                        type="button"
                        onClick={() => onEdit?.(item)}
                        title="تعديل"
                        className="
                          flex
                          h-8
                          w-8
                          items-center
                          justify-center
                          rounded-lg
                          border
                          border-blue-100
                          bg-blue-50
                          text-blue-600
                          transition
                          hover:bg-blue-100
                        "
                      >
                        <Pencil size={14} />
                      </button>

                      {/* CHANGE ROOM */}

                      <button
                        type="button"
                        onClick={() => onChangeTripRoom?.(customer)}
                        title="تغيير الرحلة / الغرفة"
                        className="
                          flex
                          h-8
                          w-8
                          items-center
                          justify-center
                          rounded-lg
                          border
                          border-orange-100
                          bg-orange-50
                          text-orange-600
                          transition
                          hover:bg-orange-100
                        "
                      >
                        <BedDouble size={14} />
                      </button>

                      {/* DELETE */}

                      <button
                        type="button"
                        onClick={() => onDelete?.(customer)}
                        title="حذف"
                        className="
                          flex
                          h-8
                          w-8
                          items-center
                          justify-center
                          rounded-lg
                          border
                          border-red-100
                          bg-red-50
                          text-red-500
                          transition
                          hover:bg-red-100
                        "
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* =================================================
          FOOTER
      ================================================= */}

      <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-medium text-slate-400">
            إجمالي المعتمرين
          </span>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-[9px] font-bold text-blue-600">
            {customers.length} معتمر
          </span>
        </div>
      </div>
    </div>
  );
}
