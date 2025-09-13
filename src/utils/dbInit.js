// src/utils/dbInit.js
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../firebase";

// Initialize database collections and sample data
export const initializeDatabase = async () => {
  try {
    const batch = writeBatch(db);

    // Create platform settings
    const settingsRef = doc(db, "settings", "platform");
    batch.set(settingsRef, {
      registrationEnabled: true,
      maintenanceMode: false,
      supportContact: "support@platform.com",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Create sample admin user data structure (for reference)
    const adminRef = doc(db, "users", "admin-sample");
    batch.set(adminRef, {
      email: "admin@platform.com",
      role: "admin",
      profile: {
        name: "Platform Admin",
        phone: "+91-9999999999",
      },
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Error initializing database:", error);
    throw error;
  }
};

// Migrate existing data to new shop structure
export const migrateExistingData = async (shopId = "shop-default") => {
  try {
    const batch = writeBatch(db);

    // Create default shop for existing data
    const shopRef = doc(db, "shops", shopId);
    batch.set(shopRef, {
      info: {
        name: "Bunkers Bell Cafe",
        address: "Default Location",
        phone: "+91-9876543210",
        email: "owner@bunkerbell.com",
        description: "Original cafe location",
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
      qrCode: `${window.location.origin}/shop/${shopId}`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    console.log(`Default shop ${shopId} created successfully`);
    return shopId;
  } catch (error) {
    console.error("Error migrating existing data:", error);
    throw error;
  }
};

// Create shop registration
export const createShopRegistration = async (shopData) => {
  try {
    const shopId = "shop-" + Math.random().toString(36).substr(2, 9);

    // Create pending shop registration
    const pendingRef = doc(db, "pendingShops", shopId);
    await setDoc(pendingRef, {
      shopId,
      shopData: {
        info: shopData.info,
        registration: {
          status: "pending",
          submittedAt: serverTimestamp(),
          documents: shopData.documents || {},
          verificationNotes: "",
        },
        settings: {
          isOpen: false,
          openingHours: shopData.openingHours || {},
          acceptingOrders: false,
          maxOrdersPerHour: 50,
        },
      },
      submittedAt: serverTimestamp(),
      status: "pending",
    });

    return shopId;
  } catch (error) {
    console.error("Error creating shop registration:", error);
    throw error;
  }
};

// Approve shop registration
export const approveShopRegistration = async (registrationId) => {
  try {
    // Get pending registration
    const pendingRef = doc(db, "pendingShops", registrationId);
    const pendingDoc = await getDoc(pendingRef);

    if (!pendingDoc.exists()) {
      throw new Error("Registration not found");
    }

    const registrationData = pendingDoc.data();
    const shopId = registrationData.shopId;
    const shopData = registrationData.shopData;

    // Create Firebase Auth account for shop owner
    const tempPassword = `Shop${shopId}@123`; // Temporary password
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      shopData.info.email,
      tempPassword
    );
    const userId = userCredential.user.uid;

    const batch = writeBatch(db);

    // Create shop owner record
    const shopOwnerRef = doc(db, "shopOwners", userId);
    batch.set(shopOwnerRef, {
      shopId: shopId,
      email: shopData.info.email,
      name: shopData.info.ownerName,
      phone: shopData.info.phone,
      status: "approved",
      createdAt: serverTimestamp(),
    });

    // Create approved shop
    const shopRef = doc(db, "shops", shopId);
    batch.set(shopRef, {
      ...shopData,
      ownerId: userId,
      registration: {
        ...shopData.registration,
        status: "approved",
        approvedAt: serverTimestamp(),
      },
      settings: {
        ...shopData.settings,
        isOpen: true,
        acceptingOrders: true,
      },
      qrCode: `${window.location.origin}/shop/${shopId}`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Update pending registration status
    batch.update(pendingRef, {
      status: "approved",
      approvedAt: serverTimestamp(),
      ownerId: userId,
    });

    await batch.commit();

    // Sign out the admin (since we just created account)
    await auth.signOut();

    return { shopId, tempPassword, email: shopData.info.email };
  } catch (error) {
    console.error("Error approving shop registration:", error);
    throw error;
  }
};
