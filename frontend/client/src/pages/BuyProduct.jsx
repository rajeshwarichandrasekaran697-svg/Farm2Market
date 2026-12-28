import { useState } from "react";

export default function BuyProduct({ product }) {
  const [qr, setQr] = useState(null);
  const [upi, setUpi] = useState("");
  const [orderId, setOrderId] = useState(null);

  const userPhone = "9999999999"; // logged user phone

  /* ================= BUY CLICK ================= */

  const buyProduct = async () => {
    const res = await fetch(
      " https://farm2market-1kji.onrender.com/api/payment/create-order",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: product._id,
          buyer: userPhone,
        }),
      },
    );

    const data = await res.json();

    setQr(data.qrImage);
    setUpi(data.upiLink);
    setOrderId(data.orderId);
  };

  /* ================= CONFIRM PAYMENT ================= */

  const confirmPayment = async () => {
    await fetch(
      " https://farm2market-1kji.onrender.com/api/payment/confirm-payment",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
        }),
      },
    );

    alert("Payment Success ✅");
  };

  return (
    <div>
      <h2>{product.name}</h2>
      <h3>₹{product.price}</h3>

      {/* BUY BUTTON */}
      <button onClick={buyProduct}>Buy Now</button>

      {/* PAYMENT SECTION */}
      {qr && (
        <div style={{ marginTop: 20 }}>
          <h3>Scan & Pay</h3>

          <img src={qr} width="220" />

          <br />
          <br />

          <a href={upi}>Open Google Pay</a>
          <br />

          <a href={upi}>Open PhonePe</a>
          <br />

          <a href={upi}>Open Paytm</a>

          <br />
          <br />

          <button onClick={confirmPayment}>I Have Paid ✅</button>
        </div>
      )}
    </div>
  );
}
