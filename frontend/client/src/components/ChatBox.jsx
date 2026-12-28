import { useState, useEffect } from "react";
import { io } from "socket.io-client";

/* 🔥 FIX: socket outside */
const socket = io("https://farm2market-1kji.onrender.com", {
  transports: ["websocket", "polling"],
});

function ChatBox() {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [messages, setMessages] = useState([]);

  const sender = localStorage.getItem("role") || "user";

  useEffect(() => {
    socket.off("receiveMessage");

    socket.on("receiveMessage", (data) => {
      setMessages((prev) => {
        const updated = [...prev];

        // 🔥 remove typing safely
        if (
          updated.length &&
          updated[updated.length - 1].text === "Typing..."
        ) {
          updated.pop();
        }

        return [...updated, { text: data.bot, type: "bot" }];
      });
    });
  }, []);

  const sendMessage = () => {
    if (!msg.trim()) return;

    // 🔥 instant UI (no delay feel)
    setMessages((prev) => [
      ...prev,
      { text: msg, type: "user" },
      { text: "Typing...", type: "bot" },
    ]);

    socket.emit("sendMessage", {
      message: msg,
      sender,
    });

    setMsg("");
  };

  return (
    <>
      {/* FLOAT BUTTON */}
      <div onClick={() => setOpen(!open)} style={btn}>
        💬
      </div>

      {open && (
        <div style={chatBox}>
          <h4>🤖 AI Assistant</h4>

          <div style={msgBox}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  textAlign: m.type === "user" ? "right" : "left",
                  margin: "5px 0",
                }}
              >
                <span
                  style={{
                    background: m.type === "user" ? "#dcf8c6" : "#eee",
                    padding: "6px 10px",
                    borderRadius: 8,
                    display: "inline-block",
                  }}
                >
                  {m.text}
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 5 }}>
            <input
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="Ask anything..."
              style={{ flex: 1, padding: 8 }}
            />

            <button onClick={sendMessage}>Send</button>
          </div>
        </div>
      )}
    </>
  );
}

/* UI */
const btn = {
  position: "fixed",
  bottom: 20,
  right: 20,
  background: "#0a7f2e",
  color: "#fff",
  borderRadius: "50%",
  width: 60,
  height: 60,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  fontSize: 24,
  cursor: "pointer",
};

const chatBox = {
  position: "fixed",
  bottom: 90,
  right: 20,
  width: 320,
  background: "#fff",
  borderRadius: 12,
  padding: 10,
  boxShadow: "0 0 10px rgba(0,0,0,0.2)",
};

const msgBox = {
  height: 250,
  overflowY: "auto",
  padding: 5,
};

export default ChatBox;
