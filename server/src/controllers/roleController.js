const Role = require("../models/Role");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ROLES
// =====================================================

exports.getRoles = async (req, res) => {
  try {
    const roles = await Role.find()
      .sort({ createdAt: -1, _id: -1 })
      .populate({
        path: "permissions",
        options: {
          sort: { name: 1 },
        },
      });

    res.json(roles);
  } catch (error) {
    console.error("GET ROLES ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE ROLE
// =====================================================

exports.createRole = async (req, res) => {
  try {
    const role = await Role.create({
      name: req.body.name,
      description: req.body.description,
      permissions: req.body.permissions,
    });

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "CREATE",

      entity: "Role",

      entityId: role._id,

      userId: req.user.id,

      description: `تم إنشاء الصلاحية ${role.name || "غير محددة"}.`,

      oldData: null,

      newData: {
        name: role.name,
        description: role.description,
        permissions: role.permissions,
      },
    });

    res.status(201).json(role);
  } catch (error) {
    console.error("CREATE ROLE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE ROLE
// =====================================================

exports.updateRole = async (req, res) => {
  try {
    // =================================================
    // GET OLD ROLE
    // =================================================

    const oldRole = await Role.findById(req.params.id);

    if (!oldRole) {
      return res.status(404).json({
        message: "Role not found",
      });
    }

    // =================================================
    // UPDATE
    // =================================================

    const role = await Role.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPDATE",

      entity: "Role",

      entityId: role._id,

      userId: req.user.id,

      description: `تم تحديث الصلاحية ${role.name || "غير محددة"}.`,

      oldData: {
        name: oldRole.name,
        description: oldRole.description,
        permissions: oldRole.permissions,
      },

      newData: {
        name: role.name,
        description: role.description,
        permissions: role.permissions,
      },
    });

    res.json(role);
  } catch (error) {
    console.error("UPDATE ROLE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE ROLE
// =====================================================

exports.deleteRole = async (req, res) => {
  try {
    // =================================================
    // GET ROLE BEFORE DELETE
    // =================================================

    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).json({
        message: "Role not found",
      });
    }

    // =================================================
    // SAVE OLD DATA
    // =================================================

    const oldData = {
      name: role.name,
      description: role.description,
      permissions: role.permissions,
    };

    // =================================================
    // DELETE
    // =================================================

    await Role.findByIdAndDelete(role._id);

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "DELETE",

      entity: "Role",

      entityId: role._id,

      userId: req.user.id,

      description: `تم حذف الصلاحية ${role.name || "غير محددة"}.`,

      oldData,

      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Role deleted",
    });
  } catch (error) {
    console.error("DELETE ROLE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};