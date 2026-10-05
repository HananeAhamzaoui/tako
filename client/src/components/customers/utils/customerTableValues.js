import {
  getCustomerResponsibleName,
  getCustomerHotelName,
  getCustomerRoomCapacity,
  getCustomerRoomId,
  getCustomerRoomRelation,
  getCustomerAccountData,
  normalizeCustomerNotes,
  formatCustomerDate,
  getCustomerPermissions,
} from "../hooks/useCustomers";

// =====================================================
// COLUMN VALUE
// =====================================================

export const getColumnValue = (
  item,
  key
) => {
  const customer =
    item?.customer || {};

  const hotel =
    item?.hotel || null;

  const room =
    item?.room || null;

  const {
    sourceName,
    sourcePhone,
    accountPhone,
  } =
    getCustomerAccountData(customer);

  const responsibleName =
    getCustomerResponsibleName(
      customer
    );

  const passport =
    customer?.passportId;

  const visa =
    customer?.visaId;

  const ticket =
    customer?.ticketId;

  switch (key) {
    case "arabicFirstName":
      return customer?.arFirstName || "";

    case "arabicLastName":
      return customer?.arLastName || "";

    case "frenchFirstName":
      return customer?.frFirstName || "";

    case "frenchLastName":
      return customer?.frLastName || "";

    case "passport":
      return passport?.number || "";

    case "passportExpiry":
      return passport?.expiryDate || "";

    case "client":
      return `${sourceName || ""} ${sourcePhone || ""
        }`.trim();

    case "account":
      return `${responsibleName || ""} ${accountPhone || ""
        }`.trim();

    case "roomCapacity":
      return Number(
        getCustomerRoomCapacity(
          room
        ) || 0
      );

    case "relation":
      return (
        getCustomerRoomRelation(
          room
        ) || ""
      );

    case "hotel":
      return (
        getCustomerHotelName(
          hotel
        ) || ""
      );

    case "notes":
      return normalizeCustomerNotes(
        customer
      ).join(" ");

    case "visa":
      return customer?.visaRequired === false
        ? "غير مطلوبة"
        : visa?.image
          ? "تم إصدار التأشيرة"
          : "في انتظار التأشيرة";

    case "ticket":
      return customer?.ticketRequired === false
        ? "غير مطلوبة"
        : ticket?.image
          ? "تم إصدار التذكرة"
          : "في انتظار التذكرة";

    default:
      return "";
  }
};

// =====================================================
// FULL ROW DATA
// =====================================================

export const getCustomerTableRowData = ({
  item,
  index,
  filteredAndSortedCustomers,
  roomColorMap,
  roomStats,
  lastCustomerIndexByRoom,
  showAddRoomRows,
}) => {
  const customer =
    item?.customer || {};

  const hotel =
    item?.hotel || null;

  const room =
    item?.room || null;

  const customerId = String(
    customer?._id || ""
  );

  const roomId =
    getCustomerRoomId(room);

  const roomStyle =
    roomColorMap.get(String(roomId)) || {
      row: "bg-slate-50/60 hover:bg-slate-100/70",
      sticky:
        "bg-slate-50/80 group-hover:bg-slate-100",
      border: "border-slate-100",
    };

  const arabicFirstName =
    customer?.arFirstName || "";

  const arabicLastName =
    customer?.arLastName || "";

  const frenchFirstName =
    customer?.frFirstName || "";

  const frenchLastName =
    customer?.frLastName || "";

  const passport =
    customer?.passportId;

  const passportNumber =
    passport?.number || "";

  const passportComplete =
    Boolean(
      passport &&
      String(
        passport?.number || ""
      ).trim() &&
      passport?.image
    );

  const passportExpiry =
    formatCustomerDate(
      passport?.expiryDate
    );

  const {
    sourceName,
    sourcePhone,
    accountPhone,
  } =
    getCustomerAccountData(customer);

  const responsibleName =
    getCustomerResponsibleName(
      customer
    );

  const roomCapacity =
    getCustomerRoomCapacity(
      room
    );

  const roomRelation =
    getCustomerRoomRelation(
      room
    );

  const hotelName =
    getCustomerHotelName(
      hotel
    );

  const notes =
    normalizeCustomerNotes(
      customer
    );

  const {
    canUpdateCustomer,
    canDeleteCustomer,
  } =
    getCustomerPermissions(
      customer
    );

  const visa =
    customer?.visaId;

  const ticket =
    customer?.ticketId;

  const tripId =
    customer?.tripId?._id ||
    customer?.tripId ||
    "";

  const roomKey =
    roomId
      ? String(roomId)
      : "";

  const roomStat =
    roomStats.get(roomKey);

  const isLastCustomerInRoom =
    lastCustomerIndexByRoom.get(
      roomKey
    ) === index;

  const emptySlots =
    showAddRoomRows &&
      isLastCustomerInRoom &&
      roomStat?.capacity > 0
      ? Math.max(
        roomStat.capacity -
        roomStat.occupied,
        0
      )
      : 0;

  return {
    item,
    customer,
    hotel,
    room,

    customerId,

    roomId,
    roomKey,
    roomStyle,
    roomCapacity,
    roomRelation,
    roomStat,

    hotelName,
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

    tripId,

    emptySlots,
    isLastCustomerInRoom,

    index,
    filteredAndSortedCustomers,
  };
};