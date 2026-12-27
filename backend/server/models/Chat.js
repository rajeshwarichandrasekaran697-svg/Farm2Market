const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema({
  sender: String, // farmer / admin / buyer
  message: String,
  reply: String
}, { timestamps: true });

module.exports = mongoose.model("Chat", chatSchema);