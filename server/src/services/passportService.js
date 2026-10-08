const Passport = require("../models/Passport");
const Customer = require("../models/Customer");
const logAudit = require("../utils/auditLogger");

// =====================================================
// CUSTOMER NAME
// =====================================================

const getCustomerName = (customer) => {
  if (!customer) {
    return "غير محدد";
  }

  const frName = [customer.frFirstName, customer.frLastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (frName) {
    return frName;
  }

  const arName = [customer.arFirstName, customer.arLastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (arName) {
    return arName;
  }

  return "غير محدد";
};

// =====================================================
// NORMALIZE PASSPORT DATA
// =====================================================

const normalizePassportData = (data = {}) => {
  const number =
    typeof data.number === "string"
      ? data.number.trim()
      : data.number ?? "";

  const expiryDate =
    typeof data.expiryDate === "string"
      ? data.expiryDate.trim()
      : data.expiryDate ?? "";

  const image =
    typeof data.image === "string"
      ? data.image.trim()
      : data.image ?? "";

  const note = data.note ?? "";

  return {
    number,
    expiryDate,
    image,
    note,
  };
};

// =====================================================
// CHECK DUPLICATE PASSPORT NUMBER IN SAME TRIP
// =====================================================

const checkDuplicatePassportNumber = async ({
  number,
  tripId,
  excludePassportId = null,
}) => {
  // Empty passport numbers are allowed.
  if (!number) {
    return;
  }

  if (!tripId) {
    return;
  }

  // Find customers belonging to this trip.
  const customers = await Customer.find({
    tripId,
  })
    .select("_id")
    .lean();

  if (!customers.length) {
    return;
  }

  const customerIds = customers.map(
    (customer) => customer._id,
  );

  // Look for a passport with the same number
  // belonging to one of the customers in this trip.
  const query = {
    number,
    customerId: {
      $in: customerIds,
    },
  };

  // When updating an existing passport, don't compare
  // it against itself.
  if (excludePassportId) {
    query._id = {
      $ne: excludePassportId,
    };
  }

  const existingPassport =
    await Passport.findOne(query)
      .select("_id customerId number")
      .lean();

  if (existingPassport) {
    const error = new Error(
      "رقم جواز السفر موجود بالفعل في هذه الرحلة.",
    );

    error.statusCode = 409;

    throw error;
  }
};

// =====================================================
// CREATE PASSPORT
// =====================================================

const createPassport = async ({
  customerId,
  number = "",
  expiryDate = "",
  image = "",
  note = "",
  userId,
  auditDescription,
}) => {
  // ===================================================
  // AUTH
  // ===================================================

  if (!userId) {
    const error = new Error(
      "Authenticated user not found",
    );

    error.statusCode = 401;

    throw error;
  }

  // ===================================================
  // CUSTOMER
  // ===================================================

  if (!customerId) {
    throw new Error("Customer ID is required");
  }

  const customer =
    await Customer.findById(customerId);

  if (!customer) {
    const error = new Error(
      "Customer not found",
    );

    error.statusCode = 404;

    throw error;
  }

  // ===================================================
  // NORMALIZE
  // ===================================================

  const passportData =
    normalizePassportData({
      number,
      expiryDate,
      image,
      note,
    });

  // ===================================================
  // CHECK DUPLICATE
  // ===================================================

  await checkDuplicatePassportNumber({
    number: passportData.number,

    tripId: customer.tripId,
  });

  // ===================================================
  // STATUS
  // ===================================================

  const status = passportData.image
    ? "approved"
    : "pending";

  // ===================================================
  // CREATE PASSPORT
  // ===================================================

  const passport =
    await Passport.create({
      customerId: customer._id,

      number: passportData.number,

      expiryDate:
        passportData.expiryDate,

      image: passportData.image,

      note: passportData.note,

      status,
    });

  // ===================================================
  // LINK PASSPORT TO CUSTOMER
  // ===================================================

  customer.passportId =
    passport._id;

  await customer.save();

  // ===================================================
  // AUDIT
  // ===================================================

  await logAudit({
    action: "CREATE",

    entity: "Passport",

    entityId: passport._id,

    userId,

    description:
      auditDescription ||
      `تم إنشاء بيانات جواز سفر للعميل ${getCustomerName(
        customer,
      )
      }.`,

    oldData: null,

    newData:
      passport.toObject(),
  });

  // ===================================================
  // RETURN
  // ===================================================

  return passport;
};

// =====================================================
// CREATE EMPTY PASSPORT
// =====================================================

const createEmptyPassport = async ({
  customerId,
  userId,
  auditDescription,
}) => {
  return createPassport({
    customerId,

    number: "",

    expiryDate: "",

    image: "",

    note: "",

    userId,

    auditDescription:
      auditDescription ||
      "تم إنشاء جواز سفر فارغ.",
  });
};

// =====================================================
// CREATE MANY EMPTY PASSPORTS
// =====================================================

const createManyEmptyPassports = async ({
  customers,
  userId,
  auditDescription,
}) => {
  if (
    !Array.isArray(customers) ||
    customers.length === 0
  ) {
    return [];
  }

  const passports = [];

  for (const customer of customers) {
    const description =
      typeof auditDescription === "function"
        ? auditDescription(customer)
        : auditDescription;

    const passport =
      await createEmptyPassport({
        customerId:
          customer._id,

        userId,

        auditDescription:
          description ||
          `تم إنشاء جواز سفر فارغ للعميل المحجوز ${getCustomerName(
            customer,
          )
          }. حالة الجواز: قيد الانتظار.`,
      });

    passports.push(passport);
  }

  return passports;
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  getCustomerName,

  normalizePassportData,

  checkDuplicatePassportNumber,

  createPassport,

  createEmptyPassport,

  createManyEmptyPassports,
};