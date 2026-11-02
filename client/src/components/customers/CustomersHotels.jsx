
import HotelCard from "./HotelCard";

export default function CustomersHotels({
  hotels = [],
  tripId,

  // HOTEL ACTIONS
  onOpenHotelEdit,

  // ROOM / CUSTOMER ACTIONS
  onOpenRoom,
  onOpenRoomEdit,
  onOpenCustomer,
  onDeleteRoom,

  // PERMISSIONS
  canUpdateHotel = false,
  canCreateRoom = false,
  canCreateCustomer = false,
  canUpdateRoom = false,
  canDeleteRoom = false,

  // BULK CUSTOMER SELECTION
  selectedCustomerIds = [],
  onToggleCustomer,
  canSelectCustomers = false,
}) {
  // =====================================================
  // OPEN EDIT HOTEL
  // =====================================================

  const handleOpenHotelEdit = (hotel) => {
    if (!canUpdateHotel) {
      return;
    }

    if (typeof onOpenHotelEdit !== "function") {
      return;
    }

    onOpenHotelEdit(hotel?.hotel || hotel);
  };

  // =====================================================
  // OPEN ADD ROOM
  // =====================================================

  const handleOpenRoom = (hotel) => {
    if (typeof onOpenRoom !== "function") {
      return;
    }

    onOpenRoom(hotel);
  };

  // =====================================================
  // OPEN EDIT ROOM
  // =====================================================

  const handleOpenRoomEdit = (room, hotel) => {
    if (typeof onOpenRoomEdit !== "function") {
      return;
    }

    onOpenRoomEdit({
      room,
      hotel: hotel?.hotel || hotel,
      tripId,
    });
  };

  // =====================================================
  // OPEN CUSTOMER
  // =====================================================

  const handleOpenCustomer = (room) => {
    if (typeof onOpenCustomer !== "function") {
      return;
    }

    onOpenCustomer(room);
  };

  // =====================================================
  // DELETE ROOM
  // =====================================================

  const handleDeleteRoom = async (room) => {
    if (typeof onDeleteRoom !== "function") {
      return;
    }

    await onDeleteRoom(room);
  };

  // =====================================================
  // CUSTOMER SELECTION
  // =====================================================

  const isCustomerSelected = (customer) => {
    if (!customer?._id) {
      return false;
    }

    return selectedCustomerIds.some(
      (id) => String(id) === String(customer._id)
    );
  };

  const handleToggleCustomer = (customer) => {
    if (!canSelectCustomers) {
      return;
    }

    if (typeof onToggleCustomer !== "function") {
      return;
    }

    onToggleCustomer(customer);
  };

  // =====================================================
  // EMPTY
  // =====================================================

  if (!Array.isArray(hotels) || hotels.length === 0) {
    return (
      <section
        dir="rtl"
        className="space-y-4"
        aria-label="الفنادق"
      >
        <div
          className="
            rounded-[24px]
            border
            border-dashed
            border-slate-200
            bg-white
            px-6
            py-12
            text-center
          "
        >
          <p className="text-sm font-extrabold text-slate-600">
            لا توجد فنادق في هذه الرحلة
          </p>

          <p className="mt-1 text-[11px] font-medium text-slate-400">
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
    <section
      dir="rtl"
      className="space-y-4"
      aria-label="الفنادق"
    >
      {hotels.map((item, index) => {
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

              // =================================================
              // HOTEL ACTIONS
              // =================================================

              openEditHotelModal={handleOpenHotelEdit}

              // =================================================
              // ROOM / CUSTOMER ACTIONS
              // =================================================

              openRoomModal={handleOpenRoom}
              openEditRoomModal={(room) =>
                handleOpenRoomEdit(room, item)
              }
              openCustomerModal={handleOpenCustomer}
              onDeleteRoom={handleDeleteRoom}

              // =================================================
              // PERMISSIONS
              // =================================================

              canUpdateHotel={canUpdateHotel}
              canCreateRoom={canCreateRoom}
              canCreateCustomer={canCreateCustomer}
              canUpdateRoom={canUpdateRoom}
              canDeleteRoom={canDeleteRoom}

              // =================================================
              // BULK CUSTOMER SELECTION
              // =================================================

              selectedCustomerIds={selectedCustomerIds}
              isCustomerSelected={isCustomerSelected}
              onToggleCustomer={handleToggleCustomer}
              canSelectCustomers={canSelectCustomers}
            />
          </div>
        );
      })}
    </section>
  );
}
