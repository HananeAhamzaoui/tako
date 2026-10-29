
const Passport = require("../models/Passport");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

const {
  createPassport,
  checkDuplicatePassportNumber,
  normalizePassportData,
} = require("../services/passportService");

const {
  auditPassportUpdated,
  auditPassportDeleted,
  auditPassportUploaded,
} = require("../audits");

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
    } = req.body;

    const passport = await createPassport({
      customerId,
      number,
      expiryDate,
      image,
      userId: req.user.id,
    });

    return res.status(201).json(passport);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ])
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

    const oldRecord = passport.toObject();

    const customer = await Customer.findById(
      passport.customerId
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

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

    const trip = customer.tripId
      ? await Trip.findById(customer.tripId)
      : null;

    // =====================================================
    // AUDIT UPDATE
    // =====================================================

    await auditPassportUpdated({
      oldRecord,
      newRecord: passport,
      userId: req.user?.id || req.user?._id || null,
      context: {
        customer,
        trip,
      },
    });

    res.json(passport);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ])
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

    const oldRecord = passport.toObject();

    const customer = await Customer.findById(
      passport.customerId
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const trip = customer.tripId
      ? await Trip.findById(customer.tripId)
      : null;

    const imagePath = req.file.path;

    passport.image = imagePath;
    passport.status = "approved";

    await passport.save();

    // =====================================================
    // AUDIT PASSPORT UPLOAD
    // =====================================================

    await auditPassportUploaded({
      passport,
      userId: req.user?.id || req.user?._id || null,
      oldRecord,
      context: {
        customer,
        customerName:
          [
            customer.arFirstName,
            customer.arLastName,
          ]
            .filter(Boolean)
            .join(" ")
            .trim() ||
          [
            customer.frFirstName,
            customer.frLastName,
          ]
            .filter(Boolean)
            .join(" ")
            .trim(),
        trip,
        tripName: trip?.name || trip?.title || "",
      },
    });

    res.json({
      message: "Passport image uploaded successfully",
      passport,
      image: imagePath,
    });
  } catch (error) {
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
      req.params.id
    );

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    const oldRecord = passport.toObject();

    const customer = await Customer.findById(
      passport.customerId
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const trip = customer.tripId
      ? await Trip.findById(customer.tripId)
      : null;

    await Passport.findByIdAndDelete(passport._id);

    // =====================================================
    // AUDIT DELETE
    // =====================================================

    await auditPassportDeleted({
      passport: oldRecord,
      userId: req.user?.id || req.user?._id || null,
      context: {
        customer,
        trip,
      },
    });

    res.json({
      message: "Passport deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
