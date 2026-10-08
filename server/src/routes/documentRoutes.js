const express = require("express");

const router = express.Router();

// =====================================================
// CONTROLLERS
// =====================================================

const {
  uploadPassportFile,
  clearPassportFile,

  uploadVisaFile,
  clearVisaFile,

  uploadTicketFile,
  clearTicketFile,

  uploadProgramFile,
  getDocumentTableData,
} = require("../controllers/documentController");

const { splitTickets } = require("../controllers/ticketSplitController");

// =====================================================
// MIDDLEWARE
// =====================================================

const auth = require("../middleware/auth");

const permission = require("../middleware/permission");

const {
  passportUpload,
  visaUpload,
  ticketUpload,
  programUpload,
  bulkTicketUpload,
} = require("../middleware/upload");

// =====================================================
// PASSPORT
// =====================================================

router.post(
  "/passport/:id/file",
  auth,
  permission("passports.update"),
  passportUpload.single("file"),
  uploadPassportFile,
);

router.put(
  "/passport/:id/clear",
  auth,
  permission("passports.update"),
  clearPassportFile,
);

// =====================================================
// VISA
// =====================================================

router.post(
  "/visa/:id/file",
  auth,
  permission("visas.update"),
  visaUpload.single("file"),
  uploadVisaFile,
);

router.put(
  "/visa/:id/clear",
  auth,
  permission("visas.update"),
  clearVisaFile,
);

// =====================================================
// TICKET - SINGLE
// =====================================================

router.post(
  "/ticket/:id/file",
  auth,
  permission("tickets.update"),
  ticketUpload.single("file"),
  uploadTicketFile,
);

router.put(
  "/ticket/:id/clear",
  auth,
  permission("tickets.update"),
  clearTicketFile,
);

// =====================================================
// TICKET - BULK PDF
// =====================================================

router.post(
  "/tickets/split",
  auth,
  permission("tickets.update"),
  bulkTicketUpload,
  splitTickets,
);

// =====================================================
// PROGRAM
// =====================================================

router.post(
  "/program/:id/file",
  auth,
  permission("programs.update"),
  programUpload.single("file"),
  uploadProgramFile,
);


// =====================================================

module.exports = router;