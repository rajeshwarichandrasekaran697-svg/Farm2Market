import { useParams } from "react-router-dom";

function OrderDetails() {
  const { id } = useParams();

  return (
    <div style={{
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      height: "100vh",
      background: "#f4f6f9"
    }}>
      <div style={{
        background: "#fff",
        padding: 20,
        borderRadius: 15,
        width: 320,
        textAlign: "center",
        boxShadow: "0 10px 25px rgba(0,0,0,0.2)"
      }}>
        <h2>🛒 Order Confirmed</h2>
        <p>Order ID: {id}</p>

        <button style={{
          marginTop: 15,
          padding: 10,
          width: "100%",
          background: "#25D366",
          color: "#fff",
          border: "none",
          borderRadius: 10
        }}>
          Track Live 🚚
        </button>
      </div>
    </div>
  );
}

export default OrderDetails;