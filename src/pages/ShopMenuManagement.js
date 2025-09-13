// src/pages/ShopMenuManagement.js
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  collection,
  onSnapshot,
  doc,
  deleteDoc,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  addShopMenuItem,
  updateShopMenuItem,
  getShopInfo,
} from "../utils/shopUtils";
import {
  FiSearch as Search,
  FiFilter as Filter,
  FiPlus as Plus,
  FiUser as User,
  FiCoffee as Coffee,
} from "react-icons/fi";
import {
  MdRestaurant as Utensils,
  MdShoppingBag as ShoppingBag,
} from "react-icons/md";

export default function ShopMenuManagement() {
  const { shopId } = useParams();
  const [shop, setShop] = useState(null);
  const [menu, setMenu] = useState([]);
  const [openSections, setOpenSections] = useState({});
  const [newItem, setNewItem] = useState({
    name: "",
    price: "",
    category: "",
    description: "",
    inStock: true,
  });
  const [search, setSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [showOutOfStock, setShowOutOfStock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recentlyAdded, setRecentlyAdded] = useState(null);

  // Force refresh menu items
  const forceRefreshMenu = useCallback(async () => {
    if (!shopId) return;

    try {
      setLoading(true);
      const menuRef = collection(db, "shops", shopId, "menuItems");
      const snapshot = await getDocs(menuRef);

      const menuItems = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        category: doc.data().category?.toLowerCase() || "general",
      }));

      menuItems.sort((a, b) => {
        if (a.category !== b.category) {
          return a.category.localeCompare(b.category);
        }
        return a.name.localeCompare(b.name);
      });

      setMenu(menuItems);
    } catch (error) {
      console.error("Error force refreshing menu:", error);
      alert(
        "Failed to refresh menu. Please check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  });

  // Fetch shop info
  useEffect(() => {
    const fetchShop = async () => {
      try {
        const shopData = await getShopInfo(shopId);
        setShop(shopData);
      } catch (error) {
        console.error("Error fetching shop:", error);
      }
    };

    if (shopId) {
      fetchShop();
    }
  }, [shopId]);

  // Fetch shop-specific menu items
  useEffect(() => {
    if (shopId) {
      const menuRef = collection(db, "shops", shopId, "menuItems");

      const unsubscribe = onSnapshot(
        menuRef,
        (snapshot) => {
          const menuItems = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            category: doc.data().category?.toLowerCase() || "general",
          }));

          menuItems.sort((a, b) => {
            if (a.category !== b.category) {
              return a.category.localeCompare(b.category);
            }
            return a.name.localeCompare(b.name);
          });

          setMenu(menuItems);
        },
        (error) => {
          console.error("Error listening to menu items:", error);
          forceRefreshMenu();
        }
      );

      return () => unsubscribe();
    }
  }, [forceRefreshMenu, shopId]);

  // Capitalize category for display
  const formatCategory = (cat) =>
    cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();

  // Get icon for item category
  const getItemIcon = (category) => {
    const cat = category?.toLowerCase() || "general";
    if (
      cat.includes("drink") ||
      cat.includes("juice") ||
      cat.includes("beverage")
    ) {
      return { icon: <Coffee size={20} color="#f59e0b" />, bg: "#fef3c7" };
    }
    if (cat.includes("food") || cat.includes("snack") || cat.includes("meal")) {
      return { icon: <Utensils size={20} color="#10b981" />, bg: "#d1fae5" };
    }
    return { icon: <ShoppingBag size={20} color="#6366f1" />, bg: "#e0e7ff" };
  };

  // Add new item
  const addItem = async () => {
    if (!newItem.name || !newItem.price || !newItem.category) {
      return alert("Please fill in name, price, and category!");
    }

    try {
      setLoading(true);
      const normalizedCategory = newItem.category.toLowerCase();

      const addedItem = await addShopMenuItem(shopId, {
        ...newItem,
        category: normalizedCategory,
        price: Number(newItem.price),
        inStock: true,
      });

      setTimeout(() => {
        forceRefreshMenu();
      }, 1000);

      setOpenSections((prev) => ({
        ...prev,
        [normalizedCategory]: true,
      }));

      setRecentlyAdded({
        name: newItem.name,
        category: normalizedCategory,
        price: newItem.price,
        timestamp: Date.now(),
      });

      setTimeout(() => setRecentlyAdded(null), 5000);

      setNewItem({
        name: "",
        price: "",
        category: "",
        description: "",
        inStock: true,
      });

      alert(
        `✅ Item added successfully!\n\n"${newItem.name}" has been added to ${normalizedCategory} category.\nPrice: ₹${newItem.price}`
      );
    } catch (error) {
      console.error("Error adding item:", error);
      alert("Failed to add item. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Update item price
  const updatePrice = async (id, price) => {
    try {
      await updateShopMenuItem(shopId, id, { price: Number(price) });
      alert("Price updated successfully!");
      setTimeout(() => {
        forceRefreshMenu();
      }, 500);
    } catch (error) {
      console.error("Error updating price:", error);
      alert("Failed to update price: " + error.message);
    }
  };

  // Update item description
  const updateDescription = async (id, description) => {
    try {
      await updateShopMenuItem(shopId, id, { description });
      alert("Description updated successfully!");
      setTimeout(() => {
        forceRefreshMenu();
      }, 500);
    } catch (error) {
      console.error("Error updating description:", error);
      alert("Failed to update description: " + error.message);
    }
  };

  // Toggle stock status
  const toggleStock = async (id, current, buttonElement) => {
    let button = buttonElement;
    try {
      if (button) {
        button.disabled = true;
        button.textContent = "Updating...";
      }

      await updateShopMenuItem(shopId, id, { inStock: !current });

      const message = !current
        ? "Item marked as available!"
        : "Item marked as out of stock!";
      alert(message);

      setTimeout(() => {
        forceRefreshMenu();
      }, 500);
    } catch (error) {
      console.error("Error updating stock:", error);
      alert("Failed to update stock status: " + error.message);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = current ? "✅ Mark In" : "📦 Mark Out";
      }
    }
  };

  // Delete item
  const deleteItem = async (id) => {
    if (window.confirm("Delete this item?")) {
      try {
        await deleteDoc(doc(db, "shops", shopId, "menuItems", id));
        alert("Item deleted successfully!");
      } catch (error) {
        console.error("Error deleting item:", error);
        alert("Failed to delete item.");
      }
    }
  };

  if (!shop) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f5f5f5",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            background: "white",
            padding: "40px",
            borderRadius: "20px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
          }}
        >
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f5f5f5",
        padding: "20px",
      }}
    >
      <div
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
          background: "white",
          borderRadius: "20px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "30px 40px",
            borderBottom: "1px solid #f0f0f0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <div
              style={{
                color: "#4ade80",
                fontSize: "24px",
                fontWeight: "bold",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Coffee size={28} />
              {shop.info?.name || "SHOP"}
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: "28px",
                fontWeight: "600",
                color: "#1f2937",
              }}
            >
              Menu Management
            </h1>
          </div>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              background: "#e5e7eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <User size={20} color="#6b7280" />
          </div>
        </div>

        {/* Add New Item Button */}
        <div style={{ padding: "30px 40px" }}>
          <button
            onClick={() =>
              setOpenSections((prev) => ({ ...prev, addNew: !prev.addNew }))
            }
            style={{
              width: "100%",
              background: "#4ade80",
              color: "white",
              border: "none",
              borderRadius: "12px",
              padding: "16px 24px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px",
              transition: "all 0.2s ease",
            }}
            onMouseOver={(e) => (e.target.style.background = "#22c55e")}
            onMouseOut={(e) => (e.target.style.background = "#4ade80")}
          >
            <Plus size={20} />
            Add New Item
          </button>
        </div>

        {/* Add New Item Form - Collapsible */}
        {openSections.addNew && (
          <div style={{ padding: "0 40px 30px" }}>
            <div
              style={{
                background: "#f9fafb",
                borderRadius: "12px",
                padding: "24px",
                border: "1px solid #e5e7eb",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "16px",
                  marginBottom: "16px",
                }}
              >
                <input
                  placeholder="Category"
                  value={newItem.category}
                  onChange={(e) =>
                    setNewItem({ ...newItem, category: e.target.value })
                  }
                  style={{
                    padding: "12px 16px",
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
                <input
                  placeholder="Item Name"
                  value={newItem.name}
                  onChange={(e) =>
                    setNewItem({ ...newItem, name: e.target.value })
                  }
                  style={{
                    padding: "12px 16px",
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
                <input
                  type="number"
                  placeholder="Price (₹)"
                  value={newItem.price}
                  onChange={(e) =>
                    setNewItem({ ...newItem, price: e.target.value })
                  }
                  style={{
                    padding: "12px 16px",
                    border: "1px solid #d1d5db",
                    borderRadius: "8px",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </div>
              <textarea
                placeholder="Description (Optional)"
                value={newItem.description}
                onChange={(e) =>
                  setNewItem({ ...newItem, description: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "1px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "14px",
                  outline: "none",
                  resize: "vertical",
                  minHeight: "80px",
                  marginBottom: "16px",
                }}
              />
              <button
                onClick={addItem}
                disabled={
                  loading ||
                  !newItem.name ||
                  !newItem.price ||
                  !newItem.category
                }
                style={{
                  background:
                    !newItem.name || !newItem.price || !newItem.category
                      ? "#9ca3af"
                      : "#4ade80",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "12px 24px",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor:
                    !newItem.name || !newItem.price || !newItem.category
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                {loading ? "Adding..." : "Add Item"}
              </button>
            </div>
          </div>
        )}

        {/* Recent Additions */}
        {menu.length > 0 && (
          <div style={{ padding: "0 40px 30px" }}>
            <h2
              style={{
                fontSize: "20px",
                fontWeight: "600",
                color: "#1f2937",
                marginBottom: "20px",
                textAlign: "center",
              }}
            >
              Recent Additions
            </h2>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              {menu
                .slice()
                .sort((a, b) => {
                  const aTime =
                    a.createdAt?.toDate?.() || a.createdAt?.seconds * 1000 || 0;
                  const bTime =
                    b.createdAt?.toDate?.() || b.createdAt?.seconds * 1000 || 0;
                  return new Date(bTime) - new Date(aTime);
                })
                .slice(-3)
                .reverse()
                .map((item, index) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "16px 20px",
                      background: "#f9fafb",
                      borderRadius: "12px",
                      border: "1px solid #f3f4f6",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        flex: 1,
                      }}
                    >
                      <div
                        style={{
                          width: "40px",
                          height: "40px",
                          borderRadius: "8px",
                          background: getItemIcon(item.category).bg,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {getItemIcon(item.category).icon}
                      </div>
                      <div>
                        <div
                          style={{
                            fontWeight: "500",
                            color: "#1f2937",
                            fontSize: "16px",
                          }}
                        >
                          {formatCategory(item.name)}
                        </div>
                        <div
                          style={{
                            fontSize: "14px",
                            color: "#6b7280",
                          }}
                        >
                          {formatCategory(item.category)} • ₹{item.price}
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: item.inStock ? "#22c55e" : "#ef4444",
                        fontWeight: "500",
                      }}
                    >
                      {item.inStock ? "✓ In Stock" : "✗ Out of Stock"}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Search and Filter Section */}
        <div style={{ padding: "0 40px 30px" }}>
          <h2
            style={{
              fontSize: "20px",
              fontWeight: "600",
              color: "#1f2937",
              marginBottom: "20px",
            }}
          >
            Search & Filter
          </h2>

          <div
            style={{
              display: "flex",
              gap: "15px",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <div style={{ position: "relative", flex: 1 }}>
              <Search
                size={20}
                color="#9ca3af"
                style={{
                  position: "absolute",
                  left: "16px",
                  top: "50%",
                  transform: "translateY(-50%)",
                }}
              />
              <input
                type="text"
                placeholder="Search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: "100%",
                  padding: "14px 16px 14px 48px",
                  border: "1px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "16px",
                  outline: "none",
                  background: "white",
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "15px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#4ade80",
              }}
            >
              <Coffee size={20} />
              <span style={{ fontSize: "16px", fontWeight: "500" }}>
                Starch & Filter
              </span>
            </div>

            <div
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: "#f97316",
              }}
            ></div>

            <div style={{ flex: 1 }}>
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "14px",
                  outline: "none",
                  background: "#f9fafb",
                }}
              />
            </div>

            <button
              onClick={() => setShowOutOfStock(!showOutOfStock)}
              style={{
                background: "#f97316",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "12px 24px",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Filter size={16} />
              Filter
            </button>
          </div>
        </div>

        {/* Menu Items Display */}
        {menu.length > 0 && (
          <div style={{ padding: "0 40px 40px" }}>
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "600",
                color: "#1f2937",
                marginBottom: "16px",
              }}
            >
              Menu Items ({menu.length})
            </h3>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              {menu
                .filter(
                  (item) =>
                    search === "" ||
                    item.name.toLowerCase().includes(search.toLowerCase()) ||
                    item.category.toLowerCase().includes(search.toLowerCase())
                )
                .filter((item) => (showOutOfStock ? !item.inStock : true))
                .map((item) => (
                  <React.Fragment key={item.id}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "12px 16px",
                        background: "#f9fafb",
                        borderRadius: "8px",
                        border: "1px solid #f3f4f6",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "6px",
                            background: getItemIcon(item.category).bg,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {getItemIcon(item.category).icon}
                        </div>
                        <div>
                          <div
                            style={{
                              fontWeight: "500",
                              color: "#1f2937",
                              fontSize: "14px",
                            }}
                          >
                            {formatCategory(item.name)}
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#6b7280",
                            }}
                          >
                            {formatCategory(item.category)} • ₹{item.price}
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <button
                          onClick={(e) =>
                            toggleStock(item.id, item.inStock, e.target)
                          }
                          style={{
                            background: item.inStock ? "#ef4444" : "#22c55e",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            padding: "6px 12px",
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          {item.inStock ? "Mark Out" : "Mark In"}
                        </button>
                        <button
                          onClick={() =>
                            setOpenSections((prev) => ({
                              ...prev,
                              [`edit_${item.id}`]: !prev[`edit_${item.id}`],
                            }))
                          }
                          style={{
                            background: "#3b82f6",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            padding: "6px 12px",
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteItem(item.id)}
                          style={{
                            background: "#ef4444",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            padding: "6px 12px",
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {/* Edit Form for Menu Item */}
                    {openSections[`edit_${item.id}`] && (
                      <div
                        style={{
                          marginTop: "8px",
                          padding: "16px",
                          background: "#f3f4f6",
                          borderRadius: "8px",
                          border: "1px solid #e5e7eb",
                        }}
                      >
                        <h4
                          style={{
                            margin: "0 0 12px 0",
                            fontSize: "14px",
                            fontWeight: "600",
                            color: "#1f2937",
                          }}
                        >
                          Edit: {formatCategory(item.name)}
                        </h4>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "12px",
                            marginBottom: "12px",
                          }}
                        >
                          <div>
                            <label
                              style={{
                                display: "block",
                                fontSize: "12px",
                                fontWeight: "500",
                                color: "#374151",
                                marginBottom: "4px",
                              }}
                            >
                              Price (₹)
                            </label>
                            <input
                              type="number"
                              defaultValue={item.price}
                              onBlur={(e) => {
                                if (e.target.value !== item.price.toString()) {
                                  updatePrice(item.id, e.target.value);
                                }
                              }}
                              style={{
                                width: "100%",
                                padding: "8px 12px",
                                border: "1px solid #d1d5db",
                                borderRadius: "6px",
                                fontSize: "14px",
                                outline: "none",
                              }}
                            />
                          </div>
                          <div>
                            <label
                              style={{
                                display: "block",
                                fontSize: "12px",
                                fontWeight: "500",
                                color: "#374151",
                                marginBottom: "4px",
                              }}
                            >
                              Stock Status
                            </label>
                            <select
                              value={item.inStock ? "in" : "out"}
                              onChange={(e) => {
                                const newStatus = e.target.value === "in";
                                if (newStatus !== item.inStock) {
                                  toggleStock(item.id, item.inStock, null);
                                }
                              }}
                              style={{
                                width: "100%",
                                padding: "8px 12px",
                                border: "1px solid #d1d5db",
                                borderRadius: "6px",
                                fontSize: "14px",
                                outline: "none",
                              }}
                            >
                              <option value="in">In Stock</option>
                              <option value="out">Out of Stock</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ marginBottom: "12px" }}>
                          <label
                            style={{
                              display: "block",
                              fontSize: "12px",
                              fontWeight: "500",
                              color: "#374151",
                              marginBottom: "4px",
                            }}
                          >
                            Description
                          </label>
                          <textarea
                            defaultValue={item.description || ""}
                            onBlur={(e) => {
                              if (e.target.value !== (item.description || "")) {
                                updateDescription(item.id, e.target.value);
                              }
                            }}
                            style={{
                              width: "100%",
                              padding: "8px 12px",
                              border: "1px solid #d1d5db",
                              borderRadius: "6px",
                              fontSize: "14px",
                              outline: "none",
                              resize: "vertical",
                              minHeight: "60px",
                            }}
                            placeholder="Add item description..."
                          />
                        </div>

                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() =>
                              setOpenSections((prev) => ({
                                ...prev,
                                [`edit_${item.id}`]: false,
                              }))
                            }
                            style={{
                              background: "#6b7280",
                              color: "white",
                              border: "none",
                              borderRadius: "6px",
                              padding: "8px 16px",
                              fontSize: "12px",
                              fontWeight: "500",
                              cursor: "pointer",
                            }}
                          >
                            Close
                          </button>
                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Are you sure you want to delete "${item.name}"?`
                                )
                              ) {
                                deleteItem(item.id);
                                setOpenSections((prev) => ({
                                  ...prev,
                                  [`edit_${item.id}`]: false,
                                }));
                              }
                            }}
                            style={{
                              background: "#ef4444",
                              color: "white",
                              border: "none",
                              borderRadius: "6px",
                              padding: "8px 16px",
                              fontSize: "12px",
                              fontWeight: "500",
                              cursor: "pointer",
                            }}
                          >
                            Delete Item
                          </button>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
