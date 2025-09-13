// src/App.js
import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";
import "./App.css";
import logo from "./assets/pic.png";
// import CashierPage from "./pages/CashierPage"; // Deprecated - use ShopOwnerDashboard
import ShopOwnerLogin from "./pages/ShopOwnerLogin";
import MenuManagementPage from "./pages/MenuManagementPage";
import MenuPage from "./pages/MenuPage";
import QrPage from "./pages/QrPages";
import ShopRegistrationPage from "./pages/ShopRegistrationPage";
import AdminPanel from "./pages/AdminPanel";
import ShopOwnerDashboard from "./pages/ShopOwnerDashboard";
import ShopMenuPage from "./pages/ShopMenuPage";
import ShopMenuManagement from "./pages/ShopMenuManagement";

function App() {
  return (
    <Router>
      <header className="header">
        <img src={logo} alt="Bunkers Bell Logo" className="logo" />
        Bunkers Bell
      </header>
      <div className="container">
        {/* Navigation for testing - can be removed in production */}
        {/* <nav style={{ marginBottom: 16 }}>
          <Link to="/menu" style={{ marginRight: 12 }}>Menu</Link>
          <Link to="/cashier">Cashier</Link>
          <Link to="/register">Register Shop</Link>
          <Link to="/admin">Admin</Link>
        </nav> */}

        <Routes>
          <Route path="/" element={<Navigate to="/menu" replace />} />
          <Route path="/menu" element={<MenuPage />} />
          {/* <Route path="/cashier" element={<CashierPage />} /> */}
          <Route path="/menu-management" element={<MenuManagementPage />} />
          <Route path="/qr" element={<QrPage />} />

          {/* New multi-shop routes */}
          <Route path="/register" element={<ShopRegistrationPage />} />
          <Route path="/login" element={<ShopOwnerLogin />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/dashboard/:shopId" element={<ShopOwnerDashboard />} />
          <Route path="/shop/:shopId" element={<ShopMenuPage />} />
          <Route path="/manage-menu/:shopId" element={<ShopMenuManagement />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
