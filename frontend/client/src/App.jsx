import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Temp";
import VerifyOTP from "./pages/VerifyOTP";
import BuyerDashboard from "./pages/BuyerDashboard";
import FarmerDashboard from "./pages/FarmerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Payment from "./pages/Payment";
import PaymentSuccess from "./pages/PaymentSuccess";
import AddProduct from "./pages/AddProduct";
import ChatBox from "./components/ChatBox";
import OrderDetails from "./pages/OrderDetails";
import TrackOrder from "./pages/TrackOrder";
import VerifyOtp from "./pages/VerifyOTP";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/buyer-dashboard" element={<BuyerDashboard />} />
        <Route path="/farmer-dashboard" element={<FarmerDashboard />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/payment" element={<Payment />} />
        <Route path="/payment-success" element={<PaymentSuccess />} />
        <Route path="/add-product" element={<AddProduct />} />
        <Route path="/chatbot" element={<ChatBox />} />
        <Route path="/order/:id" element={<OrderDetails />} />
        <Route path="/track/:id" element={<TrackOrder />} />
        <Route path="*" element={<h1>Page Not Found</h1>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
