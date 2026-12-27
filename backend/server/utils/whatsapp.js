const twilio = require("twilio");
require("dotenv").config();

const client = twilio(
  process.env.TWILIO_SID,
  process.env.TWILIO_AUTH
);

const sendWhatsAppMessage = async (to, message) => {
  try {
    const res = await client.messages.create({
      from: "whatsapp:+14155238886",
      to: `whatsapp:${to}`,
      body: message,
    });

    console.log("✅ WhatsApp Sent:", res.sid);
  } catch (err) {
    console.log("❌ WhatsApp Error:", err.message);
  }
};

module.exports = sendWhatsAppMessage;