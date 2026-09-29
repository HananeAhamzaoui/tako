const mongoose = require("mongoose");

const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Payment = require("../../models/Payment");
const Visa = require("../../models/Visa");
const Ticket = require("../../models/Ticket");

// =====================================================
// HELPERS
// =====================================================

const isValidObjectId = (id) => {
  return id && mongoose.Types.ObjectId.isValid(id);
};

const normalizePrice = (value) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const price = Number(value);

  if (!Number.isFinite(price) || price < 0) {
    return null;
  }

  return price;
};

const cleanString = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
};

const cleanNotes = (value) => {
  if (Array.isArray(value)) {
    return value
      .filter((note) => typeof note === "string")
      .map((note) => note.trim())
      .filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }

  return [];
};

// =====================================================
// GET CUSTOMER NAME
// =====================================================

const getCustomerName = (customer) => {
  const name = [
    cleanString(customer?.frFirstName),
    cleanString(customer?.frLastName),
  ]
    .filter(Boolean)
    .join(" ");

  if (name) {
    return name;
  }

  return [cleanString(customer?.arFirstName), cleanString(customer?.arLastName)]
    .filter(Boolean)
    .join(" ");
};

// =====================================================
// BUILD CUSTOMER UPDATE AUDIT
// =====================================================

const buildCustomerUpdateAudit = (oldData, newData) => {
  const changes = [];

  const fieldsToCheck = [
    "tripId",
    "accountId",
    "roomId",
    "reservationId",
    "programId",
    "passportId",
    "visaId",
    "ticketId",

    "arFirstName",
    "arLastName",
    "frFirstName",
    "frLastName",

    "phone",
    "email",
    "gender",
    "birthDate",
    "nationality",

    "programPrice",
    "agreedPrice",
  ];

  for (const field of fieldsToCheck) {
    const oldValue = oldData?.[field];

    const newValue = newData?.[field];

    const oldString =
      oldValue === null || oldValue === undefined ? "" : String(oldValue);

    const newString =
      newValue === null || newValue === undefined ? "" : String(newValue);

    if (oldString !== newString) {
      changes.push({
        field,
        oldValue,
        newValue,
      });
    }
  }

  if (changes.length === 0) {
    return "تم تحديث بيانات العميل.";
  }

  const descriptions = changes.map(({ field, oldValue, newValue }) => {
    return `${field}: ${oldValue ?? "فارغ"} → ${newValue ?? "فارغ"}`;
  });

  return `تم تحديث بيانات العميل. التغييرات: ${descriptions.join("، ")}`;
};

// =====================================================
// RECALCULATE ACCOUNT PRICES
// =====================================================

