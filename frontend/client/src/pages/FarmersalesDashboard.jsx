import { useEffect, useState } from "react";

function FarmerSalesDashboard() {

  const [orders, setOrders] = useState([]);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {

    try {

      const res = await fetch(
        "http://localhost:5000/api/orders/all"
      );

      const data = await res.json();

      setOrders(data);

    } catch (err) {
      console.log(err);
    }

  };

  /* CALCULATIONS */

  const totalOrders = orders.length;

  const totalRevenue = orders.reduce(
    (sum, o) => sum + o.price * o.quantity,
    0
  );

  return (

    <div style={{ padding: 20 }}>

      <h1>🌾 Farmer Sales Dashboard</h1>

      <div style={{ display: "flex", gap: 20 }}>

        <div style={card}>
          <h3>Total Orders</h3>
          <h2>{totalOrders}</h2>
        </div>

        <div style={card}>
          <h3>Total Revenue</h3>
          <h2>₹ {totalRevenue}</h2>
        </div>

      </div>

      <h2 style={{ marginTop: 30 }}>
        Sales History
      </h2>

      {orders.map((o) => (

        <div key={o._id} style={orderBox}>

          <p>
            <b>{o.productName}</b>
          </p>

          <p>
            Price: ₹{o.price}
          </p>

          <p>
            Quantity: {o.quantity}
          </p>

        </div>

      ))}

    </div>

  );

}

const card = {

  border: "1px solid #ccc",
  padding: 20,
  borderRadius: 10,
  width: 200,
  textAlign: "center",
  background: "#f5f5f5"

};

const orderBox = {

  border: "1px solid #ddd",
  padding: 10,
  marginTop: 10,
  borderRadius: 5

};

export default FarmerSalesDashboard;