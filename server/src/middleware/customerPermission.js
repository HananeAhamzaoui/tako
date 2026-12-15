
const Customer = require("../models/Customer");

const customerPermission = (anyPermission) => {
  return async (req, res, next) => {
    try {
      const customer = await Customer.findById(req.params.id);

      if (!customer) {
        return res.status(404).json({
          message: "المعتمر غير موجود.",
        });
      }

      const userId = req.user?.id || req.user?._id;

      if (!userId) {
        return res.status(401).json({
          message: "تعذر تحديد المستخدم. يرجى تسجيل الدخول مرة أخرى.",
        });
      }

      if (
        customer.createdBy &&
        String(customer.createdBy) === String(userId)
      ) {
        return next();
      }

      if (req.user.permissions.includes(anyPermission)) {
        return next();
      }

      return res.status(403).json({
        message: "ليس لديك صلاحية لإجراء هذه العملية على هذا المعتمر.",
      });
    } catch (error) {
      return res.status(500).json({
        message: "حدث خطأ أثناء التحقق من صلاحيات المعتمر.",
      });
    }
  };
};

module.exports = customerPermission;
