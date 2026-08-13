const Role = require("../models/Role");

// GET ROLES
exports.getRoles = async (req, res) => {
  try {
    const roles = await Role.find().populate("permissions");

    res.json(roles);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// CREATE ROLE
exports.createRole = async (req, res) => {
  try {
    const role = await Role.create({
      name: req.body.name,

      description: req.body.description,

      permissions: req.body.permissions,
    });

    res.status(201).json(role);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE ROLE
exports.updateRole = async (req, res) => {
  try {
    const role = await Role.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(role);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE ROLE
exports.deleteRole = async (req, res) => {
  try {
    await Role.findByIdAndDelete(req.params.id);

    res.json({
      message: "Role deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
