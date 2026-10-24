const Passport = require("../models/Passport");
const Customer = require("../models/Customer");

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
  if (!number || !tripId) {
    return;
  }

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

  const query = {
    number,
    customerId: {
      $in: customerIds,
    },
  };

  if (excludePassportId) {
    query._id = {
      $ne: excludePassportId,
    };
  }

  const existingPassport = await Passport.findOne(query)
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
}) => {
  // ===================================================
  // CUSTOMER
  // ===================================================

  if (!customerId) {
    throw new Error("Customer ID is required");
  }

  const customer = await Customer.findById(customerId);

  if (!customer) {
    const error = new Error("Customer not found");

    error.statusCode = 404;

    throw error;
  }

  // ===================================================
  // NORMALIZE
  // ===================================================

  const passportData = normalizePassportData({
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

  const passport = await Passport.create({
    customerId: customer._id,
    number: passportData.number,
    expiryDate: passportData.expiryDate,
    image: passportData.image,
    note: passportData.note,
    status,
  });

  // ===================================================
  // LINK PASSPORT TO CUSTOMER
  // ===================================================

  customer.passportId = passport._id;

  await customer.save();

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
}) => {
  return createPassport({
    customerId,
    number: "",
    expiryDate: "",
    image: "",
    note: "",
  });
};

// =====================================================
// CREATE MANY EMPTY PASSPORTS
// =====================================================

const createManyEmptyPassports = async ({
  customers,
}) => {
  if (
    !Array.isArray(customers) ||
    customers.length === 0
  ) {
    return [];
  }

  const passports = [];

  for (const customer of customers) {
    const passport = await createEmptyPassport({
      customerId: customer._id,
    });

    passports.push(passport);
  }

  return passports;
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  normalizePassportData,
  checkDuplicatePassportNumber,
  createPassport,
  createEmptyPassport,
  createManyEmptyPassports,
};