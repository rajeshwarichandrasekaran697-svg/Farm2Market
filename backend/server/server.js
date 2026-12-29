const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const axios = require("axios");

require("dotenv").config({
  path: path.resolve(__dirname, ".env"),
});

console.log("Mongo URL loaded:", !!process.env.MONGO_URL);

// ================= APP =================
const app = express();

// ================= MIDDLEWARE =================
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  }),
);

app.use(express.json());

// ================= STATIC FILES =================
const uploadDir = path.join(__dirname, "uploads");

app.use("/uploads", express.static(uploadDir));

console.log("Upload directory:", uploadDir);

// ================= ROUTES =================
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const adminRoutes = require("./routes/adminRoutes");

// ================= MODELS =================
const Chat = require("./models/Chat");
const Order = require("./models/Order");

// ================= DATABASE =================
mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ MongoDB ERROR:", err));

// ================= SOCKET =================
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// Share socket with routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ================= API ROUTES =================
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/admin", adminRoutes);

// ================= ROOT =================
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Farm2Market Backend Running 🚀",
  });
});

// ================= AI CHAT =================
const getAIReply = async (message) => {
  try {
    const res = await axios({
      method: "post",
      url: "http://127.0.0.1:11434/api/generate",
      data: {
        model: "mistral",
        prompt: message,
        stream: false,
      },
      timeout: 60000,
    });

    return res.data.response || "🤖 No response";
  } catch (err) {
    console.log("⚠️ OLLAMA ERROR:", err.message);
    return "Sorry, AI assistant is temporarily unavailable.";
  }
};

// ================= SOCKET CHAT =================
io.on("connection", (socket) => {
  console.log("🟢 User connected");

  socket.on("sendMessage", async (data) => {
    const { message, sender } = data;

    if (!message) return;

    try {
      const farmerPrompt = `
You are a friendly Indian farmer.
Talk simple and natural.

Customer: ${message}
`;

      const reply = await getAIReply(farmerPrompt);

      await Chat.create({
        sender,
        message,
        reply,
      });

      socket.emit("receiveMessage", {
        user: message,
        bot: reply,
      });
    } catch (err) {
      console.log("❌ CHAT ERROR:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log("🔴 User disconnected");
  });
});

// ================= AUTO ORDER STATUS =================
setInterval(async () => {
  try {
    const orders = await Order.find();
    const now = new Date();

    for (let order of orders) {
      if (
        order.status !== "Delivered" &&
        order.deliveryDate &&
        new Date(order.deliveryDate) <= now
      ) {
        order.status = "Delivered";
        await order.save();

        console.log(`✅ Delivered: ${order.productName}`);
      }
    }
  } catch (err) {
    console.log("❌ AUTO STATUS ERROR:", err.message);
  }
}, 60000);

// ================= START SERVER =================
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
