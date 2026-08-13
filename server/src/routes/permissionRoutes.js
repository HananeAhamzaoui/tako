const express = require("express");

const router = express.Router();

const { getPermissions } = require("../controllers/permissionController");

const auth = require("../middleware/auth");

router.get("/", auth, getPermissions);

module.exports = router;
