// src/pages/ShopOwnerDashboard.js
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase";
import { QRCodeCanvas } from "qrcode.react";

export default function ShopOwnerDashboard() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const [shop, setShop] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [error, setError] = useState(null);

  // Fetch shop data
  useEffect(() => {
    const fetchShopData = async () => {
      try {
        setLoading(true);

        // First check if shop exists in approved shops
        const shopDoc = await getDoc(doc(db, "shops", shopId));

        if (shopDoc.exists()) {
          setShop({ id: shopDoc.id, ...shopDoc.data() });
        } else {
          // Check if shop is still pending
          const pendingDoc = await getDoc(doc(db, "pendingShops", shopId));
          if (pendingDoc.exists()) {
            setShop({
              id: pendingDoc.id,
              ...pendingDoc.data(),
              isPending: true,
            });
          } else {
            setError("Shop not found");
          }
        }
      } catch (error) {
        console.error("Error fetching shop data:", error);
        setError("Failed to load shop data");
      } finally {
        setLoading(false);
      }
    };

    if (shopId) {
      fetchShopData();
    }
  }, [shopId]);

  // Fetch orders for approved shops
  useEffect(() => {
    if (shop && !shop.isPending) {
      const ordersRef = collection(db, "shops", shopId, "orders");
      const q = query(ordersRef, orderBy("createdAt", "desc"));

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const ordersData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setOrders(ordersData);
      });

      return () => unsubscribe();
    }
  }, [shop, shopId]);

  // Update shop settings
  const updateShopSettings = async (updates) => {
    try {
      const shopRef = doc(db, "shops", shopId);
      await updateDoc(shopRef, {
        ...updates,
        updatedAt: new Date(),
      });

      // Update local state
      setShop((prev) => ({
        ...prev,
        ...updates,
      }));

      alert("Settings updated successfully!");
    } catch (error) {
      console.error("Error updating shop settings:", error);
      alert("Failed to update settings. Please try again.");
    }
  };

  // Generate QR code URL
  const getQRCodeURL = () => {
    return `${window.location.origin}/shop/${shopId}`;
  };

  // Download QR code
  const downloadQRCode = () => {
    const canvas = document.getElementById("qr-code");
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `${shop?.info?.name || "shop"}-qr-code.png`;
    link.href = url;
    link.click();
  };

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="card">
          <h2>Error</h2>
          <p>{error}</p>
          <button className="btn" onClick={() => navigate("/")}>
            Go Home
          </button>
        </div>
      </div>
    );
  }

  // Pending shop view
  if (shop?.isPending) {
    return (
      <div className="container">
        <PendingShopView shop={shop} />
      </div>
    );
  }

  // Approved shop dashboard
  return (
    <div className="container">
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2>{shop?.info?.name} - Dashboard</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <span
              style={{
                padding: "4px 8px",
                borderRadius: 4,
                backgroundColor: shop?.settings?.isOpen ? "#d4edda" : "#f8d7da",
                color: shop?.settings?.isOpen ? "#155724" : "#721c24",
                fontSize: 12,
                fontWeight: "bold",
              }}
            >
              {shop?.settings?.isOpen ? "OPEN" : "CLOSED"}
            </span>
            <button
              className="btn secondary"
              onClick={() => navigate(`/shop/${shopId}`)}
            >
              View Customer Menu
            </button>
            <button
              className="btn"
              onClick={() => navigate(`/manage-menu/${shopId}`)}
            >
              Manage Menu
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="card">
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {["overview", "orders", "qr-code", "settings"].map((tab) => (
            <button
              key={tab}
              className={`btn ${activeTab === tab ? "" : "secondary"}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1).replace("-", " ")}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <OverviewTab shop={shop} orders={orders} />
        )}

        {activeTab === "orders" && (
          <OrdersTab orders={orders} shopId={shopId} />
        )}

        {activeTab === "qr-code" && (
          <QRCodeTab
            shop={shop}
            qrUrl={getQRCodeURL()}
            onDownload={downloadQRCode}
          />
        )}

        {activeTab === "settings" && (
          <SettingsTab shop={shop} onUpdate={updateShopSettings} />
        )}
      </div>
    </div>
  );
}

// Pending Shop View Component
const PendingShopView = ({ shop }) => (
  <div className="card">
    <h2>Registration Status</h2>
    <div style={{ textAlign: "center", padding: 20 }}>
      <div
        style={{
          fontSize: 48,
          marginBottom: 16,
          color: "#ffc107",
        }}
      >
        ⏳
      </div>
      <h3>Registration Under Review</h3>
      <p>Your shop registration is being reviewed by our team.</p>

      <div
        style={{
          backgroundColor: "#fff3cd",
          padding: 16,
          borderRadius: 8,
          margin: "16px 0",
          textAlign: "left",
        }}
      >
        <h4>Shop Details:</h4>
        <div className="small">
          <div>
            <strong>Shop Name:</strong> {shop.shopData?.info?.name}
          </div>
          <div>
            <strong>Owner:</strong> {shop.shopData?.info?.ownerName}
          </div>
          <div>
            <strong>Email:</strong> {shop.shopData?.info?.email}
          </div>
          <div>
            <strong>Phone:</strong> {shop.shopData?.info?.phone}
          </div>
          <div>
            <strong>Submitted:</strong>{" "}
            {shop.submittedAt?.toDate?.()?.toLocaleDateString()}
          </div>
        </div>
      </div>

      <p className="small">
        You will receive an email notification once your shop is approved. The
        review process typically takes 1-2 business days.
      </p>
    </div>
  </div>
);

// Overview Tab Component
const OverviewTab = ({ shop, orders }) => {
  const todayOrders = orders.filter((order) => {
    const orderDate = new Date(order.createdAt?.seconds * 1000).toDateString();
    const today = new Date().toDateString();
    return orderDate === today;
  });

  const pendingOrders = orders.filter((order) => order.status === "pending");
  const todayRevenue = todayOrders.reduce(
    (sum, order) => sum + (order.total || 0),
    0
  );

  return (
    <div>
      <h3>Shop Overview</h3>

      {/* Stats Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div
          style={{ backgroundColor: "#e3f2fd", padding: 16, borderRadius: 8 }}
        >
          <h4 style={{ margin: 0, color: "#1976d2" }}>Today's Orders</h4>
          <div style={{ fontSize: 24, fontWeight: "bold" }}>
            {todayOrders.length}
          </div>
        </div>

        <div
          style={{ backgroundColor: "#fff3e0", padding: 16, borderRadius: 8 }}
        >
          <h4 style={{ margin: 0, color: "#f57c00" }}>Pending Orders</h4>
          <div style={{ fontSize: 24, fontWeight: "bold" }}>
            {pendingOrders.length}
          </div>
        </div>

        <div
          style={{ backgroundColor: "#e8f5e8", padding: 16, borderRadius: 8 }}
        >
          <h4 style={{ margin: 0, color: "#388e3c" }}>Today's Revenue</h4>
          <div style={{ fontSize: 24, fontWeight: "bold" }}>
            ₹{todayRevenue}
          </div>
        </div>
      </div>

      {/* Shop Info */}
      <div style={{ backgroundColor: "#f8f9fa", padding: 16, borderRadius: 8 }}>
        <h4>Shop Information</h4>
        <div className="small">
          <div>
            <strong>Shop ID:</strong> {shop.id}
          </div>
          <div>
            <strong>Name:</strong> {shop.info?.name}
          </div>
          <div>
            <strong>Address:</strong> {shop.info?.address}
          </div>
          <div>
            <strong>Phone:</strong> {shop.info?.phone}
          </div>
          <div>
            <strong>Email:</strong> {shop.info?.email}
          </div>
          <div>
            <strong>Customer URL:</strong>
            <a
              href={`/shop/${shop.id}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {window.location.origin}/shop/{shop.id}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

// Orders Tab Component
const OrdersTab = ({ orders, shopId }) => {
  const [filter, setFilter] = useState("all");

  const filteredOrders = orders.filter((order) => {
    if (filter === "all") return true;
    return order.status === filter;
  });

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const orderRef = doc(db, "shops", shopId, "orders", orderId);
      await updateDoc(orderRef, {
        status: newStatus,
        updatedAt: new Date(),
        ...(newStatus === "completed" && { completedAt: new Date() }),
      });
    } catch (error) {
      console.error("Error updating order status:", error);
      alert("Failed to update order status");
    }
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <h3>Orders Management</h3>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ padding: 8, borderRadius: 4, border: "1px solid #ddd" }}
        >
          <option value="all">All Orders</option>
          <option value="pending">Pending</option>
          <option value="preparing">Preparing</option>
          <option value="ready">Ready</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {filteredOrders.length === 0 ? (
        <p className="small">No orders found.</p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onUpdateStatus={updateOrderStatus}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Order Card Component
const OrderCard = ({ order, onUpdateStatus }) => {
  const getStatusColor = (status) => {
    const colors = {
      pending: "#ffc107",
      preparing: "#17a2b8",
      ready: "#28a745",
      completed: "#6c757d",
    };
    return colors[status] || "#6c757d";
  };

  return (
    <div className="order-card">
      <div className="order-left">
        <div>
          <strong>{order.customer?.name || "Customer"}</strong>
        </div>
        <div className="small">Order: {order.orderCode}</div>
        <div className="small">
          {order.items
            ?.map((item) => `${item.name} x${item.quantity}`)
            .join(", ")}
        </div>
        <div className="small">Total: ₹{order.total}</div>
        <div className="small">
          {order.createdAt?.seconds
            ? new Date(order.createdAt.seconds * 1000).toLocaleString()
            : "Just now"}
        </div>
      </div>

      <div style={{ textAlign: "right" }}>
        <div
          style={{
            padding: "4px 8px",
            borderRadius: 4,
            backgroundColor: getStatusColor(order.status),
            color: "white",
            fontSize: 12,
            fontWeight: "bold",
            marginBottom: 8,
          }}
        >
          {order.status?.toUpperCase()}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {order.status === "pending" && (
            <button
              className="btn"
              onClick={() => onUpdateStatus(order.id, "preparing")}
            >
              Start Preparing
            </button>
          )}

          {order.status === "preparing" && (
            <button
              className="btn"
              onClick={() => onUpdateStatus(order.id, "ready")}
            >
              Mark Ready
            </button>
          )}

          {order.status === "ready" && (
            <button
              className="btn"
              onClick={() => onUpdateStatus(order.id, "completed")}
            >
              Mark Completed
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// QR Code Tab Component
const QRCodeTab = ({ shop, qrUrl, onDownload }) => (
  <div>
    <h3>QR Code</h3>
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 20,
        alignItems: "start",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <QRCodeCanvas
          id="qr-code"
          value={qrUrl}
          size={200}
          level="H"
          includeMargin={true}
        />
        <div style={{ marginTop: 16 }}>
          <button className="btn" onClick={onDownload}>
            Download QR Code
          </button>
        </div>
      </div>

      <div>
        <h4>How to use:</h4>
        <ol className="small">
          <li>Download and print the QR code</li>
          <li>Place it on tables or at the entrance</li>
          <li>Customers scan to access your menu</li>
          <li>Orders come directly to your dashboard</li>
        </ol>

        <div
          style={{
            backgroundColor: "#f8f9fa",
            padding: 12,
            borderRadius: 4,
            marginTop: 16,
          }}
        >
          <strong>Customer URL:</strong>
          <br />
          <a href={qrUrl} target="_blank" rel="noopener noreferrer">
            {qrUrl}
          </a>
        </div>
      </div>
    </div>
  </div>
);

// Settings Tab Component
const SettingsTab = ({ shop, onUpdate }) => {
  const [settings, setSettings] = useState(shop?.settings || {});

  const handleToggleOpen = () => {
    const newSettings = {
      ...settings,
      isOpen: !settings.isOpen,
    };
    setSettings(newSettings);
    onUpdate({ settings: newSettings });
  };

  return (
    <div>
      <h3>Shop Settings</h3>

      <div style={{ display: "grid", gap: 16 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <strong>Shop Status</strong>
            <div className="small">
              Control whether customers can place orders
            </div>
          </div>
          <button
            className={`btn ${settings.isOpen ? "" : "secondary"}`}
            onClick={handleToggleOpen}
          >
            {settings.isOpen ? "Open" : "Closed"}
          </button>
        </div>

        <div
          style={{ backgroundColor: "#f8f9fa", padding: 16, borderRadius: 8 }}
        >
          <h4>Contact Information</h4>
          <div className="small">
            <div>
              <strong>Phone:</strong> {shop.info?.phone}
            </div>
            <div>
              <strong>Email:</strong> {shop.info?.email}
            </div>
            <div>
              <strong>Address:</strong> {shop.info?.address}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
