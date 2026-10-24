const express = require("express");

const router = express.Router();

const {
  getVisas,
  getVisa,
  createVisa,
  updateVisa,
  deleteVisa,
} = require("../controllers/visaController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

router.get("/", auth, permission("visas.read"), getVisas);

router.get("/:id", auth, permission("visas.read"), getVisa);

router.post("/", auth, permission("visas.create"), createVisa);

router.put("/:id", auth, permission("visas.update"), updateVisa);

// router.delete("/:id", auth, permission("visas.delete"), deleteVisa);

module.exports = router;
