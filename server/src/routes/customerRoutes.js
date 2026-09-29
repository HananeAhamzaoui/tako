const express = require("express");

const router = express.Router();

// =====================================================
// CONTROLLER
// =====================================================

const {
  getCustomers,
  getCustomer,
  getCustomersByTrip,
  getCustomersForTrip,

  createCustomer,
  reserveSeats,

  updateCustomer,

  moveCustomerTrip,
  moveCustomersMany,

  deleteCustomer,
  deleteCustomersMany,
} = require("../controllers/customerController");

// =====================================================
// AUTH & PERMISSIONS
// =====================================================

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");
const customerPermission = require("../middleware/customerPermission");
const customerBulkPermission = require("../middleware/customerBulkPermission");

// =====================================================
// GET ALL
// =====================================================

router.get("/", auth, permission("customers.read"), getCustomers);

// =====================================================
// GET BY TRIP
// =====================================================

router.get(
  "/trip/:tripId",
  auth,
  permission("customers.read"),
  getCustomersByTrip,
);

// =====================================================
// GET ALL FOR TRIP
// =====================================================

router.get(
  "/trip/:tripId/all",
  auth,
  permission("customers.read"),
  getCustomersForTrip,
);

// =====================================================
// GET ONE
// =====================================================

router.get("/:id", auth, permission("customers.read"), getCustomer);

// =====================================================
// CREATE
// =====================================================

router.post("/", auth, permission("customers.create"), createCustomer);

// =====================================================
// RESERVE SEATS
// IMPORTANT: MUST BE BEFORE /:id
// =====================================================

router.post(
  "/reserve",
  auth,
  permission("customers.create"),
  reserveSeats,
);

// =====================================================
// MOVE MANY
// IMPORTANT: MUST BE BEFORE /:id
// =====================================================

router.put(
  "/move-many",
  auth,
  permission("customers.update"),
  customerBulkPermission("customers.updateAny"),
  moveCustomersMany,
);

// =====================================================
// MOVE SINGLE CUSTOMER TO ANOTHER TRIP
// =====================================================

router.put(
  "/:id/move-trip",
  auth,
  permission("customers.update"),
  customerPermission("customers.updateAny"),
  moveCustomerTrip,
);

// =====================================================
// UPDATE SINGLE CUSTOMER
// =====================================================

router.put(
  "/:id",
  auth,
  permission("customers.update"),
  customerPermission("customers.updateAny"),
  updateCustomer,
);

// =====================================================
// DELETE MANY
// IMPORTANT: MUST BE BEFORE /:id
// =====================================================

router.delete(
  "/delete-many",
  auth,
  permission("customers.delete"),
  customerBulkPermission("customers.deleteAny"),
  deleteCustomersMany,
);

// =====================================================
// DELETE SINGLE CUSTOMER
// =====================================================

router.delete(
  "/:id",
  auth,
  permission("customers.delete"),
  customerPermission("customers.deleteAny"),
  deleteCustomer,
);

module.exports = router;
