import { useEffect, useRef, useState } from "react";

export default function useOrderWebSocket(userAddress) {
  const [orderUpdates, setOrderUpdates] = useState([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!userAddress) return;

    // In production, this would connect to your backend WebSocket server
    // For now, we'll simulate order updates with polling
    const interval = setInterval(() => {
      // Simulate receiving order update
      setConnected(true);
    }, 5000);

    return () => {
      clearInterval(interval);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [userAddress]);

  const subscribeToOrders = (callback) => {
    // Callback will be called when order updates are received
    if (orderUpdates.length > 0) {
      callback(orderUpdates[orderUpdates.length - 1]);
    }
  };

  return { orderUpdates, connected, subscribeToOrders };
}