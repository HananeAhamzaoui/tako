const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Program = require("../models/Program");

const Customer = require("../models/Customer");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET UPLOAD PATH
// =====================================================

const getUploadPath = (file) => {
  if (!file || !file.path) {
    throw new Error("Uploaded file path is missing");
  }

  const uploadsIndex = file.path.lastIndexOf("uploads");

  if (uploadsIndex === -1) {
    throw new Error("Could not determine upload path");
  }

  const relativePath = file.path.substring(uploadsIndex);

  return "/" + relativePath.replace(/\\/g, "/");
};

// =====================================================
// PASSPORT
// =====================================================

exports.uploadPassportFile = async (req, res) => {
  try {
    // ===================================================
    // FIND PASSPORT
    // ===================================================

    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    // ===================================================
    // CHECK FILE
    // ===================================================

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    // ===================================================
    // CUSTOMER
    // ===================================================

    const customer = await Customer.findById(passport.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim()
      : "";

    // ===================================================
    // OLD IMAGE
    // ===================================================

    const oldImage = passport.image || "";
    const oldStatus = passport.status;

    // ===================================================
    // NEW IMAGE
    // ===================================================

    const newImage = getUploadPath(req.file);

    // ===================================================
    // UPDATE PASSPORT
    // ===================================================

    passport.image = newImage;

    // Uploaded Passport file = approved
    passport.status = "approved";

    await passport.save();

    // ===================================================
    // AUDIT
    // ===================================================

    // Passport
    await logAudit({
      action: "UPLOAD",
      entity: "Passport",
      entityId: passport._id,
      userId: req.user.id,
      description: customerName
        ? `تم إضافة جواز سفر المعتمر ${customerName}.`
        : "تم إضافة جواز سفر المعتمر.",
      oldData: {
        image: oldImage,
        status: oldStatus,
      },
      newData: {
        image: passport.image,
        status: passport.status,
      },
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json(passport);
  } catch (error) {
    console.error("UPLOAD PASSPORT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// VISA
// =====================================================

exports.uploadVisaFile = async (req, res) => {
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

    // ===================================================
    // CHECK FILE
    // ===================================================

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    // ===================================================
    // CUSTOMER
    // ===================================================

    const customer = await Customer.findById(visa.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim()
      : "";

    // ===================================================
    // OLD IMAGE
    // ===================================================

    const oldImage = visa.image || "";
    const oldStatus = visa.status;

    // ===================================================
    // NEW IMAGE
    // ===================================================

    const newImage = getUploadPath(req.file);

    // ===================================================
    // UPDATE VISA
    // ===================================================

    visa.image = newImage;

    // Uploaded Visa file = approved
    visa.status = "approved";

    await visa.save();

    // ===================================================
    // AUDIT
    // ===================================================

    // Visa
    await logAudit({
      action: "UPLOAD",
      entity: "Visa",
      entityId: visa._id,
      userId: req.user.id,
      description: customerName
        ? `تم إضافة تأشيرة المعتمر ${customerName}.`
        : "تم إضافة تأشيرة المعتمر.",
      oldData: {
        image: oldImage,
        status: oldStatus,
      },
      newData: {
        image: visa.image,
        status: visa.status,
      },
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json(visa);
  } catch (error) {
    console.error("UPLOAD VISA ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// TICKET
// =====================================================

exports.uploadTicketFile = async (req, res) => {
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
    // CHECK FILE
    // ===================================================

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    // ===================================================
    // CUSTOMER
    // ===================================================

    const customer = await Customer.findById(ticket.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim()
      : "";

    // ===================================================
    // OLD IMAGE
    // ===================================================

    const oldImage = ticket.image || "";
    const oldStatus = ticket.status;

    // ===================================================
    // NEW IMAGE
    // ===================================================

    const newImage = getUploadPath(req.file);

    // ===================================================
    // UPDATE TICKET
    // ===================================================

    ticket.image = newImage;

    // Uploaded Ticket file = approved
    ticket.status = "approved";

    await ticket.save();

    // ===================================================
    // AUDIT
    // ===================================================

    // Ticket
    await logAudit({
      action: "UPLOAD",
      entity: "Ticket",
      entityId: ticket._id,
      userId: req.user.id,
      description: customerName
        ? `تم إضافة تذكرة المعتمر ${customerName}.`
        : "تم إضافة تذكرة المعتمر.",
      oldData: {
        image: oldImage,
        status: oldStatus,
      },
      newData: {
        image: ticket.image,
        status: ticket.status,
      },
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json(ticket);
  } catch (error) {
    console.error("UPLOAD TICKET ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// PROGRAM
// =====================================================

exports.uploadProgramFile = async (req, res) => {
  try {
    // ===================================================
    // FIND PROGRAM
    // ===================================================

    const program = await Program.findById(req.params.id);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    // ===================================================
    // CHECK FILE
    // ===================================================

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    // ===================================================
    // OLD IMAGE
    // ===================================================

    const oldImage = program.image || "";

    // ===================================================
    // NEW IMAGE
    // ===================================================

    program.image = getUploadPath(req.file);

    await program.save();

    // ===================================================
    // AUDIT
    // ===================================================

    await logAudit({
      action: "UPLOAD",

      entity: "Program",

      entityId: program._id,

      userId: req.user.id,

      description: `Uploaded program file for ${program.name || "program"}`,

      oldData: {
        image: oldImage,
      },

      newData: {
        image: program.image,
      },
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json(program);
  } catch (error) {
    console.error("UPLOAD PROGRAM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
