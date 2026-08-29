const Visa = require("../models/Visa");

// =====================================================
// AUDIT LOG
// =====================================================

const AuditLog = require("../models/AuditLog");

// GET ALL

exports.getVisas = async (req, res) => {
  try {
    const visas = await Visa.find()
      .populate("customerId")
      .populate("passportId")
      .populate("tripId")
      .sort({ createdAt: -1 });

    res.json(visas);
  } catch (error) {
    console.error("GET VISAS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// GET ONE

exports.getVisa = async (req, res) => {
  try {
    const visa = await Visa.findById(req.params.id)
      .populate("customerId")
      .populate("passportId")
      .populate("tripId");

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    res.json(visa);
  } catch (error) {
    console.error("GET VISA ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// CREATE

exports.createVisa = async (req, res) => {
  try {
    const { customerId } = req.body;

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const visa = await Visa.create({
      customerId: customer._id,
      passportId: customer.passportId || null,
      tripId: customer.tripId,

      number: req.body.number || "",
      expiryDate: req.body.expiryDate || "",
      image: req.body.image || "",
      status: req.body.status || "pending",
      note: req.body.note || "",
    });

    // Connect visa to customer
    customer.visaId = visa._id;
    await customer.save();

    // =================================================
    // AUDIT LOG
    // =================================================

    await AuditLog.create({
      userId: req.user?._id || null,
      action: "create",
      module: "Visas",
      targetId: visa._id,
      description: `Created visa ${visa._id}`,
    });

    res.status(201).json(visa);
  } catch (error) {
    console.error("CREATE VISA ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE

exports.updateVisa = async (req, res) => {
  try {
    const visa = await Visa.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    // =================================================
    // AUDIT LOG
    // =================================================

    await AuditLog.create({
      userId: req.user?._id || null,
      action: "update",
      module: "Visas",
      targetId: visa._id,
      description: `Updated visa ${visa._id}`,
    });

    res.json(visa);
  } catch (error) {
    console.error("UPDATE VISA ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE

exports.deleteVisa = async (req, res) => {
  try {
    const visa = await Visa.findByIdAndDelete(req.params.id);

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    // =================================================
    // AUDIT LOG
    // =================================================

    await AuditLog.create({
      userId: req.user?._id || null,
      action: "delete",
      module: "Visas",
      targetId: visa._id,
      description: `Deleted visa ${visa._id}`,
    });

    res.json({
      message: "Visa deleted",
    });
  } catch (error) {
    console.error("DELETE VISA ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
