// src/utils/testMigration.js
// Run this in browser console to migrate existing data

import { setupMultiShopDatabase } from "./setupDatabase";

// Function to run migration
export const runMigration = async () => {
  try {
    console.log("Starting database migration...");
    const result = await setupMultiShopDatabase();
    console.log("Migration result:", result);

    if (result.defaultShopId) {
      console.log(`✅ Migration complete!`);
      console.log(`Default shop created: ${result.defaultShopId}`);
      console.log(
        `Shop URL: ${window.location.origin}/shop/${result.defaultShopId}`
      );
    }

    return result;
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
};

// Auto-run migration when imported
// runMigration();
