const User = require("../models/User");
const bcrypt = require("bcrypt");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL USERS
// =====================================================

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().populate({
      path: "role",
      populate: {
        path: "permissions",
      },
    });

    res.json(users);
  } catch (error) {
    console.error("GET USERS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE USER
// =====================================================

exports.createUser = async (req, res) => {
  try {
    const { username, password, role } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      username,
      password: hashedPassword,
      role,
    });

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "CREATE",

      entity: "User",

      entityId: user._id,

      userId: req.user.id,

      description: `Created user ${user.username}`,

      oldData: null,

      newData: {
        _id: user._id,
        username: user.username,
        role: user.role,
      },
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json(user);
  } catch (error) {
    console.error("CREATE USER ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE USER
// =====================================================

exports.updateUser = async (req, res) => {
  try {
    const { username, password, role } = req.body;

    // =================================================
    // GET OLD USER
    // =================================================

    const oldUser = await User.findById(req.params.id);

    if (!oldUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // =================================================
    // OLD DATA
    // =================================================
    // Password is intentionally excluded.
    // =================================================

    const oldData = {
      _id: oldUser._id,
      username: oldUser.username,
      role: oldUser.role,
    };

    // =================================================
    // UPDATE DATA
    // =================================================

    const updateData = {
      username,
      role,
    };

    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    // =================================================
    // UPDATE USER
    // =================================================

    const user = await User.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    // =================================================
    // NEW DATA
    // =================================================
    // Password is intentionally excluded.
    // =================================================

    const newData = {
      _id: user._id,
      username: user.username,
      role: user.role,
    };

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPDATE",

      entity: "User",

      entityId: user._id,

      userId: req.user.id,

      description: `Updated user ${user.username}`,

      oldData,

      newData,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json(user);
  } catch (error) {
    console.error("UPDATE USER ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE USER
// =====================================================

exports.deleteUser = async (req, res) => {
  try {
    // =================================================
    // GET USER FIRST
    // =================================================

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // =================================================
    // OLD DATA
    // =================================================
    // Password is intentionally excluded.
    // =================================================

    const oldData = {
      _id: user._id,
      username: user.username,
      role: user.role,
    };

    // =================================================
    // DELETE USER
    // =================================================

    await User.findByIdAndDelete(req.params.id);

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "DELETE",

      entity: "User",

      entityId: user._id,

      userId: req.user.id,

      description: `Deleted user ${user.username}`,

      oldData,

      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "User deleted",
    });
  } catch (error) {
    console.error("DELETE USER ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
