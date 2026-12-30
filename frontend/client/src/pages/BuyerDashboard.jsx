import React, { useEffect, useState } from "react";
import ChatBox from "../components/ChatBox";
import LogoutButton from "../components/LogoutButton";
import { io } from "socket.io-client";

const BACKEND_URL = "https://farm2market-1kji.onrender.com";

const socket = io(BACKEND_URL, {
  transports: ["websocket", "polling"],
});

// ================= MEDIA URL =================
const getMediaUrl = (file) => {
  if (!file) return "";

  if (typeof file === "object") {
    file = file.filename || file.path || file.url;
  }

  if (!file) return "";

  if (file.startsWith("http")) return file;

  const cleanPath = file.replace(/^\/+/, "");

  if (cleanPath.startsWith("uploads/")) {
    return `${BACKEND_URL}/${cleanPath}`;
  }

  return `${BACKEND_URL}/uploads/${cleanPath}`;
};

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

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const buyerPhone = user.phone || "0000000000";

  // ================= LOAD =================
  useEffect(() => {
    loadProducts();
    loadOrders();

    socket.on("newProduct", loadProducts);
    socket.on("productUpdated", loadProducts);
    socket.on("productDeleted", loadProducts);
    socket.on("orderStatusUpdated", loadOrders);

    return () => {
      socket.off("newProduct", loadProducts);
      socket.off("productUpdated", loadProducts);
      socket.off("productDeleted", loadProducts);
      socket.off("orderStatusUpdated", loadOrders);
    };
  }, []);

  // ================= PRODUCTS =================
  const loadProducts = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/products`);

      if (!res.ok) {
        throw new Error("Failed to load products");
      }

      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log("PRODUCT ERROR:", err);
    }
  };

  // ================= ORDERS =================

  const loadOrders = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        console.log("Login token missing");
        setOrders([]);
        return;
      }

      const res = await fetch(`${BACKEND_URL}/api/orders/my`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();

      if (!res.ok) {
        console.log("MY ORDERS API ERROR:", data);
        throw new Error(data.message || "Failed to load orders");
      }

      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log("ORDER LOAD ERROR:", err);
      setOrders([]);
    }
  };

  // ================= ORDER =================
  const orderPlaced = async () => {
    if (!selectedProduct) return alert("Select product");
    if (!method) return alert("Select payment");

    const token = localStorage.getItem("token");

    if (!token) {
      return alert("Please login again");
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/buy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          productId: selectedProduct._id,
          quantity: 1,
          paymentMethod: method,
          buyerPhone,
          buyerAddress: "Chennai",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        return alert(data.message || "Order failed");
      }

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

      if (data.whatsappURL) {
        window.open(data.whatsappURL, "_blank");
      }

      setTimeout(() => setNotification(""), 5000);

      setShowPayment(false);
      setMethod("");
      setShowPin(false);
      setPin("");
      setSelectedProduct(null);

      await loadProducts();
      await loadOrders();
    } catch (err) {
      console.log("ORDER ERROR:", err);
      alert("Something went wrong");
    }
  };

  // ================= UPI =================
  const payUPI = () => {
    if (!selectedProduct) return;

    alert(
      "Demo UPI payment only. Real payment verification is not configured.",
    );
  };

  // ================= CARD =================
  const cardPay = () => {
    if (pin.length !== 4) {
      return alert("Enter valid PIN");
    }

    alert(
      "Demo card payment only. Real card payment verification is not configured.",
    );
  };

  // ================= DOWNLOAD BILL =================
  const downloadBill = (order) => {
    const billWindow = window.open("", "_blank");

    if (!billWindow) {
      alert("Please allow pop-ups to download the bill.");
      return;
    }

    const escapeHTML = (value) =>
      String(value ?? "N/A").replace(
        /[&<>"']/g,
        (char) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[char],
      );

    const quantity = Number(order.quantity || 1);
    const price = Number(order.price || 0);
    const total = price * quantity;

    const orderDate = order.createdAt
      ? new Date(order.createdAt).toLocaleDateString()
      : "N/A";

    billWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Farm2Market Invoice</title>

        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 35px;
            color: #333;
          }

          .header {
            text-align: center;
            color: #207a36;
            border-bottom: 2px solid #207a36;
            padding-bottom: 15px;
          }

          .details {
            margin-top: 25px;
            line-height: 2;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
          }

          th, td {
            border: 1px solid #ddd;
            padding: 12px;
            text-align: left;
          }

          th {
            background: #eaf5ec;
          }

          .total {
            text-align: right;
            margin-top: 25px;
            font-size: 20px;
            color: #207a36;
          }

          .footer {
            margin-top: 50px;
            text-align: center;
            color: #777;
          }

          @media print {
            button {
              display: none;
            }
          }
        </style>
      </head>

      <body>
        <div class="header">
          <h1>🌾 Farm2Market</h1>
          <h3>Purchase Invoice</h3>
        </div>

        <div class="details">
          <b>Order ID:</b> ${escapeHTML(order._id)}<br/>
          <b>Buyer Phone:</b> ${escapeHTML(order.buyerPhone)}<br/>
          <b>Order Date:</b> ${escapeHTML(orderDate)}<br/>
          <b>Payment Method:</b> ${escapeHTML(order.paymentMethod)}<br/>
          <b>Order Status:</b> ${escapeHTML(order.status)}
        </div>

        <table>
          <tr>
            <th>Product</th>
            <th>Quantity</th>
            <th>Price</th>
            <th>Total</th>
          </tr>

          <tr>
            <td>${escapeHTML(order.productName)}</td>
            <td>${escapeHTML(quantity)}</td>
            <td>₹${escapeHTML(price)}</td>
            <td>₹${total.toFixed(2)}</td>
          </tr>
        </table>

        <h2 class="total">
          Total Amount: ₹${total.toFixed(2)}
        </h2>

        <div class="footer">
          <p>Thank you for choosing Farm2Market!</p>
          <p>
            This is an order invoice, not a payment confirmation.
          </p>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        <\/script>
      </body>
      </html>
    `);

    billWindow.document.close();
  };

  // ================= UI =================
  return (
    <div
      style={{
        padding: 20,
        background: "#f4f6f9",
        minHeight: "100vh",
      }}
    >
      {notification && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            zIndex: 1000,
            background: "#1e7d34",
            color: "#fff",
            padding: "15px 20px",
            borderRadius: 10,
            whiteSpace: "pre-line",
            boxShadow: "0 5px 15px rgba(0,0,0,0.3)",
          }}
        >
          {notification}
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
        <h1>🌾 Agri Marketplace</h1>
        <LogoutButton />
      </div>

      {/* SEARCH */}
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

      {/* PRODUCTS */}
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
              onClick={() => {
                setSelectedProduct(p);
                setMethod("");
                setShowPayment(false);
                setShowPin(false);
              }}
            >
              {p.images?.length > 0 && (
                <img
                  src={getMediaUrl(p.images[0])}
                  alt={p.name}
                  onError={(e) => {
                    console.log("Product image failed:", e.target.src);
                    e.target.style.display = "none";
                  }}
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

              <p
                style={{
                  color: p.quantity === 0 ? "red" : "green",
                }}
              >
                {p.quantity === 0 ? "Out of Stock" : `Stock: ${p.quantity}`}
              </p>
            </div>
          ))}
      </div>

      {/* MY ORDERS */}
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

            <p>
              📅{" "}
              {o.deliveryDate
                ? new Date(o.deliveryDate).toDateString()
                : "Not available"}
            </p>

            <p>⏰ {o.deliveryTime || "N/A"}</p>

            <p
              style={{
                color: o.status === "Delivered" ? "green" : "orange",
              }}
            >
              {o.status}
            </p>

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
              onClick={() => (window.location.href = `/track/${o._id}`)}
            >
              📍 Track Order
            </button>

            <button
              onClick={() => downloadBill(o)}
              style={{
                marginTop: 10,
                marginLeft: 10,
                padding: "8px 12px",
                background: "#1976d2",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              📄 Download Bill
            </button>
          </div>
        ))
      )}

      {/* PRODUCT POPUP */}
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
            zIndex: 999,
            padding: 10,
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 20,
              width: "100%",
              maxWidth: 420,
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: 10,
            }}
          >
            <button
              onClick={() => {
                setSelectedProduct(null);
                setShowPayment(false);
                setMethod("");
                setShowPin(false);
              }}
            >
              ❌
            </button>

            <h2>{selectedProduct.name}</h2>
            <p>₹{selectedProduct.price}</p>

            <p style={{ color: "#555", marginTop: 10 }}>
              🌱 Fresh from Farm <br />
              🚚 Fast Delivery <br />⭐ Best Quality
            </p>

            {/* IMAGES */}
            {selectedProduct.images?.map((img, i) => (
              <img
                key={i}
                src={getMediaUrl(img)}
                alt={selectedProduct.name}
                onError={(e) => {
                  console.log("Popup image failed:", e.target.src);
                  e.target.style.display = "none";
                }}
                style={{
                  width: "100%",
                  marginTop: 10,
                  borderRadius: 10,
                }}
              />
            ))}

            {/* VIDEOS */}
            {selectedProduct.videos?.map((vid, i) => (
              <video
                key={i}
                controls
                preload="metadata"
                style={{
                  width: "100%",
                  marginTop: 10,
                  borderRadius: 10,
                }}
                onError={(e) => {
                  console.log("Video failed:", e.target.currentSrc);
                }}
              >
                <source src={getMediaUrl(vid)} type="video/mp4" />
                Your browser does not support video.
              </video>
            ))}

            <button
              style={{
                background: selectedProduct.quantity === 0 ? "gray" : "#ff9800",
                color: "#fff",
                width: "100%",
                padding: 10,
                marginTop: 10,
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
              disabled={selectedProduct.quantity === 0}
              onClick={() => setShowPayment(true)}
            >
              Buy Now
            </button>

            {/* PAYMENT */}
            {showPayment && (
              <div style={{ marginTop: 10 }}>
                <h3>Select Payment Method</h3>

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

                <br />

                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    checked={method === "card"}
                    onChange={() => {
                      setMethod("card");
                      setShowPin(false);
                    }}
                  />
                  Card
                </label>

                <br />

                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi"
                    checked={method === "upi"}
                    onChange={() => {
                      setMethod("upi");
                      setShowPin(false);
                    }}
                  />
                  UPI
                </label>

                <br />

                <label>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="qr"
                    checked={method === "qr"}
                    onChange={() => {
                      setMethod("qr");
                      setShowPin(false);
                    }}
                  />
                  QR
                </label>

                <br />

                {method === "cash" && (
                  <button onClick={orderPlaced}>Confirm Order</button>
                )}

                {method === "upi" && (
                  <button onClick={payUPI}>Pay UPI (Demo)</button>
                )}

                {method === "qr" && (
                  <div style={{ textAlign: "center" }}>
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
                        `upi://pay?pa=test@upi&pn=${selectedProduct.name}&am=${selectedProduct.price}&cu=INR`,
                      )}`}
                      alt="Demo UPI QR"
                      style={{ maxWidth: "100%" }}
                    />

                    <p>Demo QR only – payment is not verified.</p>

                    <button
                      onClick={() =>
                        alert("Real QR payment verification is not configured.")
                      }
                    >
                      Demo QR
                    </button>
                  </div>
                )}

                {method === "card" && (
                  <div>
                    <p>
                      Demo card option – real card payment is not configured.
                    </p>

                    <button onClick={() => setShowPin(true)}>
                      Enter Demo PIN
                    </button>
                  </div>
                )}

                {showPin && method === "card" && (
                  <div>
                    <input
                      type="password"
                      placeholder="Enter 4 digit demo PIN"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                    />

                    <button onClick={cardPay}>Demo Pay</button>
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
