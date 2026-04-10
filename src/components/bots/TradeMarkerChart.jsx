import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ComposedChart, 
  Line, 
  Bar,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine,
  Scatter,
  Cell
} from "recharts";
import { Activity, TrendingUp, TrendingDown } from "lucide-react";

// Custom candlestick shape
const Candlestick = (props) => {
  const { x, y, width, height, payload } = props;
  if (!payload) return null;
  
  const { open, close, high, low } = payload;
  const isUp = close >= open;
  const color = isUp ? '#10b981' : '#ef4444';
  
  const candleWidth = Math.max(width * 0.6, 4);
  const wickWidth = 1;
  
  const bodyY = isUp ? close : open;
  const bodyHeight = Math.abs(close - open);
  
  return (
    <g>
      {/* Wick */}
      <line
        x1={x + candleWidth / 2}
        y1={y + (1 - (high - payload.minPrice) / payload.priceRange) * height}
        x2={x + candleWidth / 2}
        y2={y + (1 - (low - payload.minPrice) / payload.priceRange) * height}
        stroke={color}
        strokeWidth={wickWidth}
      />
      {/* Body */}
      <rect
        x={x}
        y={y + (1 - (Math.max(open, close) - payload.minPrice) / payload.priceRange) * height}
        width={candleWidth}
        height={Math.max((bodyHeight / payload.priceRange) * height, 2)}
        fill={isUp ? color : color}
        stroke={color}
      />
    </g>
  );
};

// Trade marker component
const TradeMarker = ({ cx, cy, payload }) => {
  if (!payload?.trade) return null;
  
  const isBuy = payload.trade.trade_type === 'buy';
  const color = isBuy ? '#10b981' : '#ef4444';
  
  return (
    <g>
      {/* Marker */}
      <circle cx={cx} cy={cy} r={8} fill={color} stroke="#fff" strokeWidth={2} />
      {/* Arrow */}
      {isBuy ? (
        <polygon points={`${cx},${cy-4} ${cx-3},${cy+2} ${cx+3},${cy+2}`} fill="#fff" />
      ) : (
        <polygon points={`${cx},${cy+4} ${cx-3},${cy-2} ${cx+3},${cy-2}`} fill="#fff" />
      )}
    </g>
  );
};

