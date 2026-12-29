import React from "react";
import { useNavigate } from "react-router-dom";

function LogoutButton() {
  const navigate = useNavigate();

  const handleLogout = () => {
    const confirmLogout = window.confirm("Are you sure you want to logout?");

    if (!confirmLogout) return;

    localStorage.removeItem("user");
    localStorage.removeItem("token");

    alert("Logged out successfully!");

    navigate("/", { replace: true });
  };

  return (
    <button
      onClick={handleLogout}
      style={{
        background: "#dc2626",
        color: "white",
        border: "none",
        padding: "10px 22px",
        borderRadius: "8px",
        cursor: "pointer",
        fontWeight: "bold",
        width: "auto",
        minWidth: "120px",
        display: "inline-flex",
        justifyContent: "center",
        alignItems: "center",
        flex: "0 0 auto",
      }}
    >
      🚪 Logout
    </button>
  );
}

export default LogoutButton;
