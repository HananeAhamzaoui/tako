import CustomerCard from "./CustomerCard";

export default function RoomCard({ room, openCustomerModal }) {
  const capacity = Number(room.capacity) || 0;

  const customers = room.customers || [];

  const occupied = customers.length;

  // ==================================================
  // CREATE DISPLAY SLOTS
  // ==================================================

  const slots = Array.from(
    {
      length: Math.max(capacity, customers.length),
    },
    (_, index) => customers[index] || null,
  );

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
      {/* ================================================= */}
      {/* ROOM HEADER */}
      {/* ================================================= */}

      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-gray-800">🛏 غرفة {room.number}</h3>

          <p className="mt-1 text-sm text-gray-500">{room.type}</p>

          <p className="text-sm text-gray-500">
            السعة: {occupied} / {capacity}
          </p>
        </div>

        {/* ================================================= */}
        {/* ADD CUSTOMER */}
        {/* ================================================= */}

        <button
          onClick={() => openCustomerModal(room)}
          className="shrink-0 rounded-lg bg-black px-3 py-2 text-xs font-medium text-white transition hover:bg-gray-800"
        >
          + معتمر
        </button>
      </div>

      {/* ================================================= */}
      {/* CUSTOMER SLOTS */}
      {/* ================================================= */}

      <div className="space-y-2">
        {slots.length > 0 ? (
          slots.map((customer, index) => {
            if (customer) {
              return <CustomerCard key={customer._id} customer={customer} />;
            }

            return (
              <div
                key={`empty-${room._id}-${index}`}
                className="rounded-lg border border-dashed border-gray-200 bg-white p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                    {index + 1}
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-400">
                      مكان فارغ
                    </p>

                    <p className="text-xs text-gray-300">لم يتم تعيين معتمر</p>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-lg border border-dashed border-gray-200 bg-white p-5 text-center">
            <p className="text-xs text-gray-400">سعة الغرفة غير محددة</p>
          </div>
        )}
      </div>
    </div>
  );
}
