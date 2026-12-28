import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import { io } from "socket.io-client";
import "leaflet/dist/leaflet.css";

const socket = io(" https://farm2market-1kji.onrender.com");

function TrackOrder() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  const farmerLocation = [9.9252, 78.1198]; // Madurai
  const buyerLocation = [13.0827, 80.2707]; // Chennai

  const [bikePos, setBikePos] = useState(farmerLocation);

  useEffect(() => {
    loadOrder();

    // 🔥 SOCKET LISTEN
    socket.on("locationUpdate", (data) => {
      if (data.orderId === id) {
        setBikePos([data.lat, data.lng]);
      }
    });

    return () => {
      socket.off("locationUpdate");
    };
  }, []);

  const loadOrder = async () => {
    const res = await fetch(
      ` https://farm2market-1kji.onrender.com/api/orders/${id}`,
    );
    const data = await res.json();
    setOrder(data);

    // 🔥 INITIAL LOCATION
    if (data.currentLocation) {
      setBikePos([data.currentLocation.lat, data.currentLocation.lng]);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h1 style={{ textAlign: "center" }}>📦 Live Tracking</h1>

      <div style={{ height: "350px" }}>
        <MapContainer center={bikePos} zoom={7} style={{ height: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          <Marker position={farmerLocation} />
          <Marker position={buyerLocation} />
          <Marker position={bikePos} />

          <Polyline positions={[farmerLocation, buyerLocation]} color="green" />
        </MapContainer>
      </div>

      {order && (
        <div style={{ marginTop: 20, textAlign: "center" }}>
          <h2>{order.status}</h2>
        </div>
      )}
    </div>
  );
}

export default TrackOrder;
