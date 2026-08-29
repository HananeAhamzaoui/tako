import HotelCard from "./HotelCard";

export default function CustomersHotels({
  hotels = [],
  tripId,
  onOpenRoom,
  onOpenCustomer,
}) {
  // =====================================================
  // OPEN ROOM
  // =====================================================

  const handleOpenRoom = (hotel) => {
    if (typeof onOpenRoom !== "function") {
      console.error(
        "CustomersHotels: onOpenRoom is not a function",
        onOpenRoom,
      );

      return;
    }

    onOpenRoom(hotel);
  };

  // =====================================================
  // OPEN CUSTOMER
  // =====================================================

  const handleOpenCustomer = (room) => {
    if (typeof onOpenCustomer !== "function") {
      console.error(
        "CustomersHotels: onOpenCustomer is not a function",
        onOpenCustomer,
      );

      return;
    }

    onOpenCustomer(room);
  };

  // =====================================================
  // EMPTY
  // =====================================================

  if (!Array.isArray(hotels) || hotels.length === 0) {
    return (
      <section dir="rtl" className="space-y-4" aria-label="الفنادق">
        <div
          className="
            rounded-[24px]
            border border-dashed
            border-slate-200
            bg-white
            px-6 py-12
            text-center
          "
        >
          <p className="text-sm font-extrabold text-slate-600">
            لا توجد فنادق في هذه الرحلة
          </p>

          <p className="mt-1 text-[11px] text-slate-400">
            أضف فندقًا للرحلة لبدء إدارة الإقامة
          </p>
        </div>
      </section>
    );
  }

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <section dir="rtl" className="space-y-4" aria-label="الفنادق">
      {hotels.map((item, index) => {
        // Backend:
        //
        // {
        //   _id: tripHotelId,
        //   tripHotelId: tripHotelId,
        //   hotel: {...},
        //   rooms: [...]
        // }

        const hotelInfo = item?.hotel || item;

        const hotelId =
          hotelInfo?._id ||
          item?.hotelId?._id ||
          item?.hotelId ||
          item?.tripHotelId ||
          item?._id ||
          `hotel-${index}`;

        return (
          <div
            key={String(hotelId)}
            className="
              animate-[fadeIn_.35s_ease-out]
              transition-all
              duration-300
            "
            style={{
              animationDelay: `${index * 50}ms`,
              animationFillMode: "both",
            }}
          >
            <HotelCard
              hotel={item}
              tripId={tripId}
              openRoomModal={handleOpenRoom}
              openCustomerModal={handleOpenCustomer}
            />
          </div>
        );
      })}
    </section>
  );
}
