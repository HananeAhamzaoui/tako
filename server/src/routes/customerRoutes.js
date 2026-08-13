const express = require("express");

const router = express.Router();

const {
  getCustomers,
  getCustomersByTrip,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require("../controllers/customerController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

router.get("/", auth, permission("customers.read"), getCustomers);

router.get(
  "/trip/:tripId",
  auth,
  permission("customers.read"),
  getCustomersByTrip,
);

router.get("/:id", auth, permission("customers.read"), getCustomer);

router.post("/", auth, permission("customers.create"), createCustomer);

router.put("/:id", auth, permission("customers.update"), updateCustomer);

router.delete("/:id", auth, permission("customers.delete"), deleteCustomer);

module.exports = router;
