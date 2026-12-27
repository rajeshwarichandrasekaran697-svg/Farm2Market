import React from "react";
import { useNavigate } from "react-router-dom";

function PaymentSuccess() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        textAlign: "center",
        marginTop: "80px",
      }}
    >
      <h1>🎉 Payment Successful</h1>

      <h3>Your order is confirmed ✅</h3>

      <p>Status: Paid</p>

      <button
        onClick={() => navigate("/buyer-dashboard")}
        style={{
          marginTop: "20px",
          padding: "10px 20px",
          backgroundColor: "#2e7d32",
          color: "white",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
        }}
      >
        Go to Dashboard
      </button>
    </div>
  );
}

export default PaymentSuccess;