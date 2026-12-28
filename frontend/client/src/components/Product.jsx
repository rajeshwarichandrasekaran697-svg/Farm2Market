import React, { useEffect, useState } from "react";

const Products = ({ userPhone, userRole }) => {
  const [products, setProducts] = useState([]);
  const [qrData, setQrData] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    const res = await fetch(
      " https://farm2market-1kji.onrender.com/api/products",
    );
    setProducts(await res.json());
  };

  const handleGenerateQr = async (productId) => {
    const res = await fetch(
      " https://farm2market-1kji.onrender.com/api/products/generate-qr",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      },
    );
    setQrData(await res.json());
  };

  return (
    <div>
      {products.map((p) => (
        <div key={p._id}>
          <h3>{p.name}</h3>
          <p>₹{p.price}</p>

          {/* ✅ FIXED IMAGE */}
          {p.images?.length > 0 && (
            <img
              src={` https://farm2market-1kji.onrender.com/uploads/${p.images[0]}`}
              width="200"
            />
          )}

          {p.video && (
            <video
              src={` https://farm2market-1kji.onrender.com/uploads/${p.video}`}
              width="300"
              controls
            />
          )}

          {userRole === "buyer" && (
            <button onClick={() => handleGenerateQr(p._id)}>Pay Now</button>
          )}

          {qrData && (
            <div>
              <img src={qrData.qrImage} width="150" />
              <p>Amount ₹{qrData.amount}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default Products;
