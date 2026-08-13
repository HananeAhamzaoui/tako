
const Ticket = require("../models/Ticket");
const Customer = require("../models/Customer");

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
    console.error(
      "GET TICKETS ERROR:",
      error
    );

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
    const ticket = await Ticket.findById(
      req.params.id
    )
      .populate("customerId")
      .populate("tripId");

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    res.json(ticket);
  } catch (error) {
    console.error(
      "GET TICKET ERROR:",
      error
    );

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

    if (!customerId) {
      return res.status(400).json({
        message: "Customer ID is required",
      });
    }

    const customer = await Customer.findById(
      customerId
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    if (!customer.tripId) {
      return res.status(400).json({
        message: "Customer has no trip",
      });
    }

    const ticket = await Ticket.create({
      customerId: customer._id,
      tripId: customer.tripId,

      image: "",
      status: req.body.status || "pending",
    });

    customer.ticketId = ticket._id;

    await customer.save();

    res.status(201).json(ticket);
  } catch (error) {
    console.error(
      "CREATE TICKET ERROR:",
      error
    );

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
    const ticket =
      await Ticket.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true,
        }
      );

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    res.json(ticket);
  } catch (error) {
    console.error(
      "UPDATE TICKET ERROR:",
      error
    );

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
    const ticket =
      await Ticket.findByIdAndDelete(
        req.params.id
      );

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    await Customer.findByIdAndUpdate(
      ticket.customerId,
      {
        ticketId: null,
      }
    );

    res.json({
      message: "Ticket deleted",
    });
  } catch (error) {
    console.error(
      "DELETE TICKET ERROR:",
      error
    );

    res.status(500).json({
      message: error.message,
    });
  }
};