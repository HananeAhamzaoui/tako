const express = require("express");

const router = express.Router();

const {
  getPrograms,
  getProgram,
  getProgramsByTrip,
  createProgram,
  updateProgram,
  updateProgramNumber,
  deleteProgram,
  attachProgramToTrip,
  detachProgramFromTrip,
} = require("../controllers/programController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// =====================================================
// GET ALL PROGRAMS
// =====================================================

router.get("/", auth, permission("programs.read"), getPrograms);

// =====================================================
// GET PROGRAMS FOR ONE TRIP
// IMPORTANT: MUST BE BEFORE /:id
// =====================================================

router.get(
  "/trip/:tripId",
  auth,
  permission("programs.read"),
  getProgramsByTrip,
);

// =====================================================
// GET ONE PROGRAM
// =====================================================

router.get("/:id", auth, permission("programs.read"), getProgram);

// =====================================================
// CREATE PROGRAM
// =====================================================

router.post("/", auth, permission("programs.create"), createProgram);

// =====================================================
// UPDATE PROGRAM
// =====================================================

router.put("/:id", auth, permission("programs.update"), updateProgram);

// =====================================================
// UPDATE PROGRAM NUMBER FOR A TRIP
// =====================================================

router.put(
  "/:id/number",
  auth,
  permission("programs.update"),
  updateProgramNumber,
);

// =====================================================
// DELETE PROGRAM
// =====================================================

router.delete("/:id", auth, permission("programs.delete"), deleteProgram);

// =====================================================
// ATTACH EXISTING PROGRAM TO TRIP
// =====================================================

router.post(
  "/:id/attach",
  auth,
  permission("programs.update"),
  attachProgramToTrip,
);

// =====================================================
// DETACH PROGRAM FROM TRIP
// =====================================================

router.post(
  "/:id/detach",
  auth,
  permission("programs.update"),
  detachProgramFromTrip,
);

module.exports = router;
