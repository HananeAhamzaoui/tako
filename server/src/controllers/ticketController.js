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
    // CREATE TICKET
    // ===================================================

    const ticket = await Ticket.create({
      customerId: customer._id,
      tripId: customer.tripId,

      image: "",
      status: req.body.status || "pending",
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
        ? `Created ticket for ${customerName}`
        : "Created ticket",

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
    // UPDATE TICKET
    // ===================================================

    const ticket = await Ticket.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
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
    // ===================================================

    await logAudit({
      action: "UPDATE",

      entity: "Ticket",

      entityId: ticket._id,

      userId: req.user.id,

      description: customerName
        ? `Updated ticket for ${customerName}`
        : "Updated ticket",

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
    // GET TICKET FIRST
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
    // DELETE TICKET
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
        ? `Deleted ticket for ${customerName}`
        : "Deleted ticket",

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
