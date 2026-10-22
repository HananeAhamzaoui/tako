
const User = require("../models/User");
const bcrypt = require("bcrypt");

const logAudit = require("../utils/auditLogger");

// =====================================================
// HELPERS
// =====================================================

const normalizeUsername = (username) => {
  if (typeof username !== "string") {
    return "";
  }

  return username.trim().toLowerCase();
};

// =====================================================
// GET ALL USERS
// =====================================================

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().populate({
      path: "role",
      populate: {
        path: "permissions",
        options: {
          sort: { name: 1 },
        },
      },
    });

    res.json(users);
  } catch (error) {
    console.error("GET USERS ERROR:", error);

    res.status(500).json({
      message: "حدث خطأ أثناء تحميل المستخدمين.",
    });
  }
};

// =====================================================
// CREATE USER
// =====================================================

exports.createUser = async (req, res) => {
  try {
    const { username, password, role } = req.body;

    // Validate username
    if (typeof username !== "string" || !username.trim()) {
      return res.status(400).json({
        message: "اسم المستخدم مطلوب.",
      });
    }

    // Validate password
    if (typeof password !== "string" || !password) {
      return res.status(400).json({
        message: "كلمة المرور مطلوبة.",
      });
    }

    const cleanUsername = username.trim();
    const normalizedUsername = normalizeUsername(cleanUsername);

    // Check duplicate username (case-insensitive and trim spaces)
    const existingUsers = await User.find({
      username: { $type: "string" },
    }).select("username");

    const usernameExists = existingUsers.some(
      (existingUser) =>
        normalizeUsername(existingUser.username) === normalizedUsername
    );

    if (usernameExists) {
      return res.status(409).json({
        message: "اسم المستخدم موجود بالفعل. اختر اسم مستخدم آخر.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      username: cleanUsername,
      password: hashedPassword,
      role,
    });

    // Audit log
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

    res.status(201).json(user);
  } catch (error) {
    console.error("CREATE USER ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "اسم المستخدم موجود بالفعل. اختر اسم مستخدم آخر.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    res.status(500).json({
      message: "حدث خطأ أثناء إنشاء المستخدم.",
    });
  }
};

// =====================================================
// UPDATE USER
// =====================================================

exports.updateUser = async (req, res) => {
  try {
    const { username, password, role } = req.body;

    // Get old user
    const oldUser = await User.findById(req.params.id);

    if (!oldUser) {
      return res.status(404).json({
        message: "المستخدم غير موجود.",
      });
    }

    // Validate username if provided
    if (
      username !== undefined &&
      (typeof username !== "string" || !username.trim())
    ) {
      return res.status(400).json({
        message: "اسم المستخدم مطلوب.",
      });
    }

    // Check whether another user has the same username
    if (username !== undefined) {
      const cleanUsername = username.trim();
      const normalizedUsername = normalizeUsername(cleanUsername);

      const otherUsers = await User.find({
        _id: { $ne: oldUser._id },
        username: { $type: "string" },
      }).select("username");

      const usernameExists = otherUsers.some(
        (existingUser) =>
          normalizeUsername(existingUser.username) === normalizedUsername
      );

      if (usernameExists) {
        return res.status(409).json({
          message: "اسم المستخدم مستخدم من قبل حساب آخر.",
        });
      }
    }

    // Save old data for audit
    const oldData = {
      _id: oldUser._id,
      username: oldUser.username,
      role: oldUser.role,
    };

    // Prepare update data
    const updateData = {};

    if (username !== undefined) {
      updateData.username = username.trim();
    }

    if (role !== undefined) {
      updateData.role = role;
    }

    // Update password only if provided
    if (typeof password === "string" && password.length > 0) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    // Update user
    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!user) {
      return res.status(404).json({
        message: "المستخدم غير موجود.",
      });
    }

    // Save new data for audit
    const newData = {
      _id: user._id,
      username: user.username,
      role: user.role,
    };

    // Audit log
    await logAudit({
      action: "UPDATE",
      entity: "User",
      entityId: user._id,
      userId: req.user.id,
      description: `Updated user ${user.username}`,
      oldData,
      newData,
    });

    res.json(user);
  } catch (error) {
    console.error("UPDATE USER ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "اسم المستخدم مستخدم من قبل حساب آخر.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    res.status(500).json({
      message: "حدث خطأ أثناء تعديل المستخدم.",
    });
  }
};

// =====================================================
// DELETE USER
// =====================================================

exports.deleteUser = async (req, res) => {
  try {
    // Get user
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "المستخدم غير موجود.",
      });
    }

    // Save old data for audit
    const oldData = {
      _id: user._id,
      username: user.username,
      role: user.role,
    };

    // Delete user
    await User.findByIdAndDelete(req.params.id);

    // Audit log
    await logAudit({
      action: "DELETE",
      entity: "User",
      entityId: user._id,
      userId: req.user.id,
      description: `Deleted user ${user.username}`,
      oldData,
      newData: null,
    });

    res.json({
      message: "تم حذف المستخدم بنجاح.",
    });
  } catch (error) {
    console.error("DELETE USER ERROR:", error);

    res.status(500).json({
      message: "حدث خطأ أثناء حذف المستخدم.",
    });
  }
};
