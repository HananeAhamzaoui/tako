
const Customer = require("../models/Customer");

const customerBulkPermission = (anyPermission) => {
  return async (req, res, next) => {
    try {
      const { customerIds } = req.body;

      if (!Array.isArray(customerIds) || customerIds.length === 0) {
        return res.status(400).json({
          message: "يرجى تحديد معتمر واحد على الأقل.",
        });
      }

      const userId = req.user?.id || req.user?._id;

      if (!userId) {
        return res.status(401).json({
          message: "تعذر تحديد المستخدم. يرجى تسجيل الدخول مرة أخرى.",
        });
      }

      // User has the "Any" permission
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
          message: "تعذر العثور على أحد المعتمرين المحددين أو أكثر.",
        });
      }

      // Every selected customer must have been created by this user.
      const unauthorizedCustomer = customers.find((customer) => {
        if (!customer.createdBy) {
          return true;
        }

        return String(customer.createdBy) !== String(userId);
      });

      if (unauthorizedCustomer) {
        return res.status(403).json({
          message: "ليس لديك صلاحية لإجراء هذه العملية على أحد المعتمرين المحددين أو أكثر.",
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        message: "حدث خطأ أثناء التحقق من صلاحيات المعتمرين المحددين.",
      });
    }
  };
};

module.exports = customerBulkPermission;
