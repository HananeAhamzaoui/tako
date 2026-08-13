const express = require("express");

const router = express.Router();

const {
  getPassports,
  getPassport,
  createPassport,
  updatePassport,
  deletePassport,
} = require("../controllers/passportController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

router.get("/", auth, permission("passports.read"), getPassports);

router.get("/:id", auth, permission("passports.read"), getPassport);

router.post("/", auth, permission("passports.create"), createPassport);

router.put("/:id", auth, permission("passports.update"), updatePassport);

router.delete("/:id", auth, permission("passports.delete"), deletePassport);

module.exports = router;
