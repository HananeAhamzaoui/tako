const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Customer = require("../models/Customer");
const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Trip = require("../models/Trip");
const Program = require("../models/Program");
const TripProgram = require("../models/TripProgram");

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
// CLEAN FILE NAME
// =====================================================

const cleanFileName = (name) => {
  return String(name || "file")
    .trim()
    .replace(/[<>:"/\\|?*]/g, "")
    .replace(/\s+/g, "_");
};

// =====================================================
// GET UNIQUE CODE
// =====================================================

const getUniqueCode = () => {
  return `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
};

// =====================================================
// GET TRIP FOR PASSPORT / VISA / TICKET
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
// GET TRIP FOR PROGRAM
// =====================================================

const getProgramTrip = async (programId, tripId) => {
  if (!tripId) {
    throw new Error("tripId is required for program upload");
  }

  const program = await Program.findById(programId);

  if (!program) {
    throw new Error("Program not found");
  }

  const tripProgram = await TripProgram.findOne({
    program: programId,
    trip: tripId,
  });

  if (!tripProgram) {
    throw new Error("Program is not attached to this trip");
  }

  const trip = await Trip.findById(tripId);

  if (!trip) {
    throw new Error("Trip not found");
  }

  return trip;
};

// =====================================================
// GET ALLOWED MIME TYPES
// =====================================================

const getAllowedMimeTypes = (type) => {
  // ===================================================
  // PASSPORT = IMAGE ONLY
  // ===================================================

  if (type === "passport") {
    return [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
  }

  // ===================================================
  // PROGRAM = IMAGE ONLY
  // ===================================================

  if (type === "program") {
    return [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
  }

  // ===================================================
  // VISA / TICKET = PDF ONLY
  // ===================================================

  if (type === "visa" || type === "ticket") {
    return ["application/pdf"];
  }

  return [];
};

// =====================================================
// GET FILE ERROR MESSAGE
// =====================================================

const getFileTypeErrorMessage = (type) => {
  // ===================================================
  // PASSPORT
  // ===================================================

  if (type === "passport") {
    return "Only JPG, PNG and WEBP images are allowed for passports";
  }

  // ===================================================
  // PROGRAM
  // ===================================================

  if (type === "program") {
    return "Only JPG, PNG and WEBP images are allowed for programs";
  }

  // ===================================================
  // VISA
  // ===================================================

  if (type === "visa") {
    return "Only PDF files are allowed for visas";
  }

  // ===================================================
  // TICKET
  // ===================================================

  if (type === "ticket") {
    return "Only PDF files are allowed for tickets";
  }

  return "Invalid file type";
};

// =====================================================
// CREATE UPLOAD
// =====================================================

const createUpload = (type) => {
  const storage = multer.diskStorage({
    // ===================================================
    // DESTINATION
    // ===================================================

    destination: async (req, file, cb) => {
      try {
        let trip;

        // =================================================
        // PROGRAM
        // =================================================

        if (type === "program") {
          trip = await getProgramTrip(
            req.params.id,
            req.query.tripId,
          );
        }

        // =================================================
        // PASSPORT / VISA / TICKET
        // =================================================

        else {
          trip = await getTrip(
            type,
            req.params.id,
          );
        }

        const tripFolder = `${cleanTripName(
          trip.name,
        )}_${trip._id}`;

        const folder = path.join(
          uploadRoot,
          tripFolder,
          `${type}s`,
        );

        fs.mkdirSync(folder, {
          recursive: true,
        });

        cb(null, folder);
      } catch (error) {
        console.error(
          "UPLOAD FOLDER ERROR:",
          error,
        );

        cb(error);
      }
    },

    // ===================================================
    // FILENAME
    // ===================================================

    filename: async (req, file, cb) => {
      try {
        const extension = path.extname(
          file.originalname,
        );

        const uniqueCode = getUniqueCode();

        // =================================================
        // PASSPORT
        // passportNumber_uniqueCode.extension
        // =================================================

        if (type === "passport") {
          const passport = await Passport.findById(
            req.params.id,
          );

          if (!passport) {
            return cb(
              new Error("Passport not found"),
            );
          }

          if (!passport.number) {
            return cb(
              new Error(
                "Passport has no passport number",
              ),
            );
          }

          const passportNumber = String(
            passport.number,
          )
            .trim()
            .replace(
              /[^a-zA-Z0-9_-]/g,
              "",
            );

          const filename = `${passportNumber}_${uniqueCode}${extension}`;

          return cb(null, filename);
        }

        // =================================================
        // PROGRAM
        // uniqueCode.extension
        // =================================================

        if (type === "program") {
          const filename = `${uniqueCode}${extension}`;

          return cb(null, filename);
        }

        // =================================================
        // VISA / TICKET
        // originalName_uniqueCode.extension
        // =================================================

        const originalName = cleanFileName(
          path.basename(
            file.originalname,
            extension,
          ),
        );

        const filename = `${originalName}_${uniqueCode}${extension}`;

        return cb(null, filename);
      } catch (error) {
        console.error(
          "UPLOAD FILENAME ERROR:",
          error,
        );

        cb(error);
      }
    },
  });

  // =====================================================
  // MULTER
  // =====================================================

  return multer({
    storage,

    limits: {
      // 20 MB
      fileSize: 20 * 1024 * 1024,
    },

    // ===================================================
    // FILE FILTER
    // ===================================================

    fileFilter: (req, file, cb) => {
      const allowed =
        getAllowedMimeTypes(type);

      console.log(
        `UPLOAD TYPE: ${type}`,
      );

      console.log(
        `ORIGINAL FILE: ${file.originalname}`,
      );

      console.log(
        `MIME TYPE: ${file.mimetype}`,
      );

      // -------------------------------------------------
      // CHECK MIME TYPE
      // -------------------------------------------------

      if (!allowed.includes(file.mimetype)) {
        return cb(
          new Error(
            getFileTypeErrorMessage(type),
          ),
        );
      }

      cb(null, true);
    },
  });
};


// =====================================================
// BULK TICKET PDF UPLOAD
// =====================================================

const bulkTicketStorage =
  multer.diskStorage({
    destination: (req, file, cb) => {
      const folder =
        path.join(
          uploadRoot,
          "tmp",
          "bulk-tickets",
        );

      fs.mkdirSync(folder, {
        recursive: true,
      });

      cb(null, folder);
    },

    filename: (
      req,
      file,
      cb,
    ) => {
      const extension =
        path.extname(
          file.originalname,
        );

      const filename =
        `full-tickets_${Date.now()}-${Math.floor(
          Math.random() * 100000,
        )}${extension}`;

      cb(null, filename);
    },
  });

const bulkTicketUpload =
  multer({
    storage:
      bulkTicketStorage,

    limits: {
      fileSize:
        100 * 1024 * 1024,
    },

    fileFilter: (
      req,
      file,
      cb,
    ) => {
      if (
        file.mimetype !==
        "application/pdf"
      ) {
        return cb(
          new Error(
            "Only PDF files are allowed",
          ),
        );
      }

      cb(null, true);
    },
  });

module.exports = {
  passportUpload: createUpload("passport"),

  visaUpload: createUpload("visa"),

  ticketUpload: createUpload("ticket"),

  programUpload: createUpload("program"),

  bulkTicketUpload: bulkTicketUpload.single("file"),
};