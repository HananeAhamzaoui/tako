const Passport = require("../models/Passport");
const Customer = require("../models/Customer");
const logAudit = require("../utils/auditLogger");

const {
  getCustomerName,
  createPassport,
  checkDuplicatePassportNumber,
  normalizePassportData,
} = require("../services/passportService");

// =====================================================
// GET ALL PASSPORTS
// =====================================================

exports.getPassports = async (req, res) => {
  try {
    const passports = await Passport.find()
      .populate("customerId")
      .sort({ createdAt: -1 });

    res.json(passports);
  } catch (error) {
    console.error("GET PASSPORTS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE PASSPORT
// =====================================================

exports.getPassport = async (req, res) => {
  try {
    const passport = await Passport.findById(req.params.id)
      .populate("customerId");

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    res.json(passport);
  } catch (error) {
    console.error("GET PASSPORT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE PASSPORT
// =====================================================

exports.createPassport = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Authenticated user not found",
      });
    }

    const {
      customerId,
      number,
      expiryDate,
      image,
      note,
    } = req.body;

    const passport = await createPassport({
      customerId,
      number,
      expiryDate,
      image,
      note,
      userId: req.user.id,
    });

    return res.status(201).json(passport);
  } catch (error) {
    console.error("CREATE PASSPORT ERROR:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

    return res.status(error.statusCode || 500).json({
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// UPDATE PASSPORT
// =====================================================

exports.updatePassport = async (req, res) => {
  try {
    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    const customer = await Customer.findById(
      passport.customerId,
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const oldData = passport.toObject();

    // =====================================================
    // CHECK DUPLICATE PASSPORT NUMBER
    // =====================================================

    const passportData = normalizePassportData({
      number:
        req.body.number !== undefined
          ? req.body.number
          : passport.number,

      expiryDate:
        req.body.expiryDate !== undefined
          ? req.body.expiryDate
          : passport.expiryDate,

      image:
        req.body.image !== undefined
          ? req.body.image
          : passport.image,

      note:
        req.body.note !== undefined
          ? req.body.note
          : passport.note,
    });

    await checkDuplicatePassportNumber({
      number: passportData.number,
      tripId: customer.tripId,
      excludePassportId: passport._id,
    });

    // =====================================================
    // UPDATE PASSPORT
    // =====================================================

    Object.keys(req.body).forEach((field) => {
      passport[field] = req.body[field];
    });

    passport.status = passport.image
      ? "approved"
      : "pending";

    await passport.save();

    const newData = passport.toObject();

    const customerName = getCustomerName(customer);

    await logAudit({
      action: "UPDATE",

      entity: "Passport",

      entityId: passport._id,

      userId: req.user.id,

      description: `تم تحديث جواز سفر المعتمر ${customerName}.`,

      oldData,

      newData,
    });

    res.json(passport);
  } catch (error) {
    console.error("UPDATE PASSPORT ERROR:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

    return res.status(error.statusCode || 500).json({
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// UPLOAD PASSPORT IMAGE
// =====================================================

exports.uploadPassportImage = async (req, res) => {
  try {
    const { id } = req.params;

    const passport = await Passport.findById(id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Passport image is required",
      });
    }

    const customer = await Customer.findById(
      passport.customerId,
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const customerName = getCustomerName(customer);

    const oldImage = passport.image || "";

    const imagePath = `/uploads/${req.file.path
      .split("uploads")
      .pop()
      .replace(/\\/g, "/")
      .replace(/^\/+/, "")}`;

    passport.image = imagePath;

    passport.status = "approved";

    await passport.save();

    await logAudit({
      action: "UPLOAD",

      entity: "Passport",

      entityId: passport._id,

      userId: req.user.id,

      description: `تم إضافة صورة جواز سفر المعتمر ${customerName}.`,

      oldData: {
        image: oldImage,
      },

      newData: {
        image: imagePath,
      },
    });

    res.json({
      message: "Passport image uploaded successfully",

      passport,

      image: imagePath,
    });
  } catch (error) {
    console.error(
      "UPLOAD PASSPORT IMAGE ERROR:",
      error,
    );

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE PASSPORT
// =====================================================

exports.deletePassport = async (req, res) => {
  try {
    const passport = await Passport.findById(
      req.params.id,
    );

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    const customer = await Customer.findById(
      passport.customerId,
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const customerName = getCustomerName(customer);

    const oldData = passport.toObject();

    await Passport.findByIdAndDelete(passport._id);

    await logAudit({
      action: "DELETE",

      entity: "Passport",

      entityId: passport._id,

      userId: req.user.id,

      description: `تم حذف جواز سفر المعتمر ${customerName}.`,

      oldData,

      newData: null,
    });

    res.json({
      message: "Passport deleted",
    });
  } catch (error) {
    console.error("DELETE PASSPORT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};