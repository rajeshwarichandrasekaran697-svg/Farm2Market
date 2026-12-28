import { useState } from "react";
import axios from "axios";

function Payment() {
  const [loading, setLoading] = useState(false);

  // 🔥 demo values (later dynamic)
  const productId = "PUT_PRODUCT_ID_HERE";
  const buyer = "buyer001";

  /* ================= CREATE ORDER ================= */

  const startPayment = async () => {
    try {
      setLoading(true);

      // create backend order
      const res = await axios.post(
        " https://farm2market-1kji.onrender.com/api/payment/create-order",
        {
          productId,
          buyer,
        },
      );

      const { razorpayOrderId, amount, key, orderId } = res.data;

      /* ================= RAZORPAY OPEN ================= */

      const options = {
        key: key,
        amount: amount * 100,
        currency: "INR",
        name: "AgriBazaar",
        description: "Product Purchase",

        order_id: razorpayOrderId,

        handler: async function (response) {
          // verify payment
          await axios.post(
            " https://farm2market-1kji.onrender.com/api/payment/verify-payment",
            {
              ...response,
              orderId,
            },
          );

          // ✅ redirect success page
          window.location.href = "/payment-success";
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

  return (
    <div style={{ textAlign: "center", marginTop: 60 }}>
      <h2>Buy Product</h2>

      <button onClick={startPayment}>
        {loading ? "Processing..." : "Pay Now"}
      </button>
    </div>
  );
}

export default Payment;
