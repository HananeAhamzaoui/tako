
const Ticket = require("../models/Ticket");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

const {
  auditTicketUpdated,
  auditTicketDeleted,
  auditTicketUploaded,
} = require("../audits");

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

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "المعتمر غير موجود.",
      });
    }

    if (!customer.tripId) {
      return res.status(400).json({
        message: "المعتمر غير مرتبط برحلة.",
      });
    }

    const image = req.file
      ? req.file.path
      : req.body.image || "";

    const status = image ? "approved" : "pending";

    const ticket = await Ticket.create({
      customerId: customer._id,
      tripId: customer.tripId,
      image,
      status,
    });

    customer.ticketId = ticket._id;
    await customer.save();

    // -------------------------------------------------
    // AUDIT UPLOAD (ONLY WHEN AN IMAGE IS PROVIDED)
    // -------------------------------------------------

    if (image) {
      const trip = await Trip.findById(customer.tripId);

      await auditTicketUploaded({
        ticket,
        userId: req.user?.id || req.user?._id || null,
        oldRecord: null,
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
    }

    res.status(201).json(ticket);
  } catch (error) {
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

    const oldRecord = oldTicket.toObject();
    const updateData = {};

    if (req.body.customerId !== undefined) {
      updateData.customerId = req.body.customerId;
    }

    if (req.file) {
      updateData.image = req.file.path;
      updateData.status = "approved";
    } else if (req.body.image !== undefined) {
      updateData.image = req.body.image || "";
      updateData.status = req.body.image
        ? "approved"
        : "pending";
    }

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

    const customer = await Customer.findById(ticket.customerId);

    if (customer) {
      customer.ticketId = ticket._id;
      await customer.save();
    }

    // -------------------------------------------------
    // AUDIT UPLOAD WHEN A NEW IMAGE IS PROVIDED
    // -------------------------------------------------

    const imageWasProvided =
      Boolean(req.file) ||
      (req.body.image !== undefined && Boolean(req.body.image));

    if (imageWasProvided && customer) {
      const trip = await Trip.findById(
        customer.tripId || ticket.tripId
      );

      await auditTicketUploaded({
        ticket,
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
    }

    // -------------------------------------------------
    // AUDIT UPDATE
    // -------------------------------------------------

    await auditTicketUpdated({
      oldRecord,
      newRecord: ticket,
      userId: req.user?.id || req.user?._id || null,
      context: {
        customer,
        trip: customer?.tripId
          ? await Trip.findById(customer.tripId)
          : null,
      },
    });

    res.json(ticket);
  } catch (error) {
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

    const oldRecord = ticket.toObject();
    const customer = await Customer.findById(ticket.customerId);
    const trip = customer?.tripId
      ? await Trip.findById(customer.tripId)
      : null;

    await Ticket.findByIdAndDelete(req.params.id);

    if (customer) {
      customer.ticketId = null;
      await customer.save();
    }

    // -------------------------------------------------
    // AUDIT DELETE
    // -------------------------------------------------

    await auditTicketDeleted({
      ticket: oldRecord,
      userId: req.user?.id || req.user?._id || null,
      context: {
        customer,
        trip,
      },
    });

    res.json({
      message: "تم حذف التذكرة بنجاح.",
    });
  } catch (error) {
    res.status(500).json({
      message: "حدث خطأ أثناء حذف التذكرة.",
      error: error.message,
    });
  }
};
