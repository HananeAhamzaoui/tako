import {
  Building2,
  MapPin,
  BedDouble,
  Plus,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import ReservationCard from "./ReservationCard";

export default function HotelReservationCard({
  hotelData,
  reservations = [],
  isOpen,
  onToggle,
  onAddReservation,
  onEdit,
  onDelete,
  refresh,
}) {
  const hotel = hotelData?.hotel || {};

  const hotelId = hotel._id;

  const hotelReservations = reservations.filter(
    (reservation) =>
      reservation?.hotel?._id?.toString() === hotelId?.toString(),
  );

  return (
    <div
      className="
        overflow-hidden
        rounded-2xl
        border border-gray-200
        bg-white
        shadow-sm
      "
    >
      {/* =====================================================
          HOTEL HEADER
      ===================================================== */}

      <div className="flex items-center justify-between p-5">
        <button
          type="button"
          onClick={onToggle}
          className="
            flex
            min-w-0
            flex-1
            items-center
            gap-4
            text-right
          "
        >
          <div
            className="
              flex
              h-12 w-12
              shrink-0
              items-center
              justify-center
              rounded-xl
              bg-gray-100
              text-gray-600
            "
          >
            <Building2 size={21} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                className="
                  truncate
                  text-sm
                  font-bold
                  text-gray-900
                "
              >
                {hotel.name || "فندق غير محدد"}
              </h2>

              {isOpen ? (
                <ChevronUp size={16} className="text-gray-400" />
              ) : (
                <ChevronDown size={16} className="text-gray-400" />
              )}
            </div>

            <div
              className="
                mt-1
                flex
                items-center
                gap-1.5
              "
            >
              <MapPin size={11} className="text-gray-400" />

              <span
                className="
                  text-[9px]
                  text-gray-400
                "
              >
                {hotel.city || "مدينة غير محددة"}
              </span>
            </div>
          </div>
        </button>

        {/* ADD RESERVATION */}

        {onAddReservation && (
          <button
            type="button"
            onClick={onAddReservation}
            className="
              flex
              h-9
              shrink-0
              items-center
              gap-1.5
              rounded-xl
              bg-gray-900
              px-3
              text-[9px]
              font-bold
              text-white
              transition
              hover:bg-gray-800
            "
          >
            <Plus size={13} />

            <span>حجز</span>
          </button>
        )}
      </div>

      {/* =====================================================
          HOTEL BODY
      ===================================================== */}

      {isOpen && (
        <div
          className="
            border-t
            border-gray-100
            bg-gray-50/50
            p-4
          "
        >
          {/* SUMMARY */}

          <div className="mb-4 flex items-center gap-3">
            <div
              className="
                flex
                items-center
                gap-1.5
                rounded-lg
                bg-white
                px-3 py-2
              "
            >
              <BedDouble size={13} className="text-gray-400" />

              <span
                className="
                  text-[9px]
                  font-semibold
                  text-gray-600
                "
              >
                {hotelReservations.length} حجوزات
              </span>
            </div>
          </div>

          {/* RESERVATIONS */}

          {hotelReservations.length === 0 ? (
            <div
              className="
                rounded-xl
                border border-dashed
                border-gray-200
                bg-white
                py-8
                text-center
              "
            >
              <BedDouble size={22} className="mx-auto text-gray-300" />

              <p
                className="
                  mt-2
                  text-[10px]
                  font-semibold
                  text-gray-500
                "
              >
                لا توجد حجوزات في هذا الفندق
              </p>

              <p
                className="
                  mt-1
                  text-[8px]
                  text-gray-400
                "
              >
                أضف أول حجز لهذا الفندق
              </p>
            </div>
          ) : (
            <div
              className="
                grid
                grid-cols-1
                gap-3
                md:grid-cols-2
                xl:grid-cols-3
              "
            >
              {hotelReservations.map((reservation) => (
                <ReservationCard
                  key={reservation._id}
                  reservation={reservation}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  refresh={refresh}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