export default function TradeMarkerChart({ trades, priceData, bot }) {
  // Build chart data combining price candles with trade markers
  const chartData = useMemo(() => {
    if (!priceData || priceData.length === 0) {
      // Generate synthetic data from trades
      if (!trades || trades.length === 0) return [];
      
      const sortedTrades = [...trades].sort((a, b) => 
        new Date(a.created_date) - new Date(b.created_date)
      );
      
      return sortedTrades.map((trade, index) => {
        const price = trade.execution_price || 0;
        const variation = price * 0.02; // 2% variation for visualization
        
        return {
          time: new Date(trade.created_date).toLocaleDateString(),
          timestamp: new Date(trade.created_date).getTime(),
          open: price - variation * Math.random(),
          high: price + variation * (0.5 + Math.random() * 0.5),
          low: price - variation * (0.5 + Math.random() * 0.5),
          close: price,
          trade: trade,
          tradePrice: price,
          pl: trade.profit_loss || 0,
        };
      });
    }
    
    // Merge price data with trades
    const tradeMap = new Map();
    trades.forEach(trade => {
      const dateKey = new Date(trade.created_date).toLocaleDateString();
      if (!tradeMap.has(dateKey)) {
        tradeMap.set(dateKey, []);
      }
      tradeMap.get(dateKey).push(trade);
    });
    
    return priceData.map(candle => {
      const dateKey = new Date(candle.time).toLocaleDateString();
      const tradesAtPoint = tradeMap.get(dateKey);
      
      return {
        ...candle,
        trade: tradesAtPoint?.[0] || null,
        tradePrice: tradesAtPoint?.[0]?.execution_price || null,
      };
    });
  }, [trades, priceData]);

  // Calculate price range for candlestick rendering
  const priceRange = useMemo(() => {
    if (chartData.length === 0) return { min: 0, max: 1 };
    const prices = chartData.flatMap(d => [d.high, d.low, d.open, d.close].filter(Boolean));
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return { min, max, range: max - min || 1 };
  }, [chartData]);

  // Enrich data with price range for candlestick rendering
  const enrichedData = chartData.map(d => ({
    ...d,
    minPrice: priceRange.min,
    priceRange: priceRange.range,
  }));

  const buyTrades = trades.filter(t => t.trade_type === 'buy');
  const sellTrades = trades.filter(t => t.trade_type === 'sell');
  const totalPL = trades.reduce((sum, t) => sum + (t.profit_loss || 0), 0);

  if (chartData.length === 0) {
    return (
      <Card className="theme-card border-white/10">
        <CardContent className="p-8 text-center">
          <Activity className="w-12 h-12 theme-text-tertiary mx-auto mb-3" />
          <p className="theme-text-secondary">No trade data to display</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="theme-card border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm theme-text flex items-center gap-2">
            <Activity className="w-4 h-4 text-purple-500" />
            Price Chart with Trade Markers
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
              <TrendingUp className="w-3 h-3 mr-1" />
              {buyTrades.length} Buys
            </Badge>
            <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
              <TrendingDown className="w-3 h-3 mr-1" />
              {sellTrades.length} Sells
            </Badge>
            <Badge className={`${totalPL >= 0 ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
              P&L: ${totalPL.toFixed(2)}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart data={enrichedData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
            <XAxis 
              dataKey="time" 
              stroke="#4b5563"
              style={{ fontSize: '10px' }}
            />
            <YAxis 
              stroke="#4b5563"
              style={{ fontSize: '10px' }}
              domain={[priceRange.min * 0.98, priceRange.max * 1.02]}
              tickFormatter={(value) => `$${value.toFixed(4)}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#111827",
                border: "1px solid #374151",
                borderRadius: "6px",
              }}
              content={({ active, payload }) => {
                if (!active || !payload?.[0]) return null;
                const data = payload[0].payload;
                return (
                  <div className="bg-[#111827] border border-white/10 rounded-lg p-3 text-sm">
                    <p className="font-semibold text-white mb-2">{data.time}</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <span className="text-gray-400">Open:</span>
                      <span className="text-white">${data.open?.toFixed(6)}</span>
                      <span className="text-gray-400">High:</span>
                      <span className="text-green-400">${data.high?.toFixed(6)}</span>
                      <span className="text-gray-400">Low:</span>
                      <span className="text-red-400">${data.low?.toFixed(6)}</span>
                      <span className="text-gray-400">Close:</span>
                      <span className="text-white">${data.close?.toFixed(6)}</span>
                    </div>
                    {data.trade && (
                      <div className="mt-2 pt-2 border-t border-white/10">
                        <p className={`font-semibold ${data.trade.trade_type === 'buy' ? 'text-green-400' : 'text-red-400'}`}>
                          {data.trade.trade_type.toUpperCase()} Trade
                        </p>
                        <p className="text-gray-400 text-xs">{data.trade.strategy_signal}</p>
                        <p className={`text-xs ${(data.trade.profit_loss || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          P&L: ${(data.trade.profit_loss || 0).toFixed(2)}
                        </p>
                      </div>
                    )}
                  </div>
                );
              }}
            />
            
            {/* Price line */}
            <Line 
              type="monotone" 
              dataKey="close" 
              stroke="#8b5cf6" 
              strokeWidth={2}
              dot={false}
            />
            
            {/* Trade markers as scatter points */}
            <Scatter 
              dataKey="tradePrice" 
              shape={<TradeMarker />}
            />
            
            {/* P&L bars at bottom */}
            <Bar 
              dataKey="pl" 
              yAxisId="pl"
              opacity={0.5}
            >
              {enrichedData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={(entry.pl || 0) >= 0 ? '#10b981' : '#ef4444'} 
                />
              ))}
            </Bar>
            
            <YAxis 
              yAxisId="pl"
              orientation="right"
              stroke="#4b5563"
              style={{ fontSize: '10px' }}
              tickFormatter={(value) => `$${value.toFixed(0)}`}
            />
          </ComposedChart>
        </ResponsiveContainer>
        
        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="theme-text-tertiary">Buy Trade</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span className="theme-text-tertiary">Sell Trade</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-purple-500" />
            <span className="theme-text-tertiary">Price</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}