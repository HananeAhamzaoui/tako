const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Customer = require("../models/Customer");
const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Trip = require("../models/Trip");

const uploadRoot = path.join(__dirname, "..", "uploads");

// =====================================================
// CREATE MAIN UPLOADS FOLDER
// =====================================================

if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, {
    recursive: true,
  });
}

// =====================================================
// CLEAN TRIP NAME
// =====================================================

const cleanTripName = (name) => {
  return String(name || "trip")
    .trim()
    .replace(/[<>:"/\\|?*]/g, "")
    .replace(/\s+/g, "_");
};

// =====================================================
// GET TRIP
// =====================================================

const getTrip = async (type, documentId) => {
  let document;

  // ===================================================
  // PASSPORT
  // ===================================================

  if (type === "passport") {
    document = await Passport.findById(documentId);
  }

  // ===================================================
  // VISA
  // ===================================================

  if (type === "visa") {
    document = await Visa.findById(documentId);
  }

  // ===================================================
  // TICKET
  // ===================================================

  if (type === "ticket") {
    document = await Ticket.findById(documentId);
  }

  if (!document) {
    throw new Error("Document not found");
  }

  // ===================================================
  // TICKET
  // ===================================================

  if (type === "ticket") {
    if (!document.tripId) {
      throw new Error("Ticket has no trip");
    }

    const trip = await Trip.findById(document.tripId);

    if (!trip) {
      throw new Error("Trip not found");
    }

    return trip;
  }

  // ===================================================
  // PASSPORT / VISA
  // ===================================================

  if (!document.customerId) {
    throw new Error("Document has no customer");
  }

  const customer = await Customer.findById(document.customerId);

  if (!customer) {
    throw new Error("Customer not found");
  }

  if (!customer.tripId) {
    throw new Error("Customer has no trip");
  }

  const trip = await Trip.findById(customer.tripId);

  if (!trip) {
    throw new Error("Trip not found");
  }

  return trip;
};

// =====================================================
// CREATE UPLOAD
// =====================================================

const createUpload = (type) => {
  const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
      try {
        const trip = await getTrip(type, req.params.id);

        const tripFolder = `${cleanTripName(trip.name)}_${trip._id}`;

        const folder = path.join(uploadRoot, tripFolder, `${type}s`);

        fs.mkdirSync(folder, {
          recursive: true,
        });

        cb(null, folder);
      } catch (error) {
        console.error("UPLOAD FOLDER ERROR:", error);

        cb(error);
      }
    },

    filename: (req, file, cb) => {
      const extension = path.extname(file.originalname);

      const filename = `${Date.now()}-${Math.round(
        Math.random() * 1000000000,
      )}${extension}`;

      cb(null, filename);
    },
  });

  return multer({
    storage,

    limits: {
      fileSize: 20 * 1024 * 1024,
    },

    fileFilter: (req, file, cb) => {
      const allowed = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
      ];

      if (!allowed.includes(file.mimetype)) {
        return cb(new Error("Only JPG, PNG, WEBP and PDF files are allowed"));
      }

      cb(null, true);
    },
  });
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  passportUpload: createUpload("passport"),
  visaUpload: createUpload("visa"),
  ticketUpload: createUpload("ticket"),
};
