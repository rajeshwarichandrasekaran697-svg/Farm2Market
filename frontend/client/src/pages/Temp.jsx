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

  const resetOtp = () => {
    setOtp("");
    setShowOtp(false);
  };

  const changeMode = (newMode) => {
    setMode(newMode);
    resetOtp();
  };

  /* =========================
     SEND OTP
  ========================= */

  const sendOTP = async () => {
    if (!phone.trim() && !email.trim()) {
      alert("Enter phone number or email");
      return;
    }

    if (phone.trim() && email.trim()) {
      alert("Use only phone OR email");
      return;
    }

    if (mode === "register" && role === "admin") {
      alert("Admin registration is not allowed.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API}/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          role,
          mode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Failed to send OTP");
        return;
      }

      if (data.otp) {
        alert("Testing OTP: " + data.otp);
      } else {
        alert(data.message || "OTP requested successfully");
      }

      setShowOtp(true);
    } catch (error) {
      console.log("SEND OTP ERROR:", error);
      alert("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* =========================
     VERIFY OTP
  ========================= */

  const verifyOTP = async () => {
    if (!otp || otp.length !== 6) {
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
          email: email.trim() || undefined,
          otp,
          role,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "OTP verification failed");
        return;
      }

      if (data.success) {
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("token", data.token);

        alert(
          mode === "register"
            ? "Registration successful!"
            : "Login successful!",
        );

        if (data.user.role === "farmer") {
          window.location.href = "/farmer-dashboard";
        } else if (data.user.role === "buyer") {
          window.location.href = "/buyer-dashboard";
        } else if (data.user.role === "admin") {
          window.location.href = "/admin-dashboard";
        }
      }
    } catch (error) {
      console.log("VERIFY OTP ERROR:", error);
      alert("Error verifying OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      {/* LEFT SIDE */}

      <div style={leftSide}>
        <div style={cardStyle}>
          <h2 style={{ marginBottom: 5 }}>Welcome 👋</h2>

          <h1 style={{ color: "#1e7d34", marginBottom: 20 }}>
            {mode === "login" ? "Login" : "Register"}
          </h1>

          {/* MODE SELECT */}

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
            type="text"
            placeholder="📱 Enter phone number"
            value={phone}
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

          {/* OTP */}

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
            marginTop: 30,
          }}
        />
      </div>
    </div>
  );
}

/* =========================
   STYLES
========================= */

const pageStyle = {
  display: "flex",
  minHeight: "100vh",
  fontFamily: "Segoe UI, sans-serif",
};

const leftSide = {
  flex: 1,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "#f4f7f9",
  padding: "25px",
};

const cardStyle = {
  width: "360px",
  maxWidth: "100%",
  background: "#fff",
  padding: "30px",
  borderRadius: "15px",
  boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
};

const rightSide = {
  flex: 1,
  background: "linear-gradient(to right, #1e7d34, #4caf50)",
  color: "white",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  flexDirection: "column",
  textAlign: "center",
  padding: "40px",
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

export default Login;
