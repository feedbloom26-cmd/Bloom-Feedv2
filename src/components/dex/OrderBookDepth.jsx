import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";

export default function OrderBookDepth({ orderBook, currentPrice }) {
  const depthData = useMemo(() => {
    if (!orderBook?.bids || !orderBook?.asks) return [];

    // Process bids (buy orders) - cumulative from high to low price
    const bidsData = [];
    let cumBidAmount = 0;
    const sortedBids = [...(orderBook.bids || [])].sort((a, b) => b.price - a.price);
    
    sortedBids.forEach((bid) => {
      cumBidAmount += bid.amount;
      bidsData.push({
        price: bid.price,
        bidDepth: cumBidAmount,
        askDepth: 0,
      });
    });

    // Process asks (sell orders) - cumulative from low to high price
    const asksData = [];
    let cumAskAmount = 0;
    const sortedAsks = [...(orderBook.asks || [])].sort((a, b) => a.price - b.price);
    
    sortedAsks.forEach((ask) => {
      cumAskAmount += ask.amount;
      asksData.push({
        price: ask.price,
        bidDepth: 0,
        askDepth: cumAskAmount,
      });
    });

    // Combine and sort by price
    const combined = [...bidsData.reverse(), ...asksData].sort((a, b) => a.price - b.price);
    return combined;
  }, [orderBook]);

  const maxDepth = useMemo(() => {
    if (!depthData.length) return 0;
    return Math.max(
      Math.max(...depthData.map(d => d.bidDepth || 0)),
      Math.max(...depthData.map(d => d.askDepth || 0))
    );
  }, [depthData]);

  if (!depthData.length) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-sm theme-text-tertiary">Loading depth chart...</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={depthData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
          <defs>
            <linearGradient id="bidGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.1} />
            </linearGradient>
            <linearGradient id="askGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.5} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1} />
            </linearGradient>
          </defs>
          <XAxis 
            dataKey="price" 
            stroke="#4b5563" 
            style={{ fontSize: '9px' }}
            tickFormatter={(value) => `$${value.toFixed(5)}`}
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            stroke="#4b5563" 
            style={{ fontSize: '9px' }}
            tickFormatter={(value) => value >= 1000 ? `${(value/1000).toFixed(0)}K` : value.toFixed(0)}
            tickLine={false}
            axisLine={false}
            domain={[0, maxDepth * 1.1]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#111827",
              border: "1px solid #374151",
              borderRadius: "8px",
              padding: "8px 12px",
            }}
            labelStyle={{ color: "#9ca3af", fontSize: "10px" }}
            formatter={(value, name) => [
              value.toFixed(2),
              name === "bidDepth" ? "Buy Orders" : "Sell Orders"
            ]}
            labelFormatter={(value) => `Price: $${value.toFixed(6)}`}
          />
          <Area
            type="stepAfter"
            dataKey="bidDepth"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#bidGradient)"
            name="bidDepth"
          />
          <Area
            type="stepBefore"
            dataKey="askDepth"
            stroke="#ef4444"
            strokeWidth={2}
            fill="url(#askGradient)"
            name="askDepth"
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}