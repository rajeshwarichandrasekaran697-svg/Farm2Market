import React, { useEffect, useState, useCallback } from "react";
import { io } from "socket.io-client";
import ChatBox from "../components/ChatBox";
import LogoutButton from "../components/LogoutButton";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const BACKEND_URL = "https://farm2market-1kji.onrender.com";

function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [popup, setPopup] = useState("");
  const [trackingId, setTrackingId] = useState(null);

  const token = localStorage.getItem("token");

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
  });

  // ================= LOAD ORDERS =================

  const loadOrders = useCallback(async () => {
    try {
      const currentToken = localStorage.getItem("token");

      if (!currentToken) {
        console.error("Admin token not found");
        return;
      }

      const res = await fetch(`${BACKEND_URL}/api/orders/all`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to load orders");
      }

      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("LOAD ORDERS ERROR:", err);
    }
  }, []);

  // ================= SOCKET =================

  useEffect(() => {
    if (!token) return;

    loadOrders();

    const socket = io(BACKEND_URL, {
      transports: ["websocket", "polling"],
    });

    socket.on("orderNotification", () => {
      setPopup("🛒 New Order Received!");
      loadOrders();

      setTimeout(() => setPopup(""), 3000);
    });

    socket.on("orderStatusUpdated", loadOrders);
    socket.on("newOrder", loadOrders);

    return () => {
      socket.disconnect();
    };
  }, [token, loadOrders]);

  // ================= UPDATE STATUS =================

  const updateStatus = async (id) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/status/${id}`, {
        method: "POST",
        headers: authHeaders(),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Status update failed");
      }

      await loadOrders();
      alert("Order status updated successfully");
    } catch (err) {
      alert(err.message || "Unable to update order status");
    }
  };

  // ================= START TRACKING =================

  const startTracking = (orderId) => {
    if (!navigator.geolocation) {
      alert("GPS not supported");
      return;
    }

    if (trackingId !== null) {
      navigator.geolocation.clearWatch(trackingId);
    }

    const id = navigator.geolocation.watchPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          const res = await fetch(
            `${BACKEND_URL}/api/orders/location/${orderId}`,
            {
              method: "POST",
              headers: authHeaders(),
              body: JSON.stringify({ lat, lng }),
            },
          );

          if (!res.ok) {
            const data = await res.json();
            console.error("LOCATION UPDATE ERROR:", data);
          }
        } catch (err) {
          console.error("Location update failed:", err);
        }
      },
      (err) => {
        console.error("GPS ERROR:", err);
        alert("Unable to access location. Check GPS permission.");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000,
      },
    );

    setTrackingId(id);
  };

  // ================= STOP TRACKING =================

  const stopTracking = () => {
    if (trackingId !== null) {
      navigator.geolocation.clearWatch(trackingId);
      setTrackingId(null);
      alert("Tracking stopped");
    }
  };

  // ================= CLEANUP =================

  useEffect(() => {
    return () => {
      if (trackingId !== null) {
        navigator.geolocation.clearWatch(trackingId);
      }
    };
  }, [trackingId]);

  // ================= REVENUE =================

  const revenue = orders.reduce(
    (total, order) =>
      total + Number(order.price || 0) * Number(order.quantity || 0),
    0,
  );

  // ================= CHART DATA =================

  const getChartData = () => {
    const map = {};

    orders.forEach((order) => {
      const date = order.createdAt
        ? new Date(order.createdAt).toLocaleDateString("en-IN")
        : "Unknown";

      map[date] =
        (map[date] || 0) +
        Number(order.price || 0) * Number(order.quantity || 0);
    });

    return Object.keys(map).map((date) => ({
      date,
      revenue: map[date],
    }));
  };

  // ================= PROGRESS =================

  const steps = ["Order Placed", "Shipped", "Out for Delivery", "Delivered"];

  const getStep = (status) => steps.indexOf(status);

  // ================= UI =================

  return (
    <div
      style={{
        padding: 20,
        background: "#f4f6f8",
        minHeight: "100vh",
      }}
    >
      {popup && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: "#28a745",
            color: "#fff",
            padding: 15,
            borderRadius: 10,
            zIndex: 1000,
          }}
        >
          {popup}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 20,
        }}
      >
        <h1>🧑‍💼 Admin Dashboard</h1>
        <LogoutButton />
      </div>

      <h3>Total Orders: {orders.length}</h3>
      <h3>Revenue: ₹{revenue}</h3>

      <h2>📊 Daily Revenue</h2>

      <div
        style={{
          width: "100%",
          maxWidth: 900,
          height: 350,
          margin: "20px auto",
          background: "#fff",
          padding: 20,
          borderRadius: 12,
          boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
          boxSizing: "border-box",
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={getChartData()}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="revenue"
              stroke="#66bb6a"
              strokeWidth={3}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h2>📦 Orders</h2>

      {orders.length === 0 ? (
        <p>No orders</p>
      ) : (
        orders.map((order) => {
          const currentStep = getStep(order.status);

          return (
            <div
              key={order._id}
              style={{
                background: "#fff",
                padding: 15,
                marginTop: 10,
                borderRadius: 10,
              }}
            >
              <h3>{order.productName}</h3>

              <p>₹{order.price}</p>
              <p>Qty: {order.quantity}</p>
              <p>📞 {order.buyerPhone}</p>

              <p>
                {order.deliveryDate
                  ? new Date(order.deliveryDate).toDateString()
                  : "Delivery date unavailable"}
              </p>

              <p>{order.deliveryTime || "N/A"}</p>

              <p
                style={{
                  color: order.status === "Delivered" ? "green" : "orange",
                }}
              >
                {order.status}
              </p>

              <div
                style={{
                  display: "flex",
                  marginTop: 10,
                }}
              >
                {steps.map((step, index) => (
                  <div
                    key={step}
                    style={{
                      flex: 1,
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        background:
                          currentStep >= 0 && index <= currentStep
                            ? "green"
                            : "gray",
                        margin: "auto",
                      }}
                    />

                    <p style={{ fontSize: 12 }}>{step}</p>
                  </div>
                ))}
              </div>

              {order.status !== "Delivered" && (
                <button onClick={() => updateStatus(order._id)}>
                  Update Status
                </button>
              )}

              <button
                onClick={() => {
                  if (!order.buyerPhone) {
                    alert("Buyer phone number unavailable");
                    return;
                  }

                  const message = `Order Update: ${order.productName}`;

                  window.open(
                    `https://wa.me/91${order.buyerPhone}?text=${encodeURIComponent(
                      message,
                    )}`,
                    "_blank",
                  );
                }}
              >
                📲 WhatsApp
              </button>

              <button
                onClick={() => (window.location.href = `/track/${order._id}`)}
                style={{
                  background: "#1e7d34",
                  color: "#fff",
                  padding: "8px 12px",
                  border: "none",
                  borderRadius: 6,
                  marginTop: 5,
                }}
              >
                🚚 Track
              </button>

              {order.status !== "Delivered" && (
                <>
                  <button
                    onClick={() => startTracking(order._id)}
                    style={{
                      marginTop: 5,
                      background: "#007bff",
                      color: "#fff",
                      padding: "8px 12px",
                      border: "none",
                      borderRadius: 6,
                    }}
                  >
                    📍 Start Tracking
                  </button>

                  <button
                    onClick={stopTracking}
                    style={{
                      marginTop: 5,
                      marginLeft: 10,
                      background: "red",
                      color: "#fff",
                      padding: "8px 12px",
                      border: "none",
                      borderRadius: 6,
                    }}
                  >
                    🛑 Stop
                  </button>
                </>
              )}
            </div>
          );
        })
      )}

      <ChatBox />
    </div>
  );
}

export default AdminDashboard;
