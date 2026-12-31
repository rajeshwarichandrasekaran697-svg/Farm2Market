import React, { useState, useEffect, useCallback } from "react";
import ChatBox from "../components/ChatBox";
import PriceGraph from "../components/PriceGraph";
import { io } from "socket.io-client";
import LogoutButton from "../components/LogoutButton";

const BACKEND_URL = "https://farm2market-1kji.onrender.com";

function FarmerDashboard() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [kg, setKg] = useState("");
  const [caption, setCaption] = useState("");
  const [image, setImage] = useState(null);
  const [video, setVideo] = useState(null);

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");

  const authHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    }),
    [],
  );

  // ================= LOAD PRODUCTS =================

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/products`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Products loading failed");
      }

      const user = JSON.parse(localStorage.getItem("user") || "{}");

      // Only products belonging to this farmer
      setProducts(
        Array.isArray(data)
          ? data.filter(
              (p) =>
                p.farmerId &&
                String(p.farmerId._id || p.farmerId) ===
                  String(user._id || user.id),
            )
          : [],
      );
    } catch (err) {
      console.error("PRODUCT LOAD ERROR:", err);
    }
  }, []);

  // ================= LOAD ORDERS =================

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/all`, {
        headers: authHeaders(),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Orders loading failed");
      }

      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("ORDER LOAD ERROR:", err);
      setOrders([]);
    }
  }, [authHeaders]);

  // ================= SOCKET =================

  useEffect(() => {
    if (!token) {
      alert("Please login again");
      return;
    }

    loadProducts();
    loadOrders();

    const socket = io(BACKEND_URL, {
      transports: ["websocket", "polling"],
    });

    socket.on("newProduct", loadProducts);
    socket.on("productUpdated", loadProducts);
    socket.on("productDeleted", loadProducts);

    socket.on("newOrder", () => {
      loadOrders();
      alert("New order received!");
    });

    socket.on("orderNotification", loadOrders);
    socket.on("orderStatusUpdated", loadOrders);

    return () => {
      socket.disconnect();
    };
  }, [token, loadProducts, loadOrders]);

  // ================= GRAPH DATA =================

  const getChartData = () => {
    const map = {};

    orders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString("en-IN");

      map[date] =
        (map[date] || 0) +
        Number(order.price || 0) * Number(order.quantity || 0);
    });

    return Object.keys(map).map((date) => ({
      date,
      revenue: map[date],
    }));
  };

  // ================= UPLOAD =================

  const uploadProduct = async () => {
    if (!name.trim() || price === "" || kg === "") {
      alert("Fill all fields");
      return;
    }

    const priceValue = Number(price);
    const quantityValue = Number(kg);

    if (
      !Number.isFinite(priceValue) ||
      priceValue <= 0 ||
      !Number.isInteger(quantityValue) ||
      quantityValue < 0
    ) {
      alert("Enter valid price and quantity");
      return;
    }

    if (!token) {
      alert("Please login again");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("price", priceValue);
      formData.append("quantity", quantityValue);
      formData.append("quote", caption.trim());

      if (image) formData.append("images", image);
      if (video) formData.append("videos", video);

      const response = await fetch(`${BACKEND_URL}/api/products/add`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || result.msg || "Upload failed");
      }

      alert("Product uploaded successfully!");

      setName("");
      setPrice("");
      setKg("");
      setCaption("");
      setImage(null);
      setVideo(null);

      await loadProducts();
    } catch (err) {
      console.error("UPLOAD ERROR:", err);
      alert(err.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  // ================= UPDATE =================

  const updateProduct = async (id) => {
    const newPrice = prompt("Enter new price");
    if (newPrice === null) return;

    const newQty = prompt("Enter new quantity");
    if (newQty === null) return;

    const priceValue = Number(newPrice);
    const quantityValue = Number(newQty);

    if (
      !Number.isFinite(priceValue) ||
      priceValue <= 0 ||
      !Number.isInteger(quantityValue) ||
      quantityValue < 0
    ) {
      alert("Enter valid price and quantity");
      return;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/products/update/${id}`, {
        method: "PUT",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          price: priceValue,
          quantity: quantityValue,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Update failed");
      }

      alert("Product updated successfully");
      await loadProducts();
    } catch (err) {
      console.error("UPDATE ERROR:", err);
      alert(err.message || "Update failed");
    }
  };

  // ================= DELETE =================

  const deleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/products/delete/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Delete failed");
      }

      alert("Product deleted successfully");
      await loadProducts();
    } catch (err) {
      console.error("DELETE ERROR:", err);
      alert(err.message || "Delete failed");
    }
  };

  // ================= UI =================

  return (
    <div style={{ padding: 30, background: "#f4f6f8", minHeight: "100vh" }}>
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

      <PriceGraph data={getChartData()} />

      <h2>Add Product</h2>

      <input
        placeholder="Product Name"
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
        placeholder="Quantity"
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
        onChange={(e) => setImage(e.target.files[0] || null)}
      />

      <input
        type="file"
        accept="video/*"
        onChange={(e) => setVideo(e.target.files[0] || null)}
      />

      <button onClick={uploadProduct} disabled={loading}>
        {loading ? "Uploading..." : "Upload Product"}
      </button>

      <h2 style={{ marginTop: 30 }}>Your Products</h2>

      {products.length === 0 ? (
        <p>No products yet</p>
      ) : (
        products.map((product) => (
          <div key={product._id} style={card}>
            <h3>{product.name}</h3>
            <p>₹{product.price}</p>

            <p style={{ color: product.quantity === 0 ? "red" : "green" }}>
              {product.quantity === 0
                ? "Out of Stock"
                : `Stock: ${product.quantity}`}
            </p>

            <button onClick={() => updateProduct(product._id)}>Update</button>

            <button onClick={() => deleteProduct(product._id)}>Delete</button>
          </div>
        ))
      )}

      <h2 style={{ marginTop: 30 }}>Orders for Your Products</h2>

      {orders.length === 0 ? (
        <p>No orders yet</p>
      ) : (
        orders.map((order) => (
          <div key={order._id} style={card}>
            <h3>{order.productName}</h3>
            <p>Quantity: {order.quantity}</p>
            <p>Price: ₹{order.price}</p>
            <p>Buyer: {order.buyerPhone}</p>
            <p>Status: {order.status}</p>
            <p>
              Date:{" "}
              {order.createdAt
                ? new Date(order.createdAt).toLocaleDateString("en-IN")
                : "N/A"}
            </p>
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
  boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
};

export default FarmerDashboard;
