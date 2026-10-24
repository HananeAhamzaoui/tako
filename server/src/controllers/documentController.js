const path = require("path");

const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Program = require("../models/Program");
const Trip = require("../models/Trip");
const Customer = require("../models/Customer");

const { uploadBuffer } = require("../utils/cloudinaryFiles");

const {
  getDocumentCloudinaryFolder,
} = require("../utils/cloudinaryDocument");

// =====================================================
// HELPERS
// =====================================================

const getCustomerTrip = async (customer) => {
  if (!customer?.tripId) {
    return null;
  }

  return Trip.findById(customer.tripId);
};

const makeCloudinaryPublicId = (file) => {
  const originalName =
    path
      .parse(file?.originalname || "document")
      .name
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 80) || "document";

  return `${originalName}_${Date.now()}_${Math.floor(
    Math.random() * 100000,
  )}`;
};

// =====================================================
// CLOUDINARY DOCUMENT UPLOAD
// =====================================================

const uploadDocumentToCloudinary = async (
  type,
  documentId,
  file,
  tripId,
) => {
  if (!file?.buffer || !Buffer.isBuffer(file.buffer)) {
    throw new Error(
      "Uploaded file buffer is missing. Check your Multer configuration.",
    );
  }

  const mimeType = (file.mimetype || "").toLowerCase();

  const isPdf = mimeType === "application/pdf";

  const allowedImageTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  const isImage = allowedImageTypes.includes(mimeType);

  if (!isPdf && !isImage) {
    throw new Error(
      `Unsupported file type: ${mimeType || "unknown"}. Upload a PDF, JPG, PNG, WEBP, or GIF file.`,
    );
  }

  const { folder } = await getDocumentCloudinaryFolder(
    type,
    documentId,
    tripId,
  );

  if (!folder) {
    throw new Error("Cloudinary folder could not be determined.");
  }

  const result = await uploadBuffer(file.buffer, {
    folder,
    publicId: makeCloudinaryPublicId(file),
    resourceType: "image",
    ...(isPdf ? { format: "pdf" } : {}),
  });

  if (!result?.secure_url) {
    throw new Error("Cloudinary did not return a valid file URL.");
  }

  return result.secure_url;
};

// =====================================================
// PASSPORT UPLOAD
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

    const customer = await Customer.findById(passport.customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const trip = await getCustomerTrip(customer);

    if (!trip) {
      return res.status(400).json({
        message: "Customer trip not found",
      });
    }

    const newImage = await uploadDocumentToCloudinary(
      "passport",
      passport._id,
      req.file,
    );

    passport.image = newImage;
    passport.status = "approved";

    await passport.save();

    return res.json(passport);
  } catch (error) {
    console.error("UPLOAD PASSPORT ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CLEAR PASSPORT FILE + NUMBER + EXPIRY DATE
// =====================================================

exports.clearPassportFile = async (req, res) => {
  try {
    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    passport.image = "";
    passport.number = "";
    passport.expiryDate = null;
    passport.status = "pending";

    await passport.save();

    return res.json(passport);
  } catch (error) {
    console.error("CLEAR PASSPORT ERROR:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// VISA UPLOAD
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

    const customer = await Customer.findById(visa.customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const trip = await getCustomerTrip(customer);

    if (!trip) {
      return res.status(400).json({
        message: "Customer trip not found",
      });
    }

    const newImage = await uploadDocumentToCloudinary(
      "visa",
      visa._id,
      req.file,
    );

    visa.image = newImage;
    visa.status = "approved";

    await visa.save();

    return res.json(visa);
  } catch (error) {
    console.error("UPLOAD VISA ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CLEAR VISA FILE
// =====================================================

exports.clearVisaFile = async (req, res) => {
  try {
    const visa = await Visa.findById(req.params.id);

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    const oldImage = visa.image || "";

    if (!oldImage) {
      visa.status = "pending";
      await visa.save();

      return res.json(visa);
    }

    visa.image = "";
    visa.status = "pending";

    await visa.save();

    return res.json(visa);
  } catch (error) {
    console.error("CLEAR VISA ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// TICKET UPLOAD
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

    const customer = await Customer.findById(ticket.customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const trip = await getCustomerTrip(customer);

    if (!trip) {
      return res.status(400).json({
        message: "Customer trip not found",
      });
    }

    const newImage = await uploadDocumentToCloudinary(
      "ticket",
      ticket._id,
      req.file,
    );

    ticket.image = newImage;
    ticket.status = "approved";

    await ticket.save();

    return res.json(ticket);
  } catch (error) {
    console.error("UPLOAD TICKET ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CLEAR TICKET FILE
// =====================================================

exports.clearTicketFile = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    const oldImage = ticket.image || "";

    if (!oldImage) {
      ticket.status = "pending";
      await ticket.save();

      return res.json(ticket);
    }

    ticket.image = "";
    ticket.status = "pending";

    await ticket.save();

    return res.json(ticket);
  } catch (error) {
    console.error("CLEAR TICKET ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// PROGRAM UPLOAD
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

    const oldImage = program.image || "";

    const newImage = await uploadDocumentToCloudinary(
      "program",
      program._id,
      req.file,
      req.query.tripId,
    );

    program.image = newImage;

    await program.save();

    return res.json(program);
  } catch (error) {
    console.error("UPLOAD PROGRAM ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};