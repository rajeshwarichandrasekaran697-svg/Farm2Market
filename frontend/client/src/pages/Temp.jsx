import React, { useState } from "react";

const API = "https://farm2market-1kji.onrender.com/api/auth";

function Login() {
  const [mode, setMode] = useState("login");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("buyer");
  const [otp, setOtp] = useState("");
  const [showOtp, setShowOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const resetOtp = () => {
    setOtp("");
    setShowOtp(false);
    setNotification(null);
  };

  const changeMode = (newMode) => {
    setMode(newMode);
    resetOtp();
    setRole("buyer");
  };

  // ================= SEND OTP =================
  const sendOTP = async () => {
    if (!phone.trim() && !email.trim()) {
      alert("Enter phone number or email");
      return;
    }

    if (phone.trim() && email.trim()) {
      alert("Use only phone OR email");
      return;
    }

    if (phone.trim() && phone.trim().length !== 10) {
      alert("Enter valid 10-digit phone number");
      return;
    }

    if (mode === "register" && role === "admin") {
      alert("Admin registration is not allowed.");
      return;
    }

    setLoading(true);
    setNotification(null);

    try {
      const res = await fetch(`${API}/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: phone.trim() || undefined,
          email: email.trim().toLowerCase() || undefined,
          role,
          mode,
        }),
      });

      const data = await res.json();

      console.log("OTP RESPONSE:", data);

      if (!res.ok) {
        alert(data.message || "Failed to generate OTP");
        return;
      }

      setShowOtp(true);

      if (data.otp) {
        setNotification({
          title: "Farm2Market OTP",
          message: "Your verification code is",
          otp: String(data.otp),
          type: "success",
        });
      } else {
        setNotification({
          title: "OTP Status",
          message:
            data.message ||
            "OTP generated. Check your registered phone or email.",
          otp: null,
          type: "success",
        });
      }
    } catch (error) {
      console.log("SEND OTP ERROR:", error);

      setNotification({
        title: "Error",
        message: "Server error. Please try again.",
        otp: null,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  // ================= VERIFY OTP =================
  const verifyOTP = async () => {
    if (!/^[0-9]{6}$/.test(otp)) {
      alert("Enter valid 6-digit OTP");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: phone.trim() || undefined,
          email: email.trim().toLowerCase() || undefined,
          otp,
          role,
          mode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "OTP verification failed");
        return;
      }

      if (!data.success || !data.token || !data.user) {
        alert("Invalid server response");
        return;
      }

      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);

      alert(
        mode === "register" ? "Registration successful!" : "Login successful!",
      );

      const userRole = data.user.role;

      if (userRole === "farmer") {
        window.location.href = "/farmer-dashboard";
      } else if (userRole === "buyer") {
        window.location.href = "/buyer-dashboard";
      } else if (userRole === "admin") {
        window.location.href = "/admin-dashboard";
      } else {
        alert("Invalid user role");
      }
    } catch (error) {
      console.log("VERIFY OTP ERROR:", error);
      alert("Error verifying OTP");
    } finally {
      setLoading(false);
    }
  };

  // ================= UI =================
  return (
    <div style={pageStyle}>
      {/* OTP NOTIFICATION */}
      {notification && (
        <div
          style={{
            ...notificationStyle,
            borderLeft:
              notification.type === "error"
                ? "5px solid #dc3545"
                : "5px solid #1e7d34",
          }}
        >
          <div style={notificationHeader}>
            <span style={{ fontSize: "24px" }}>🔔</span>

            <strong>{notification.title}</strong>

            <button
              type="button"
              onClick={() => setNotification(null)}
              style={closeButton}
            >
              ✕
            </button>
          </div>

          <p style={{ margin: "12px 0" }}>{notification.message}</p>

          {notification.otp && (
            <div style={otpDisplayStyle}>{notification.otp}</div>
          )}

          <small style={{ color: "#777" }}>Farm2Market • Verification</small>
        </div>
      )}

      {/* LEFT SIDE */}
      <div style={leftSide}>
        <div style={cardStyle}>
          <h2 style={{ marginBottom: 5 }}>Welcome 👋</h2>

          <h1 style={{ color: "#1e7d34", marginBottom: 20 }}>
            {mode === "login" ? "Login" : "Register"}
          </h1>

          {/* LOGIN / REGISTER */}
          <div style={modeContainer}>
            <button
              type="button"
              onClick={() => changeMode("login")}
              style={{
                ...modeButton,
                background: mode === "login" ? "#1e7d34" : "#eee",
                color: mode === "login" ? "#fff" : "#333",
              }}
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => changeMode("register")}
              style={{
                ...modeButton,
                background: mode === "register" ? "#1e7d34" : "#eee",
                color: mode === "register" ? "#fff" : "#333",
              }}
            >
              Register
            </button>
          </div>

          {/* ROLE */}
          <label style={labelStyle}>Select Role</label>

          <select
            value={role}
            disabled={showOtp || loading}
            onChange={(e) => setRole(e.target.value)}
            style={inputStyle}
          >
            <option value="buyer">🛒 Buyer</option>
            <option value="farmer">👨‍🌾 Farmer</option>

            {mode === "login" && <option value="admin">🛠 Admin</option>}
          </select>

          {/* PHONE */}
          <label style={labelStyle}>Phone Number</label>

          <input
            type="tel"
            placeholder="📱 Enter 10-digit phone number"
            value={phone}
            maxLength={10}
            disabled={showOtp || loading}
            onChange={(e) => {
              setPhone(e.target.value.replace(/\D/g, ""));
              setEmail("");
              resetOtp();
            }}
            style={inputStyle}
          />

          <p style={{ textAlign: "center", margin: "8px 0" }}>OR</p>

          {/* EMAIL */}
          <label style={labelStyle}>Email Address</label>

          <input
            type="email"
            placeholder="📧 Enter email"
            value={email}
            disabled={showOtp || loading}
            onChange={(e) => {
              setEmail(e.target.value);
              setPhone("");
              resetOtp();
            }}
            style={inputStyle}
          />

          {/* SEND OTP */}
          {!showOtp ? (
            <button
              type="button"
              onClick={sendOTP}
              disabled={loading}
              style={{
                ...btnGreen,
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Send Login OTP"
                  : "Send Registration OTP"}
            </button>
          ) : (
            <>
              <label style={labelStyle}>Enter OTP</label>

              <input
                type="text"
                inputMode="numeric"
                placeholder="🔐 6-digit OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                maxLength={6}
                style={{
                  ...inputStyle,
                  letterSpacing: "8px",
                  textAlign: "center",
                  fontSize: "18px",
                }}
              />

              <button
                type="button"
                onClick={verifyOTP}
                disabled={loading}
                style={{
                  ...btnBlue,
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>

              <button
                type="button"
                onClick={resetOtp}
                disabled={loading}
                style={backButton}
              >
                Change Phone / Email
              </button>
            </>
          )}

          <p style={footerText}>
            {mode === "login"
              ? "New to Farm2Market? Select Register."
              : "Already registered? Select Login."}
          </p>
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div style={rightSide}>
        <h1 style={{ fontSize: "40px" }}>Farm2Market 🌾</h1>

        <p style={description}>
          Fresh products directly from farmers to your home
        </p>

        <img
          src="https://cdn-icons-png.flaticon.com/512/2909/2909766.png"
          alt="farmer"
          style={{
            width: "200px",
            maxWidth: "80%",
            marginTop: 30,
          }}
        />
      </div>
    </div>
  );
}

// ================= STYLES =================

const pageStyle = {
  display: "flex",
  minHeight: "100vh",
  fontFamily: "Segoe UI, sans-serif",
  flexWrap: "wrap",
};

const leftSide = {
  flex: "1 1 420px",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "#f4f7f9",
  padding: "25px",
  boxSizing: "border-box",
};

const cardStyle = {
  width: "360px",
  maxWidth: "100%",
  background: "#fff",
  padding: "30px",
  borderRadius: "15px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
  boxSizing: "border-box",
};

const rightSide = {
  flex: "1 1 320px",
  minHeight: "400px",
  background: "linear-gradient(to right, #1e7d34, #4caf50)",
  color: "white",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  flexDirection: "column",
  textAlign: "center",
  padding: "40px",
  boxSizing: "border-box",
};

const description = {
  marginTop: 15,
  fontSize: "18px",
  maxWidth: "400px",
};

const modeContainer = {
  display: "flex",
  gap: "10px",
  marginBottom: "20px",
};

const modeButton = {
  flex: 1,
  padding: "11px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "bold",
};

const labelStyle = {
  display: "block",
  marginBottom: "6px",
  fontWeight: "600",
  fontSize: "14px",
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  marginBottom: "12px",
  borderRadius: "8px",
  border: "1px solid #ccc",
  outline: "none",
  boxSizing: "border-box",
};

const btnGreen = {
  width: "100%",
  padding: "12px",
  background: "#1e7d34",
  color: "#fff",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "bold",
};

const btnBlue = {
  width: "100%",
  padding: "12px",
  background: "#007bff",
  color: "#fff",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "bold",
};

const backButton = {
  width: "100%",
  padding: "10px",
  marginTop: "8px",
  background: "#eee",
  color: "#333",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
};

const footerText = {
  textAlign: "center",
  fontSize: "13px",
  color: "#666",
  marginTop: "18px",
};

// ================= NOTIFICATION STYLES =================

const notificationStyle = {
  position: "fixed",
  top: "20px",
  right: "20px",
  width: "280px",
  maxWidth: "calc(100vw - 40px)",
  padding: "18px",
  background: "#ffffff",
  color: "#222",
  borderRadius: "12px",
  boxShadow: "0 5px 25px rgba(0,0,0,0.25)",
  zIndex: 9999,
  borderLeft: "5px solid #1e7d34",
};

const notificationHeader = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
};

const closeButton = {
  marginLeft: "auto",
  border: "none",
  background: "transparent",
  cursor: "pointer",
  fontSize: "18px",
};

const otpDisplayStyle = {
  fontSize: "30px",
  fontWeight: "bold",
  letterSpacing: "7px",
  color: "#1e7d34",
  textAlign: "center",
  padding: "12px",
  background: "#eaf7ed",
  borderRadius: "8px",
  margin: "10px 0",
};

export default Login;
