import React, { useEffect, useState } from "react";
import ChatBox from "../components/ChatBox";
import { io } from "socket.io-client";

const socket = io("https://farm2market-1kji.onrender.com");

function BuyerDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [search, setSearch] = useState("");

  const [showPayment, setShowPayment] = useState(false);
  const [method, setMethod] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState("");

  const [notification, setNotification] = useState("");

  /* ✅ USER */
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const buyerPhone = user.phone || "0000000000";

  /* ================= LOAD ================= */
  useEffect(() => {
    loadProducts();
    loadOrders();

    socket.on("newProduct", loadProducts);
    socket.on("productUpdated", loadProducts);
    socket.on("productDeleted", loadProducts);

    return () => {
      socket.off("newProduct");
      socket.off("productUpdated");
      socket.off("productDeleted");
    };
  }, []);

  /* ================= PRODUCTS ================= */
  const loadProducts = async () => {
    try {
      const res = await fetch(
        "https://farm2market-1kji.onrender.com/api/products",
      );
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log(err);
    }
  };

  /* ================= ORDERS (🔥 FIXED) ================= */
  const loadOrders = async () => {
    try {
      // 🔥 REMOVE PHONE FILTER
      const res = await fetch(
        "https://farm2market-1kji.onrender.com/api/orders/all",
      );

      const data = await res.json();

      // 🔥 ALL ORDERS SHOW (old + new)
      setOrders(data);
    } catch (err) {
      console.log(err);
      setOrders([]);
    }
  };

  /* ================= ORDER ================= */
  const orderPlaced = async () => {
    if (!selectedProduct) return alert("Select product");
    if (!method) return alert("Select payment");

    try {
      const res = await fetch(
        "https://farm2market-1kji.onrender.com/api/orders/buy",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: selectedProduct._id,
            quantity: 1,
            paymentMethod: method,
            buyerPhone,
            buyerAddress: "Chennai", // 🔥 TEST
          }),
        },
      );

      /* 🔥 CHECK RESPONSE */
      if (!res.ok) {
        const errData = await res.json();
        return alert(errData.message || "Order failed");
      }

      const data = await res.json();

      /* 🔥 SAFE DATE */
      const deliveryDate = data.deliveryDate
        ? new Date(data.deliveryDate).toDateString()
        : "Not available";

      setNotification(
        `🛒 Order Confirmed!
📦 ${selectedProduct.name}
📅 ${deliveryDate}
⏰ ${data.deliveryTime || "N/A"}
📞 ${buyerPhone}`,
      );

      /* WhatsApp */
      if (data.whatsappURL) {
        window.open(data.whatsappURL, "_blank");
      }

      setTimeout(() => setNotification(""), 5000);

      /* RESET */
      setShowPayment(false);
      setMethod("");
      setShowPin(false);

      /* RELOAD */
      loadProducts();
      loadOrders();
    } catch (err) {
      console.log("ORDER ERROR:", err);
      alert("⚠️ Something went wrong");
    }
  };
  /* ================= PAY ================= */
  const payUPI = () => {
    window.location.href = `upi://pay?pa=test@upi&pn=${selectedProduct.name}&am=${selectedProduct.price}&cu=INR`;

    setTimeout(() => orderPlaced(), 2000);
  };

  const cardPay = () => {
    if (pin.length !== 4) return alert("Enter valid PIN");
    orderPlaced();
  };

  /* ================= UI ================= */
  return (
    <div style={{ padding: 20, background: "#f4f6f9", minHeight: "100vh" }}>
      {/* 🔔 Notification */}
      {notification && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: "#1e7d34",
            color: "#fff",
            padding: "15px 20px",
            borderRadius: "10px",
            whiteSpace: "pre-line",
            boxShadow: "0 5px 15px rgba(0,0,0,0.3)",
          }}
        >
          {notification}
        </div>
      )}

      <h1 style={{ textAlign: "center" }}>🌾 Agri Marketplace</h1>

      <input
        placeholder="🔍 Search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          padding: 10,
          width: "100%",
          maxWidth: 400,
          margin: "20px auto",
          display: "block",
          borderRadius: 8,
        }}
      />

      {/* ================= PRODUCTS ================= */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))",
          gap: 20,
        }}
      >
        {products
          .filter((p) => p.name?.toLowerCase().includes(search.toLowerCase()))
          .map((p) => (
            <div
              key={p._id}
              style={{
                background: "#fff",
                padding: 10,
                borderRadius: 10,
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              }}
              onClick={() => setSelectedProduct(p)}
            >
              {p.images?.length > 0 && (
                <img
                  src={`https://farm2market-1kji.onrender.com/uploads/${p.images[0]}`}
                  style={{
                    width: "100%",
                    height: 150,
                    objectFit: "cover",
                    borderRadius: 8,
                  }}
                />
              )}

              <h3>{p.name}</h3>
              <p>₹{p.price}</p>

              <p style={{ color: p.quantity === 0 ? "red" : "green" }}>
                {p.quantity === 0 ? "Out of Stock" : `Stock: ${p.quantity}`}
              </p>
            </div>
          ))}
      </div>

      {/* ================= ORDERS ================= */}
      <h2 style={{ marginTop: 40 }}>📦 My Orders</h2>

      {orders.length === 0 ? (
        <p>No Orders</p>
      ) : (
        orders.map((o) => (
          <div
            key={o._id}
            style={{
              background: "#fff",
              padding: 10,
              marginTop: 10,
              borderRadius: 10,
            }}
          >
            <h4>{o.productName}</h4>
            <p>₹{o.price}</p>
            <p>📦 Qty: {o.quantity}</p>
            <p>📞 {o.buyerPhone}</p>
            <p>📅 {new Date(o.deliveryDate).toDateString()}</p>
            <p>⏰ {o.deliveryTime}</p>

            <p
              style={{
                color: o.status === "Delivered" ? "green" : "orange",
              }}
            >
              {o.status}
            </p>

            {/* 🔥 TRACK BUTTON */}
            <button
              style={{
                marginTop: 10,
                padding: "8px 12px",
                background: "#1e7d34",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
              onClick={() => (window.location = `/track/${o._id}`)}
            >
              📍 Track Order
            </button>
          </div>
        ))
      )}

      {/* ================= POPUP ================= */}
      {selectedProduct && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 20,
              width: 420,
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: 10,
            }}
          >
            <button onClick={() => setSelectedProduct(null)}>❌</button>

            <h2>{selectedProduct.name}</h2>
            <p>₹{selectedProduct.price}</p>

            <p style={{ color: "#555", marginTop: 10 }}>
              🌱 Fresh from Farm <br />
              🚚 Fast Delivery <br />⭐ Best Quality
            </p>

            {selectedProduct.images?.map((img, i) => (
              <img
                key={i}
                src={`https://farm2market-1kji.onrender.com/uploads/${img}`}
                style={{ width: "100%", marginTop: 10, borderRadius: 10 }}
              />
            ))}

            {selectedProduct.videos?.map((vid, i) => (
              <video key={i} controls style={{ width: "100%", marginTop: 10 }}>
                <source
                  src={`https://farm2market-1kji.onrender.com/uploads/${vid}`}
                />
              </video>
            ))}

            <button
              style={{
                background: selectedProduct.quantity === 0 ? "gray" : "#ff9800",
                color: "#fff",
                width: "100%",
                padding: 10,
                marginTop: 10,
              }}
              disabled={selectedProduct.quantity === 0}
              onClick={() => setShowPayment(true)}
            >
              Buy Now
            </button>

            {showPayment && (
              <div style={{ marginTop: 10 }}>
                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash"
                    checked={method === "cash"}
                    onChange={() => setMethod("cash")}
                  />
                  Cash
                </label>

                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    checked={method === "card"}
                    onChange={() => setMethod("card")}
                  />
                  Card
                </label>

                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi"
                    checked={method === "upi"}
                    onChange={() => setMethod("upi")}
                  />
                  UPI
                </label>

                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="qr"
                    checked={method === "qr"}
                    onChange={() => setMethod("qr")}
                  />
                  QR
                </label>
                {method === "cash" && (
                  <button onClick={orderPlaced}>Confirm</button>
                )}

                {method === "upi" && <button onClick={payUPI}>Pay UPI</button>}

                {method === "qr" && (
                  <div style={{ textAlign: "center" }}>
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=test@upi&pn=${selectedProduct.name}&am=${selectedProduct.price}&cu=INR`}
                    />
                    <button onClick={orderPlaced}>I Paid</button>
                  </div>
                )}

                {method === "card" && (
                  <div>
                    <button onClick={() => setShowPin(true)}>Enter PIN</button>
                  </div>
                )}

                {showPin && (
                  <div>
                    <input
                      type="password"
                      maxLength="4"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                    />
                    <button onClick={cardPay}>Pay</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ChatBox />
    </div>
  );
}

export default BuyerDashboard;
