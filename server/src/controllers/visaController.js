const Visa = require("../models/Visa");
const Customer = require("../models/Customer");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL
// =====================================================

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

// =====================================================
// GET ONE
// =====================================================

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

// =====================================================
// CREATE VISA
// =====================================================

exports.createVisa = async (req, res) => {
  try {
    console.log("========================================");
    console.log("CREATE VISA");
    console.log("REQ.FILE:", req.file);
    console.log("REQ.BODY:", req.body);
    console.log("========================================");

    // ===================================================
    // CUSTOMER ID
    // ===================================================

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
    // IMAGE / FILE
    // ===================================================

    let image = "";

    /*
      If multer received a file:
        req.file exists
        -> save the file path
        -> status approved
    */

    if (req.file) {
      image = `/uploads/visas/${req.file.filename}`;
    }

    /*
      If there is no req.file but frontend sent
      an image value directly, use it.
    */

    if (!image && req.body.image) {
      image = req.body.image;
    }

    // ===================================================
    // STATUS
    // ===================================================

    /*
      IMPORTANT:

      File/image exists
        -> approved

      No file/image
        -> pending

      We do NOT trust status coming from frontend.
    */

    const status = image ? "approved" : "pending";

    // ===================================================
    // NOTE
    // ===================================================

    let note = req.body.note || [];

    if (!Array.isArray(note)) {
      note = [note];
    }

    // ===================================================
    // CREATE VISA
    // ===================================================

    const visa = await Visa.create({
      customerId: customer._id,

      passportId: customer.passportId || null,

      tripId: customer.tripId,

      image,

      status,

      note,
    });

    // ===================================================
    // UPDATE CUSTOMER
    // =====================================================

    customer.visaId = visa._id;

    await customer.save();

    // ===================================================
    // CUSTOMER NAME
    // ===================================================

    const customerName =
      `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim() ||
      `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim();

    // ===================================================
    // AUDIT
    // =====================================================

    // CREATE
    await logAudit({
      action: "CREATE",

      entity: "Visa",

      entityId: visa._id,

      userId: req.user.id,

      description: customerName
        ? `تم إنشاء تأشيرة المعتمر ${customerName}.`
        : "تم إنشاء تأشيرة المعتمر.",

      oldData: null,

      newData: visa.toObject(),
    });

    // ===================================================
    // RESPONSE
    // =====================================================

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
    // ===================================================
    // FIND EXISTING VISA
    // ===================================================

    const oldVisa = await Visa.findById(req.params.id);

    if (!oldVisa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    const oldData = oldVisa.toObject();

    // ===================================================
    // PREPARE UPDATE
    // ===================================================

    const updateData = {};

    // ===================================================
    // FILE UPLOAD
    // ===================================================

    if (req.file) {
      /*
        New file uploaded
        -> replace old image
        -> automatically approved
      */

      updateData.image = `/uploads/visas/${req.file.filename}`;

      updateData.status = "approved";
    }

    // ===================================================
    // IMAGE SENT WITHOUT FILE
    // ===================================================
    else if (req.body.image !== undefined) {
      updateData.image = req.body.image;

      /*
        Explicitly clearing image
        -> pending
      */

      if (!req.body.image) {
        updateData.status = "pending";
      } else {
        /*
        Image exists
        -> approved
      */
        updateData.status = "approved";
      }
    }

    // ===================================================
    // NOTE
    // ===================================================

    if (req.body.note !== undefined) {
      let note = req.body.note;

      if (!Array.isArray(note)) {
        note = [note];
      }

      updateData.note = note;
    }

    // ===================================================
    // UPDATE DATABASE
    // ===================================================

    const visa = await Visa.findByIdAndUpdate(req.params.id, updateData, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    // ===================================================
    // CUSTOMER
    // ===================================================

    const customer = await Customer.findById(visa.customerId);

    // ===================================================
    // CUSTOMER NAME
    // ===================================================

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim() ||
        `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim()
      : "";

    // ===================================================
    // AUDIT
    // =====================================================

    // UPDATE
    await logAudit({
      action: "UPDATE",

      entity: "Visa",

      entityId: visa._id,

      userId: req.user.id,

      description: customerName
        ? `تم تحديث تأشيرة المعتمر ${customerName}.`
        : "تم تحديث تأشيرة المعتمر.",

      oldData,

      newData: visa.toObject(),
    });

    // ===================================================
    // RESPONSE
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
// DELETE VISA
// =====================================================

exports.deleteVisa = async (req, res) => {
  try {
    // ===================================================
    // FIND VISA
    // ===================================================

    const visa = await Visa.findById(req.params.id);

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    const oldData = visa.toObject();

    // ===================================================
    // CUSTOMER
    // ===================================================

    const customer = await Customer.findById(visa.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim() ||
        `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim()
      : "";

    // ===================================================
    // DELETE VISA
    // ===================================================

    await Visa.findByIdAndDelete(req.params.id);

    // ===================================================
    // REMOVE VISA FROM CUSTOMER
    // ===================================================

    await Customer.findByIdAndUpdate(visa.customerId, {
      visaId: null,
    });

    // ===================================================
    // AUDIT
    // ===================================================

    // DELETE
    await logAudit({
      action: "DELETE",

      entity: "Visa",

      entityId: visa._id,

      userId: req.user.id,

      description: customerName
        ? `تم حذف تأشيرة المعتمر ${customerName}.`
        : "تم حذف تأشيرة المعتمر.",

      oldData,

      newData: null,
    });

    // ===================================================
    // RESPONSE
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
