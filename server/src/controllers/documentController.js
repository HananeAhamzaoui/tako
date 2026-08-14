const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Program = require("../models/Program");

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

    passport.image = getUploadPath(req.file);

    await passport.save();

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

    visa.image = getUploadPath(req.file);

    await visa.save();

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

    ticket.image = getUploadPath(req.file);

    await ticket.save();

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

    program.image = getUploadPath(req.file);

    await program.save();

    res.json(program);
  } catch (error) {
    console.error("UPLOAD PROGRAM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};