import { useState } from "react";
import { useNavigate } from "react-router-dom";

function VerifyOtp() {
  const [otp, setOtp] = useState("");
  const navigate = useNavigate();

  const phone = localStorage.getItem("phone");
  const role = localStorage.getItem("role");

  const verify = async () => {
    const res = await fetch(
      " https://farm2market-1kji.onrender.com/api/auth/verify-otp",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone,
          otp,
        }),
      },
    );

    const data = await res.json();

    if (!res.ok) {
      alert(data.message);
      return;
    }

    alert("Login Success");

    if (role === "farmer") {
      navigate("/farmer-dashboard");
    } else {
      navigate("/buyer-dashboard");
    }
  };

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h2>Verify OTP</h2>

      <input
        placeholder="Enter OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
      />

      <br />
      <br />

      <button onClick={verify}>Verify</button>
    </div>
  );
}

export default VerifyOtp;
