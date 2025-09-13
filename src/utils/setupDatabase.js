// src/utils/setupDatabase.js
import { initializeDatabase } from "./dbInit";
import { checkMigrationStatus, performFullMigration } from "./dataMigration";

// Main setup function for multi-shop database
export const setupMultiShopDatabase = async () => {
  try {
    console.log("Setting up multi-shop database...");

    // Initialize platform settings and collections
    await initializeDatabase();
    console.log("✅ Platform settings initialized");

    // Check if migration is needed
    const migrationStatus = await checkMigrationStatus();
    console.log("Migration status:", migrationStatus);

    if (migrationStatus.migrationNeeded) {
      console.log("🔄 Migration needed - starting data migration...");
      const migrationResult = await performFullMigration();
      console.log("✅ Migration completed:", migrationResult);
      return {
        initialized: true,
        migrated: true,
        defaultShopId: migrationResult.shopId,
        ...migrationResult,
      };
    } else {
      console.log("✅ No migration needed - database is ready");
      return {
        initialized: true,
        migrated: false,
        message: "Database already configured for multi-shop",
      };
    }
  } catch (error) {
    console.error("❌ Error setting up database:", error);
    throw error;
  }
};

// Quick setup for development
export const quickSetup = async () => {
  try {
    const result = await setupMultiShopDatabase();

    if (result.defaultShopId) {
      console.log(
        `🎉 Setup complete! Default shop created: ${result.defaultShopId}`
      );
      console.log(
        `📱 QR Code URL: ${window.location.origin}/shop/${result.defaultShopId}`
      );
      console.log(
        `🏪 Shop Dashboard: ${window.location.origin}/dashboard/${result.defaultShopId}`
      );
    }

    return result;
  } catch (error) {
    console.error("Setup failed:", error);
    throw error;
  }
};
