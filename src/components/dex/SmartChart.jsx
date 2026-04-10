import React from "react";
import TradingViewChart from "./TradingViewChart";
import SolanaTokenChart from "./SolanaTokenChart";

// Known major trading pairs that TradingView supports
const TRADINGVIEW_SYMBOLS = [
  'BTCUSD', 'BTCUSDT', 'ETHUSD', 'ETHUSDT', 'SOLUSD', 'SOLUSDT',
  'BNBUSD', 'BNBUSDT', 'XRPUSD', 'XRPUSDT', 'ADAUSD', 'ADAUSDT',
  'DOGEUSDT', 'MATICUSDT', 'LINKUSDT', 'AVAXUSDT', 'UNIUSDT',
  'ATOMUSDT', 'LTCUSDT', 'NEARUSDT', 'ALGOUSDT', 'VETUSDT'
];

/**
 * SmartChart - Automatically switches between TradingView and SolanaTokenChart
 * 
 * - Uses TradingView for major pairs (BTC, ETH, SOL/USD, etc.)
 * - Uses SolanaTokenChart with DexScreener data for Solana tokens
 * 
 * Props:
 * - symbol: Trading symbol (e.g., "BTCUSD", "SOL/USDC")
 * - tokenAddress: Solana token mint address (optional, for Solana tokens)
 * - theme: "dark" or "light"
 * - forceSolana: Force use of SolanaTokenChart even if TradingView supports it
 */
export default function SmartChart({ 
  symbol = "BTCUSD", 
  tokenAddress = null, 
  theme = "dark",
  forceSolana = false 
}) {
  // Determine if this is a major pair that TradingView supports
  const normalizedSymbol = symbol.replace(/[/-]/g, '').toUpperCase();
  const isTradingViewSupported = TRADINGVIEW_SYMBOLS.some(tvSymbol => 
    normalizedSymbol.includes(tvSymbol.replace('USDT', '').replace('USD', ''))
  );

  // Use TradingView for major pairs, SolanaTokenChart for everything else
  const useTradingView = !forceSolana && isTradingViewSupported && !tokenAddress;

  console.log('📊 SmartChart:', {
    symbol,
    normalizedSymbol,
    tokenAddress,
    isTradingViewSupported,
    useTradingView,
    forceSolana
  });

  if (useTradingView) {
    // Format symbol for TradingView (remove slashes, keep pairs together)
    const tvSymbol = symbol.replace(/\//g, '');
    return <TradingViewChart symbol={tvSymbol} theme={theme} />;
  }

  // Use Solana token chart with DexScreener/Jupiter data
  if (!tokenAddress) {
    return (
      <div className="theme-card border-white/10 rounded-lg p-8 text-center">
        <p className="theme-text-secondary">
          ⚠️ Please provide a token address to display the chart
        </p>
        <p className="text-xs theme-text-tertiary mt-2">
          This token is not available on TradingView
        </p>
      </div>
    );
  }

  return <SolanaTokenChart tokenAddress={tokenAddress} tokenSymbol={symbol} theme={theme} />;
}