import React, { useEffect, useState } from "react";

function OrderHistory() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    fetch(
      " https://farm2market-1kji.onrender.com/api/orders/history/9999999999",
    )
      .then((res) => res.json())
      .then((data) => setOrders(data));
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h2>My Orders</h2>

      {orders.map((o) => (
        <div
          key={o._id}
          style={{
            border: "1px solid #ccc",
            padding: 10,
            marginTop: 10,
          }}
        >
          <h3>{o.productName}</h3>

          <p>₹{o.price}</p>

          <p>Status: {o.status}</p>
        </div>
      ))}
    </div>
  );
}

export default OrderHistory;
