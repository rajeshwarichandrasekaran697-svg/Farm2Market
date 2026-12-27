import React, { useState } from "react";

function Login() {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("buyer");
  const [otp, setOtp] = useState("");
  const [showOtp, setShowOtp] = useState(false);
  const [loading, setLoading] = useState(false);

  /* =========================
     SEND OTP
  ========================= */

  const sendOTP = async () => {
    if (!phone && !email) {
      alert("Enter phone or email");
      return;
    }

    if (phone && email) {
      alert("Use only phone OR email");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        "http://localhost:5000/api/auth/send-otp",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone,
            email,
            role,
          }),
        }
      );

      const data = await res.json();

      setLoading(false);

      if (!res.ok) {
        alert(data.message || "Failed to send OTP");
        return;
      }

      // Testing only
      alert("OTP: " + data.otp);

      setShowOtp(true);
    } catch (error) {
      setLoading(false);

      console.log("SEND OTP ERROR:", error);

      alert("Server error");
    }
  };

  /* =========================
     VERIFY OTP
  ========================= */

  const verifyOTP = async () => {
    if (!otp) {
      alert("Enter OTP");
      return;
    }

    if (otp.length !== 6) {
      alert("Enter valid 6-digit OTP");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        "http://localhost:5000/api/auth/verify-otp",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            phone,
            email,
            otp,
          }),
        }
      );

      const data = await res.json();

      setLoading(false);

      if (!res.ok) {
        alert(data.message || "OTP verification failed");
        return;
      }

      if (data.success) {
        /* =========================
           SAVE LOGIN DATA
        ========================= */

        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );

        localStorage.setItem(
          "token",
          data.token
        );

        alert("Login Successful!");

        /* =========================
           ROLE BASED REDIRECT
        ========================= */

        if (data.user.role === "farmer") {
          window.location = "/farmer-dashboard";
        } else if (data.user.role === "buyer") {
          window.location = "/buyer-dashboard";
        } else if (data.user.role === "admin") {
          window.location = "/admin-dashboard";
        }
      }
    } catch (error) {
      setLoading(false);

      console.log("VERIFY OTP ERROR:", error);

      alert("Error verifying OTP");
    }
  };

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        fontFamily: "Segoe UI, sans-serif",
      }}
    >
      {/* =========================
          LEFT SIDE
      ========================= */}

      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "#f4f7f9",
        }}
      >
        <div
          style={{
            width: "360px",
            background: "#fff",
            padding: "35px",
            borderRadius: "15px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
            transition: "0.3s",
          }}
        >
          <h2 style={{ marginBottom: 5 }}>
            Welcome 👋
          </h2>

          <h1
            style={{
              color: "#1e7d34",
              marginBottom: 20,
            }}
          >
            Login
          </h1>

          {/* ROLE */}

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={inputStyle}
          >
            <option value="buyer">
              🛒 Buyer
            </option>

            <option value="farmer">
              👨‍🌾 Farmer
            </option>

            <option value="admin">
              🛠 Admin
            </option>
          </select>

          {/* PHONE */}

          <input
            type="text"
            placeholder="📱 Phone Number"
            value={phone}
            onChange={(e) => {
              const value = e.target.value;

              setPhone(value);

              if (value) {
                setEmail("");
              }
            }}
            style={inputStyle}
          />

          <p
            style={{
              textAlign: "center",
              margin: "10px 0",
            }}
          >
            OR
          </p>

          {/* EMAIL */}

          <input
            type="email"
            placeholder="📧 Email"
            value={email}
            onChange={(e) => {
              const value = e.target.value;

              setEmail(value);

              if (value) {
                setPhone("");
              }
            }}
            style={inputStyle}
          />

          {/* =========================
              SEND OTP / VERIFY OTP
          ========================= */}

          {!showOtp ? (
            <button
              onClick={sendOTP}
              disabled={loading}
              style={{
                ...btnGreen,
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? "Sending..." : "Send OTP"}
            </button>
          ) : (
            <>
              {/* OTP */}

              <input
                type="text"
                placeholder="🔐 Enter 6-digit OTP"
                value={otp}
                onChange={(e) => {
                  const value = e.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6);

                  setOtp(value);
                }}
                maxLength={6}
                style={{
                  ...inputStyle,
                  letterSpacing: "8px",
                  textAlign: "center",
                  fontSize: "18px",
                }}
              />

              <button
                onClick={verifyOTP}
                disabled={loading}
                style={{
                  ...btnBlue,
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading
                  ? "Verifying..."
                  : "Verify OTP"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* =========================
          RIGHT SIDE
      ========================= */}

      <div
        style={{
          flex: 1,
          background:
            "linear-gradient(to right, #1e7d34, #4caf50)",
          color: "white",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          textAlign: "center",
          padding: "40px",
        }}
      >
        <h1 style={{ fontSize: "40px" }}>
          Farm2Market 🌾
        </h1>

        <p
          style={{
            marginTop: 15,
            fontSize: "18px",
            maxWidth: "400px",
          }}
        >
          Fresh products directly from farmers
          to your home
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
   INPUT STYLE
========================= */

const inputStyle = {
  width: "100%",
  padding: "12px",
  marginBottom: "12px",
  borderRadius: "8px",
  border: "1px solid #ccc",
  outline: "none",
  boxSizing: "border-box",
};

/* =========================
   GREEN BUTTON
========================= */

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

/* =========================
   BLUE BUTTON
========================= */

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

export default Login;

