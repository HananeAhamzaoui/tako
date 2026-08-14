import CustomerCard from "./CustomerCard";

export default function RoomCard({
  room,
  openCustomerModal,
}) {
  const capacity = Number(room?.capacity || 0);

  const customers = Array.isArray(room?.customers)
    ? room.customers
    : [];

  const occupied = customers.length;

  const isFull =
    capacity > 0 && occupied >= capacity;

  const slotCount = Math.max(
    capacity,
    customers.length,
  );

  const slots = Array.from(
    { length: slotCount },
    (_, index) => customers[index] || null,
  );

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">

      {/* ROOM HEADER */}

      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-base">
            🛏️
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-gray-800">
                غرفة {room?.number || "-"}
              </h3>

              {room?.type && (
                <span className="rounded-full bg-gray-50 px-2 py-0.5 text-[9px] text-gray-400">
                  {room.type}
                </span>
              )}
            </div>

            <div className="mt-1 flex items-center gap-2">
              <span
                className={`text-[10px] font-medium ${
                  isFull
                    ? "text-orange-500"
                    : "text-gray-400"
                }`}
              >
                {occupied} / {capacity}
              </span>

              <span className="text-[9px] text-gray-300">
                معتمرين
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            openCustomerModal(room)
          }
          className="shrink-0 rounded-lg bg-gray-900 px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-gray-800"
        >
          + معتمر
        </button>
      </div>

      {/* ROOM NOTE */}

      {room?.note && (
        <div className="mb-3 rounded-lg bg-yellow-50 px-3 py-2 text-[10px] text-yellow-700">
          📝 {room.note}
        </div>
      )}

      {/* CUSTOMERS */}

      <div className="space-y-2">
        {slots.length > 0 ? (
          slots.map((customer, index) => {
            if (customer) {
              return (
                <CustomerCard
                  key={
                    customer._id ||
                    `customer-${index}`
                  }
                  customer={customer}
                />
              );
            }

            return (
              <div
                key={`empty-${room?._id}-${index}`}
                className="flex items-center justify-between rounded-lg border border-dashed border-gray-200 bg-gray-50 px-3 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[10px] font-medium text-gray-300">
                    {index + 1}
                  </div>

                  <div>
                    <p className="text-[10px] font-medium text-gray-400">
                      مكان فارغ
                    </p>

                    <p className="text-[9px] text-gray-300">
                      لم يتم تعيين معتمر
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openCustomerModal(room)
                  }
                  className="rounded-md px-2 py-1 text-[9px] font-medium text-gray-400 hover:bg-white hover:text-gray-700"
                >
                  + إضافة
                </button>
              </div>
            );
          })
        ) : (
          <div className="rounded-lg border border-dashed border-gray-200 p-5 text-center">
            <p className="text-[10px] text-gray-400">
              سعة الغرفة غير محددة
            </p>
          </div>
        )}
      </div>
    </div>
  );
}