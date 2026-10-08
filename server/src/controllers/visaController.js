const Visa = require("../models/Visa");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

// =====================================================
// GET ALL
// =====================================================

exports.getVisas = async (req, res) => {
  try {
    const visas = await Visa.find()
      .populate("customerId")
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

// =====================================================
// GET ONE
// =====================================================

exports.getVisa = async (req, res) => {
  try {
    const visa = await Visa.findById(req.params.id)
      .populate("customerId")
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

// =====================================================
// CREATE VISA
// =====================================================

exports.createVisa = async (req, res) => {
  try {
    const { customerId } = req.body;

    if (!customerId) {
      return res.status(400).json({
        message: "Customer ID is required",
      });
    }

    // ===================================================
    // FIND CUSTOMER
    // ===================================================

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    // ===================================================
    // CHECK TRIP
    // ===================================================

    if (!customer.tripId) {
      return res.status(400).json({
        message: "Customer has no trip",
      });
    }

    // ===================================================
    // FIND TRIP
    // ===================================================

    const trip = await Trip.findById(customer.tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // ===================================================
    // IMAGE / FILE
    // ===================================================

    let image = "";

    if (req.file) {
      image = `/uploads/visas/${req.file.filename}`;
    }

    if (!image && req.body.image) {
      image = req.body.image;
    }

    // ===================================================
    // STATUS
    // ===================================================

    const status = image ? "approved" : "pending";

    // ===================================================
    // CREATE VISA
    // ===================================================

    const visa = await Visa.create({
      customerId: customer._id,
      tripId: customer.tripId,
      image,
      status,
    });

    // ===================================================
    // UPDATE CUSTOMER
    // ===================================================

    customer.visaId = visa._id;

    await customer.save();

    // ===================================================
    // NO AUDIT HERE
    //
    // Document audits are handled exclusively by
    // documentController.
    // ===================================================

    res.status(201).json(visa);
  } catch (error) {
    console.error("CREATE VISA ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE VISA
// =====================================================

exports.updateVisa = async (req, res) => {
  try {
    const oldVisa = await Visa.findById(req.params.id);

    if (!oldVisa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    const updateData = {};

    // ===================================================
    // FILE UPLOAD
    // ===================================================

    if (req.file) {
      updateData.image = `/uploads/visas/${req.file.filename}`;
      updateData.status = "approved";
    }

    // ===================================================
    // IMAGE SENT WITHOUT FILE
    // ===================================================

    else if (req.body.image !== undefined) {
      updateData.image = req.body.image || "";
      updateData.status = req.body.image
        ? "approved"
        : "pending";
    }

    // ===================================================
    // UPDATE DATABASE
    // ===================================================

    const visa = await Visa.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    // ===================================================
    // NO AUDIT HERE
    //
    // Document audits are handled exclusively by
    // documentController.
    // ===================================================

    res.json(visa);
  } catch (error) {
    console.error("UPDATE VISA ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE VISA DOCUMENT
// =====================================================

exports.deleteVisa = async (req, res) => {
  try {
    const visa = await Visa.findById(req.params.id);

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    await Visa.findByIdAndDelete(req.params.id);

    await Customer.findByIdAndUpdate(visa.customerId, {
      visaId: null,
    });

    // ===================================================
    // NO AUDIT
    //
    // Actual DB document deletion is not audited.
    // ===================================================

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