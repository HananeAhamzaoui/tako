const User = require("../models/User");
const Role = require("../models/Role");
const Permission = require("../models/Permission");

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username })
      .select("+password")
      .populate({
        path: "role",
        populate: {
          path: "permissions",
        },
      });

    if (!user) {
      return res.status(404).json({
        message: "اسم المستخدم غير موجود",
      });
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({
        message: "كلمة المرور غير صحيحة",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
        role: user.role.name,
        agencyId: user.agencyId,
        permissions: user.role.permissions.map((p) => p.key),
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "30d",
      },
    );

    res.json({
      token,

      user: {
        _id: user._id,
        username: user.username,
        role: user.role.name,
        permissions: user.role.permissions.map((p) => p.key),
      },
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "حدث خطأ في الخادم",
    });
  }
};