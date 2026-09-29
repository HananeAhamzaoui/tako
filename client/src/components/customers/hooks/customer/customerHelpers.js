// =====================================================
// CUSTOMER HELPERS
// =====================================================

export const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
};

// =====================================================
// PERMISSIONS
// =====================================================

export const getCustomerPermissions = (
  customer,
  currentUser = getCurrentUser(),
) => {
  const permissions = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : Array.isArray(currentUser?.role?.permissions)
      ? currentUser.role.permissions
      : [];

  const hasPermission = (permission) =>
    permissions.some((item) =>
      typeof item === "string" ? item === permission : item?.key === permission,
    );

  const currentUserId = currentUser?.id || currentUser?._id;

  const creatorId =
    typeof customer?.createdBy === "object"
      ? customer?.createdBy?._id
      : customer?.createdBy;

  const isOwner =
    currentUserId && creatorId && String(currentUserId) === String(creatorId);

  return {
    isOwner: Boolean(isOwner),

    canUpdateCustomer:
      hasPermission("customers.update") &&
      (isOwner || hasPermission("customers.updateAny")),

    canDeleteCustomer:
      hasPermission("customers.delete") &&
      (isOwner || hasPermission("customers.deleteAny")),
  };
};

// =====================================================
// CUSTOMER NAMES
// =====================================================

export const getCustomerNames = (customer) => ({
  fullArabicName: `${customer?.arFirstName || ""} ${
    customer?.arLastName || ""
  }`.trim(),

  fullFrenchName: `${customer?.frFirstName || ""} ${
    customer?.frLastName || ""
  }`.trim(),
});

// =====================================================
// ACCOUNT / SOURCE
// =====================================================

export const getCustomerAccountData = (customer) => {
  const account =
    customer?.accountId && typeof customer.accountId === "object"
      ? customer.accountId
      : null;

  const source =
    customer?.sourceId && typeof customer.sourceId === "object"
      ? customer.sourceId
      : null;

  return {
    account,
    source,
    sourceName: String(source?.name || "").trim(),
    sourcePhone: String(source?.phone || "").trim(),
    accountPhone: String(account?.phone || "").trim(),
  };
};

// =====================================================
// ACCOUNT RESPONSIBLE
// =====================================================

export const getCustomerResponsibleName = (customer) => {
  const responsible = customer?.accountId?.responsibleCustomerId;

  if (!responsible) {
    return "-";
  }

  return (
    `${responsible?.arFirstName || ""} ${
      responsible?.arLastName || ""
    }`.trim() || "-"
  );
};

// =====================================================
// CREATED BY
// =====================================================

export const getCustomerCreatedByData = (customer) => {
  const createdBy =
    customer?.createdBy && typeof customer.createdBy === "object"
      ? customer.createdBy
      : null;

  return {
    createdBy,
    createdByUsername: String(createdBy?.username || "").trim(),
  };
};

// =====================================================
// DATE / TIME
// =====================================================

export const formatCustomerDateTime = (value) => {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("ar-MA", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
};

export const formatCustomerDate = (value) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("fr-FR");
};

// =====================================================
// NOTES
// =====================================================

export const normalizeCustomerNotes = (customer) => {
  const note = customer?.note;

  if (Array.isArray(note)) {
    return note.filter((item) => typeof item === "string" && item.trim());
  }

  if (typeof note === "string" && note.trim()) {
    return [note.trim()];
  }

  return [];
};

// =====================================================
// TRIP / ROOM
// =====================================================

export const getCustomerTripRoom = (customer) => ({
  tripId: customer?.tripId?._id || customer?.tripId || "",

  room:
    customer?.roomId && typeof customer.roomId === "object"
      ? customer.roomId
      : null,
});

// =====================================================
// HOTEL
// =====================================================

export const getCustomerHotelName = (hotel) => {
  if (!hotel) {
    return "-";
  }

  return (
    hotel?.name ||
    hotel?.hotelName ||
    hotel?.title ||
    hotel?.arName ||
    hotel?.frName ||
    "-"
  );
};

// =====================================================
// ROOM
// =====================================================

export const getCustomerRoomCapacity = (room) => {
  return room?.capacity ?? "-";
};

export const getCustomerRoomId = (room) => {
  return room?._id || room?.id || room?.number || "no-room";
};

export const getCustomerRoomRelation = (room) => {
  const value = String(
    room?.type || room?.category || room?.gender || room?.relation || "",
  )
    .trim()
    .toLowerCase();

  if (
    value === "men" ||
    value === "male" ||
    value === "hommes" ||
    value === "homme" ||
    value === "رجال"
  ) {
    return "رجال";
  }

  if (
    value === "women" ||
    value === "female" ||
    value === "femmes" ||
    value === "femme" ||
    value === "نساء"
  ) {
    return "نساء";
  }

  if (value === "family" || value === "famille" || value === "عائلة") {
    return "عائلة";
  }

  return room?.type || room?.category || room?.gender || "-";
};

// =====================================================
// DOCUMENT STATUS
// =====================================================

export const getCustomerDocumentsStatus = (customer) => {
  const passport = customer?.passportId;
  const visa = customer?.visaId;
  const ticket = customer?.ticketId;

  const passportRequired = true;

  const passportComplete =
    !!passport && !!String(passport?.number || "").trim() && !!passport?.image;

  const visaRequired = customer?.visaRequired === true;

  const visaComplete =
    !visaRequired || (!!visa && visa?.status === "approved" && !!visa?.image);

  const ticketRequired = customer?.ticketRequired === true;

  const ticketComplete =
    !ticketRequired ||
    (!!ticket && ticket?.status === "approved" && !!ticket?.image);

  const requiredDocuments = [
    passportRequired,
    visaRequired,
    ticketRequired,
  ].filter(Boolean).length;

  const completedDocuments = [
    passportRequired && passportComplete,
    visaRequired && visaComplete,
    ticketRequired && ticketComplete,
  ].filter(Boolean).length;

  return {
    passportRequired,
    visaRequired,
    ticketRequired,

    passportComplete,
    visaComplete,
    ticketComplete,

    requiredDocuments,
    completedDocuments,

    complete:
      passportComplete &&
      (!visaRequired || visaComplete) &&
      (!ticketRequired || ticketComplete),
  };
};
