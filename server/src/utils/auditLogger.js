const AuditLog = require("../models/AuditLog");

const logAudit = async ({
  action,
  entity,
  entityId,
  userId,
  description = "",
  oldData = null,
  newData = null,
}) => {
  try {
    if (!userId) {
      console.warn("AUDIT LOG: Missing userId");
      return null;
    }

    const auditLog = await AuditLog.create({
      action,
      entity,
      entityId,
      userId,
      description,
      oldData,
      newData,
    });

    return auditLog;
  } catch (error) {
    console.error("AUDIT LOG ERROR:", error);

    return null;
  }
};

module.exports = logAudit;
