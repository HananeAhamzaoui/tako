const Ticket = require("../models/Ticket");
const Customer = require("../models/Customer");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL
// =====================================================

exports.getTickets = async (req, res) => {
  try {
    const tickets = await Ticket.find()
      .populate("customerId")
      .populate("tripId")
      .sort({ createdAt: -1 });

    res.json(tickets);
  } catch (error) {
    console.error("GET TICKETS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE
// =====================================================

exports.getTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate("customerId")
      .populate("tripId");

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    res.json(ticket);
  } catch (error) {
    console.error("GET TICKET ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE
// =====================================================

exports.createTicket = async (req, res) => {
  try {
    const { customerId } = req.body;

    // ===================================================
    // VALIDATE CUSTOMER
    // ===================================================

    if (!customerId) {
      return res.status(400).json({
        message: "Customer ID is required",
      });
    }

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    // ===================================================
    // VALIDATE TRIP
    // ===================================================

    if (!customer.tripId) {
      return res.status(400).json({
        message: "Customer has no trip",
      });
    }

    // ===================================================
    // IMAGE
    // ===================================================

    /*
      If a file/image exists:
        approved

      If there is no file:
        pending
    */

    const image = req.file
      ? `/uploads/tickets/${req.file.filename}`
      : req.body.image || "";

    // ===================================================
    // STATUS
    // =====================================================

    const status = image ? "approved" : "pending";

    // ===================================================
    // CREATE TICKET
    // =====================================================

    const ticket = await Ticket.create({
      customerId: customer._id,

      tripId: customer.tripId,

      image,

      status,
    });

    // ===================================================
    // UPDATE CUSTOMER
    // ===================================================

    customer.ticketId = ticket._id;

    await customer.save();

    // ===================================================
    // CUSTOMER NAME
    // ===================================================

    const customerName =
      `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim() ||
      `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim();

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "CREATE",

      entity: "Ticket",

      entityId: ticket._id,

      userId: req.user.id,

      description: customerName
        ? `تم إنشاء تذكرة للمعتمر ${customerName}.`
        : "تم إنشاء تذكرة للمعتمر.",

      oldData: null,

      newData: ticket.toObject(),
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.status(201).json(ticket);
  } catch (error) {
    console.error("CREATE TICKET ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE
// =====================================================

exports.updateTicket = async (req, res) => {
  try {
    console.log("========================================");
    console.log("UPDATE TICKET");
    console.log("REQ.FILE:", req.file);
    console.log("REQ.BODY:", req.body);
    console.log("========================================");

    // ===================================================
    // GET OLD TICKET
    // ===================================================

    const oldTicket = await Ticket.findById(req.params.id);

    if (!oldTicket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    // ===================================================
    // SAVE OLD DATA
    // ===================================================

    const oldData = oldTicket.toObject();

    // ===================================================
    // PREPARE UPDATE
    // ===================================================

    const updateData = {};

    // ===================================================
    // CUSTOMER
    // ===================================================

    if (req.body.customerId !== undefined) {
      updateData.customerId = req.body.customerId;
    }

    // ===================================================
    // IMAGE
    // ===================================================

    /*
      IMPORTANT:

      The actual file upload normally happens through:

        POST /documents/ticket/:id/file

      So req.file may be undefined here.

      If req.body.image is explicitly sent,
      we handle it here too.
    */

    if (req.file) {
      // New file uploaded directly to this endpoint

      updateData.image = `/uploads/tickets/${req.file.filename}`;

      updateData.status = "approved";
    } else if (req.body.image !== undefined) {
      // Image explicitly changed

      updateData.image = req.body.image;

      // Empty image = pending
      if (!req.body.image) {
        updateData.status = "pending";
      }

      // Existing/new image = approved
      else {
        updateData.status = "approved";
      }
    }

    // ===================================================
    // STATUS
    // ===================================================

    /*
      We intentionally do NOT trust req.body.status.

      Status is determined by image presence:

        image exists -> approved
        image empty  -> pending
    */

    // ===================================================
    // UPDATE DATABASE
    // ===================================================

    const ticket = await Ticket.findByIdAndUpdate(req.params.id, updateData, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    // ===================================================
    // CUSTOMER
    // ===================================================

    const customer = await Customer.findById(ticket.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim() ||
        `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim()
      : "";

    // ===================================================
    // AUDIT LOG
    // =====================================================

    await logAudit({
      action: "UPDATE",

      entity: "Ticket",

      entityId: ticket._id,

      userId: req.user.id,

      description: customerName
        ? `تم تحديث تذكرة المعتمر ${customerName}.`
        : "تم تحديث تذكرة المعتمر.",

      oldData,

      newData: ticket.toObject(),
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json(ticket);
  } catch (error) {
    console.error("UPDATE TICKET ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE
// =====================================================

exports.deleteTicket = async (req, res) => {
  try {
    // ===================================================
    // FIND TICKET
    // ===================================================

    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    // ===================================================
    // SAVE OLD DATA
    // ===================================================

    const oldData = ticket.toObject();

    // ===================================================
    // CUSTOMER
    // ===================================================

    const customer = await Customer.findById(ticket.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim() ||
        `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim()
      : "";

    // ===================================================
    // REAL DATABASE DELETE
    // ===================================================

    await Ticket.findByIdAndDelete(req.params.id);

    // ===================================================
    // REMOVE TICKET FROM CUSTOMER
    // ===================================================

    await Customer.findByIdAndUpdate(ticket.customerId, {
      ticketId: null,
    });

    // ===================================================
    // AUDIT LOG
    // =====================================================

    await logAudit({
      action: "DELETE",

      entity: "Ticket",

      entityId: ticket._id,

      userId: req.user.id,

      description: customerName
        ? `تم حذف تذكرة المعتمر ${customerName}.`
        : "تم حذف تذكرة المعتمر.",

      oldData,

      newData: null,
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json({
      message: "Ticket deleted",
    });
  } catch (error) {
    console.error("DELETE TICKET ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
