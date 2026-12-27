const router = require("express").Router();
const axios = require("axios");
const Chat = require("../models/Chat");

/* ================= SEND MESSAGE ================= */
router.post("/", async (req, res) => {
  try {
    const { message, sender } = req.body;

    if (!message) {
      return res.status(400).json({ msg: "Message required" });
    }

    let reply = "";

    try {
      const ai = await axios.post("http://127.0.0.1:5001/chat", { message });
      reply = ai.data.reply || "AI no response";
    } catch {
      reply = "🤖 AI: " + message;
    }

    const chat = new Chat({
      sender,
      message,
      reply
    });

    await chat.save();

    res.json({ success: true, reply });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Chat error" });
  }
});

/* ================= GET ALL CHATS (🔥 ADMIN) ================= */
router.get("/all", async (req, res) => {
  try {
    const chats = await Chat.find().sort({ createdAt: -1 });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ msg: "Fetch error" });
  }
});

module.exports = router;