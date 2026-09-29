const Customer = require("../models/Customer");

const customerBulkPermission = (anyPermission) => {
  return async (req, res, next) => {
    try {
      const { customerIds } = req.body;

      if (!Array.isArray(customerIds) || customerIds.length === 0) {
        return res.status(400).json({
          message: "customerIds must be a non-empty array",
        });
      }

      const userId = req.user?.id || req.user?._id;

      if (!userId) {
        return res.status(401).json({
          message: "Authenticated user not found",
        });
      }

      // User has the "Any" permission
      // They can modify any selected customer.
      if (req.user?.permissions?.includes(anyPermission)) {
        return next();
      }

      // Remove duplicates
      const uniqueCustomerIds = [
        ...new Set(customerIds.map((id) => String(id))),
      ];

      // Get all selected customers
      const customers = await Customer.find({
        _id: { $in: uniqueCustomerIds },
      }).select("_id createdBy");

      // Make sure every selected customer exists
      if (customers.length !== uniqueCustomerIds.length) {
        return res.status(404).json({
          message: "One or more customers were not found",
        });
      }

      // Without the "Any" permission,
      // EVERY selected customer must have been created by this user.
      const unauthorizedCustomer = customers.find((customer) => {
        if (!customer.createdBy) {
          return true;
        }

        return String(customer.createdBy) !== String(userId);
      });

      if (unauthorizedCustomer) {
        return res.status(403).json({
          message:
            "You are not allowed to modify one or more selected customers",
        });
      }

      next();
    } catch (error) {
      console.error("CUSTOMER BULK PERMISSION ERROR:", error);

      return res.status(500).json({
        message: error.message,
      });
    }
  };
};

module.exports = customerBulkPermission;
