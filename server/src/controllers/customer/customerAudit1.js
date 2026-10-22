// const logAudit = require("../../utils/auditLogger");
// const { getCustomerName } = require("./customerHelpers");

// // =====================================================
// // BASIC HELPERS
// // =====================================================

// const auditId = (value) => {
//     if (value === null || value === undefined || value === "") {
//         return null;
//     }

//     if (typeof value === "object" && value._id) {
//         return String(value._id);
//     }

//     return String(value);
// };

// const auditDate = (value) => {
//     if (!value) {
//         return null;
//     }

//     const date = new Date(value);

//     return Number.isNaN(date.getTime())
//         ? String(value)
//         : date.toISOString();
// };

// const auditArray = (value) => {
//     if (!Array.isArray(value)) {
//         return [];
//     }

//     return [...value];
// };

// // =====================================================
// // SOURCE
// // =====================================================

// const sourceData = (source) => {
//     if (!source) {
//         return null;
//     }

//     return {
//         _id: auditId(source._id),
//         type: source.type || null,
//         name: source.name || null,
//         phone: source.phone || null,
//     };
// };

// // =====================================================
// // ACCOUNT
// // =====================================================

// const accountData = (account) => {
//     if (!account) {
//         return null;
//     }

//     const responsible = account.responsibleCustomerId;

//     return {
//         _id: auditId(account._id),
//         type: account.type || null,
//         tripId: auditId(account.tripId),
//         responsibleCustomerId: auditId(responsible),
//         responsibleCustomerName:
//             responsible && typeof responsible === "object"
//                 ? getCustomerName(responsible) || null
//                 : null,
//         phone: account.phone || "",
//         programPrice: account.programPrice ?? null,
//         agreedPrice: account.agreedPrice ?? null,
//         note: auditArray(account.note),
//     };
// };

// // =====================================================
// // CUSTOMER
// // =====================================================

// const customerData = (customer) => {
//     if (!customer) {
//         return null;
//     }

//     return {
//         _id: auditId(customer._id),
//         accountId: auditId(customer.accountId),
//         sourceId: auditId(customer.sourceId),
//         programId: auditId(customer.programId),
//         arFirstName: customer.arFirstName || "",
//         arLastName: customer.arLastName || "",
//         frFirstName: customer.frFirstName || "",
//         frLastName: customer.frLastName || "",
//         note: auditArray(customer.note),
//         confirmed: Boolean(customer.confirmed),
//         tripId: auditId(customer.tripId),
//         roomId: auditId(customer.roomId),
//         needsHousing: Boolean(customer.needsHousing),
//         reservationId: auditId(customer.reservationId),
//         visaRequired: Boolean(customer.visaRequired),
//         ticketRequired: Boolean(customer.ticketRequired),
//         passportId: auditId(customer.passportId),
//         visaId: auditId(customer.visaId),
//         ticketId: auditId(customer.ticketId),
//         programPrice: customer.programPrice ?? null,
//         agreedPrice: customer.agreedPrice ?? null,
//         createdBy: auditId(customer.createdBy),
//     };
// };

// // =====================================================
// // PASSPORT
// // =====================================================

// const passportData = (passport) => {
//     if (!passport) {
//         return null;
//     }

//     return {
//         _id: auditId(passport._id),
//         customerId: auditId(passport.customerId),
//         number: passport.number || "",
//         expiryDate: auditDate(passport.expiryDate),
//         image: passport.image || "",
//         note: Array.isArray(passport.note)
//             ? [...passport.note]
//             : passport.note || "",
//     };
// };

// // =====================================================
// // VISA
// // =====================================================

// const visaData = (visa) => {
//     if (!visa) {
//         return null;
//     }

//     return {
//         _id: auditId(visa._id),
//         customerId: auditId(visa.customerId),
//         passportId: auditId(visa.passportId),
//         tripId: auditId(visa.tripId),
//         image: visa.image || "",
//         status: visa.status || null,
//         note: auditArray(visa.note),
//     };
// };

