const Customer = require("../models/Customer");

const customerPermission = (anyPermission) => {
  return async (req, res, next) => {
    try {
      const customer = await Customer.findById(req.params.id);

      if (!customer) {
        return res.status(404).json({
          message: "Customer not found",
        });
      }

      const userId = req.user?.id || req.user?._id;

      if (!userId) {
        return res.status(401).json({
          message: "Authenticated user not found",
        });
      }

      // User created this customer → allowed
      if (customer.createdBy && String(customer.createdBy) === String(userId)) {
        return next();
      }

      // User did not create this customer.
      // They need the "Any" permission.
      if (req.user.permissions.includes(anyPermission)) {
        return next();
      }

      return res.status(403).json({
        message: "You are not allowed to modify this customer",
      });
    } catch (error) {
      console.error("CUSTOMER PERMISSION ERROR:", error);

      return res.status(500).json({
        message: error.message,
      });
    }
  };
};

module.exports = customerPermission;
