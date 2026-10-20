
const multer = require("multer");

// =====================================================
// ALLOWED FILE TYPES
// =====================================================

const allowedMimeTypes = {
  passport: ["image/jpeg", "image/png", "image/webp"],
  program: ["image/jpeg", "image/png", "image/webp"],
  visa: ["application/pdf"],
  ticket: ["application/pdf"],
};

// =====================================================
// FILE FILTER
// =====================================================

const fileFilterFor = (type) => (req, file, callback) => {
  const allowed = allowedMimeTypes[type];

  if (!allowed?.includes(file.mimetype)) {
    return callback(
      new Error(
        type === "passport" || type === "program"
          ? "Only JPG, PNG, and WEBP images are allowed."
          : "Only PDF files are allowed.",
      ),
    );
  }

  callback(null, true);
};

// =====================================================
// STANDARD UPLOADS
// MEMORY STORAGE - NO LOCAL FILES OR FOLDERS
// =====================================================

const createUpload = (type) =>
  multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 20 * 1024 * 1024,
    },
    fileFilter: fileFilterFor(type),
  });

// =====================================================
// BULK TICKET UPLOAD
// MEMORY STORAGE - NO LOCAL TEMP FOLDER
// =====================================================

const bulkTicketUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      return callback(
        new Error("Only PDF files are allowed."),
      );
    }

    callback(null, true);
  },
});

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  passportUpload: createUpload("passport"),
  visaUpload: createUpload("visa"),
  ticketUpload: createUpload("ticket"),
  programUpload: createUpload("program"),
  bulkTicketUpload: bulkTicketUpload.single("file"),
};
