// =====================================================
// ROOM COLORS
// =====================================================

export const roomColors = [
  {
    row: "bg-blue-50/60 hover:bg-blue-100/70",
    sticky:
      "bg-blue-50/80 group-hover:bg-blue-100",
    border: "border-blue-100",
  },

  {
    row: "bg-emerald-50/60 hover:bg-emerald-100/70",
    sticky:
      "bg-emerald-50/80 group-hover:bg-emerald-100",
    border: "border-emerald-100",
  },

  {
    row: "bg-violet-50/60 hover:bg-violet-100/70",
    sticky:
      "bg-violet-50/80 group-hover:bg-violet-100",
    border: "border-violet-100",
  },

  {
    row: "bg-amber-50/60 hover:bg-amber-100/70",
    sticky:
      "bg-amber-50/80 group-hover:bg-amber-100",
    border: "border-amber-100",
  },

  {
    row: "bg-rose-50/60 hover:bg-rose-100/70",
    sticky:
      "bg-rose-50/80 group-hover:bg-rose-100",
    border: "border-rose-100",
  },

  {
    row: "bg-cyan-50/60 hover:bg-cyan-100/70",
    sticky:
      "bg-cyan-50/80 group-hover:bg-cyan-100",
    border: "border-cyan-100",
  },

  {
    row: "bg-orange-50/60 hover:bg-orange-100/70",
    sticky:
      "bg-orange-50/80 group-hover:bg-orange-100",
    border: "border-orange-100",
  },

  {
    row: "bg-indigo-50/60 hover:bg-indigo-100/70",
    sticky:
      "bg-indigo-50/80 group-hover:bg-indigo-100",
    border: "border-indigo-100",
  },
];

// =====================================================
// ROOM COLORS MAP
// =====================================================

export const getRoomColors = (
  customers = []
) => {
  const map = new Map();

  let colorIndex = 0;

  customers.forEach((item) => {
    const room =
      item?.room || null;

    const roomId =
      room?._id ||
      room?.id ||
      room?.roomId;

    if (!roomId) return;

    const key = String(roomId);

    if (map.has(key)) return;

    map.set(
      key,
      roomColors[
      colorIndex % roomColors.length
      ]
    );

    colorIndex += 1;
  });

  return map;
};

// =====================================================
// ROOM STATS
// =====================================================

export const getRoomStats = (
  allCustomers = []
) => {
  const stats = new Map();

  allCustomers.forEach(
    (hotelGroup) => {
      const rooms =
        hotelGroup?.rooms || [];

      rooms.forEach((room) => {
        const roomId =
          room?._id ||
          room?.id ||
          room?.roomId;

        if (!roomId) return;

        const key = String(roomId);

        const occupied =
          Array.isArray(
            room?.customers
          )
            ? room.customers.length
            : 0;

        const capacity =
          Number(
            room?.capacity || 0
          );

        stats.set(key, {
          occupied,
          capacity,
        });
      });
    }
  );

  return stats;
};

// =====================================================
// LAST CUSTOMER INDEX PER ROOM
// =====================================================

export const getLastCustomerIndexByRoom = (
  customers = []
) => {
  const map = new Map();

  customers.forEach(
    (item, index) => {
      const room =
        item?.room || null;

      const roomId =
        room?._id ||
        room?.id ||
        room?.roomId;

      if (!roomId) return;

      map.set(
        String(roomId),
        index
      );
    }
  );

  return map;
};