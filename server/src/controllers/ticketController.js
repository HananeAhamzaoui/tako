const Ticket = require("../models/Ticket");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

// =====================================================
// GET ALL TICKETS
// =====================================================

exports.getTickets = async (req, res) => {
  try {
    const tickets = await Ticket.find()
      .populate("customerId")
      .populate("tripId")
      .sort({ createdAt: -1 });

    res.json(tickets);
  } catch (error) {
    console.error("Error fetching tickets:", error);

    res.status(500).json({
      message: "حدث خطأ أثناء جلب التذاكر.",
      error: error.message,
    });
  }
};

// =====================================================
// GET ONE TICKET
// =====================================================

exports.getTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate("customerId")
      .populate("tripId");

    if (!ticket) {
      return res.status(404).json({
        message: "التذكرة غير موجودة.",
      });
    }

    res.json(ticket);
  } catch (error) {
    console.error("Error fetching ticket:", error);

    res.status(500).json({
      message: "حدث خطأ أثناء جلب التذكرة.",
      error: error.message,
    });
  }
};

// =====================================================
// CREATE TICKET
// =====================================================

exports.createTicket = async (req, res) => {
  try {
    const { customerId } = req.body;

    if (!customerId) {
      return res.status(400).json({
        message: "معرف المعتمر مطلوب.",
      });
    }

    // -------------------------------------------------
    // Find customer
    // -------------------------------------------------

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "المعتمر غير موجود.",
      });
    }

    // -------------------------------------------------
    // Customer must have a trip
    // -------------------------------------------------

    if (!customer.tripId) {
      return res.status(400).json({
        message: "المعتمر غير مرتبط برحلة.",
      });
    }

    // -------------------------------------------------
    // Create ticket
    // -------------------------------------------------

    const image = req.file
      ? `/uploads/tickets/${req.file.filename}`
      : req.body.image || "";

    const status = image ? "approved" : "pending";

    const ticket = await Ticket.create({
      customerId: customer._id,
      tripId: customer.tripId,
      image,
      status,
    });

    // -------------------------------------------------
    // Link ticket to customer
    // -------------------------------------------------

    customer.ticketId = ticket._id;
    await customer.save();

    // -------------------------------------------------
    // NO AUDIT HERE
    //
    // Document audits are handled exclusively by
    // documentController.
    // -------------------------------------------------

    res.status(201).json(ticket);
  } catch (error) {
    console.error("Error creating ticket:", error);

    res.status(500).json({
      message: "حدث خطأ أثناء إنشاء التذكرة.",
      error: error.message,
    });
  }
};

// =====================================================
// UPDATE TICKET
// =====================================================

exports.updateTicket = async (req, res) => {
  try {
    const oldTicket = await Ticket.findById(req.params.id);

    if (!oldTicket) {
      return res.status(404).json({
        message: "التذكرة غير موجودة.",
      });
    }

    const updateData = {};

    // -------------------------------------------------
    // Customer
    // -------------------------------------------------

    if (req.body.customerId !== undefined) {
      updateData.customerId = req.body.customerId;
    }

    // -------------------------------------------------
    // Image
    // -------------------------------------------------

    if (req.file) {
      updateData.image = `/uploads/tickets/${req.file.filename}`;
      updateData.status = "approved";
    } else if (req.body.image !== undefined) {
      updateData.image = req.body.image || "";
      updateData.status = req.body.image
        ? "approved"
        : "pending";
    }

    // -------------------------------------------------
    // Update ticket
    // -------------------------------------------------

    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!ticket) {
      return res.status(404).json({
        message: "التذكرة غير موجودة.",
      });
    }

    // -------------------------------------------------
    // Keep customer's ticketId synchronized
    // -------------------------------------------------

    const customer = await Customer.findById(ticket.customerId);

    if (customer) {
      customer.ticketId = ticket._id;
      await customer.save();
    }

    // -------------------------------------------------
    // NO AUDIT HERE
    //
    // Document audits are handled exclusively by
    // documentController.
    // -------------------------------------------------

    res.json(ticket);
  } catch (error) {
    console.error("Error updating ticket:", error);

    res.status(500).json({
      message: "حدث خطأ أثناء تحديث التذكرة.",
      error: error.message,
    });
  }
};

// =====================================================
// DELETE TICKET DOCUMENT
// =====================================================

exports.deleteTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        message: "التذكرة غير موجودة.",
      });
    }

    const customer = await Customer.findById(ticket.customerId);

    await Ticket.findByIdAndDelete(req.params.id);

    if (customer) {
      customer.ticketId = null;
      await customer.save();
    }

    // -------------------------------------------------
    // NO AUDIT
    // Actual DB document deletion is not audited.
    // -------------------------------------------------

    res.json({
      message: "تم حذف التذكرة بنجاح.",
    });
  } catch (error) {
    console.error("Error deleting ticket:", error);

    res.status(500).json({
      message: "حدث خطأ أثناء حذف التذكرة.",
      error: error.message,
    });
  }
};