// // =====================================================
// // TICKET
// // =====================================================

// const ticketData = (ticket) => {
//     if (!ticket) {
//         return null;
//     }

//     return {
//         _id: auditId(ticket._id),
//         customerId: auditId(ticket.customerId),
//         tripId: auditId(ticket.tripId),
//         image: ticket.image || "",
//         status: ticket.status || null,
//     };
// };

// // =====================================================
// // HOTEL
// // =====================================================

// const hotelData = (hotel) => {
//     if (!hotel) {
//         return null;
//     }

//     return {
//         _id: auditId(hotel._id),
//         name: hotel.name || "",
//         city: hotel.city || "",
//         type: hotel.type || "",
//         note: hotel.note || "",
//     };
// };

// // =====================================================
// // TRIP HOTEL
// // =====================================================

// const tripHotelData = (tripHotel) => {
//     if (!tripHotel) {
//         return null;
//     }

//     return {
//         _id: auditId(tripHotel._id),
//         tripId: auditId(tripHotel.tripId),
//         hotelId: auditId(tripHotel.hotelId),
//     };
// };

// // =====================================================
// // ROOM
// // =====================================================

// const roomData = (room) => {
//     if (!room) {
//         return null;
//     }

//     return {
//         _id: auditId(room._id),
//         tripId: auditId(room.tripId),
//         hotelId: auditId(room.hotelId),
//         number: room.number ?? null,
//         type: room.type || null,
//         capacity: room.capacity ?? null,
//         note: auditArray(room.note),
//     };
// };

// // =====================================================
// // PROGRAM
// // =====================================================

// const programData = (program) => {
//     if (!program) {
//         return null;
//     }

//     return {
//         _id: auditId(program._id),
//         name: program.name || "",
//         price: program.price ?? null,
//     };
// };

// // =====================================================
// // TRIP
// // =====================================================

// const tripData = (trip) => {
//     if (!trip) {
//         return null;
//     }

//     return {
//         _id: auditId(trip._id),
//         name: trip.name || "",
//     };
// };

// // =====================================================
// // BUILD CUSTOMER UPDATE CHANGES
// // =====================================================

// const buildCustomerChanges = (oldCustomer, newCustomer) => {
//     const oldData = customerData(oldCustomer);
//     const newData = customerData(newCustomer);

//     const fields = [
//         "accountId",
//         "sourceId",
//         "programId",
//         "tripId",
//         "roomId",
//         "reservationId",
//         "passportId",
//         "visaId",
//         "ticketId",

//         "arFirstName",
//         "arLastName",
//         "frFirstName",
//         "frLastName",

//         "note",
//         "confirmed",
//         "needsHousing",
//         "visaRequired",
//         "ticketRequired",

//         "programPrice",
//         "agreedPrice",
//     ];

//     const changes = [];

//     for (const field of fields) {
//         const oldValue = oldData?.[field] ?? null;
//         const newValue = newData?.[field] ?? null;

//         if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
//             changes.push({
//                 field,
//                 oldValue,
//                 newValue,
//             });
//         }
//     }

//     return changes;
// };

// // =====================================================
// // CUSTOMER DESCRIPTION
// // =====================================================

// const customerName = (customer) => {
//     return getCustomerName(customer) || "غير محدد";
// };

// // =====================================================
// // GENERIC AUDIT
// // =====================================================

// const audit = async ({
//     action,
//     entity,
//     entityId,
//     userId,
//     description,
//     oldData = null,
//     newData = null,
//     metadata = undefined,
// }) => {
//     await logAudit({
//         action,
//         entity,
//         entityId: auditId(entityId),
//         userId,
//         description,
//         oldData,
//         newData,
//         ...(metadata !== undefined ? { metadata } : {}),
//     });
// };

