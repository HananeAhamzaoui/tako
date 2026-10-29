const Permission = require("../models/Permission");
const Role = require("../models/Role");

// =====================================================
// PERMISSION DEFINITIONS
// =====================================================

const modules = [
  { module: "Accounts", singular: "Account" },
  { module: "Audit Logs", singular: "Audit Log" },
  { module: "Customers", singular: "Customer" },
  { module: "Hotels", singular: "Hotel" },
  { module: "Passports", singular: "Passport" },
  { module: "Payments", singular: "Payment" },
  { module: "Programs", singular: "Program" },
  { module: "Receipts", singular: "Receipt" },
  { module: "Reservations", singular: "Reservation" },
  { module: "Roles", singular: "Role" },
  { module: "Rooms", singular: "Room" },
  { module: "Sources", singular: "Source" },
  { module: "Tickets", singular: "Ticket" },
  { module: "Trips", singular: "Trip" },
  { module: "Users", singular: "User" },
  { module: "Visas", singular: "Visa" },
];

const operations = [
  {
    action: "create",
    name: (singular) => `Create ${singular}`,
  },
  {
    action: "read",
    name: (singular, module) =>
      module === "Audit Logs" ||
        module === "Accounts" ||
        module === "Customers" ||
        module === "Hotels" ||
        module === "Passports" ||
        module === "Payments" ||
        module === "Programs" ||
        module === "Receipts" ||
        module === "Reservations" ||
        module === "Roles" ||
        module === "Rooms" ||
        module === "Sources" ||
        module === "Tickets" ||
        module === "Trips" ||
        module === "Users" ||
        module === "Visas"
        ? `View ${module}`
        : `View ${singular}`,
  },
  {
    action: "update",
    name: (singular) => `Update ${singular}`,
  },
  {
    action: "delete",
    name: (singular) => `Delete ${singular}`,
  },
];

const permissions = modules.flatMap(({ module, singular }) =>
  operations.map(({ action, name }) => ({
    key: `${module === "Audit Logs" ? "auditLogs" : module.toLowerCase()}.${action}`,
    name: name(singular, module),
    module,
  })),
);

// Special customer permissions
permissions.push(
  {
    key: "customers.deleteAny",
    name: "Delete Any Customer",
    module: "Customers",
  },
  {
    key: "customers.updateAny",
    name: "Update Any Customer",
    module: "Customers",
  },
);

// Permissions management
permissions.push(
  {
    key: "permissions.read",
    name: "View Permissions",
    module: "Permissions",
  },
  {
    key: "permissions.update",
    name: "Manage Permissions",
    module: "Permissions",
  },
);

// =====================================================
// SEED PERMISSIONS
// =====================================================

async function seedPermissions() {
  try {
    console.log("Checking permissions...");

    for (const permission of permissions) {
      await Permission.updateOne(
        { key: permission.key },
        {
          $setOnInsert: {
            name: permission.name,
            module: permission.module,
          },
        },
        { upsert: true },
      );
    }

    const allPermissions = await Permission.find();

    console.log(
      `Permissions ready: ${allPermissions.length} permissions found.`,
    );

    // Give Administrator all permissions
    const adminRole = await Role.findOne({ name: "Administrator" });

    if (!adminRole) {
      console.warn(
        'Administrator role not found. Permissions were seeded, but the role was not updated.',
      );
      return;
    }

    adminRole.permissions = allPermissions.map(
      (permission) => permission._id,
    );

    await adminRole.save();

    console.log(
      `Administrator updated with ${allPermissions.length} permissions.`,
    );
  } catch (error) {
    console.error("Error seeding permissions:", error);
    throw error;
  }
}

module.exports = seedPermissions;