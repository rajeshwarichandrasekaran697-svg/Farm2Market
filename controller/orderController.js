const sendWhatsAppMessage = require("../utils/whatsapp");

const placeOrder = async (req, res) => {
  try {
    const { name, phone, product, price } = req.body;

    // 👉 Normally DB save here
    console.log("Order saved:", { name, phone, product, price });

    // 📲 Send WhatsApp
    const message = `
🛒 Order Confirmed!

👤 Name: ${name}
🥦 Product: ${product}
💰 Price: ₹${price}

Thank you for using Farm2Market 🌱
    `;

    await sendWhatsAppMessage(phone, message);

    res.status(200).json({
      success: true,
      message: "Order placed & WhatsApp sent",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

module.exports = { placeOrder };