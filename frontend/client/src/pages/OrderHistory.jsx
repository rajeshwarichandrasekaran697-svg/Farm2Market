import React, { useEffect, useState } from "react";

function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setError("Please login to view your orders.");
          return;
        }

        const res = await fetch(
          "https://farm2market-1kji.onrender.com/api/orders/all",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Failed to fetch orders");
        }

        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        console.log("ORDER HISTORY ERROR:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  if (loading) {
    return <h3 style={{ padding: 20 }}>Loading orders...</h3>;
  }

  if (error) {
    return <div style={{ padding: 20, color: "red" }}>{error}</div>;
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>📦 My Orders</h2>

      {orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        orders.map((o) => (
          <div
            key={o._id}
            style={{
              border: "1px solid #ccc",
              padding: 15,
              marginTop: 10,
              borderRadius: 10,
            }}
          >
            <h3>{o.productName}</h3>
            <p>₹{o.price}</p>
            <p>Quantity: {o.quantity}</p>
            <p>Phone: {o.buyerPhone}</p>
            <p>Status: {o.status}</p>
          </div>
        ))
      )}
    </div>
  );
}

export default OrderHistory;
