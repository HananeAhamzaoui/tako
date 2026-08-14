import RoomCard from "./RoomCard";

export default function HotelCard({
  hotel,
  openRoomModal,
  openCustomerModal,
}) {
  const rooms = hotel?.rooms || [];

  const totalCustomers = rooms.reduce(
    (total, room) =>
      total + (room?.customers?.length || 0),
    0,
  );

  const totalCapacity = rooms.reduce(
    (total, room) =>
      total + Number(room?.capacity || 0),
    0,
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

      {/* HOTEL HEADER */}

      <div className="border-b border-gray-100 px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          {/* HOTEL INFO */}

          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-xl text-white shadow-sm">
              🏨
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base font-bold text-gray-900">
                  {hotel?.hotel?.name ||
                    "فندق بدون اسم"}
                </h2>

                {hotel?.hotel?.type && (
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[9px] font-medium text-gray-500">
                    {hotel.hotel.type}
                  </span>
                )}
              </div>

              <p className="mt-1 text-[11px] text-gray-400">
                📍{" "}
                {hotel?.hotel?.city ||
                  "المدينة غير محددة"}
              </p>
            </div>
          </div>

          {/* ADD ROOM */}

          <button
            type="button"
            onClick={() =>
              openRoomModal(hotel?.hotel)
            }
            disabled={!hotel?.hotel?._id}
            className="shrink-0 rounded-xl bg-gray-900 px-4 py-2.5 text-[11px] font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + إضافة غرفة
          </button>
        </div>

        {/* HOTEL STATS */}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="rounded-lg bg-gray-50 px-3 py-2">
            <span className="text-[10px] text-gray-400">
              الغرف
            </span>

            <span className="mr-2 text-xs font-bold text-gray-800">
              {rooms.length}
            </span>
          </div>

          <div className="rounded-lg bg-gray-50 px-3 py-2">
            <span className="text-[10px] text-gray-400">
              المعتمرين
            </span>

            <span className="mr-2 text-xs font-bold text-gray-800">
              {totalCustomers}
            </span>
          </div>

          <div className="rounded-lg bg-gray-50 px-3 py-2">
            <span className="text-[10px] text-gray-400">
              السعة
            </span>

            <span className="mr-2 text-xs font-bold text-gray-800">
              {totalCapacity}
            </span>
          </div>
        </div>
      </div>

      {/* ROOMS */}

      <div className="bg-[#fafafa] p-3 sm:p-4">
        {rooms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 bg-white p-8 text-center">
            <div className="text-2xl">
              🛏️
            </div>

            <p className="mt-2 text-xs font-medium text-gray-500">
              لا توجد غرف في هذا الفندق
            </p>

            <button
              type="button"
              onClick={() =>
                openRoomModal(hotel?.hotel)
              }
              className="mt-3 rounded-lg border border-gray-200 bg-white px-4 py-2 text-[10px] font-medium text-gray-600 transition hover:bg-gray-50"
            >
              + إضافة أول غرفة
            </button>
          </div>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {rooms.map((room) => (
              <RoomCard
                key={room?._id}
                room={room}
                openCustomerModal={
                  openCustomerModal
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}