// src/pages/ShopMenuPage.js
import {
  addDoc,
  collection,
  onSnapshot,
  serverTimestamp,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { db } from "../firebase";

// --- Font Awesome Integration ---
// Step 1: Run `npm install @fortawesome/fontawesome-svg-core @fortawesome/free-solid-svg-icons @fortawesome/react-fontawesome`
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMapMarkerAlt,
  faPhone,
  faTrashAlt,
  faChevronDown,
  faPlus,
  faMinus,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";

export default function ShopMenuPage() {
  const { shopId } = useParams();
  const [customer, setCustomer] = useState("");
  const [table, setTable] = useState("");
  const [cart, setCart] = useState([]);
  const [openSections, setOpenSections] = useState({});
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [shopInfo, setShopInfo] = useState(null);

  // --- Data Fetching and Business Logic (Unchanged) ---
  useEffect(() => {
    if (!shopId) return;
    setLoading(true);

    const shopUnsub = onSnapshot(
      query(collection(db, "shopRegistrations"), where("__name__", "==", shopId)),
      (snap) => {
        if (!snap.empty) {
          const shopData = snap.docs[0].data();
          setShopInfo({
            name: shopData.info?.name || shopData.shopName || "Unknown Shop",
            address: shopData.info?.address || shopData.address || "",
            phone: shopData.info?.phone || shopData.phone || "",
          });
        }
      }
    );

    const menuUnsub = onSnapshot(
      query(collection(db, "menuItems"), where("shopId", "==", shopId)),
      (snap) => {
        const menuData = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setMenu(menuData);
        if (menuData.length > 0) {
            const firstCategory = menuData[0].category;
            setOpenSections({ [firstCategory]: true });
        }
        setLoading(false);
      }
    );

    return () => {
      shopUnsub();
      menuUnsub();
    };
  }, [shopId]);

  const formatCategory = (cat) =>
    cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();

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
      groups[cat].sort((a, b) => a.name.localeCompare(b.name));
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
      shopId: shopId,
      shopName: shopInfo?.name || "Unknown Shop",
      items: cart.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty })),
      total,
      status: "Pending",
      createdAt: serverTimestamp(),
      badge: "New", // Adding badge as requested
      category: "new", // Adding category as requested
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

  if (loading) {
    return (
      <div style={styles.centeredPage}>
        <p>Loading Menu...</p>
      </div>
    );
  }
  
  // --- Render Method (Redesigned with Font Awesome) ---
  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <header style={styles.headerCard}>
          <h1 style={styles.shopName}>{shopInfo?.name || "Welcome"}</h1>
          {shopInfo && (
            <div style={styles.shopInfoContainer}>
              <p style={styles.shopInfoItem}>
                <FontAwesomeIcon icon={faMapMarkerAlt} style={{ marginRight: '8px', color: '#718096' }} /> {shopInfo.address || "Address not available"}
              </p>
              {shopInfo.phone && (
                <p style={styles.shopInfoItem}>
                  <FontAwesomeIcon icon={faPhone} style={{ marginRight: '8px', color: '#718096' }} /> {shopInfo.phone}
                </p>
              )}
            </div>
          )}
          <p style={styles.welcomeMessage}>
            Browse the menu below and add items to your cart.
          </p>
          <div style={styles.inputIconWrapper}>
            <FontAwesomeIcon icon={faSearch} style={styles.inputIcon} />
            <input
              style={{...styles.input, paddingLeft: '40px'}}
              placeholder="Search for dishes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </header>

        <main style={styles.mainContent}>
          <div style={styles.menuSection}>
            {Object.keys(groupedMenu).length === 0 ? (
              <div style={styles.centeredCard}>
                <h3>No Menu Items Found</h3>
                <p>
                  {searchTerm
                    ? "Try a different search term."
                    : "This shop hasn't added any menu items yet."}
                </p>
              </div>
            ) : (
              Object.keys(groupedMenu).map((category) => (
                <div key={category} style={styles.categoryWrapper}>
                  <h3
                    style={styles.categoryHeader}
                    onClick={() => toggleSection(category)}
                  >
                    <span>{formatCategory(category)}</span>
                    <FontAwesomeIcon icon={faChevronDown} style={{ ...styles.chevron, transform: openSections[category] ? 'rotate(180deg)' : 'rotate(0deg)'}}/>
                  </h3>
                  {openSections[category] && (
                    <div style={styles.menuItemsGrid}>
                      {groupedMenu[category].map((item) => (
                        <div key={item.id} style={{ ...styles.menuItemCard, ...(!item.inStock && styles.menuItemOutOfStock) }}>
                          <div>
                            <h4 style={styles.menuItemName}>{formatCategory(item.name)}</h4>
                            <p style={styles.menuItemPrice}>₹{item.price}</p>
                          </div>
                          {item.inStock ? (
                            <button style={styles.addButton} onClick={() => addToCart(item)}>
                              <FontAwesomeIcon icon={faPlus} style={{ marginRight: '8px' }}/>
                              Add
                            </button>
                          ) : (
                            <span style={styles.outOfStockLabel}>Out of Stock</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <aside style={styles.cartSection}>
              <h2 style={{marginTop: 0}}>Your Order</h2>
               <div style={styles.inputGroup}>
                 <label style={styles.label}>Your Name*</label>
                 <input
                    style={styles.input}
                    placeholder="Enter your name"
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                  />
               </div>
               <div style={styles.inputGroup}>
                 <label style={styles.label}>Table / Phone (Optional)</label>
                 <input
                    style={styles.input}
                    placeholder="e.g., Table 5"
                    value={table}
                    onChange={(e) => setTable(e.target.value)}
                  />
               </div>

              <div style={styles.cartItemsContainer}>
                {cart.map((c) => (
                  <div key={c.id} style={styles.cartItem}>
                    <div>
                      <h4 style={styles.cartItemName}>{c.name}</h4>
                      <p style={styles.cartItemPrice}>₹{c.price} × {c.qty}</p>
                    </div>
                    <div style={styles.cartControls}>
                      <button style={styles.qtyButton} onClick={() => decQty(c.id)}><FontAwesomeIcon icon={faMinus} /></button>
                      <span style={styles.qtyText}>{c.qty}</span>
                      <button style={styles.qtyButton} onClick={() => addToCart(c)}><FontAwesomeIcon icon={faPlus} /></button>
                      <button style={{...styles.qtyButton, marginLeft: '10px'}} onClick={() => removeItem(c.id)}><FontAwesomeIcon icon={faTrashAlt} /></button>
                    </div>
                  </div>
                ))}
              </div>

              <div style={styles.cartTotalSection}>
                  <div style={styles.totalRow}>
                    <span style={styles.totalText}>Total</span>
                    <span style={styles.totalPrice}>₹{total}</span>
                  </div>
                  <button style={styles.placeOrderButton} onClick={placeOrder}>Place Order</button>
                  <button style={styles.clearCartButton} onClick={clearCart}>Clear Cart</button>
              </div>
            </aside>
          )}
        </main>
      </div>
    </div>
  );
}

// --- Styles Object ---
const styles = {
  page: { backgroundColor: '#f7f8fc', minHeight: '100vh', padding: '20px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' },
  container: { maxWidth: '1280px', margin: '0 auto' },
  centeredPage: { display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', color: '#555' },
  headerCard: { backgroundColor: 'white', borderRadius: '16px', padding: '30px', marginBottom: '30px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
  shopName: { margin: '0 0 10px 0', fontSize: '2.5rem', fontWeight: 'bold', color: '#1a202c' },
  shopInfoContainer: { display: 'flex', flexWrap: 'wrap', gap: '20px', color: '#5a677d', marginBottom: '15px' },
  shopInfoItem: { display: 'flex', alignItems: 'center', gap: '8px', margin: 0, fontSize: '1rem' },
  welcomeMessage: { margin: '0 0 20px 0', color: '#4a5568', fontSize: '1.1rem' },
  inputIconWrapper: { position: 'relative' },
  inputIcon: { position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: '#a0aec0' },
  input: { width: '100%', padding: '14px 16px', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '1rem', outline: 'none', transition: 'border-color 0.2s, box-shadow 0.2s', boxSizing: 'border-box' },
  mainContent: { display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '30px', alignItems: 'start' },
  menuSection: { display: 'flex', flexDirection: 'column', gap: '20px' },
  categoryWrapper: { backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', overflow: 'hidden' },
  categoryHeader: { padding: '20px', margin: 0, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1.4rem', fontWeight: '600', color: '#2d3748' },
  chevron: { transition: 'transform 0.3s ease', fontSize: '0.9em' },
  menuItemsGrid: { display: 'grid', gridTemplateColumns: '1fr', padding: '10px 20px 20px 20px', gap: '10px' },
  menuItemCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '12px', transition: 'border-color 0.2s, box-shadow 0.2s' },
  menuItemOutOfStock: { opacity: 0.5, backgroundColor: '#f7fafc' },
  menuItemName: { margin: '0 0 4px 0', fontSize: '1.1rem', fontWeight: '600', color: '#2d3748' },
  menuItemPrice: { margin: 0, fontSize: '1rem', color: '#4a5568', fontWeight: '500' },
  addButton: { backgroundColor: '#4a69e2', color: 'white', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem', transition: 'background-color 0.2s', display: 'flex', alignItems: 'center' },
  outOfStockLabel: { fontSize: '0.9rem', fontWeight: '500', color: '#e53e3e' },
  cartSection: { backgroundColor: 'white', borderRadius: '16px', padding: '30px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', position: 'sticky', top: '20px' },
  inputGroup: { marginBottom: '15px' },
  label: { display: 'block', marginBottom: '6px', fontWeight: '600', color: '#4a5568', fontSize: '0.9rem' },
  cartItemsContainer: { marginTop: '20px', maxHeight: '40vh', overflowY: 'auto', paddingRight: '10px' },
  cartItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 0', borderBottom: '1px solid #e2e8f0' },
  cartItemName: { margin: 0, fontWeight: '600', color: '#2d3748' },
  cartItemPrice: { margin: '4px 0 0 0', color: '#718096', fontSize: '0.9rem' },
  cartControls: { display: 'flex', alignItems: 'center' },
  qtyButton: { backgroundColor: '#edf2f7', border: '1px solid #e2e8f0', color: '#4a5568', width: '30px', height: '30px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' },
  qtyText: { width: '30px', textAlign: 'center', fontWeight: '600' },
  cartTotalSection: { paddingTop: '20px', marginTop: '10px', borderTop: '2px solid #e2e8f0' },
  totalRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '20px' },
  totalText: { fontSize: '1.2rem', fontWeight: '600', color: '#4a5568' },
  totalPrice: { fontSize: '1.8rem', fontWeight: 'bold', color: '#1a202c' },
  placeOrderButton: { width: '100%', backgroundColor: '#38a169', color: 'white', border: 'none', borderRadius: '10px', padding: '16px', fontSize: '1.1rem', fontWeight: '600', cursor: 'pointer', transition: 'background-color 0.2s' },
  clearCartButton: { width: '100%', backgroundColor: 'transparent', color: '#718096', border: 'none', marginTop: '10px', padding: '10px', fontSize: '0.9rem', fontWeight: '600', cursor: 'pointer' },
  centeredCard: { backgroundColor: 'white', borderRadius: '16px', padding: '40px', textAlign: 'center', color: '#718096', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }
};