require("dotenv").config();

const connectDB = require("./src/config/database");

const Permission = require("./src/models/Permission");
const Role = require("./src/models/Role");

async function giveAdminAllPermissions() {
  try {
    // Connect to MongoDB
    await connectDB();

    // Get all permissions
    const allPermissions = await Permission.find();

    console.log(`Found ${allPermissions.length} permissions`);

    // Update Administrator role
    const role = await Role.findOneAndUpdate(
      {
        name: "Administrator",
      },
      {
        permissions: allPermissions.map((permission) => permission._id),
      },
      {
        returnDocument: "after",
      },
    );

    if (!role) {
      console.log("Administrator role not found.");
      process.exit(1);
    }

    console.log("Administrator updated successfully.");
    console.log(
      `Administrator now has ${role.permissions.length} permissions.`,
    );

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

giveAdminAllPermissions();
