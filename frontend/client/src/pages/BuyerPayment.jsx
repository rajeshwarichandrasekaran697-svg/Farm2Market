import { useState } from "react";

function BuyerPayment({ product }) {
  const [loading, setLoading] = useState(false);

  const buyer = "8888888888"; // logged user phone

  /* ================= BUY PRODUCT ================= */

  const buyProduct = async () => {
    try {
      setLoading(true);

      // 1️⃣ create backend order
      const res = await fetch(
        " https://farm2market-1kji.onrender.com/api/payment/create-order",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product._id,
            buyer,
          }),
        },
      );

      const data = await res.json();

      /* ================= RAZORPAY POPUP ================= */

      const options = {
        key: data.key,
        amount: data.amount * 100,
        currency: "INR",
        name: "AgriBazaar",
        description: product.name,
        order_id: data.razorpayOrderId,

        handler: async function (response) {
          // 2️⃣ verify payment
          await fetch(
            " https://farm2market-1kji.onrender.com/api/payment/verify-payment",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: data.orderId,
              }),
            },
          );

          alert("✅ Payment Successful!");
        },

        theme: {
          color: "#2e7d32",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.log(err);
      alert("Payment failed");
    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  return (
    <div style={{ marginTop: 20 }}>
      <button
        onClick={buyProduct}
        disabled={loading}
        style={{
          background: "green",
          color: "white",
          padding: "10px 20px",
          border: "none",
          cursor: "pointer",
          fontSize: 16,
        }}
      >
        {loading ? "Processing..." : "Buy Now"}
      </button>
    </div>
  );
}

export default BuyerPayment;
