import React, { useState, useEffect } from "react";
import ChatBox from "../components/ChatBox";
import PriceGraph from "../components/PriceGraph";
import { io } from "socket.io-client";
import LogoutButton from "../components/LogoutButton";

function FarmerDashboard() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [kg, setKg] = useState("");
  const [caption, setCaption] = useState("");
  const [image, setImage] = useState(null);
  const [video, setVideo] = useState(null);

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const socket = io("https://farm2market-1kji.onrender.com");

    loadProducts();
    loadOrders();

    socket.on("newProduct", loadProducts);
    socket.on("productUpdated", loadProducts);

    socket.on("productDeleted", (id) => {
      setProducts((prev) => prev.filter((p) => p._id !== id));
    });

    socket.on("newOrder", () => {
      loadOrders();
      alert("📢 New Order Received!");
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  /* ================= LOAD PRODUCTS ================= */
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

  /* ================= LOAD ORDERS ================= */
  const loadOrders = async () => {
    try {
      const res = await fetch(
        "https://farm2market-1kji.onrender.com/api/orders/all",
      );

      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log(err);
    }
  };

  /* ================= GRAPH DATA ================= */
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

  /* ================= UPLOAD ================= */
  const uploadProduct = async () => {
    try {
      if (!name || !price || !kg) {
        alert("Fill all fields");
        return;
      }

      const formData = new FormData();

      formData.append("name", name);
      formData.append("price", Number(price));
      formData.append("quantity", Number(kg));
      formData.append("quote", caption);

      if (image) formData.append("images", image);
      if (video) formData.append("videos", video);

      const response = await fetch(
        "https://farm2market-1kji.onrender.com/api/products/add",
        {
          method: "POST",
          body: formData,
        },
      );

      const result = await response.json();

      console.log("UPLOAD RESPONSE:", result);

      if (!response.ok || !result.success) {
        throw new Error(result.msg || "Upload failed");
      }

      alert("✅ Product uploaded successfully!");

      setName("");
      setPrice("");
      setKg("");
      setCaption("");
      setImage(null);
      setVideo(null);

      await loadProducts();
    } catch (err) {
      console.error("UPLOAD ERROR:", err);
      alert("❌ Upload failed: " + err.message);
    }
  };

  /* ================= UPDATE ================= */
  const updateProduct = async (id) => {
    try {
      const newPrice = prompt("Enter new price");
      const newQty = prompt("Enter new quantity");

      if (!newPrice || !newQty) return;

      const res = await fetch(
        `https://farm2market-1kji.onrender.com/api/products/update/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            price: Number(newPrice),
            quantity: Number(newQty),
          }),
        },
      );

      if (!res.ok) throw new Error("Update failed");

      alert("✅ Updated");
      loadProducts();
    } catch (err) {
      alert("❌ Update failed");
    }
  };

  /* ================= DELETE ================= */
  const deleteProduct = async (id) => {
    try {
      const res = await fetch(
        `https://farm2market-1kji.onrender.com/api/products/delete/${id}`,
        {
          method: "DELETE",
        },
      );

      if (!res.ok) throw new Error("Delete failed");

      alert("🗑 Deleted");
      loadProducts();
    } catch (err) {
      alert("❌ Delete failed");
    }
  };

  return (
    <div style={{ padding: 30, background: "#f4f6f8", minHeight: "100vh" }}>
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
        <h1>🌾 Farmer Dashboard</h1>
        <LogoutButton />
      </div>

      {/* GRAPH */}
      <PriceGraph data={getChartData()} />

      {/* INPUTS */}
      <input
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        type="number"
        placeholder="Price"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />

      <input
        type="number"
        placeholder="Qty"
        value={kg}
        onChange={(e) => setKg(e.target.value)}
      />

      <input
        placeholder="Caption"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
      />

      <input
        type="file"
        accept="image/*"
        onChange={(e) => setImage(e.target.files[0])}
      />

      <input
        type="file"
        accept="video/*"
        onChange={(e) => setVideo(e.target.files[0])}
      />

      <button onClick={uploadProduct}>Upload</button>

      {/* PRODUCTS */}
      <h3>Your Products</h3>

      {products.length === 0 ? (
        <p>No products yet 😐</p>
      ) : (
        products.map((p) => (
          <div key={p._id} style={card}>
            <p>
              <b>{p.name}</b>
            </p>
            <p>₹{p.price}</p>

            <p style={{ color: p.quantity === 0 ? "red" : "green" }}>
              {p.quantity === 0 ? "Out of Stock" : `Stock: ${p.quantity}`}
            </p>

            <button onClick={() => updateProduct(p._id)}>Update</button>

            <button onClick={() => deleteProduct(p._id)}>Delete</button>
          </div>
        ))
      )}

      <ChatBox />
    </div>
  );
}

const card = {
  background: "#fff",
  padding: 15,
  marginTop: 10,
  borderRadius: 10,
};

export default FarmerDashboard;
