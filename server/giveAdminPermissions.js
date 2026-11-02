
require("dotenv").config();

const bcrypt = require("bcryptjs");

const connectDB = require("./src/config/database");

const Permission = require("./src/models/Permission");
const Role = require("./src/models/Role");
const User = require("./src/models/User");

const seedPermissions = require("./src/seeders/permissionsSeeder");

// =====================================================
// INITIAL ADMIN CONFIGURATION
// =====================================================

const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

// =====================================================
// SETUP DATABASE
// =====================================================

async function setupDatabase() {
  try {
    if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
      throw new Error(
        "ADMIN_USERNAME and ADMIN_PASSWORD must be defined in .env",
      );
    }

    // =====================================================
    // 1. CONNECT TO MONGODB
    // =====================================================

    await connectDB();

    console.log("Connected to MongoDB.");

    // =====================================================
    // 2. CREATE ALL PERMISSIONS
    // =====================================================

    await seedPermissions();

    const allPermissions = await Permission.find();

    console.log(
      `Found ${allPermissions.length} permissions.`,
    );

    // =====================================================
    // 3. CREATE OR UPDATE ADMINISTRATOR ROLE
    // =====================================================

    let adminRole = await Role.findOne({
      name: "Administrator",
    });

    if (!adminRole) {
      adminRole = await Role.create({
        name: "Administrator",
        description: "Full access to all system features",
        permissions: allPermissions.map(
          (permission) => permission._id,
        ),
      });

      console.log("Administrator role created.");
    } else {
      adminRole.permissions = allPermissions.map(
        (permission) => permission._id,
      );

      await adminRole.save();

      console.log("Administrator role updated.");
    }

    console.log(
      `Administrator has ${adminRole.permissions.length} permissions.`,
    );

    // =====================================================
    // 4. CREATE ADMIN USER
    // =====================================================

    let adminUser = await User.findOne({
      username: ADMIN_USERNAME,
    });

    if (!adminUser) {
      const hashedPassword = await bcrypt.hash(
        ADMIN_PASSWORD,
        12,
      );

      adminUser = await User.create({
        username: ADMIN_USERNAME,
        password: hashedPassword,
        role: adminRole._id,
      });

      console.log("Admin user created successfully.");
    } else {
      // Update the role only.
      // Keep the existing password unchanged.
      adminUser.role = adminRole._id;

      await adminUser.save();

      console.log(
        "Existing admin user assigned Administrator role.",
      );
    }

    // =====================================================
    // 5. DONE
    // =====================================================

    console.log("");
    console.log("==================================");
    console.log(" DATABASE SETUP COMPLETED");
    console.log("==================================");
    console.log(`Permissions: ${allPermissions.length}`);
    console.log(`Role: ${adminRole.name}`);
    console.log(`Username: ${adminUser.username}`);
    console.log("==================================");

    process.exit(0);
  } catch (error) {
    console.error("Database setup failed:", error);
    process.exit(1);
  }
}

setupDatabase();
