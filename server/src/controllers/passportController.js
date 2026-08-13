const Passport = require("../models/Passport");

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

    res.status(201).json(passport);
  } catch (error) {
    console.error("CREATE PASSPORT ERROR:", error);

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
    const passport = await Passport.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    res.json(passport);
  } catch (error) {
    console.error("UPDATE PASSPORT ERROR:", error);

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
    const passport = await Passport.findByIdAndDelete(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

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
