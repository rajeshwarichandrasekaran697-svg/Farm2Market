import React, { useEffect, useState } from "react";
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

const socket = io("https://farm2market-1kji.onrender.com");

function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [popup, setPopup] = useState("");
  const [trackingId, setTrackingId] = useState(null);

  /* LOAD */
  useEffect(() => {
    loadOrders();

    socket.on("orderNotification", () => {
      setPopup("🛒 New Order Received!");
      loadOrders();

      setTimeout(() => setPopup(""), 3000);
    });

    socket.on("orderStatusUpdated", loadOrders);

    return () => {
      socket.off("orderNotification");
      socket.off("orderStatusUpdated");
    };
  }, []);

  /* FETCH */
  const loadOrders = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        console.log("Admin token not found");
        return;
      }

      const res = await fetch(
        "https://farm2market-1kji.onrender.com/api/orders/all",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await res.json();

      if (!res.ok) {
        console.log("Orders API Error:", data);
        return;
      }

      setOrders(Array.isArray(data) ? data : []);
      console.log("Total orders loaded:", data.length);
    } catch (err) {
      console.log("LOAD ORDERS ERROR:", err);
    }
  };

  /* UPDATE */

  const updateStatus = async (id) => {
    try {
      const token = localStorage.getItem("token");

      const res = await fetch(
        `https://farm2market-1kji.onrender.com/api/orders/status/${id}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await res.json();

      if (!res.ok) {
        console.log("STATUS UPDATE ERROR:", data);
        throw new Error(data.message || "Status update failed");
      }

      await loadOrders();
    } catch (err) {
      alert(err.message || "Unable to update order status");
      console.log(err);
    }
  };

  /* START TRACKING */
  const startTracking = (orderId) => {
    if (!navigator.geolocation) {
      return alert("GPS not supported");
    }

    if (trackingId) {
      navigator.geolocation.clearWatch(trackingId);
    }

    const id = navigator.geolocation.watchPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          await fetch(
            `https://farm2market-1kji.onrender.com/api/orders/location/${orderId}`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ lat, lng }),
            },
          );
        } catch {
          console.log("Location update failed");
        }
      },
      (err) => console.log(err),
      { enableHighAccuracy: true },
    );

    setTrackingId(id);
  };

  /* STOP TRACKING */
  const stopTracking = () => {
    if (trackingId) {
      navigator.geolocation.clearWatch(trackingId);
      setTrackingId(null);
      alert("Tracking Stopped");
    }
  };

  /* STOP TRACKING ON UNMOUNT */
  useEffect(() => {
    return () => {
      if (trackingId !== null) {
        navigator.geolocation.clearWatch(trackingId);
      }
    };
  }, [trackingId]);

  /* REVENUE */
  const revenue = orders.reduce(
    (a, b) => a + (b.price || 0) * (b.quantity || 0),
    0,
  );

  /* CHART DATA */
  const getChartData = () => {
    const map = {};

    orders.forEach((o) => {
      const date = new Date(o.createdAt).toLocaleDateString("en-IN");

      map[date] = (map[date] || 0) + (o.price || 0) * (o.quantity || 0);
    });

    return Object.keys(map).map((d) => ({
      date: d,
      revenue: map[d],
    }));
  };

  /* PROGRESS */
  const steps = ["Order Placed", "Shipped", "Out for Delivery", "Delivered"];

  const getStep = (status) => steps.indexOf(status);

  return (
    <div
      style={{
        padding: 20,
        background: "#f4f6f8",
        minHeight: "100vh",
      }}
    >
      {/* NOTIFICATION */}
      {popup && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: "#28a745",
            color: "#fff",
            padding: "15px",
            borderRadius: 10,
            zIndex: 1000,
          }}
        >
          {popup}
        </div>
      )}

      {/* HEADER */}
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

      {/* CHART */}
      <h2>📊 Daily Revenue</h2>

      <div
        style={{
          width: "100%",
          maxWidth: "900px",
          height: "350px",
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

      {/* ORDERS */}
      <h2>📦 Orders</h2>

      {orders.length === 0 ? (
        <p>No orders</p>
      ) : (
        orders.map((o) => {
          const currentStep = getStep(o.status);

          return (
            <div
              key={o._id}
              style={{
                background: "#fff",
                padding: 15,
                marginTop: 10,
                borderRadius: 10,
              }}
            >
              <h3>{o.productName}</h3>

              <p>₹{o.price}</p>
              <p>Qty: {o.quantity}</p>
              <p>📞 {o.buyerPhone}</p>

              <p>
                {o.deliveryDate
                  ? new Date(o.deliveryDate).toDateString()
                  : "Delivery date unavailable"}
              </p>

              <p>{o.deliveryTime || "N/A"}</p>

              <p
                style={{
                  color: o.status === "Delivered" ? "green" : "orange",
                }}
              >
                {o.status}
              </p>

              {/* PROGRESS */}
              <div
                style={{
                  display: "flex",
                  marginTop: 10,
                }}
              >
                {steps.map((s, i) => (
                  <div
                    key={i}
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
                        background: i <= currentStep ? "green" : "gray",
                        margin: "auto",
                      }}
                    />

                    <p style={{ fontSize: 12 }}>{s}</p>
                  </div>
                ))}
              </div>

              {/* ACTIONS */}
              {o.status !== "Delivered" && (
                <button onClick={() => updateStatus(o._id)}>
                  Update Status
                </button>
              )}

              <button
                onClick={() => {
                  const msg = `Order Delivered: ${o.productName}`;

                  window.open(
                    `https://wa.me/91${o.buyerPhone}?text=${encodeURIComponent(msg)}`,
                    "_blank",
                  );
                }}
              >
                📲 WhatsApp
              </button>

              <button
                onClick={() => (window.location.href = `/track/${o._id}`)}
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

              {/* TRACKING */}
              {o.status !== "Delivered" && (
                <>
                  <button
                    onClick={() => startTracking(o._id)}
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

      {/* CHATBOT */}
      <ChatBox />
    </div>
  );
}

export default AdminDashboard;
