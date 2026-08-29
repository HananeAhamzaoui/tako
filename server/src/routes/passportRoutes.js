const express = require("express");

const router = express.Router();

// =====================================================
// CONTROLLER
// =====================================================

const {
  getPassports,
  getPassport,
  createPassport,
  updatePassport,
  deletePassport,
  uploadPassportImage,
} = require("../controllers/passportController");

// =====================================================
// UPLOAD
// =====================================================

const { passportUpload } = require("../middleware/upload");

// =====================================================
// AUTH
// =====================================================

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// =====================================================
// ROUTES
// =====================================================

router.get("/", auth, permission("passports.read"), getPassports);

router.get("/:id", auth, permission("passports.read"), getPassport);

router.post("/", auth, permission("passports.create"), createPassport);

router.put("/:id", auth, permission("passports.update"), updatePassport);

// =====================================================
// PASSPORT IMAGE UPLOAD
// =====================================================

router.post(
  "/:id/upload",
  auth,
  permission("passports.update"),
  passportUpload.single("image"),
  uploadPassportImage,
);

router.delete("/:id", auth, permission("passports.delete"), deletePassport);

module.exports = router;
