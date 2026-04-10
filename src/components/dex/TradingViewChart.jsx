import React, { useEffect, useRef } from "react";

export default function TradingViewChart({ symbol = "SOLUSD", theme = "dark" }) {
  const container = useRef();

  useEffect(() => {
    // Clear previous widget
    if (container.current) {
      container.current.innerHTML = '';
    }

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: symbol,
      interval: "15",
      timezone: "Etc/UTC",
      theme: theme,
      style: "1",
      locale: "en",
      enable_publishing: false,
      allow_symbol_change: true,
      support_host: "https://www.tradingview.com",
      studies: [
        "RSI@tv-basicstudies",
        "MASimple@tv-basicstudies"
      ],
      hide_top_toolbar: false,
      hide_side_toolbar: false,
      save_image: false,
      backgroundColor: theme === "dark" ? "rgba(10, 11, 13, 1)" : "rgba(255, 255, 255, 1)",
      gridColor: theme === "dark" ? "rgba(31, 41, 55, 0.3)" : "rgba(200, 200, 200, 0.3)",
    });

    if (container.current) {
      container.current.appendChild(script);
    }

    return () => {
      if (container.current) {
        container.current.innerHTML = '';
      }
    };
  }, [symbol, theme]);

  return (
    <div className="tradingview-widget-container h-full w-full" ref={container}>
      <div className="tradingview-widget-container__widget h-full"></div>
    </div>
  );
}