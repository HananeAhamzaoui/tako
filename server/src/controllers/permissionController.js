
const Permission = require("../models/Permission");

// GET ALL PERMISSIONS
exports.getPermissions = async (req, res) => {
  try {
    const permissions = await Permission.find().sort({ name: 1 });

    res.json(permissions);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
