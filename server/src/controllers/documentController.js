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
    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    // =================================================
    // CUSTOMER
    // =================================================

    const customer = await Customer.findById(passport.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim()
      : "";

    // =================================================
    // OLD IMAGE
    // =================================================

    const oldImage = passport.image || "";

    // =================================================
    // UPLOAD
    // =================================================

    passport.image = getUploadPath(req.file);

    await passport.save();

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPLOAD",

      entity: "Passport",

      entityId: passport._id,

      userId: req.user.id,

      description: customerName
        ? `Uploaded passport file for ${customerName}`
        : "Uploaded passport file",

      oldData: {
        image: oldImage,
      },

      newData: {
        image: passport.image,
      },
    });

    // =================================================
    // RESPONSE
    // =================================================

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
    const visa = await Visa.findById(req.params.id);

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    // =================================================
    // CUSTOMER
    // =================================================

    const customer = await Customer.findById(visa.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim()
      : "";

    // =================================================
    // OLD IMAGE
    // =================================================

    const oldImage = visa.image || "";

    // =================================================
    // UPLOAD
    // =================================================

    visa.image = getUploadPath(req.file);

    await visa.save();

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPLOAD",

      entity: "Visa",

      entityId: visa._id,

      userId: req.user.id,

      description: customerName
        ? `Uploaded visa file for ${customerName}`
        : "Uploaded visa file",

      oldData: {
        image: oldImage,
      },

      newData: {
        image: visa.image,
      },
    });

    // =================================================
    // RESPONSE
    // =================================================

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
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    // =================================================
    // CUSTOMER
    // =================================================

    const customer = await Customer.findById(ticket.customerId);

    const customerName = customer
      ? `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim()
      : "";

    // =================================================
    // OLD IMAGE
    // =================================================

    const oldImage = ticket.image || "";

    // =================================================
    // UPLOAD
    // =================================================

    ticket.image = getUploadPath(req.file);

    await ticket.save();

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPLOAD",

      entity: "Ticket",

      entityId: ticket._id,

      userId: req.user.id,

      description: customerName
        ? `Uploaded ticket file for ${customerName}`
        : "Uploaded ticket file",

      oldData: {
        image: oldImage,
      },

      newData: {
        image: ticket.image,
      },
    });

    // =================================================
    // RESPONSE
    // =================================================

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
    const program = await Program.findById(req.params.id);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    // =================================================
    // OLD IMAGE
    // =================================================

    const oldImage = program.image || "";

    // =================================================
    // UPLOAD
    // =================================================

    program.image = getUploadPath(req.file);

    await program.save();

    // =================================================
    // AUDIT LOG
    // =================================================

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

    // =================================================
    // RESPONSE
    // =================================================

    res.json(program);
  } catch (error) {
    console.error("UPLOAD PROGRAM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
