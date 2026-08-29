const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    // =====================================================
    // ACTION
    // =====================================================

    action: {
      type: String,
      enum: ["CREATE", "UPDATE", "DELETE", "UPLOAD"],
      required: true,
    },

    // =====================================================
    // ENTITY
    // =====================================================

    entity: {
      type: String,
      required: true,
      trim: true,
    },

    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    // =====================================================
    // USER
    // =====================================================

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // =====================================================
    // DESCRIPTION
    // =====================================================

    description: {
      type: String,
      default: "",
      trim: true,
    },

    // =====================================================
    // DATA BEFORE / AFTER
    // =====================================================

    oldData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    newData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("AuditLog", auditLogSchema);
