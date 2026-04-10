import React, { createContext, useContext, useEffect, useState, useRef } from "react";

const WebSocketPriceContext = createContext();

export const useWebSocketPrice = () => {
  const context = useContext(WebSocketPriceContext);
  if (!context) {
    // Return default values instead of throwing to prevent blank pages
    return {
      prices: {},
      connected: false,
      getPriceForToken: () => null,
    };
  }
  return context;
};

export default function WebSocketPriceProvider({ children, tokens = [] }) {
  const [prices, setPrices] = useState({});
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttempts = useRef(0);

  useEffect(() => {
    if (!tokens || tokens.length === 0) return;

    connectWebSocket();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [tokens]);

  const connectWebSocket = () => {
    try {
      // Using a public WebSocket endpoint for crypto prices (Binance)
      // For production, you'd use your own WebSocket server
      const ws = new WebSocket("wss://stream.binance.com:9443/ws/!ticker@arr");
      
      ws.onopen = () => {
        console.log("📡 WebSocket connected for price feeds");
        setConnected(true);
        reconnectAttempts.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (Array.isArray(data)) {
            const priceUpdates = {};
            
            data.forEach((ticker) => {
              const symbol = ticker.s; // e.g., "SOLUSDT"
              priceUpdates[symbol] = {
                symbol: ticker.s,
                price: parseFloat(ticker.c),
                priceChange24h: parseFloat(ticker.P),
                high24h: parseFloat(ticker.h),
                low24h: parseFloat(ticker.l),
                volume24h: parseFloat(ticker.v),
                lastUpdate: Date.now(),
              };
            });

            setPrices((prev) => ({ ...prev, ...priceUpdates }));
          }
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      ws.onerror = (error) => {
        // Silently handle WebSocket errors to avoid console spam
        console.log("WebSocket connection issue (will retry)");
      };

      ws.onclose = () => {
        console.log("📡 WebSocket disconnected");
        setConnected(false);
        
        // Exponential backoff reconnection
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
        reconnectAttempts.current++;
        
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log(`Reconnecting... (attempt ${reconnectAttempts.current})`);
          connectWebSocket();
        }, delay);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error("Failed to create WebSocket:", error);
    }
  };

  const getPriceForToken = (symbol) => {
    // Map token symbols to Binance trading pairs
    const symbolMap = {
      SOL: "SOLUSDT",
      USDC: "USDCUSDT",
      USDT: "USDTUSDT",
      BONK: "BONKUSDT",
      // Add more mappings as needed
    };

    const binanceSymbol = symbolMap[symbol];
    return prices[binanceSymbol] || null;
  };

  return (
    <WebSocketPriceContext.Provider value={{ prices, connected, getPriceForToken }}>
      {children}
    </WebSocketPriceContext.Provider>
  );
}