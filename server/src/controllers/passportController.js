const Passport = require("../models/Passport");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL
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
// GET ONE
// =====================================================

exports.getPassport = async (req, res) => {
  try {
    const passport = await Passport.findById(req.params.id).populate(
      "customerId",
    );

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
// CREATE
// =====================================================

exports.createPassport = async (req, res) => {
  try {
    const passport = await Passport.create(req.body);

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "CREATE",

      entity: "Passport",

      entityId: passport._id,

      userId: req.user.id,

      description: "Created passport",

      oldData: null,

      newData: passport.toObject(),
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json(passport);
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

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE
// =====================================================

exports.updatePassport = async (req, res) => {
  try {
    // =================================================
    // GET PASSPORT
    // =================================================

    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    // =================================================
    // OLD DATA
    // =================================================

    const oldData = passport.toObject();

    // =================================================
    // UPDATE
    // =================================================

    Object.keys(req.body).forEach((field) => {
      passport[field] = req.body[field];
    });

    // =================================================
    // SAVE
    // =================================================

    await passport.save();

    // =================================================
    // NEW DATA
    // =================================================

    const newData = passport.toObject();

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPDATE",

      entity: "Passport",

      entityId: passport._id,

      userId: req.user.id,

      description: "Updated passport",

      oldData,

      newData,
    });

    // =================================================
    // RESPONSE
    // =================================================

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

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPLOAD PASSPORT IMAGE
// =====================================================

exports.uploadPassportImage = async (req, res) => {
  try {
    const { id } = req.params;

    // =================================================
    // GET PASSPORT
    // =================================================

    const passport = await Passport.findById(id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    // =================================================
    // FILE VALIDATION
    // =================================================

    if (!req.file) {
      return res.status(400).json({
        message: "Passport image is required",
      });
    }

    // =================================================
    // OLD IMAGE
    // =================================================

    const oldImage = passport.image || "";

    // =================================================
    // FILE URL
    // =================================================

    const imagePath = `/uploads/${req.file.path
      .split("uploads")
      .pop()
      .replace(/\\/g, "/")
      .replace(/^\/+/, "")}`;

    // =================================================
    // UPDATE IMAGE
    // =================================================

    passport.image = imagePath;

    await passport.save();

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPLOAD",

      entity: "Passport",

      entityId: passport._id,

      userId: req.user.id,

      description: "Uploaded passport image",

      oldData: {
        image: oldImage,
      },

      newData: {
        image: imagePath,
      },
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Passport image uploaded successfully",

      passport,

      image: imagePath,
    });
  } catch (error) {
    console.error("UPLOAD PASSPORT IMAGE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE
// =====================================================

exports.deletePassport = async (req, res) => {
  try {
    // =================================================
    // GET PASSPORT FIRST
    // =================================================

    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    // =================================================
    // OLD DATA
    // =================================================

    const oldData = passport.toObject();

    // =================================================
    // DELETE
    // =================================================

    await Passport.findByIdAndDelete(passport._id);

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "DELETE",

      entity: "Passport",

      entityId: passport._id,

      userId: req.user.id,

      description: "Deleted passport",

      oldData,

      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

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