// // =====================================================
// // SOURCE CREATED
// // =====================================================

// const auditSourceCreated = async ({
//     source,
//     userId,
//     description,
// }) => {
//     if (!source) {
//         return;
//     }

//     await audit({
//         action: "CREATE",
//         entity: "Source",
//         entityId: source._id,
//         userId,
//         description,
//         oldData: null,
//         newData: sourceData(source),
//     });
// };

// // =====================================================
// // CUSTOMER CREATED
// // =====================================================

// const auditCustomerCreated = async ({
//     customer,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "CREATE",
//         entity: "Customer",
//         entityId: customer._id,
//         userId,
//         description,
//         oldData: null,
//         newData: customerData(customer),
//     });
// };

// // =====================================================
// // CUSTOMER UPDATED
// // =====================================================

// const auditCustomerUpdated = async ({
//     oldCustomer,
//     newCustomer,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "UPDATE",
//         entity: "Customer",
//         entityId: newCustomer._id,
//         userId,
//         description,
//         oldData: customerData(oldCustomer),
//         newData: customerData(newCustomer),
//         metadata: {
//             changes: buildCustomerChanges(
//                 oldCustomer,
//                 newCustomer,
//             ),
//         },
//     });
// };

// // =====================================================
// // CUSTOMER DELETED
// // =====================================================

// const auditCustomerDeleted = async ({
//     customer,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "DELETE",
//         entity: "Customer",
//         entityId: customer._id,
//         userId,
//         description,
//         oldData: customerData(customer),
//         newData: null,
//     });
// };

// // =====================================================
// // ACCOUNT CREATED
// // =====================================================

// const auditAccountCreated = async ({
//     account,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "CREATE",
//         entity: "Account",
//         entityId: account._id,
//         userId,
//         description,
//         oldData: null,
//         newData: accountData(account),
//     });
// };

// // =====================================================
// // ACCOUNT UPDATED
// // =====================================================

// const auditAccountUpdated = async ({
//     oldAccount,
//     newAccount,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "UPDATE",
//         entity: "Account",
//         entityId: newAccount._id,
//         userId,
//         description,
//         oldData: accountData(oldAccount),
//         newData: accountData(newAccount),
//     });
// };

// // =====================================================
// // ACCOUNT DELETED
// // =====================================================

// const auditAccountDeleted = async ({
//     account,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "DELETE",
//         entity: "Account",
//         entityId: account._id,
//         userId,
//         description,
//         oldData: accountData(account),
//         newData: null,
//     });
// };

// // =====================================================
// // PASSPORT CREATED
// // =====================================================

// const auditPassportCreated = async ({
//     passport,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "CREATE",
//         entity: "Passport",
//         entityId: passport._id,
//         userId,
//         description,
//         oldData: null,
//         newData: passportData(passport),
//     });
// };

// // =====================================================
// // PASSPORT DELETED
// // =====================================================

// const auditPassportDeleted = async ({
//     passport,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "DELETE",
//         entity: "Passport",
//         entityId: passport._id,
//         userId,
//         description,
//         oldData: passportData(passport),
//         newData: null,
//     });
// };

// // =====================================================
// // VISA CREATED
// // =====================================================

// const auditVisaCreated = async ({
//     visa,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "CREATE",
//         entity: "Visa",
//         entityId: visa._id,
//         userId,
//         description,
//         oldData: null,
//         newData: visaData(visa),
//     });
// };

// // =====================================================
// // VISA UPDATED
// // =====================================================

// const auditVisaUpdated = async ({
//     oldVisa,
//     newVisa,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "UPDATE",
//         entity: "Visa",
//         entityId: newVisa._id,
//         userId,
//         description,
//         oldData: visaData(oldVisa),
//         newData: visaData(newVisa),
//     });
// };

// // =====================================================
// // VISA DELETED
// // =====================================================

