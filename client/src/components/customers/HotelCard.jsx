import RoomCard from "./RoomCard";

export default function HotelCard({ hotel, openRoomModal, openCustomerModal }) {
  const rooms = hotel.rooms || [];

  const totalCustomers = rooms.reduce(
    (total, room) => total + (room.customers?.length || 0),
    0,
  );

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      {/* ================================================= */}
      {/* HOTEL HEADER */}
      {/* ================================================= */}

      <div className="mb-4 flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-gray-800">
            🏨 {hotel.hotel.name}
          </h2>

          <p className="mt-1 text-sm text-gray-500">{hotel.hotel.city}</p>

          {hotel.hotel.type && (
            <p className="mt-1 text-xs text-gray-400">{hotel.hotel.type}</p>
          )}

          <p className="mt-2 text-xs text-gray-400">
            {rooms.length} غرفة · {totalCustomers} معتمر
          </p>
        </div>

        {/* ================================================= */}
        {/* ADD ROOM */}
        {/* ================================================= */}

        <button
          onClick={() => openRoomModal(hotel.hotel)}
          className="shrink-0 rounded-lg bg-black px-4 py-2 text-xs font-medium text-white transition hover:bg-gray-800"
        >
          + إضافة غرفة
        </button>
      </div>

      {/* ================================================= */}
      {/* ROOMS */}
      {/* ================================================= */}

      {rooms.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-8 text-center">
          <p className="text-sm text-gray-400">لا توجد غرف في هذا الفندق</p>

          <button
            onClick={() => openRoomModal(hotel.hotel)}
            className="mt-3 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            + إضافة أول غرفة
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <RoomCard
              key={room._id}
              room={room}
              openCustomerModal={openCustomerModal}
            />
          ))}
        </div>
      )}
    </div>
  );
}