const recalculateAccountPrices = async (accountId, session = null) => {
  if (!accountId || !isValidObjectId(accountId)) {
    return {
      programPrice: 0,
      agreedPrice: 0,
    };
  }

  const query = Customer.find({
    accountId,
  }).select("programPrice agreedPrice");

  if (session) {
    query.session(session);
  }

  const customers = await query;

  const programPrice = customers.reduce((total, customer) => {
    return total + Number(customer.programPrice || 0);
  }, 0);

  const agreedPrice = customers.reduce((total, customer) => {
    return total + Number(customer.agreedPrice || 0);
  }, 0);

  const updateQuery = Account.findByIdAndUpdate(
    accountId,
    {
      programPrice,
      agreedPrice,
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (session) {
    updateQuery.session(session);
  }

  await updateQuery;

  return {
    programPrice,
    agreedPrice,
  };
};

// =====================================================
// ACCOUNT POPULATE
// =====================================================

const accountPopulate = {
  path: "accountId",

  select: "_id type responsibleCustomerId phone programPrice agreedPrice note",

  populate: [
    {
      path: "responsibleCustomerId",

      select: "_id arFirstName arLastName frFirstName frLastName",
    },
  ],
};

// =====================================================
// CREATED BY POPULATE
// =====================================================

const createdByPopulate = {
  path: "createdBy",

  select: "_id username",
};

// =====================================================
// FULL CUSTOMER POPULATE
// =====================================================

const customerPopulate = [
  accountPopulate,

  // ===================================================
  // SOURCE BELONGS TO CUSTOMER
  // ===================================================

  {
    path: "sourceId",
  },

  {
    path: "programId",
  },

  {
    path: "tripId",
  },

  {
    path: "roomId",

    populate: {
      path: "hotelId",
    },
  },

  {
    path: "reservationId",

    select: "_id tripId hotelId number type capacity note",

    populate: {
      path: "hotelId",

      select: "_id name city type note",
    },
  },

  {
    path: "passportId",
  },

  {
    path: "visaId",
  },

  {
    path: "ticketId",
  },

  createdByPopulate,
];

// =====================================================
// TRIP CUSTOMER POPULATE
// =====================================================

const tripCustomerPopulate = [
  {
    path: "accountId",

    select:
      "_id type responsibleCustomerId phone programPrice agreedPrice note",

    populate: [
      {
        path: "responsibleCustomerId",

        select: "_id arFirstName arLastName frFirstName frLastName",
      },
    ],
  },

  // ===================================================
  // SOURCE BELONGS TO CUSTOMER
  // ===================================================

  {
    path: "sourceId",
  },

  {
    path: "programId",
  },

  {
    path: "passportId",
  },

  {
    path: "visaId",
  },

  {
    path: "ticketId",
  },

  {
    path: "reservationId",

    select: "_id tripId hotelId number type capacity note",

    populate: {
      path: "hotelId",

      select: "_id name city type note",
    },
  },

  createdByPopulate,
];

// =====================================================
// GET TRIP CUSTOMERS
// =====================================================
// No .sort()
// MongoDB returns its natural/default query order.

const getTripCustomers = async (tripId, session = null) => {
  const query = Customer.find({
    tripId,
  }).populate(tripCustomerPopulate);

  if (session) {
    query.session(session);
  }

  return query.lean();
};

// =====================================================
// POPULATE ONE CUSTOMER
// =====================================================

const populateCustomer = async (customerId, session = null) => {
  const query = Customer.findById(customerId).populate(customerPopulate);

  if (session) {
    query.session(session);
  }

  return query;
};

// =====================================================
// UPDATE CUSTOMER DOCUMENTS TRIP
// =====================================================

const updateCustomerDocumentsTrip = async (
  customer,
  newTripId,
  session = null,
) => {
  if (customer.visaId) {
    const query = Visa.findByIdAndUpdate(
      customer.visaId,
      {
        tripId: newTripId,
      },
      {
        runValidators: false,
      },
    );

    if (session) {
      query.session(session);
    }

    await query;
  }

  if (customer.ticketId) {
    const query = Ticket.findByIdAndUpdate(
      customer.ticketId,
      {
        tripId: newTripId,
      },
      {
        runValidators: false,
      },
    );

    if (session) {
      query.session(session);
    }

    await query;
  }
};

// =====================================================
// MOVE CUSTOMER TO TRIP
// =====================================================

const moveCustomerToTrip = async (customer, newTripId, session = null) => {
  customer.tripId = newTripId;

  customer.roomId = null;
  customer.reservationId = null;

  await updateCustomerDocumentsTrip(customer, newTripId, session);

  await customer.save(
    session
      ? {
          session,
        }
      : undefined,
  );

  return customer;
};

// =====================================================
// MOVE ENTIRE ACCOUNT
// =====================================================

const moveEntireAccountToTrip = async (account, newTripId, session = null) => {
  const oldTripId = account.tripId;

  const customersQuery = Customer.find({
    accountId: account._id,
  });

  if (session) {
    customersQuery.session(session);
  }

  const customers = await customersQuery;

  account.tripId = newTripId;

  await account.save(
    session
      ? {
          session,
        }
      : undefined,
  );

  for (const customer of customers) {
    await moveCustomerToTrip(customer, newTripId, session);
  }

  await recalculateAccountPrices(account._id, session);

  return {
    oldTripId,
    newTripId,
    customerCount: customers.length,
    customers,
  };
};

// =====================================================
// CLEAN OLD ACCOUNT
// =====================================================

const cleanupOldAccount = async (oldAccountId, session = null) => {
  if (!oldAccountId) {
    return;
  }

  // No .sort()
  // Use MongoDB's normal/default order.

  const customersQuery = Customer.find({
    accountId: oldAccountId,
  });

  if (session) {
    customersQuery.session(session);
  }

  const remainingCustomers = await customersQuery;

  // ===================================================
  // NO CUSTOMERS LEFT
  // ===================================================

  if (remainingCustomers.length === 0) {
    const paymentsQuery = Payment.find({
      accountId: oldAccountId,
    });

    if (session) {
      paymentsQuery.session(session);
    }

    const payments = await paymentsQuery;

    if (payments.length === 0) {
      const deleteQuery = Account.findByIdAndDelete(oldAccountId);

      if (session) {
        deleteQuery.session(session);
      }

      await deleteQuery;

      return;
    }
  }

  // ===================================================
  // GET ACCOUNT
  // ===================================================

  const accountQuery = Account.findById(oldAccountId);

  if (session) {
    accountQuery.session(session);
  }

  const account = await accountQuery;

  if (!account) {
    return;
  }

  // ===================================================
  // FIX RESPONSIBLE CUSTOMER
  // ===================================================

  const responsibleStillExists =
    account.responsibleCustomerId &&
    remainingCustomers.some(
      (customer) =>
        String(customer._id) === String(account.responsibleCustomerId),
    );

  if (remainingCustomers.length > 0 && !responsibleStillExists) {
    account.responsibleCustomerId = remainingCustomers[0]._id;

    await account.save(
      session
        ? {
            session,
          }
        : undefined,
    );
  }

  // ===================================================
  // RECALCULATE ACCOUNT PRICES
  // ===================================================

  await recalculateAccountPrices(oldAccountId, session);
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  isValidObjectId,

  normalizePrice,

  cleanString,

  cleanNotes,

  getCustomerName,

  buildCustomerUpdateAudit,

  recalculateAccountPrices,

  accountPopulate,

  createdByPopulate,

  customerPopulate,

  tripCustomerPopulate,

  getTripCustomers,

  populateCustomer,

  updateCustomerDocumentsTrip,

  moveCustomerToTrip,

  moveEntireAccountToTrip,

  cleanupOldAccount,
};