// const auditVisaDeleted = async ({
//     visa,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "DELETE",
//         entity: "Visa",
//         entityId: visa._id,
//         userId,
//         description,
//         oldData: visaData(visa),
//         newData: null,
//     });
// };

// // =====================================================
// // TICKET CREATED
// // =====================================================

// const auditTicketCreated = async ({
//     ticket,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "CREATE",
//         entity: "Ticket",
//         entityId: ticket._id,
//         userId,
//         description,
//         oldData: null,
//         newData: ticketData(ticket),
//     });
// };

// // =====================================================
// // TICKET UPDATED
// // =====================================================

// const auditTicketUpdated = async ({
//     oldTicket,
//     newTicket,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "UPDATE",
//         entity: "Ticket",
//         entityId: newTicket._id,
//         userId,
//         description,
//         oldData: ticketData(oldTicket),
//         newData: ticketData(newTicket),
//     });
// };

// // =====================================================
// // TICKET DELETED
// // =====================================================

// const auditTicketDeleted = async ({
//     ticket,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "DELETE",
//         entity: "Ticket",
//         entityId: ticket._id,
//         userId,
//         description,
//         oldData: ticketData(ticket),
//         newData: null,
//     });
// };

// // =====================================================
// // HOTEL CREATED
// // =====================================================

// const auditHotelCreated = async ({
//     hotel,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "CREATE",
//         entity: "Hotel",
//         entityId: hotel._id,
//         userId,
//         description,
//         oldData: null,
//         newData: hotelData(hotel),
//     });
// };

// // =====================================================
// // TRIP HOTEL CREATED
// // =====================================================

// const auditTripHotelCreated = async ({
//     tripHotel,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "CREATE",
//         entity: "TripHotel",
//         entityId: tripHotel._id,
//         userId,
//         description,
//         oldData: null,
//         newData: tripHotelData(tripHotel),
//     });
// };

// // =====================================================
// // ROOM CREATED
// // =====================================================

// const auditRoomCreated = async ({
//     room,
//     userId,
//     description,
// }) => {
//     await audit({
//         action: "CREATE",
//         entity: "Room",
//         entityId: room._id,
//         userId,
//         description,
//         oldData: null,
//         newData: roomData(room),
//     });
// };

// // =====================================================
// // CUSTOMER MOVED
// // =====================================================

// const auditCustomerMoved = async ({
//     oldCustomer,
//     newCustomer,
//     userId,
//     description,
// }) => {
//     await auditCustomerUpdated({
//         oldCustomer,
//         newCustomer,
//         userId,
//         description,
//     });
// };

// // =====================================================
// // ACCOUNT RESPONSIBLE CUSTOMER CHANGED
// // =====================================================

// const auditAccountResponsibleChanged = async ({
//     oldAccount,
//     newAccount,
//     userId,
//     description,
// }) => {
//     await auditAccountUpdated({
//         oldAccount,
//         newAccount,
//         userId,
//         description,
//     });
// };

// // =====================================================
// // EXPORTS
// // =====================================================

// module.exports = {
//     auditId,

//     sourceData,
//     accountData,
//     customerData,
//     passportData,
//     visaData,
//     ticketData,
//     hotelData,
//     tripHotelData,
//     roomData,
//     programData,
//     tripData,

//     buildCustomerChanges,

//     auditSourceCreated,

//     auditCustomerCreated,
//     auditCustomerUpdated,
//     auditCustomerDeleted,

//     auditAccountCreated,
//     auditAccountUpdated,
//     auditAccountDeleted,

//     auditPassportCreated,
//     auditPassportDeleted,

//     auditVisaCreated,
//     auditVisaUpdated,
//     auditVisaDeleted,

//     auditTicketCreated,
//     auditTicketUpdated,
//     auditTicketDeleted,

//     auditHotelCreated,
//     auditTripHotelCreated,
//     auditRoomCreated,

//     auditCustomerMoved,
//     auditAccountResponsibleChanged,
// };