// src/pages/AdminPanel.js
import { useState, useEffect } from "react";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "../firebase";
import { approveShopRegistration } from "../utils/dbInit";

export default function AdminPanel() {
  const [pendingShops, setPendingShops] = useState([]);
  const [approvedShops, setApprovedShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("active");

  // Search and pagination states
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(12); // Show 12 items per page

  // Fetch pending registrations
  useEffect(() => {
    const q = query(
      collection(db, "pendingShops"),
      orderBy("submittedAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const shops = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setPendingShops(shops);
    });

    return () => unsubscribe();
  }, []);

  // Fetch approved shops
  useEffect(() => {
    const q = query(collection(db, "shops"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const shops = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setApprovedShops(shops);
    });

    return () => unsubscribe();
  }, []);

  // Approve shop registration
  const handleApproveShop = async (registrationId) => {
    try {
      setLoading(true);
      const result = await approveShopRegistration(registrationId);
      alert(
        `Shop approved successfully!\n\nLogin Details:\nEmail: ${result.email}\nTemporary Password: ${result.tempPassword}\n\nShop Dashboard: ${window.location.origin}/dashboard/${result.shopId}\nCustomer Menu: ${window.location.origin}/shop/${result.shopId}\n\nPlease share these login details with the shop owner.`
      );
      setSelectedShop(null);
    } catch (error) {
      console.error("Error approving shop:", error);
      alert("Failed to approve shop. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Reject shop registration
  const handleRejectShop = async (registrationId, reason) => {
    try {
      setLoading(true);
      const pendingRef = doc(db, "pendingShops", registrationId);
      await updateDoc(pendingRef, {
        status: "rejected",
        rejectionReason: reason,
        rejectedAt: new Date(),
      });
      alert("Shop registration rejected.");
      setSelectedShop(null);
    } catch (error) {
      console.error("Error rejecting shop:", error);
      alert("Failed to reject shop. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Delete shop registration
  const handleDeleteRegistration = async (registrationId) => {
    if (!window.confirm("Are you sure you want to delete this registration?"))
      return;

    try {
      setLoading(true);
      await deleteDoc(doc(db, "pendingShops", registrationId));
      alert("Registration deleted successfully.");
      setSelectedShop(null);
    } catch (error) {
      console.error("Error deleting registration:", error);
      alert("Failed to delete registration. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Toggle shop status
  const handleToggleShopStatus = async (shopId, currentStatus) => {
    try {
      setLoading(true);
      const shopRef = doc(db, "shops", shopId);
      await updateDoc(shopRef, {
        "settings.isOpen": !currentStatus,
        updatedAt: new Date(),
      });
      alert(
        `Shop ${!currentStatus ? "activated" : "deactivated"} successfully!`
      );
    } catch (error) {
      console.error("Error updating shop status:", error);
      alert("Failed to update shop status. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Filter and pagination logic
  const filteredPendingShops = pendingShops
    .filter((s) => s.status === "pending")
    .filter((shop) => {
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return (
        shop.shopData?.info?.name?.toLowerCase().includes(searchLower) ||
        shop.shopData?.info?.ownerName?.toLowerCase().includes(searchLower) ||
        shop.shopData?.info?.email?.toLowerCase().includes(searchLower) ||
        shop.shopData?.info?.phone?.includes(searchTerm)
      );
    });

  const filteredApprovedShops = approvedShops.filter((shop) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      shop.info?.name?.toLowerCase().includes(searchLower) ||
      shop.info?.ownerName?.toLowerCase().includes(searchLower) ||
      shop.info?.email?.toLowerCase().includes(searchLower) ||
      shop.info?.phone?.includes(searchTerm) ||
      shop.id?.toLowerCase().includes(searchLower)
    );
  });

  // Pagination calculations
  const currentShops =
    activeTab === "pending" ? filteredPendingShops : filteredApprovedShops;
  const totalPages = Math.ceil(currentShops.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentPageShops = currentShops.slice(startIndex, endIndex);

  // Reset to first page when switching tabs or searching
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const pendingCount = filteredPendingShops.length;
  const approvedCount = filteredApprovedShops.length;

  return (
    <>
      {/* FontAwesome CDN */}
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
      />

      <div
        style={{
          minHeight: "100vh",
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          backgroundColor: "#F8F9FA",
          padding: "32px",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "32px",
          }}
        >
          <div>
            <h1
              style={{
                fontSize: "32px",
                fontWeight: "700",
                color: "#333333",
                margin: "0 0 8px 0",
              }}
            >
              Admin Dashboard
            </h1>
            <p
              style={{
                fontSize: "16px",
                color: "#888888",
                margin: "0",
              }}
            >
              Manage shop registrations and monitor system activity
            </p>
          </div>
          <div style={{ display: "flex", gap: "16px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                backgroundColor: "#E2E8F0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <i
                className="fas fa-user-circle"
                style={{ fontSize: "20px", color: "#888888" }}
              ></i>
            </div>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                backgroundColor: "#E2E8F0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <i
                className="fas fa-bell"
                style={{ fontSize: "18px", color: "#888888" }}
              ></i>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div
          style={{
            display: "flex",
            gap: "24px",
            marginBottom: "32px",
          }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                fontSize: "24px",
                color: "#888888",
              }}
            >
              <i className="fas fa-clock" style={{ fontSize: "32px" }}></i>
            </div>
            <div>
              <div
                style={{
                  color: "#888888",
                  fontSize: "14px",
                  marginBottom: "4px",
                }}
              >
                Pending
              </div>
              <div
                style={{
                  fontSize: "40px",
                  fontWeight: "700",
                  color: "#333333",
                }}
              >
                {pendingCount}
              </div>
            </div>
          </div>
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "12px",
              padding: "24px",
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                fontSize: "24px",
                color: "#4A90E2",
              }}
            >
              <i className="fas fa-users" style={{ fontSize: "32px" }}></i>
            </div>
            <div>
              <div
                style={{
                  color: "#888888",
                  fontSize: "14px",
                  marginBottom: "4px",
                }}
              >
                Active Shops
              </div>
              <div
                style={{
                  fontSize: "40px",
                  fontWeight: "700",
                  color: "#4A90E2",
                }}
              >
                {approvedCount}
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            padding: "20px",
            boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
            marginBottom: "24px",
          }}
        >
          <div
            style={{
              position: "relative",
              maxWidth: "400px",
            }}
          >
            <i
              className="fas fa-search"
              style={{
                position: "absolute",
                left: "16px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#888888",
                fontSize: "16px",
              }}
            ></i>
            <input
              type="text"
              placeholder="Search shops by name, owner, email, phone, or ID..."
              value={searchTerm}
              onChange={handleSearchChange}
              style={{
                width: "100%",
                padding: "12px 16px 12px 48px",
                border: "2px solid #E5E7EB",
                borderRadius: "8px",
                fontSize: "16px",
                fontFamily: "inherit",
                outline: "none",
                transition: "border-color 0.3s ease",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#4A90E2")}
              onBlur={(e) => (e.target.style.borderColor = "#E5E7EB")}
            />
          </div>
          {searchTerm && (
            <div
              style={{
                marginTop: "12px",
                fontSize: "14px",
                color: "#666666",
              }}
            >
              <i
                className="fas fa-info-circle"
                style={{ marginRight: "6px" }}
              ></i>
              Found {currentShops.length} result
              {currentShops.length !== 1 ? "s" : ""} for "{searchTerm}"
              <button
                onClick={() => setSearchTerm("")}
                style={{
                  marginLeft: "12px",
                  background: "none",
                  border: "none",
                  color: "#4A90E2",
                  cursor: "pointer",
                  fontSize: "14px",
                  textDecoration: "underline",
                }}
              >
                Clear search
              </button>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px",
            borderBottom: "1px solid #E5E7EB",
            paddingBottom: "16px",
          }}
        >
          <div style={{ display: "flex", gap: "32px" }}>
            <button
              onClick={() => handleTabChange("pending")}
              style={{
                background: "none",
                border: "none",
                fontSize: "16px",
                cursor: "pointer",
                padding: "8px 0",
                color: activeTab === "pending" ? "#333333" : "#888888",
                fontWeight: activeTab === "pending" ? "700" : "400",
                borderBottom:
                  activeTab === "pending" ? "2px solid #4A90E2" : "none",
                position: "relative",
              }}
            >
              Pending Registrations ({pendingCount})
            </button>
            <button
              onClick={() => handleTabChange("active")}
              style={{
                background: "none",
                border: "none",
                fontSize: "16px",
                cursor: "pointer",
                padding: "8px 0",
                color: activeTab === "active" ? "#333333" : "#888888",
                fontWeight: activeTab === "active" ? "700" : "400",
                borderBottom:
                  activeTab === "active" ? "2px solid #4A90E2" : "none",
                position: "relative",
              }}
            >
              Active Shops ({approvedCount})
            </button>
          </div>

          {/* Results info */}
          {currentShops.length > 0 && (
            <div
              style={{
                fontSize: "14px",
                color: "#666666",
              }}
            >
              Showing {startIndex + 1}-{Math.min(endIndex, currentShops.length)}{" "}
              of {currentShops.length} results
            </div>
          )}
        </div>

        {/* Content Area */}
        {activeTab === "pending" && (
          <div>
            {pendingCount === 0 ? (
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: "12px",
                  padding: "64px 32px",
                  textAlign: "center",
                  boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
                }}
              >
                <div
                  style={{
                    fontSize: "64px",
                    marginBottom: "16px",
                    color: "#E5E7EB",
                  }}
                >
                  <i className="fas fa-clipboard-list"></i>
                </div>
                <h3
                  style={{
                    margin: "0 0 8px 0",
                    fontSize: "24px",
                    fontWeight: "600",
                    color: "#333333",
                  }}
                >
                  No Pending Registrations
                </h3>
                <p style={{ margin: "0", color: "#888888", fontSize: "16px" }}>
                  All shop registrations have been processed
                </p>
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: "grid",
                    gap: "24px",
                    gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
                  }}
                >
                  {currentPageShops.map((shop) => (
                    <PendingShopCard
                      key={shop.id}
                      shop={shop}
                      onSelect={() => setSelectedShop(shop)}
                      onApprove={() => handleApproveShop(shop.id)}
                      onReject={(reason) => handleRejectShop(shop.id, reason)}
                      onDelete={() => handleDeleteRegistration(shop.id)}
                      loading={loading}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <PaginationComponent
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                )}
              </>
            )}
          </div>
        )}

        {activeTab === "active" && (
          <div>
            {approvedCount === 0 ? (
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: "12px",
                  padding: "64px 32px",
                  textAlign: "center",
                  boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
                }}
              >
                <div
                  style={{
                    fontSize: "64px",
                    marginBottom: "16px",
                    color: "#E5E7EB",
                  }}
                >
                  <i className="fas fa-store"></i>
                </div>
                <h3
                  style={{
                    margin: "0 0 8px 0",
                    fontSize: "24px",
                    fontWeight: "600",
                    color: "#333333",
                  }}
                >
                  No Active Shops
                </h3>
                <p style={{ margin: "0", color: "#888888", fontSize: "16px" }}>
                  Approved shops will appear here
                </p>
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: "grid",
                    gap: "24px",
                    gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
                  }}
                >
                  {currentPageShops.map((shop) => (
                    <ApprovedShopCard
                      key={shop.id}
                      shop={shop}
                      onToggleStatus={() =>
                        handleToggleShopStatus(shop.id, shop.settings?.isOpen)
                      }
                      loading={loading}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <PaginationComponent
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                )}
              </>
            )}
          </div>
        )}

        {/* Shop Details Modal */}
        {selectedShop && (
          <ShopDetailsModal
            shop={selectedShop}
            onClose={() => setSelectedShop(null)}
            onApprove={() => handleApproveShop(selectedShop.id)}
            onReject={(reason) => handleRejectShop(selectedShop.id, reason)}
            loading={loading}
          />
        )}
      </div>
    </>
  );
}

// Pending Shop Card Component
const PendingShopCard = ({
  shop,
  onSelect,
  onApprove,
  onReject,
  onDelete,
  loading,
}) => {
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const handleReject = () => {
    if (!rejectionReason.trim()) {
      alert("Please provide a rejection reason.");
      return;
    }
    onReject(rejectionReason);
    setShowRejectForm(false);
    setRejectionReason("");
  };

  return (
    <div
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: "12px",
        padding: "24px",
        boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "16px",
          right: "16px",
          backgroundColor: "#F59E0B",
          color: "white",
          padding: "4px 8px",
          borderRadius: "4px",
          fontSize: "12px",
          fontWeight: "600",
        }}
      >
        PENDING
      </div>

      <h3
        style={{
          margin: "0 0 16px 0",
          fontSize: "20px",
          fontWeight: "700",
          color: "#333333",
          paddingRight: "80px",
        }}
      >
        {shop.shopData?.info?.name || "Unknown Shop"}
      </h3>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <div>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            Owner
          </div>
          <div style={{ fontWeight: "500", color: "#333333" }}>
            {shop.shopData?.info?.ownerName}
          </div>
        </div>
        <div>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            Email
          </div>
          <div style={{ fontWeight: "500", color: "#333333" }}>
            {shop.shopData?.info?.email}
          </div>
        </div>
        <div>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            Phone
          </div>
          <div style={{ fontWeight: "500", color: "#333333" }}>
            {shop.shopData?.info?.phone}
          </div>
        </div>
        <div>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            Submitted
          </div>
          <div style={{ fontWeight: "500", color: "#333333" }}>
            {shop.submittedAt?.toDate?.()?.toLocaleDateString()}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button
          onClick={onSelect}
          style={{
            border: "1px solid #4A90E2",
            backgroundColor: "transparent",
            color: "#4A90E2",
            borderRadius: "8px",
            padding: "8px 15px",
            fontSize: "14px",
            cursor: "pointer",
            fontWeight: "500",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <i className="fas fa-eye"></i>
          View Details
        </button>
        <button
          onClick={onApprove}
          disabled={loading}
          style={{
            backgroundColor: "#4A90E2",
            color: "white",
            border: "none",
            borderRadius: "8px",
            padding: "8px 15px",
            fontSize: "14px",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "500",
            opacity: loading ? 0.6 : 1,
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <i className="fas fa-check"></i>
          Approve
        </button>
        <button
          onClick={() => setShowRejectForm(!showRejectForm)}
          style={{
            border: "1px solid #DC3545",
            backgroundColor: "transparent",
            color: "#DC3545",
            borderRadius: "8px",
            padding: "8px 15px",
            fontSize: "14px",
            cursor: "pointer",
            fontWeight: "500",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <i className="fas fa-times"></i>
          Reject
        </button>
        <button
          onClick={onDelete}
          disabled={loading}
          style={{
            border: "1px solid #DC3545",
            backgroundColor: "transparent",
            color: "#DC3545",
            borderRadius: "8px",
            padding: "8px 15px",
            fontSize: "14px",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "500",
            opacity: loading ? 0.6 : 1,
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <i className="fas fa-trash"></i>
          Delete
        </button>
      </div>

      {showRejectForm && (
        <div
          style={{
            marginTop: "16px",
            padding: "16px",
            backgroundColor: "#F8F9FA",
            borderRadius: "8px",
          }}
        >
          <textarea
            placeholder="Reason for rejection..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={3}
            style={{
              width: "100%",
              border: "1px solid #E5E7EB",
              borderRadius: "8px",
              padding: "12px",
              fontSize: "14px",
              fontFamily: "inherit",
              resize: "vertical",
            }}
          />
          <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
            <button
              onClick={handleReject}
              style={{
                backgroundColor: "#DC3545",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "14px",
                cursor: "pointer",
                fontWeight: "500",
              }}
            >
              Confirm Rejection
            </button>
            <button
              onClick={() => setShowRejectForm(false)}
              style={{
                backgroundColor: "#6B7280",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "14px",
                cursor: "pointer",
                fontWeight: "500",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Approved Shop Card Component
const ApprovedShopCard = ({ shop, onToggleStatus, loading }) => {
  const isOpen = shop.settings?.isOpen;

  return (
    <div
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: "12px",
        padding: "24px",
        boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "16px",
          right: "16px",
          backgroundColor: isOpen ? "#28A745" : "#DC3545",
          color: "white",
          padding: "4px 8px",
          borderRadius: "4px",
          fontSize: "12px",
          fontWeight: "600",
        }}
      >
        {isOpen ? "ACTIVE" : "INACTIVE"}
      </div>

      <h3
        style={{
          margin: "0 0 16px 0",
          fontSize: "20px",
          fontWeight: "700",
          color: "#333333",
          paddingRight: "80px",
        }}
      >
        {shop.info?.name}
      </h3>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <div>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            ID
          </div>
          <div
            style={{
              fontWeight: "500",
              color: "#333333",
              fontSize: "12px",
              fontFamily: "monospace",
            }}
          >
            {shop.id}
          </div>
        </div>
        <div>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            Owner
          </div>
          <div style={{ fontWeight: "500", color: "#333333" }}>
            {shop.info?.ownerName}
          </div>
        </div>
        <div>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            Email
          </div>
          <div style={{ fontWeight: "500", color: "#333333" }}>
            {shop.info?.email}
          </div>
        </div>
        <div>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            Phone
          </div>
          <div style={{ fontWeight: "500", color: "#333333" }}>
            {shop.info?.phone}
          </div>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <div
            style={{ color: "#888888", fontSize: "12px", marginBottom: "4px" }}
          >
            Approved
          </div>
          <div style={{ fontWeight: "500", color: "#333333" }}>
            {shop.registration?.approvedAt?.toDate?.()?.toLocaleDateString()}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button
          onClick={() => window.open(`/shop/${shop.id}`, "_blank")}
          style={{
            border: "1px solid #4A90E2",
            backgroundColor: "transparent",
            color: "#4A90E2",
            borderRadius: "8px",
            padding: "8px 15px",
            fontSize: "14px",
            cursor: "pointer",
            fontWeight: "500",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <i className="fas fa-eye"></i>
          View Shop
        </button>
        <button
          onClick={() => window.open(`/manage-menu/${shop.id}`, "_blank")}
          style={{
            backgroundColor: "#4A90E2",
            color: "white",
            border: "none",
            borderRadius: "8px",
            padding: "8px 15px",
            fontSize: "14px",
            cursor: "pointer",
            fontWeight: "500",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <i className="fas fa-cog"></i>
          Manage Menu
        </button>
        <button
          onClick={onToggleStatus}
          disabled={loading}
          style={{
            border: "1px solid #DC3545",
            backgroundColor: "transparent",
            color: "#DC3545",
            borderRadius: "8px",
            padding: "8px 15px",
            fontSize: "14px",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "500",
            opacity: loading ? 0.6 : 1,
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <i
            className={`fas ${isOpen ? "fa-pause-circle" : "fa-play-circle"}`}
          ></i>
          {isOpen ? "Deactivate" : "Activate"}
        </button>
      </div>
    </div>
  );
};

// Shop Details Modal Component
const ShopDetailsModal = ({ shop, onClose, onApprove, onReject, loading }) => {
  const [rejectionReason, setRejectionReason] = useState("");

  const handleReject = () => {
    if (!rejectionReason.trim()) {
      alert("Please provide a rejection reason.");
      return;
    }
    onReject(rejectionReason);
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "20px",
      }}
    >
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "12px",
          padding: "32px",
          maxWidth: "600px",
          maxHeight: "80vh",
          overflow: "auto",
          width: "100%",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px",
          }}
        >
          <h2
            style={{
              margin: "0",
              fontSize: "24px",
              fontWeight: "700",
              color: "#333333",
            }}
          >
            Shop Registration Details
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
              color: "#888888",
            }}
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div style={{ display: "grid", gap: "24px" }}>
          {/* Basic Information */}
          <div>
            <h3
              style={{
                margin: "0 0 16px 0",
                fontSize: "18px",
                fontWeight: "600",
                color: "#333333",
              }}
            >
              <i
                className="fas fa-info-circle"
                style={{ marginRight: "8px", color: "#4A90E2" }}
              ></i>
              Basic Information
            </h3>
            <div style={{ display: "grid", gap: "12px" }}>
              <div>
                <strong>Shop Name:</strong> {shop.shopData?.info?.name}
              </div>
              <div>
                <strong>Owner Name:</strong> {shop.shopData?.info?.ownerName}
              </div>
              <div>
                <strong>Email:</strong> {shop.shopData?.info?.email}
              </div>
              <div>
                <strong>Phone:</strong> {shop.shopData?.info?.phone}
              </div>
              <div>
                <strong>Address:</strong> {shop.shopData?.info?.address}
              </div>
              {shop.shopData?.info?.description && (
                <div>
                  <strong>Description:</strong> {shop.shopData.info.description}
                </div>
              )}
            </div>
          </div>

          {/* Documents */}
          <div>
            <h3
              style={{
                margin: "0 0 16px 0",
                fontSize: "18px",
                fontWeight: "600",
                color: "#333333",
              }}
            >
              <i
                className="fas fa-file-alt"
                style={{ marginRight: "8px", color: "#4A90E2" }}
              ></i>
              Verification Documents
            </h3>
            <div style={{ display: "grid", gap: "8px" }}>
              {shop.shopData?.documents?.panCard && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span>
                    <strong>PAN Card:</strong>
                  </span>
                  <a
                    href={shop.shopData.documents.panCard}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "#4A90E2",
                      textDecoration: "none",
                      fontWeight: "500",
                    }}
                  >
                    <i
                      className="fas fa-external-link-alt"
                      style={{ marginRight: "4px" }}
                    ></i>
                    View Document
                  </a>
                </div>
              )}
              {shop.shopData?.documents?.gstCertificate && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span>
                    <strong>GST Certificate:</strong>
                  </span>
                  <a
                    href={shop.shopData.documents.gstCertificate}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "#4A90E2",
                      textDecoration: "none",
                      fontWeight: "500",
                    }}
                  >
                    <i
                      className="fas fa-external-link-alt"
                      style={{ marginRight: "4px" }}
                    ></i>
                    View Document
                  </a>
                </div>
              )}
              {shop.shopData?.documents?.businessPhoto && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span>
                    <strong>Business Photo:</strong>
                  </span>
                  <a
                    href={shop.shopData.documents.businessPhoto}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "#4A90E2",
                      textDecoration: "none",
                      fontWeight: "500",
                    }}
                  >
                    <i
                      className="fas fa-external-link-alt"
                      style={{ marginRight: "4px" }}
                    ></i>
                    View Photo
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Operating Hours */}
          <div>
            <h3
              style={{
                margin: "0 0 16px 0",
                fontSize: "18px",
                fontWeight: "600",
                color: "#333333",
              }}
            >
              <i
                className="fas fa-clock"
                style={{ marginRight: "8px", color: "#4A90E2" }}
              ></i>
              Operating Hours
            </h3>
            <div style={{ display: "grid", gap: "8px" }}>
              {Object.entries(shop.shopData?.openingHours || {}).map(
                ([day, hours]) => (
                  <div
                    key={day}
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span
                      style={{ textTransform: "capitalize", fontWeight: "500" }}
                    >
                      {day}:
                    </span>
                    <span
                      style={{ color: hours.closed ? "#DC3545" : "#28A745" }}
                    >
                      {hours.closed
                        ? "Closed"
                        : `${hours.open} - ${hours.close}`}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
            <button
              onClick={onApprove}
              disabled={loading}
              style={{
                backgroundColor: "#28A745",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "12px 24px",
                fontSize: "16px",
                fontWeight: "600",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.6 : 1,
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <i className="fas fa-check"></i>
              {loading ? "Approving..." : "Approve Shop"}
            </button>

            <div style={{ flex: 1 }}>
              <textarea
                placeholder="Rejection reason (if rejecting)..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={2}
                style={{
                  width: "100%",
                  border: "1px solid #E5E7EB",
                  borderRadius: "8px",
                  padding: "12px",
                  fontSize: "14px",
                  fontFamily: "inherit",
                  resize: "vertical",
                  marginBottom: "8px",
                }}
              />
              <button
                onClick={handleReject}
                disabled={loading || !rejectionReason.trim()}
                style={{
                  backgroundColor: "#DC3545",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor:
                    loading || !rejectionReason.trim()
                      ? "not-allowed"
                      : "pointer",
                  opacity: loading || !rejectionReason.trim() ? 0.6 : 1,
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <i className="fas fa-times"></i>
                Reject with Reason
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Pagination Component
const PaginationComponent = ({ currentPage, totalPages, onPageChange }) => {
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push("...");
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "8px",
        marginTop: "32px",
        padding: "24px",
      }}
    >
      {/* Previous Button */}
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        style={{
          padding: "8px 12px",
          border: "1px solid #E5E7EB",
          borderRadius: "8px",
          backgroundColor: currentPage === 1 ? "#F3F4F6" : "#FFFFFF",
          color: currentPage === 1 ? "#9CA3AF" : "#374151",
          cursor: currentPage === 1 ? "not-allowed" : "pointer",
          fontSize: "14px",
          fontWeight: "500",
          display: "flex",
          alignItems: "center",
          gap: "4px",
        }}
      >
        <i className="fas fa-chevron-left"></i>
        Previous
      </button>

      {/* Page Numbers */}
      {getPageNumbers().map((page, index) => (
        <button
          key={index}
          onClick={() => typeof page === "number" && onPageChange(page)}
          disabled={page === "..."}
          style={{
            padding: "8px 12px",
            border: "1px solid #E5E7EB",
            borderRadius: "8px",
            backgroundColor: page === currentPage ? "#4A90E2" : "#FFFFFF",
            color:
              page === currentPage
                ? "#FFFFFF"
                : page === "..."
                ? "#9CA3AF"
                : "#374151",
            cursor: page === "..." ? "default" : "pointer",
            fontSize: "14px",
            fontWeight: page === currentPage ? "600" : "500",
            minWidth: "40px",
          }}
        >
          {page}
        </button>
      ))}

      {/* Next Button */}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        style={{
          padding: "8px 12px",
          border: "1px solid #E5E7EB",
          borderRadius: "8px",
          backgroundColor: currentPage === totalPages ? "#F3F4F6" : "#FFFFFF",
          color: currentPage === totalPages ? "#9CA3AF" : "#374151",
          cursor: currentPage === totalPages ? "not-allowed" : "pointer",
          fontSize: "14px",
          fontWeight: "500",
          display: "flex",
          alignItems: "center",
          gap: "4px",
        }}
      >
        Next
        <i className="fas fa-chevron-right"></i>
      </button>
    </div>
  );
};
