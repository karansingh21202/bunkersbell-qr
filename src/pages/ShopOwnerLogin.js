// src/pages/ShopOwnerLogin.js
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

export default function ShopOwnerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill all fields");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      // Check if user is a shop owner
      const shopOwnerRef = doc(db, "shopOwners", user.uid);
      const shopOwnerDoc = await getDoc(shopOwnerRef);

      if (!shopOwnerDoc.exists()) {
        setError("No shop found for this account. Please contact admin.");
        await auth.signOut();
        return;
      }

      const shopOwnerData = shopOwnerDoc.data();

      // Check if shop is approved
      if (shopOwnerData.status !== "approved") {
        setError(
          "Your shop is not approved yet. Please wait for admin approval."
        );
        await auth.signOut();
        return;
      }

      // Redirect to shop dashboard
      navigate(`/dashboard/${shopOwnerData.shopId}`);
    } catch (error) {
      console.error("Login error:", error);
      setError(error.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 400, margin: "0 auto" }}>
        <h2>Shop Owner Login</h2>
        <p className="small">Login to access your shop dashboard</p>

        {error && (
          <div
            style={{
              background: "#fee",
              color: "#c33",
              padding: "12px",
              borderRadius: "4px",
              marginBottom: "16px",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: "16px" }}>
            <input
              type="email"
              className="input"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <input
              type="password"
              className="input"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn"
            disabled={loading}
            style={{ width: "100%", marginBottom: "16px" }}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div style={{ textAlign: "center" }}>
          <p className="small">
            Don't have an account?{" "}
            <button
              className="btn secondary"
              onClick={() => navigate("/register")}
              style={{ padding: "4px 8px" }}
            >
              Register Shop
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
