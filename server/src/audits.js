const logAudit = require("./utils/auditLogger");

// =====================================================
// BASIC HELPERS
// =====================================================

const auditId = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "object" && value._id) {
    return String(value._id);
  }

  return String(value);
};

const auditDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toISOString();
};

const getCustomerName = (customer) => {
  if (!customer) return "";

  const arName = [
    customer.arFirstName,
    customer.arLastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const frName = [
    customer.frFirstName,
    customer.frLastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return arName || frName || "";
};

// Used only to recognize a record's name.
// This function does NOT generate audit descriptions.
const getRecordName = (record) => {
  if (!record) return "";

  return (
    getCustomerName(record) ||
    record.name ||
    record.number ||
    record.title ||
    record.reference ||
    record.receiptNumber ||
    record.invoiceNumber ||
    ""
  );
};

const getTripName = (record, context = {}) => {
  const trip =
    context.trip ||
    record?.tripId ||
    record?.trip ||
    null;

  const name =
    context.tripName ||
    trip?.name ||
    trip?.title ||
    "";

  return name ? `\u200E${name}\u200E` : "";
};

const getHotelName = (record, context = {}) => {
  const hotel =
    context.hotel ||
    record?.hotelId ||
    record?.hotel ||
    null;

  return (
    context.hotelName ||
    hotel?.name ||
    ""
  );
};

const getRoomNumber = (record, context = {}) => {
  return (
    context.roomNumber ??
    record?.roomNumber ??
    record?.number ??
    record?.roomNo ??
    ""
  );
};

const getResponsibleName = (record, context = {}) => {
  return (
    context.responsibleName ||
    context.customerName ||
    context.accountName ||
    getCustomerName(context.customer) ||
    getCustomerName(record) ||
    record?.responsibleName ||
    record?.customerName ||
    record?.name ||
    ""
  );
};

const getReservationNumber = (record, context = {}) => {
  return (
    context.reservationNumber ||
    record?.reservationNumber ||
    record?.number ||
    record?.reference ||
    ""
  );
};

const hasRecognizedRecordName = (record, context = {}) => {
  return Boolean(
    context.recordName ||
    context.documentName ||
    context.documentNumber ||
    context.number ||
    getRecordName(record)
  );
};

// =====================================================
// NORMALIZE DATA FOR AUDIT SNAPSHOTS
// =====================================================

const normalizeAuditValue = (value) => {
  if (value === undefined || value === null) {
    return null;
  }

  if (value instanceof Date) {
    return auditDate(value);
  }

  if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) {
    return "[Binary data]";
  }

  if (Array.isArray(value)) {
    return value.map(normalizeAuditValue);
  }

  if (typeof value !== "object") {
    return value;
  }

  if (value._bsontype === "ObjectId") {
    return String(value);
  }

  if (typeof value.toObject === "function") {
    value = value.toObject({
      virtuals: false,
      depopulate: false,
    });
  }

  const result = {};

  for (const [key, item] of Object.entries(value)) {
    if (key === "__v") continue;

    result[key] = normalizeAuditValue(item);
  }

  return result;
};

// =====================================================
// ENTITY DATA SNAPSHOTS
// =====================================================

const snapshotData = (record) => {
  if (!record) return null;

  return normalizeAuditValue(record);
};

const sourceData = (record) => snapshotData(record);
const accountData = (record) => snapshotData(record);
const customerData = (record) => snapshotData(record);
const hotelData = (record) => snapshotData(record);
const passportData = (record) => snapshotData(record);
const paymentData = (record) => snapshotData(record);
const programData = (record) => snapshotData(record);
const receiptData = (record) => snapshotData(record);
const reservationData = (record) => snapshotData(record);
const roomData = (record) => snapshotData(record);
const ticketData = (record) => snapshotData(record);
const tripData = (record) => snapshotData(record);
const visaData = (record) => snapshotData(record);

// =====================================================
// CORE AUDIT FUNCTION
// No default or generated description.
// =====================================================

const audit = async ({
  action,
  entity,
  entityId,
  userId,
  description,
  oldData = null,
  newData = null,
}) => {
  if (!entityId) {
    return null;
  }

  if (typeof description !== "string" || !description.trim()) {
    return null;
  }

  return logAudit({
    action,
    entity,
    entityId: auditId(entityId),
    userId,
    description,
    oldData,
    newData,
  });
};

// =====================================================
// ACCOUNT AUDITS
// =====================================================

const auditAccountCreated = async ({
  account,
  userId,
  context = {},
} = {}) => {
  if (!account?._id) return null;

  const responsibleName = getResponsibleName(account, context);
  const tripName = getTripName(account, context);

  if (!responsibleName || !tripName) return null;

  const description =
    `تم إنشاء حساب "${responsibleName}" في رحلة "${tripName}".`;

  return audit({
    action: "CREATE",
    entity: "Account",
    entityId: account._id,
    userId,
    description,
    newData: accountData(account),
  });
};

const auditAccountUpdated = async ({
  oldRecord,
  newRecord,
  userId,
  context = {},
} = {}) => {
  if (!newRecord?._id) return null;

  const responsibleName = getResponsibleName(newRecord, context);
  const tripName = getTripName(newRecord, context);

  if (!responsibleName || !tripName) return null;

  const description =
    `تم تحديث بيانات حساب "${responsibleName}" في رحلة "${tripName}".`;

  return audit({
    action: "UPDATE",
    entity: "Account",
    entityId: newRecord._id,
    userId,
    description,
    oldData: accountData(oldRecord),
    newData: accountData(newRecord),
  });
};

const auditAccountDeleted = async ({
  account,
  userId,
  context = {},
} = {}) => {
  if (!account?._id) return null;

  const responsibleName = getResponsibleName(account, context);
  const tripName = getTripName(account, context);

  if (!responsibleName || !tripName) return null;

  const description =
    `تم حذف حساب "${responsibleName}" من رحلة "${tripName}".`;

  return audit({
    action: "DELETE",
    entity: "Account",
    entityId: account._id,
    userId,
    description,
    oldData: accountData(account),
  });
};

// =====================================================
// CUSTOMER AUDITS
// =====================================================

const auditCustomerCreated = async ({
  customer,
  userId,
  context = {},
} = {}) => {
  if (!customer?._id) return null;

  const customerName =
    context.customerName || getCustomerName(customer);

  const tripName = getTripName(customer, context);

  if (!customerName || !tripName) return null;

  const description =
    `تم إنشاء المعتمر "${customerName}" في رحلة "${tripName}".`;

  return audit({
    action: "CREATE",
    entity: "Customer",
    entityId: customer._id,
    userId,
    description,
    newData: customerData(customer),
  });
};

const auditCustomerUpdated = async ({
  oldRecord,
  newRecord,
  userId,
  context = {},
} = {}) => {
  if (!newRecord?._id) return null;

  const customerName =
    context.customerName || getCustomerName(newRecord);

  const tripName = getTripName(newRecord, context);

  if (!customerName || !tripName) return null;

  const description =
    `تم تحديث بيانات المعتمر "${customerName}" في رحلة "${tripName}".`;

  return audit({
    action: "UPDATE",
    entity: "Customer",
    entityId: newRecord._id,
    userId,
    description,
    oldData: customerData(oldRecord),
    newData: customerData(newRecord),
  });
};

const auditCustomerDeleted = async ({
  customer,
  userId,
  context = {},
} = {}) => {
  if (!customer?._id) return null;

  const customerName =
    context.customerName || getCustomerName(customer);

  const tripName = getTripName(customer, context);

  if (!customerName || !tripName) return null;

  const description =
    `تم حذف المعتمر "${customerName}" من رحلة "${tripName}".`;

  return audit({
    action: "DELETE",
    entity: "Customer",
    entityId: customer._id,
    userId,
    description,
    oldData: customerData(customer),
  });
};

// =====================================================
// CUSTOMER MOVE AUDIT
// =====================================================

const auditCustomerMoved = async ({
  oldCustomer,
  newCustomer,
  userId,
  customerName,
  oldRoomNumber,
  oldHotelName,
  newRoomNumber,
  newHotelName,
  tripName,
  oldTripName,
  newTripName,
  tripChanged,
} = {}) => {
  if (!newCustomer?._id) return null;

  const resolvedCustomerName =
    customerName || getCustomerName(newCustomer);

  const previousTripId = auditId(
    oldCustomer?.tripId?._id || oldCustomer?.tripId,
  );

  const currentTripId = auditId(
    newCustomer?.tripId?._id || newCustomer?.tripId,
  );

  const changedTrip =
    tripChanged === true ||
    (
      tripChanged !== false &&
      previousTripId &&
      currentTripId &&
      previousTripId !== currentTripId
    );

  let description;

  if (changedTrip) {
    if (!resolvedCustomerName || !newTripName) return null;

    description =
      `تم نقل المعتمر "${resolvedCustomerName}" وحسابه الى رحلة "${newTripName}".`;
  } else {
    const resolvedTripName =
      tripName ||
      newTripName ||
      getTripName(newCustomer);

    if (
      !resolvedCustomerName ||
      !resolvedTripName ||
      oldRoomNumber === undefined ||
      oldRoomNumber === null ||
      !oldHotelName ||
      newRoomNumber === undefined ||
      newRoomNumber === null ||
      !newHotelName
    ) {
      return null;
    }

    description =
      `تم تغيير غرفة المعتمر "${resolvedCustomerName}" في رحلة "${resolvedTripName}" من غرفة رقم "${oldRoomNumber}" في فندق "${oldHotelName}" الى الغرفة رقم "${newRoomNumber}" في فندق "${newHotelName}".`;
  }

  return audit({
    action: "UPDATE",
    entity: "Customer",
    entityId: newCustomer._id,
    userId,
    description,
    oldData: customerData(oldCustomer),
    newData: customerData(newCustomer),
  });
};

// =====================================================
// SOURCE AUDITS
// =====================================================

const auditSourceCreated = async ({
  source,
  userId,
} = {}) => {
  if (!source?._id || !source?.name) {
    return null;
  }

  const description =
    `تم إنشاء العميل "${source.name}".`;

  try {
    const result = await audit({
      action: "CREATE",
      entity: "Source",
      entityId: source._id,
      userId,
      description,
      oldData: null,
      newData: sourceData(source),
    });

    return result;
  } catch (error) {
    throw error;
  }
};

const auditSourceUpdated = async ({
  oldRecord,
  newRecord,
  userId,
} = {}) => {
  if (!newRecord?._id || !newRecord.name) return null;

  const description =
    `تم تحديث بيانات العميل "${newRecord.name}".`;

  return audit({
    action: "UPDATE",
    entity: "Source",
    entityId: newRecord._id,
    userId,
    description,
    oldData: sourceData(oldRecord),
    newData: sourceData(newRecord),
  });
};

const auditSourceDeleted = async ({
  source,
  userId,
} = {}) => {
  if (!source?._id || !source.name) return null;

  const description = `تم حذف العميل "${source.name}".`;

  return audit({
    action: "DELETE",
    entity: "Source",
    entityId: source._id,
    userId,
    description,
    oldData: sourceData(source),
  });
};

// =====================================================
// HOTEL AUDITS
// =====================================================

const auditHotelCreated = async ({
  hotel,
  userId,
} = {}) => {
  if (!hotel?._id || !hotel.name) return null;

  const description = `تم إنشاء الفندق "${hotel.name}".`;

  return audit({
    action: "CREATE",
    entity: "Hotel",
    entityId: hotel._id,
    userId,
    description,
    newData: hotelData(hotel),
  });
};

const auditHotelUpdated = async ({
  oldRecord,
  newRecord,
  userId,
} = {}) => {
  if (!newRecord?._id || !newRecord.name) return null;

  const description =
    `تم تحديث بيانات الفندق "${newRecord.name}".`;

  return audit({
    action: "UPDATE",
    entity: "Hotel",
    entityId: newRecord._id,
    userId,
    description,
    oldData: hotelData(oldRecord),
    newData: hotelData(newRecord),
  });
};

const auditHotelDeleted = async ({
  hotel,
  userId,
} = {}) => {
  if (!hotel?._id || !hotel.name) return null;

  const description = `تم حذف الفندق "${hotel.name}".`;

  return audit({
    action: "DELETE",
    entity: "Hotel",
    entityId: hotel._id,
    userId,
    description,
    oldData: hotelData(hotel),
  });
};

// =====================================================
// ROOM AUDITS
// =====================================================

const auditRoomCreated = async ({
  room,
  userId,
  context = {},
} = {}) => {
  if (!room?._id) return null;

  const roomNumber = getRoomNumber(room, context);
  const hotelName = getHotelName(room, context);
  const tripName = getTripName(room, context);

  if (
    roomNumber === "" ||
    roomNumber === null ||
    roomNumber === undefined ||
    !hotelName ||
    !tripName
  ) {
    return null;
  }

  const description =
    `تم إنشاء الغرفة رقم "${roomNumber}" في فندق "${hotelName}" في رحلة "${tripName}".`;

  return audit({
    action: "CREATE",
    entity: "Room",
    entityId: room._id,
    userId,
    description,
    newData: roomData(room),
  });
};

const auditRoomUpdated = async ({
  oldRecord,
  newRecord,
  userId,
  context = {},
} = {}) => {
  if (!newRecord?._id) return null;

  const roomNumber = getRoomNumber(newRecord, context);
  const hotelName = getHotelName(newRecord, context);
  const tripName = getTripName(newRecord, context);

  if (
    roomNumber === "" ||
    roomNumber === null ||
    roomNumber === undefined ||
    !hotelName ||
    !tripName
  ) {
    return null;
  }

  const description =
    `تم تحديث بيانات الغرفة رقم "${roomNumber}" في فندق "${hotelName}" في رحلة "${tripName}".`;

  return audit({
    action: "UPDATE",
    entity: "Room",
    entityId: newRecord._id,
    userId,
    description,
    oldData: roomData(oldRecord),
    newData: roomData(newRecord),
  });
};

const auditRoomDeleted = async ({
  room,
  userId,
  context = {},
} = {}) => {
  if (!room?._id) return null;

  const roomNumber = getRoomNumber(room, context);
  const hotelName = getHotelName(room, context);
  const tripName = getTripName(room, context);

  if (
    roomNumber === "" ||
    roomNumber === null ||
    roomNumber === undefined ||
    !hotelName ||
    !tripName
  ) {
    return null;
  }

  const description =
    `تم حذف الغرفة رقم "${roomNumber}" من فندق "${hotelName}" في رحلة "${tripName}".`;

  return audit({
    action: "DELETE",
    entity: "Room",
    entityId: room._id,
    userId,
    description,
    oldData: roomData(room),
  });
};

// =====================================================
// PASSPORT AUDITS
// CREATE / UPDATE / DELETE ARE DISABLED.
// =====================================================

const auditPassportCreated = async () => null;
const auditPassportUpdated = async () => null;
const auditPassportDeleted = async () => null;

// =====================================================
// VISA AUDITS
// CREATE / UPDATE / DELETE ARE DISABLED.
// =====================================================

const auditVisaCreated = async () => null;
const auditVisaUpdated = async () => null;
const auditVisaDeleted = async () => null;

// =====================================================
// TICKET AUDITS
// CREATE / UPDATE / DELETE ARE DISABLED.
// =====================================================

const auditTicketCreated = async () => null;
const auditTicketUpdated = async () => null;
const auditTicketDeleted = async () => null;

// =====================================================
// PAYMENT AUDITS
// UPDATE IS DISABLED.
// =====================================================

const auditPaymentCreated = async ({
  payment,
  userId,
  context = {},
} = {}) => {
  if (!payment?._id) return null;

  const responsibleName = getResponsibleName(payment, context);
  const tripName = getTripName(payment, context);

  if (!responsibleName || !tripName) return null;

  const description =
    `تم إضافة دفعة ووصل للحساب "${responsibleName}" في رحلة "${tripName}".`;

  return audit({
    action: "CREATE",
    entity: "Payment",
    entityId: payment._id,
    userId,
    description,
    newData: paymentData(payment),
  });
};

const auditPaymentUpdated = async () => null;

const auditPaymentDeleted = async ({
  payment,
  userId,
  context = {},
} = {}) => {
  if (!payment?._id) return null;

  const responsibleName = getResponsibleName(payment, context);
  const tripName = getTripName(payment, context);

  if (!responsibleName || !tripName) return null;

  const description =
    `تم حذف دفعة ووصل الحساب "${responsibleName}" في رحلة "${tripName}".`;

  return audit({
    action: "DELETE",
    entity: "Payment",
    entityId: payment._id,
    userId,
    description,
    oldData: paymentData(payment),
  });
};

// =====================================================
// PROGRAM AUDITS
// Requires a recognized program name/number.
// =====================================================

const auditProgramCreated = async ({
  program,
  userId,
  context = {},
} = {}) => {
  if (!program?._id || !hasRecognizedRecordName(program, context)) {
    return null;
  }

  const programName =
    context.recordName ||
    context.documentName ||
    context.documentNumber ||
    getRecordName(program);

  const description = `تم إنشاء البرنامج "${programName}".`;

  return audit({
    action: "CREATE",
    entity: "Program",
    entityId: program._id,
    userId,
    description,
    newData: programData(program),
  });
};

const auditProgramUpdated = async ({
  oldRecord,
  newRecord,
  userId,
  context = {},
} = {}) => {
  if (
    !newRecord?._id ||
    !hasRecognizedRecordName(newRecord, context)
  ) {
    return null;
  }

  const programName =
    context.recordName ||
    context.documentName ||
    context.documentNumber ||
    getRecordName(newRecord);

  const description =
    `تم تحديث بيانات البرنامج "${programName}".`;

  return audit({
    action: "UPDATE",
    entity: "Program",
    entityId: newRecord._id,
    userId,
    description,
    oldData: programData(oldRecord),
    newData: programData(newRecord),
  });
};

const auditProgramDeleted = async ({
  program,
  userId,
  context = {},
} = {}) => {
  if (
    !program?._id ||
    !hasRecognizedRecordName(program, context)
  ) {
    return null;
  }

  const programName =
    context.recordName ||
    context.documentName ||
    context.documentNumber ||
    getRecordName(program);

  const description = `تم حذف البرنامج "${programName}".`;

  return audit({
    action: "DELETE",
    entity: "Program",
    entityId: program._id,
    userId,
    description,
    oldData: programData(program),
  });
};

// =====================================================
// RECEIPT AUDITS
// CREATE / UPDATE / DELETE ARE DISABLED.
// =====================================================

const auditReceiptCreated = async () => null;
const auditReceiptUpdated = async () => null;
const auditReceiptDeleted = async () => null;

// =====================================================
// RESERVATION AUDITS
// =====================================================

const auditReservationCreated = async ({
  reservation,
  userId,
  context = {},
} = {}) => {
  if (!reservation?._id) return null;

  const reservationNumber =
    getReservationNumber(reservation, context);

  const tripName = getTripName(reservation, context);

  if (!reservationNumber || !tripName) return null;

  const description =
    `تم إنشاء الحجز "${reservationNumber}" في رحلة "${tripName}".`;

  return audit({
    action: "CREATE",
    entity: "Reservation",
    entityId: reservation._id,
    userId,
    description,
    newData: reservationData(reservation),
  });
};

const auditReservationUpdated = async ({
  oldRecord,
  newRecord,
  userId,
  context = {},
} = {}) => {
  if (!newRecord?._id) return null;

  const reservationNumber =
    getReservationNumber(newRecord, context);

  const tripName = getTripName(newRecord, context);

  if (!reservationNumber || !tripName) return null;

  const description =
    `تم تحديث بيانات الحجز "${reservationNumber}" في رحلة "${tripName}".`;

  return audit({
    action: "UPDATE",
    entity: "Reservation",
    entityId: newRecord._id,
    userId,
    description,
    oldData: reservationData(oldRecord),
    newData: reservationData(newRecord),
  });
};

const auditReservationDeleted = async ({
  reservation,
  userId,
  context = {},
} = {}) => {
  if (!reservation?._id) return null;

  const reservationNumber =
    getReservationNumber(reservation, context);

  const tripName = getTripName(reservation, context);

  if (!reservationNumber || !tripName) return null;

  const description =
    `تم حذف الحجز رقم "${reservationNumber}" في رحلة "${tripName}".`;

  return audit({
    action: "DELETE",
    entity: "Reservation",
    entityId: reservation._id,
    userId,
    description,
    oldData: reservationData(reservation),
  });
};

// =====================================================
// CUSTOMER RESERVATION ASSIGNMENT AUDITS
// =====================================================

const auditCustomerAssignedToReservation = async ({
  oldCustomer,
  newCustomer,
  reservation,
  userId,
  context = {},
} = {}) => {
  if (!newCustomer?._id || !reservation?._id) return null;

  const customerName = context.customerName || getCustomerName(newCustomer);
  const reservationNumber = getReservationNumber(reservation, context);
  const hotelName = getHotelName(reservation, context);
  const tripName = getTripName(reservation, context);

  if (!customerName || !reservationNumber || !hotelName || !tripName) {
    return null;
  }

  const description =
    `تم إضافة المعتمر "${customerName}" إلى الحجز رقم "${reservationNumber}" في فندق "${hotelName}" في رحلة "${tripName}".`;

  return audit({
    action: "UPDATE",
    entity: "Customer",
    entityId: newCustomer._id,
    userId,
    description,
    oldData: customerData(oldCustomer),
    newData: customerData(newCustomer),
  });
};

const auditCustomerRemovedFromReservation = async ({
  oldCustomer,
  newCustomer,
  reservation,
  userId,
  context = {},
} = {}) => {
  if (!newCustomer?._id || !reservation?._id) return null;

  const customerName = context.customerName || getCustomerName(newCustomer);
  const reservationNumber = getReservationNumber(reservation, context);
  const hotelName = getHotelName(reservation, context);
  const tripName = getTripName(reservation, context);

  if (!customerName || !reservationNumber || !hotelName || !tripName) {
    return null;
  }

  const description =
    `تم إزالة المعتمر "${customerName}" من الحجز رقم "${reservationNumber}" في فندق "${hotelName}" في رحلة "${tripName}".`;

  return audit({
    action: "UPDATE",
    entity: "Customer",
    entityId: newCustomer._id,
    userId,
    description,
    oldData: customerData(oldCustomer),
    newData: customerData(newCustomer),
  });
};

// =====================================================
// TRIP AUDITS
// =====================================================

const auditTripCreated = async ({
  trip,
  userId,
} = {}) => {
  if (!trip?._id || !getRecordName(trip)) return null;

  const tripName = trip.name || trip.title || getRecordName(trip);
  const description = `تم إنشاء الرحلة "${tripName}".`;

  return audit({
    action: "CREATE",
    entity: "Trip",
    entityId: trip._id,
    userId,
    description,
    newData: tripData(trip),
  });
};

const auditTripUpdated = async ({
  oldRecord,
  newRecord,
  userId,
} = {}) => {
  if (!newRecord?._id || !getRecordName(newRecord)) return null;

  const tripName =
    newRecord.name || newRecord.title || getRecordName(newRecord);

  const description =
    `تم تحديث بيانات الرحلة "${tripName}".`;

  return audit({
    action: "UPDATE",
    entity: "Trip",
    entityId: newRecord._id,
    userId,
    description,
    oldData: tripData(oldRecord),
    newData: tripData(newRecord),
  });
};

const auditTripDeleted = async ({
  trip,
  userId,
} = {}) => {
  if (!trip?._id || !getRecordName(trip)) return null;

  const tripName = trip.name || trip.title || getRecordName(trip);
  const description = `تم حذف الرحلة "${tripName}".`;

  return audit({
    action: "DELETE",
    entity: "Trip",
    entityId: trip._id,
    userId,
    description,
    oldData: tripData(trip),
  });
};

// =====================================================
// DOCUMENT UPLOAD AUDITS
// Only explicit descriptions; no generic fallback.
// =====================================================

const auditPassportUploaded = async ({
  passport,
  userId,
  context = {},
  oldRecord = null,
} = {}) => {
  if (!passport?._id) return null;

  const customerName =
    context.customerName ||
    getCustomerName(context.customer);

  const tripName = getTripName(passport, context);

  if (!customerName || !tripName) return null;

  const description =
    `تم إضافة جواز السفر للمعتمر "${customerName}" في رحلة "${tripName}".`;

  return audit({
    action: "UPLOAD",
    entity: "Passport",
    entityId: passport._id,
    userId,
    description,
    oldData: passportData(oldRecord),
    newData: passportData(passport),
  });
};

const auditVisaUploaded = async ({
  visa,
  userId,
  context = {},
  oldRecord = null,
} = {}) => {
  if (!visa?._id) return null;

  const customerName =
    context.customerName ||
    getCustomerName(context.customer);

  const tripName = getTripName(visa, context);

  if (!customerName || !tripName) return null;

  const description =
    `تم إضافة التأشيرة للمعتمر "${customerName}" في رحلة "${tripName}".`;

  return audit({
    action: "UPLOAD",
    entity: "Visa",
    entityId: visa._id,
    userId,
    description,
    oldData: visaData(oldRecord),
    newData: visaData(visa),
  });
};

const auditTicketUploaded = async ({
  ticket,
  userId,
  context = {},
  oldRecord = null,
} = {}) => {
  if (!ticket?._id) return null;

  const customerName =
    context.customerName ||
    getCustomerName(context.customer);

  const tripName = getTripName(ticket, context);

  if (!customerName || !tripName) return null;

  const description =
    `تم إضافة التذكرة للمعتمر "${customerName}" في رحلة "${tripName}".`;

  return audit({
    action: "UPLOAD",
    entity: "Ticket",
    entityId: ticket._id,
    userId,
    description,
    oldData: ticketData(oldRecord),
    newData: ticketData(ticket),
  });
};

// =====================================================
// DOCUMENT CLEAR AUDITS
// Only explicit descriptions; no generic fallback.
// =====================================================

const auditPassportCleared = async ({
  passport,
  userId,
  context = {},
  oldRecord = null,
} = {}) => {
  if (!passport?._id) return null;

  const customerName =
    context.customerName ||
    getCustomerName(context.customer);

  const tripName = getTripName(passport, context);

  if (!customerName || !tripName) return null;

  const description =
    `تمت إزالة جواز السفر للمعتمر "${customerName}" في رحلة "${tripName}".`;

  return audit({
    action: "CLEAR",
    entity: "Passport",
    entityId: passport._id,
    userId,
    description,
    oldData: passportData(oldRecord),
    newData: passportData(passport),
  });
};

const auditVisaCleared = async ({
  visa,
  userId,
  context = {},
  oldRecord = null,
} = {}) => {
  if (!visa?._id) return null;

  const customerName =
    context.customerName ||
    getCustomerName(context.customer);

  const tripName = getTripName(visa, context);

  if (!customerName || !tripName) return null;

  const description =
    `تمت إزالة التأشيرة للمعتمر "${customerName}" في رحلة "${tripName}".`;

  return audit({
    action: "CLEAR",
    entity: "Visa",
    entityId: visa._id,
    userId,
    description,
    oldData: visaData(oldRecord),
    newData: visaData(visa),
  });
};

const auditTicketCleared = async ({
  ticket,
  userId,
  context = {},
  oldRecord = null,
} = {}) => {
  if (!ticket?._id) return null;

  const customerName =
    context.customerName ||
    getCustomerName(context.customer);

  const tripName = getTripName(ticket, context);

  if (!customerName || !tripName) return null;

  const description =
    `تمت إزالة التذكرة للمعتمر "${customerName}" في رحلة "${tripName}".`;

  return audit({
    action: "CLEAR",
    entity: "Ticket",
    entityId: ticket._id,
    userId,
    description,
    oldData: ticketData(oldRecord),
    newData: ticketData(ticket),
  });
};

// =====================================================
// GENERIC CREATE / UPDATE ADAPTERS
// =====================================================

const auditEntityHandlers = {
  Source: {
    create: auditSourceCreated,
    update: auditSourceUpdated,
    property: "source",
  },
  Account: {
    create: auditAccountCreated,
    update: auditAccountUpdated,
    property: "account",
  },
  Customer: {
    create: auditCustomerCreated,
    update: auditCustomerUpdated,
    property: "customer",
  },
  Hotel: {
    create: auditHotelCreated,
    update: auditHotelUpdated,
    property: "hotel",
  },
  Room: {
    create: auditRoomCreated,
    update: auditRoomUpdated,
    property: "room",
  },
  Passport: {
    create: auditPassportCreated,
    update: auditPassportUpdated,
    property: "passport",
  },
  Visa: {
    create: auditVisaCreated,
    update: auditVisaUpdated,
    property: "visa",
  },
  Ticket: {
    create: auditTicketCreated,
    update: auditTicketUpdated,
    property: "ticket",
  },
  Payment: {
    create: auditPaymentCreated,
    update: auditPaymentUpdated,
    property: "payment",
  },
  Program: {
    create: auditProgramCreated,
    update: auditProgramUpdated,
    property: "program",
  },
  Receipt: {
    create: auditReceiptCreated,
    update: auditReceiptUpdated,
    property: "receipt",
  },
  Reservation: {
    create: auditReservationCreated,
    update: auditReservationUpdated,
    property: "reservation",
  },
  Trip: {
    create: auditTripCreated,
    update: auditTripUpdated,
    property: "trip",
  },
};

const auditCreate = async ({
  entity,
  record,
  userId,
  context = {},
} = {}) => {
  const handler = auditEntityHandlers[entity];

  if (!handler) {
    return null;
  }

  return handler.create({
    [handler.property]: record,
    userId,
    context,
  });
};

const auditUpdate = async ({
  entity,
  oldRecord,
  newRecord,
  userId,
  context = {},
} = {}) => {
  const handler = auditEntityHandlers[entity];

  if (!handler) {
    return null;
  }

  return handler.update({
    oldRecord,
    newRecord,
    userId,
    context,
  });
};

// =====================================================
// RESERVE SEATS AUDITS
// Two explicit audit entries.
// =====================================================

const auditReserveSeats = async ({
  customerId,
  accountId,
  userId,
  seatCount,
  tripName,
  sourceName,
  customerData: newCustomerData = null,
  accountData: newAccountData = null,
} = {}) => {
  if (!customerId || !seatCount || !tripName || !sourceName) {
    return {
      customerAudit: null,
      accountAudit: null,
    };
  }

  const reservationDescription =
    `تم حجز ${seatCount} مقاعد للعميل "${sourceName}" في رحلة "${tripName}".`;

  const customerAudit = await audit({
    action: "CREATE",
    entity: "Customer",
    entityId: customerId,
    userId,
    description: reservationDescription,
    oldData: null,
    newData: snapshotData(newCustomerData),
  });

  const accountDescription =
    `تم إنشاء حساب للمعتمرين المحجوزين للعميل "${sourceName}" في رحلة "${tripName}".`;

  const accountAudit = await audit({
    action: "CREATE",
    entity: "Account",
    entityId: accountId,
    userId,
    description: accountDescription,
    oldData: null,
    newData: snapshotData(newAccountData),
  });

  return {
    customerAudit,
    accountAudit,
  };
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  // General helpers
  audit,
  auditId,
  auditDate,
  snapshotData,
  getRecordName,

  // Data snapshots
  sourceData,
  accountData,
  customerData,
  hotelData,
  passportData,
  paymentData,
  programData,
  receiptData,
  reservationData,
  roomData,
  ticketData,
  tripData,
  visaData,

  // Account
  auditAccountCreated,
  auditAccountUpdated,
  auditAccountDeleted,

  // Customer
  auditCustomerCreated,
  auditCustomerUpdated,
  auditCustomerDeleted,
  auditCustomerMoved,

  // Hotel
  auditHotelCreated,
  auditHotelUpdated,
  auditHotelDeleted,

  // Passport
  auditPassportCreated,
  auditPassportUpdated,
  auditPassportDeleted,
  auditPassportUploaded,
  auditPassportCleared,

  // Payment
  auditPaymentCreated,
  auditPaymentUpdated,
  auditPaymentDeleted,

  // Program
  auditProgramCreated,
  auditProgramUpdated,
  auditProgramDeleted,

  // Receipt
  auditReceiptCreated,
  auditReceiptUpdated,
  auditReceiptDeleted,

  // Reservation
  auditReservationCreated,
  auditReservationUpdated,
  auditReservationDeleted,
  auditCustomerAssignedToReservation,
  auditCustomerRemovedFromReservation,

  // Room
  auditRoomCreated,
  auditRoomUpdated,
  auditRoomDeleted,

  // Source
  auditSourceCreated,
  auditSourceUpdated,
  auditSourceDeleted,

  // Ticket
  auditTicketCreated,
  auditTicketUpdated,
  auditTicketDeleted,
  auditTicketUploaded,
  auditTicketCleared,

  // Trip
  auditTripCreated,
  auditTripUpdated,
  auditTripDeleted,

  // Visa
  auditVisaCreated,
  auditVisaUpdated,
  auditVisaDeleted,
  auditVisaUploaded,
  auditVisaCleared,

  // Generic adapters
  auditCreate,
  auditUpdate,

  // Reserve seats
  auditReserveSeats,
};