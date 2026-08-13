const express = require("express");

const router = express.Router();

const {
  getPrograms,
  getProgram,
  createProgram,
  updateProgram,
  deleteProgram,
} = require("../controllers/programController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

router.get("/", auth, permission("programs.read"), getPrograms);

router.get("/:id", auth, permission("programs.read"), getProgram);

router.post("/", auth, permission("programs.create"), createProgram);

router.put("/:id", auth, permission("programs.update"), updateProgram);

router.delete("/:id", auth, permission("programs.delete"), deleteProgram);

module.exports = router;
