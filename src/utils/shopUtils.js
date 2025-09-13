// src/utils/shopUtils.js
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

// Generate unique shop ID
export const generateShopId = () => {
  return "shop-" + Math.random().toString(36).substr(2, 9);
};

// Generate unique order code
export const generateOrderCode = () => {
  return "#" + Math.random().toString(36).substr(2, 6).toUpperCase();
};

// Shop validation and access
export const validateShopAccess = async (shopId) => {
  try {
    const shopDoc = await getDoc(doc(db, "shops", shopId));

    if (!shopDoc.exists()) {
      throw new Error("SHOP_NOT_FOUND");
    }

    const shopData = shopDoc.data();

    if (shopData.registration?.status !== "approved") {
      throw new Error("SHOP_NOT_APPROVED");
    }

    if (!shopData.settings?.isOpen) {
      throw new Error("SHOP_CLOSED");
    }

    return shopData;
  } catch (error) {
    throw error;
  }
};

// Get shop information
export const getShopInfo = async (shopId) => {
  try {
    const shopDoc = await getDoc(doc(db, "shops", shopId));
    if (!shopDoc.exists()) {
      throw new Error("Shop not found");
    }
    return { id: shopDoc.id, ...shopDoc.data() };
  } catch (error) {
    console.error("Error fetching shop info:", error);
    throw error;
  }
};

// Get shop-specific menu items
export const getShopMenu = async (shopId) => {
  try {
    const menuRef = collection(db, "shops", shopId, "menuItems");
    const menuSnapshot = await getDocs(
      query(menuRef, orderBy("category"), orderBy("name"))
    );
    return menuSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error fetching shop menu:", error);
    throw error;
  }
};

// Get shop-specific orders
export const getShopOrders = async (shopId, status = null) => {
  try {
    const ordersRef = collection(db, "shops", shopId, "orders");
    let q = query(ordersRef, orderBy("createdAt", "desc"));

    if (status) {
      q = query(
        ordersRef,
        where("status", "==", status),
        orderBy("createdAt", "desc")
      );
    }

    const ordersSnapshot = await getDocs(q);
    return ordersSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error fetching shop orders:", error);
    throw error;
  }
};

// Create new shop order
export const createShopOrder = async (shopId, orderData) => {
  try {
    const ordersRef = collection(db, "shops", shopId, "orders");
    const orderCode = generateOrderCode();

    const order = {
      ...orderData,
      orderCode,
      shopId,
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(ordersRef, order);
    return { id: docRef.id, orderCode, ...order };
  } catch (error) {
    console.error("Error creating shop order:", error);
    throw error;
  }
};

// Update order status
export const updateOrderStatus = async (shopId, orderId, status) => {
  try {
    const orderRef = doc(db, "shops", shopId, "orders", orderId);
    await updateDoc(orderRef, {
      status,
      updatedAt: serverTimestamp(),
      ...(status === "completed" && { completedAt: serverTimestamp() }),
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    throw error;
  }
};

// Add menu item to shop
export const addShopMenuItem = async (shopId, itemData) => {
  try {
    const menuRef = collection(db, "shops", shopId, "menuItems");
    const item = {
      ...itemData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(menuRef, item);
    return { id: docRef.id, ...item };
  } catch (error) {
    console.error("Error adding menu item:", error);
    throw error;
  }
};

// Update menu item
export const updateShopMenuItem = async (shopId, itemId, updates) => {
  try {
    const itemRef = doc(db, "shops", shopId, "menuItems", itemId);
    await updateDoc(itemRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error updating menu item:", error);
    throw error;
  }
};

// Error handling utilities
export const getShopErrorMessage = (error) => {
  const errorMessages = {
    SHOP_NOT_FOUND: "Shop not found. Please check the QR code and try again.",
    SHOP_NOT_APPROVED: "This shop is pending approval. Please contact support.",
    SHOP_CLOSED: "This shop is currently closed. Please check back later.",
    ITEM_OUT_OF_STOCK: "Some items are no longer available.",
    ORDER_LIMIT_EXCEEDED: "Shop is at capacity. Please try again later.",
    INVALID_ORDER_DATA: "Please check your order details and try again.",
  };

  return (
    errorMessages[error.message] ||
    "An unexpected error occurred. Please try again."
  );
};
