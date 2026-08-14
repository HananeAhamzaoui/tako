const mongoose = require("mongoose");

const permissionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
    },

    name: String,

    module: String,
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Permission", permissionSchema);
