// src/utils/dataMigration.js
import {
  collection,
  doc,
  getDocs,
  writeBatch,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { generateOrderCode } from "./shopUtils";

// Migrate existing menu items to shop-specific structure
export const migrateMenuItems = async (targetShopId = "shop-default") => {
  try {
    console.log("Starting menu items migration...");

    // Get existing menu items
    const menuSnapshot = await getDocs(collection(db, "menuItems"));

    if (menuSnapshot.empty) {
      console.log("No existing menu items to migrate");
      return;
    }

    const batch = writeBatch(db);
    let migratedCount = 0;

    menuSnapshot.docs.forEach((menuDoc) => {
      const menuData = menuDoc.data();

      // Create new menu item in shop-specific collection
      const newMenuRef = doc(
        db,
        "shops",
        targetShopId,
        "menuItems",
        menuDoc.id
      );
      batch.set(newMenuRef, {
        ...menuData,
        migratedFrom: "legacy",
        migratedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      migratedCount++;
    });

    await batch.commit();
    console.log(
      `Successfully migrated ${migratedCount} menu items to shop ${targetShopId}`
    );

    return migratedCount;
  } catch (error) {
    console.error("Error migrating menu items:", error);
    throw error;
  }
};

// Migrate existing orders to shop-specific structure
export const migrateOrders = async (targetShopId = "shop-default") => {
  try {
    console.log("Starting orders migration...");

    // Get existing orders
    const ordersSnapshot = await getDocs(collection(db, "orders"));

    if (ordersSnapshot.empty) {
      console.log("No existing orders to migrate");
      return;
    }

    const batch = writeBatch(db);
    let migratedCount = 0;

    ordersSnapshot.docs.forEach((orderDoc) => {
      const orderData = orderDoc.data();

      // Generate order code if not exists
      const orderCode = orderData.orderCode || generateOrderCode();

      // Create new order in shop-specific collection
      const newOrderRef = doc(db, "shops", targetShopId, "orders", orderDoc.id);
      batch.set(newOrderRef, {
        ...orderData,
        orderCode,
        shopId: targetShopId,
        migratedFrom: "legacy",
        migratedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      migratedCount++;
    });

    await batch.commit();
    console.log(
      `Successfully migrated ${migratedCount} orders to shop ${targetShopId}`
    );

    return migratedCount;
  } catch (error) {
    console.error("Error migrating orders:", error);
    throw error;
  }
};

// Complete migration process
export const performFullMigration = async () => {
  try {
    console.log("Starting full data migration...");

    const defaultShopId = "shop-default";

    // Create default shop
    const shopRef = doc(db, "shops", defaultShopId);
    await setDoc(shopRef, {
      info: {
        name: "Bunkers Bell Cafe",
        address: "Main Location",
        phone: "+91-9876543210",
        email: "owner@bunkerbell.com",
        description: "Original cafe location - migrated from legacy system",
      },
      registration: {
        status: "approved",
        submittedAt: serverTimestamp(),
        approvedAt: serverTimestamp(),
        documents: {},
        verificationNotes: "Migrated from existing system",
      },
      settings: {
        isOpen: true,
        openingHours: {
          monday: { open: "09:00", close: "22:00" },
          tuesday: { open: "09:00", close: "22:00" },
          wednesday: { open: "09:00", close: "22:00" },
          thursday: { open: "09:00", close: "22:00" },
          friday: { open: "09:00", close: "22:00" },
          saturday: { open: "09:00", close: "22:00" },
          sunday: { open: "10:00", close: "21:00" },
        },
        acceptingOrders: true,
        maxOrdersPerHour: 50,
      },
      qrCode: `${window.location.origin}/shop/${defaultShopId}`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    console.log(`Created default shop: ${defaultShopId}`);

    // Migrate menu items
    const menuCount = await migrateMenuItems(defaultShopId);

    // Migrate orders
    const orderCount = await migrateOrders(defaultShopId);

    console.log("Migration completed successfully!");
    console.log(`- Shop created: ${defaultShopId}`);
    console.log(`- Menu items migrated: ${menuCount}`);
    console.log(`- Orders migrated: ${orderCount}`);

    return {
      shopId: defaultShopId,
      menuItemsMigrated: menuCount,
      ordersMigrated: orderCount,
    };
  } catch (error) {
    console.error("Error during full migration:", error);
    throw error;
  }
};

// Check if migration is needed
export const checkMigrationStatus = async () => {
  try {
    // Check if shops collection exists and has data
    const shopsSnapshot = await getDocs(collection(db, "shops"));
    const hasShops = !shopsSnapshot.empty;

    // Check if legacy collections exist
    const menuSnapshot = await getDocs(collection(db, "menuItems"));
    const ordersSnapshot = await getDocs(collection(db, "orders"));

    const hasLegacyMenu = !menuSnapshot.empty;
    const hasLegacyOrders = !ordersSnapshot.empty;

    return {
      migrationNeeded: !hasShops && (hasLegacyMenu || hasLegacyOrders),
      hasShops,
      hasLegacyMenu,
      hasLegacyOrders,
      legacyMenuCount: menuSnapshot.size,
      legacyOrderCount: ordersSnapshot.size,
    };
  } catch (error) {
    console.error("Error checking migration status:", error);
    return {
      migrationNeeded: false,
      error: error.message,
    };
  }
};
