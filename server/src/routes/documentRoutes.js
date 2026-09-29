const express = require("express");

const router = express.Router();

// =====================================================
// CONTROLLERS
// =====================================================

const {
  uploadPassportFile,
  uploadVisaFile,
  uploadTicketFile,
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
