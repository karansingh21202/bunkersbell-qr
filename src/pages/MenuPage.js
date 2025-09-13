// src/pages/MenuPage.js
import {
  addDoc,
  collection,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { db } from "../firebase";

export default function MenuPage() {
  const [customer, setCustomer] = useState("");
  const [table, setTable] = useState("");
  const [cart, setCart] = useState([]);
  const [openSections, setOpenSections] = useState({});
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch menu from Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "menuItems"), (snap) => {
      setMenu(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const formatCategory = (cat) =>
    cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();

  // Group menu by category with search filter
  const groupedMenu = useMemo(() => {
    const groups = {};
    menu
      .filter(
        (item) =>
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.category.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .forEach((item) => {
        if (!groups[item.category]) groups[item.category] = [];
        groups[item.category].push(item);
      });
    Object.keys(groups).forEach((cat) => {
      groups[cat].sort((a, b) => a.price - b.price);
    });
    return groups;
  }, [menu, searchTerm]);

  const toggleSection = (name) => {
    setOpenSections((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const addToCart = (item) => {
    setCart((prev) => {
      const found = prev.find((p) => p.id === item.id);
      if (found) {
        return prev.map((p) =>
          p.id === item.id ? { ...p, qty: p.qty + 1 } : p
        );
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const decQty = (id) => {
    setCart((prev) =>
      prev
        .map((p) => (p.id === id ? { ...p, qty: p.qty - 1 } : p))
        .filter((p) => p.qty > 0)
    );
  };

  const removeItem = (id) => setCart((prev) => prev.filter((p) => p.id !== id));
  const clearCart = () => setCart([]);

  const total = useMemo(
    () => cart.reduce((s, i) => s + i.price * i.qty, 0),
    [cart]
  );

  const placeOrder = async () => {
    if (!customer.trim()) return alert("Please enter your name.");
    if (cart.length === 0) return alert("Cart is empty.");

    const order = {
      customer: customer.trim(),
      table: table.trim() || "",
      items: cart.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        qty: i.qty,
      })),
      total,
      status: "Pending",
      createdAt: serverTimestamp(),
    };

    try {
      const docRef = await addDoc(collection(db, "orders"), order);
      alert(`✅ Order placed! Order ID: ${docRef.id}`);
      setCustomer("");
      setTable("");
      clearCart();
    } catch (err) {
      console.error("Failed to place order:", err);
      alert("Failed to place order. Check console for details.");
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        padding: "20px 0",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "0 20px",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(20px)",
            borderRadius: "20px",
            padding: "30px",
            marginBottom: "30px",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)",
            border: "1px solid rgba(255, 255, 255, 0.2)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "25px",
              flexWrap: "wrap",
              gap: "20px",
            }}
          >
            <div>
              <h1
                style={{
                  margin: "0 0 8px 0",
                  fontSize: "2.5rem",
                  fontWeight: "700",
                  background: "linear-gradient(135deg, #667eea, #764ba2)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                🍽️ Order Menu
              </h1>
              <p
                style={{
                  margin: 0,
                  color: "#6b7280",
                  fontSize: "1.1rem",
                }}
              >
                Browse our delicious menu and place your order
              </p>
            </div>

            {cart.length > 0 && (
              <div
                style={{
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  color: "white",
                  padding: "12px 20px",
                  borderRadius: "12px",
                  fontWeight: "600",
                  fontSize: "1.1rem",
                  boxShadow: "0 4px 12px rgba(16, 185, 129, 0.3)",
                }}
              >
                🛒 {cart.reduce((sum, item) => sum + item.qty, 0)} items • ₹
                {total}
              </div>
            )}
          </div>

          {/* Customer Info */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "20px",
              marginBottom: "25px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "8px",
                  fontWeight: "600",
                  color: "#374151",
                }}
              >
                👤 Your Name *
              </label>
              <input
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "1rem",
                  transition: "all 0.2s ease",
                  outline: "none",
                }}
                placeholder="Enter your name"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "8px",
                  fontWeight: "600",
                  color: "#374151",
                }}
              >
                📍 Table Number / Phone (Optional)
              </label>
              <input
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "1rem",
                  transition: "all 0.2s ease",
                  outline: "none",
                }}
                placeholder="Table number or phone"
                value={table}
                onChange={(e) => setTable(e.target.value)}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>
          </div>

          {/* Search */}
          <div>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "600",
                color: "#374151",
              }}
            >
              🔍 Search Menu
            </label>
            <input
              style={{
                width: "100%",
                padding: "12px 16px",
                border: "2px solid #e5e7eb",
                borderRadius: "12px",
                fontSize: "1rem",
                transition: "all 0.2s ease",
                outline: "none",
              }}
              placeholder="Search for dishes or categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={(e) => (e.target.style.borderColor = "#667eea")}
              onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
            />
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: cart.length > 0 ? "2fr 1fr" : "1fr",
            gap: "30px",
            alignItems: "start",
          }}
        >
          {/* Menu Section */}
          <div
            style={{
              background: "rgba(255, 255, 255, 0.95)",
              backdropFilter: "blur(20px)",
              borderRadius: "20px",
              padding: "30px",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
            }}
          >
            <h2
              style={{
                margin: "0 0 25px 0",
                fontSize: "1.8rem",
                fontWeight: "700",
                color: "#1f2937",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              📋 Menu Items
            </h2>

            {loading ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "40px",
                  color: "#6b7280",
                }}
              >
                <div
                  style={{
                    fontSize: "2rem",
                    marginBottom: "10px",
                  }}
                >
                  ⏳
                </div>
                Loading menu...
              </div>
            ) : Object.keys(groupedMenu).length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "40px",
                  color: "#6b7280",
                }}
              >
                <div
                  style={{
                    fontSize: "2rem",
                    marginBottom: "10px",
                  }}
                >
                  🔍
                </div>
                {searchTerm
                  ? "No items found matching your search"
                  : "No menu items available"}
              </div>
            ) : (
              Object.keys(groupedMenu).map((category) => (
                <div key={category} style={{ marginBottom: "25px" }}>
                  <div
                    style={{
                      cursor: "pointer",
                      padding: "15px 20px",
                      background: "linear-gradient(135deg, #f3f4f6, #e5e7eb)",
                      borderRadius: "12px",
                      marginBottom: "15px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      transition: "all 0.2s ease",
                      border: "1px solid #d1d5db",
                    }}
                    onClick={() => toggleSection(category)}
                    onMouseEnter={(e) => {
                      e.target.style.background =
                        "linear-gradient(135deg, #e5e7eb, #d1d5db)";
                      e.target.style.transform = "translateY(-1px)";
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background =
                        "linear-gradient(135deg, #f3f4f6, #e5e7eb)";
                      e.target.style.transform = "translateY(0)";
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontSize: "1.3rem",
                        fontWeight: "600",
                        color: "#374151",
                      }}
                    >
                      {formatCategory(category)} ({groupedMenu[category].length}
                      )
                    </h3>
                    <span
                      style={{
                        fontSize: "1.2rem",
                        color: "#6b7280",
                        transition: "transform 0.2s ease",
                        transform: openSections[category]
                          ? "rotate(180deg)"
                          : "rotate(0deg)",
                      }}
                    >
                      ▼
                    </span>
                  </div>

                  {openSections[category] && (
                    <div
                      style={{
                        display: "grid",
                        gap: "12px",
                        animation: "fadeIn 0.3s ease",
                      }}
                    >
                      {groupedMenu[category].map((item) => (
                        <div
                          key={item.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "16px 20px",
                            background: item.inStock ? "#ffffff" : "#f9fafb",
                            borderRadius: "12px",
                            border: "1px solid #e5e7eb",
                            opacity: item.inStock ? 1 : 0.6,
                            transition: "all 0.2s ease",
                          }}
                          onMouseEnter={(e) => {
                            if (item.inStock) {
                              e.target.style.boxShadow =
                                "0 4px 12px rgba(0, 0, 0, 0.1)";
                              e.target.style.transform = "translateY(-1px)";
                            }
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.boxShadow = "none";
                            e.target.style.transform = "translateY(0)";
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <h4
                              style={{
                                margin: "0 0 4px 0",
                                fontSize: "1.1rem",
                                fontWeight: "600",
                                color: "#1f2937",
                              }}
                            >
                              {formatCategory(item.name)}
                            </h4>
                            <p
                              style={{
                                margin: 0,
                                fontSize: "1.2rem",
                                fontWeight: "700",
                                color: "#059669",
                              }}
                            >
                              ₹{item.price}
                            </p>
                          </div>

                          <div style={{ marginLeft: "20px" }}>
                            {item.inStock ? (
                              <button
                                style={{
                                  background:
                                    "linear-gradient(135deg, #10b981, #059669)",
                                  color: "white",
                                  border: "none",
                                  padding: "10px 20px",
                                  borderRadius: "8px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  transition: "all 0.2s ease",
                                  fontSize: "0.9rem",
                                }}
                                onClick={() => addToCart(item)}
                                onMouseEnter={(e) => {
                                  e.target.style.transform = "scale(1.05)";
                                  e.target.style.boxShadow =
                                    "0 4px 12px rgba(16, 185, 129, 0.3)";
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.transform = "scale(1)";
                                  e.target.style.boxShadow = "none";
                                }}
                              >
                                + Add to Cart
                              </button>
                            ) : (
                              <span
                                style={{
                                  color: "#ef4444",
                                  fontSize: "0.9rem",
                                  fontWeight: "600",
                                  padding: "10px 20px",
                                  background: "#fef2f2",
                                  borderRadius: "8px",
                                  border: "1px solid #fecaca",
                                }}
                              >
                                Out of Stock
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Cart Section */}
          {cart.length > 0 && (
            <div
              style={{
                background: "rgba(255, 255, 255, 0.95)",
                backdropFilter: "blur(20px)",
                borderRadius: "20px",
                padding: "30px",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                position: "sticky",
                top: "20px",
              }}
            >
              <h2
                style={{
                  margin: "0 0 20px 0",
                  fontSize: "1.5rem",
                  fontWeight: "700",
                  color: "#1f2937",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                🛒 Your Cart ({cart.reduce((sum, item) => sum + item.qty, 0)})
              </h2>

              <div style={{ marginBottom: "20px" }}>
                {cart.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 0",
                      borderBottom: "1px solid #e5e7eb",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <h4
                        style={{
                          margin: "0 0 4px 0",
                          fontSize: "1rem",
                          fontWeight: "600",
                          color: "#1f2937",
                        }}
                      >
                        {c.name}
                      </h4>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.9rem",
                          color: "#6b7280",
                        }}
                      >
                        ₹{c.price} × {c.qty} = ₹{c.price * c.qty}
                      </p>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginLeft: "15px",
                      }}
                    >
                      <button
                        style={{
                          background: "#f3f4f6",
                          border: "1px solid #d1d5db",
                          color: "#374151",
                          width: "32px",
                          height: "32px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: "600",
                        }}
                        onClick={() => decQty(c.id)}
                      >
                        -
                      </button>
                      <span
                        style={{
                          minWidth: "20px",
                          textAlign: "center",
                          fontWeight: "600",
                        }}
                      >
                        {c.qty}
                      </span>
                      <button
                        style={{
                          background: "#10b981",
                          border: "none",
                          color: "white",
                          width: "32px",
                          height: "32px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: "600",
                        }}
                        onClick={() =>
                          addToCart({ id: c.id, name: c.name, price: c.price })
                        }
                      >
                        +
                      </button>
                      <button
                        style={{
                          background: "#ef4444",
                          border: "none",
                          color: "white",
                          padding: "6px 10px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "0.8rem",
                          marginLeft: "8px",
                        }}
                        onClick={() => removeItem(c.id)}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  padding: "20px 0",
                  borderTop: "2px solid #e5e7eb",
                  marginTop: "20px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "20px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "1.3rem",
                      fontWeight: "700",
                      color: "#1f2937",
                    }}
                  >
                    Total:
                  </span>
                  <span
                    style={{
                      fontSize: "1.5rem",
                      fontWeight: "700",
                      color: "#059669",
                    }}
                  >
                    ₹{total}
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                  }}
                >
                  <button
                    style={{
                      flex: 1,
                      background: "linear-gradient(135deg, #10b981, #059669)",
                      color: "white",
                      border: "none",
                      padding: "14px 20px",
                      borderRadius: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                      fontSize: "1rem",
                      transition: "all 0.2s ease",
                    }}
                    onClick={placeOrder}
                    onMouseEnter={(e) => {
                      e.target.style.transform = "translateY(-2px)";
                      e.target.style.boxShadow =
                        "0 6px 20px rgba(16, 185, 129, 0.3)";
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = "translateY(0)";
                      e.target.style.boxShadow = "none";
                    }}
                  >
                    🍽️ Place Order
                  </button>
                  <button
                    style={{
                      background: "#f3f4f6",
                      color: "#374151",
                      border: "1px solid #d1d5db",
                      padding: "14px 16px",
                      borderRadius: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                      fontSize: "1rem",
                    }}
                    onClick={clearCart}
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 768px) {
          div[style*="gridTemplateColumns: 2fr 1fr"] {
            grid-template-columns: 1fr !important;
          }

          div[style*="gridTemplateColumns: repeat(auto-fit, minmax(250px, 1fr))"] {
            grid-template-columns: 1fr !important;
          }

          h1 {
            font-size: 2rem !important;
          }
        }
      `}</style>
    </div>
  );
}
