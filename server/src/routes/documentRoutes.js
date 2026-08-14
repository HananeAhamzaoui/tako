const express = require("express");

const router = express.Router();

const {
  uploadPassportFile,
  uploadVisaFile,
  uploadTicketFile,
  uploadProgramFile,
} = require("../controllers/documentController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

const {
  passportUpload,
  visaUpload,
  ticketUpload,
  programUpload,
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
// TICKET
// =====================================================

router.post(
  "/ticket/:id/file",
  auth,
  permission("tickets.update"),
  ticketUpload.single("file"),
  uploadTicketFile,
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

module.exports = router;
