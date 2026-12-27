import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from "recharts";

function PriceGraph({ data = [] }) {

  return (
    <div style={{
      width: "100%",
      maxWidth: "900px",        // 🔥 FIX (no overflow)
      height: "350px",
      margin: "20px auto",
      background: "#fff",
      padding: 20,
      borderRadius: 12,
      boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
      overflow: "hidden"
    }}>
      
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip />

          <Line
            type="monotone"
            dataKey="revenue"
            stroke="#66bb6a"     // 🌿 light green
            strokeWidth={3}      // bold line
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>

    </div>
  );
}

export default PriceGraph;