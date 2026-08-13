const express = require("express");

const router = express.Router();

const {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
} = require("../controllers/roleController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// GET ROLES
router.get("/", auth, permission("roles.read"), getRoles);

// CREATE ROLE
router.post("/", auth, permission("roles.create"), createRole);

// UPDATE ROLE
router.put("/:id", auth, permission("roles.update"), updateRole);

// DELETE ROLE
router.delete("/:id", auth, permission("roles.delete"), deleteRole);

module.exports = router;
