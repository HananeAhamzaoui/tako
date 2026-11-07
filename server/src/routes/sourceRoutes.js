const express = require("express");

const router = express.Router();

const {
  getSources,
  getSource,
  getSourceCustomers,
  createSource,
  updateSource,
  deleteSource,
} = require("../controllers/sourceController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// GET ALL
router.get("/", auth, permission("sources.read"), getSources);

// GET CUSTOMERS ASSIGNED TO A SOURCE
router.get(
  "/:id/customers",
  auth,
  permission("sources.read"),
  getSourceCustomers
);

// GET ONE
router.get("/:id", auth, permission("sources.read"), getSource);

// CREATE
router.post("/", auth, permission("sources.create"), createSource);

// UPDATE
router.put("/:id", auth, permission("sources.update"), updateSource);

// DELETE
router.delete("/:id", auth, permission("sources.delete"), deleteSource);

module.exports = router;
