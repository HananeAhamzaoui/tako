const express = require("express");

const router = express.Router();

const {
  getUsers,
  createUser,
  deleteUser,
  updateUser,
} = require("../controllers/userController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// GET USERS
router.get("/", auth, permission("users.read"), getUsers);

// CREATE USER
router.post("/", auth, permission("users.create"), createUser);

// UPDATE USER
router.put("/:id", auth, permission("users.update"), updateUser);

// DELETE USER
router.delete("/:id", auth, permission("users.delete"), deleteUser);

module.exports = router;
