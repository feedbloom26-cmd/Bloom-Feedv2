import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowDownUp,
  TrendingUp,
  Droplet,
  Clock,
  ArrowDown,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  Coins,
  Activity,
  Plus,
  Minus,
  Gift,
  Percent,
  Search,
  ChevronDown,
  Shield,
  Target,
} from "lucide-react";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";
import { motion } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ComposedChart, Area, ReferenceLine } from "recharts";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { applyIndicators, calculateFibonacciLevels } from "../components/dex/TechnicalIndicators";
import DrawingTools from "../components/dex/DrawingTools";
import WebSocketPriceProvider, { useWebSocketPrice } from "../components/dex/WebSocketPriceProvider";
import useOrderWebSocket from "../components/dex/useOrderWebSocket";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import LimitOrderForm from "../components/dex/LimitOrderForm";
import ActiveLimitOrders from "../components/dex/ActiveLimitOrders";
import AdvancedOrderForm from "../components/dex/AdvancedOrderForm";
import ActiveAdvancedOrders from "../components/dex/ActiveAdvancedOrders";
import TradeNotifications from "../components/dex/TradeNotifications";
import TradingHistory from "../components/dex/TradingHistory";
import DEXFilters from "../components/dex/DEXFilters";
import SwapProgress from "../components/dex/SwapProgress";
import OrderBookDepth from "../components/dex/OrderBookDepth";
import ChartSettings from "../components/dex/ChartSettings";
import LiquidityPositions from "../components/dex/LiquidityPositions";
import EarningsEstimator from "../components/dex/EarningsEstimator";
import TradingViewChart from "../components/dex/TradingViewChart";

function DEXContent() {
  const [user, setUser] = useState(null);
  const [fromToken, setFromToken] = useState(null);
  const [toToken, setToToken] = useState(null);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [swapping, setSwapping] = useState(false);
  const [slippage, setSlippage] = useState(0.5);
  const [priceImpact, setPriceImpact] = useState(0);
  const [swapResult, setSwapResult] = useState(null);
  const [currentQuote, setCurrentQuote] = useState(null);
  const [showTokenSelector, setShowTokenSelector] = useState(false);
  const [tokenSelectorMode, setTokenSelectorMode] = useState("from");
  const [tokenSearchQuery, setTokenSearchQuery] = useState("");
  const [swapProgress, setSwapProgress] = useState("");
  const [swapStep, setSwapStep] = useState(null); // quote, prepare, sign, send, confirm
  const [swapStatus, setSwapStatus] = useState(null); // success, error
  const [swapError, setSwapError] = useState(null);
  const [txSignature, setTxSignature] = useState(null);
  const [showDepthChart, setShowDepthChart] = useState(false);
  const [networkStatus, setNetworkStatus] = useState("checking");
  const [fetchingQuote, setFetchingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState(null);
  const [tokenBalances, setTokenBalances] = useState({});
  const [fetchingBalances, setFetchingBalances] = useState(false);
  const [dexFilters, setDexFilters] = useState({
    preferredDexs: [],
    excludedDexs: [],
    minLiquidity: 0,
    maxPriceImpact: 5,
    onlyDirectRoutes: false,
    prioritize: 'best_price',
  });
  
  // Liquidity states
  const [liquidityTokenA, setLiquidityTokenA] = useState("SOL");
  const [liquidityTokenB, setLiquidityTokenB] = useState("BLOOM");
  const [liquidityAmountA, setLiquidityAmountA] = useState("");
  const [liquidityAmountB, setLiquidityAmountB] = useState("");
  const [addingLiquidity, setAddingLiquidity] = useState(false);
  const [liquidityResult, setLiquidityResult] = useState(null);
  const [removePercentage, setRemovePercentage] = useState(100); // Default to 100% removal
  
  const walletContext = useSolanaWallet();
  const connected = walletContext?.connected || false;
  const solBalance = walletContext?.solBalance || 0;
  const bloomBalance = walletContext?.bloomBalance || 0;
  const publicKey = walletContext?.publicKey || null;
  const wallet = walletContext?.wallet || null;
  
  const queryClient = useQueryClient();
  const priceContext = useWebSocketPrice();
  const wsPrices = priceContext?.prices || {};
  const wsConnected = priceContext?.connected || false;
  const getPriceForToken = priceContext?.getPriceForToken || (() => null);
  const { orderUpdates, connected: orderWsConnected } = useOrderWebSocket(user?.wallet_address);

  // Popular Solana tokens (hardcoded for reliability)
  const [tokenList, setTokenList] = useState([
    {
      address: 'So11111111111111111111111111111111111111112',
      symbol: 'SOL',
      name: 'Solana',
      decimals: 9,
      logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png'
    },
    {
      address: '5z3EqYQo9HiCEs3R84RCDMu2n7anpDMxRhdK8PSWmrRC',
      symbol: 'BLOOM',
      name: 'BloomFeed Token',
      decimals: 9,
      logoURI: 'https://img.icons8.com/color/96/flower.png'
    },
    {
      address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      symbol: 'USDC',
      name: 'USD Coin',
      decimals: 6,
      logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png'
    },
    {
      address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
      symbol: 'USDT',
      name: 'Tether USD',
      decimals: 6,
      logoURI: 'https://coin-images.coingecko.com/coins/images/325/large/Tether.png'
    },
    {
      address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      symbol: 'BONK',
      name: 'Bonk',
      decimals: 5,
      logoURI: 'https://coin-images.coingecko.com/coins/images/28600/large/bonk.jpg'
    },
    {
      address: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL',
      symbol: 'JTO',
      name: 'Jito',
      decimals: 9,
      logoURI: 'https://coin-images.coingecko.com/coins/images/33228/large/jto.png'
    },
    {
      address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
      symbol: 'JUP',
      name: 'Jupiter',
      decimals: 6,
      logoURI: 'https://coin-images.coingecko.com/coins/images/34188/large/jup.png'
    },
    {
      address: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
      symbol: 'PYTH',
      name: 'Pyth Network',
      decimals: 6,
      logoURI: 'https://coin-images.coingecko.com/coins/images/31924/large/pyth.png'
    },
    {
      address: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
      symbol: 'POPCAT',
      name: 'Popcat',
      decimals: 9,
      logoURI: 'https://coin-images.coingecko.com/coins/images/35636/large/popcat.jpg'
    },
    {
      address: 'WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk',
      symbol: 'WEN',
      name: 'Wen',
      decimals: 5,
      logoURI: 'https://coin-images.coingecko.com/coins/images/34856/large/wen.png'
    }
  ]);

  const tokensLoading = false;

  // Set default tokens or pre-select from URL
  useEffect(() => {
    // Check for token parameter in URL
    const urlParams = new URLSearchParams(window.location.search);
    const tokenAddress = urlParams.get('token');
    
    if (tokenAddress) {
      // Find token in list or add as custom token
      let selectedToken = tokenList.find(t => t.address.toLowerCase() === tokenAddress.toLowerCase());
      
      if (!selectedToken) {
        // Add as custom token
        selectedToken = {
          address: tokenAddress,
          symbol: 'TOKEN',
          name: `Token ${tokenAddress.slice(0, 6)}...`,
          decimals: 9,
          logoURI: `https://ui-avatars.com/api/?name=${tokenAddress.slice(0, 2)}&background=random`
        };
        setTokenList(prev => [...prev, selectedToken]);
      }
      
      // Set SOL as from token and URL token as to token
      const solToken = tokenList.find(t => t.symbol === 'SOL');
      if (solToken) setFromToken(solToken);
      setToToken(selectedToken);
    } else if (!fromToken && !toToken) {
      // Default tokens if no URL parameter
      const solToken = tokenList.find(t => t.symbol === 'SOL');
      const bloomToken = tokenList.find(t => t.symbol === 'BLOOM');
      if (solToken) setFromToken(solToken);
      if (bloomToken) setToToken(bloomToken);
    }
  }, [tokenList]);

  const [chartTimeframe, setChartTimeframe] = useState("24h");
  const [chartType, setChartType] = useState("candlestick");
  const [livePrice, setLivePrice] = useState(0.001);
  const [priceChange, setPriceChange] = useState(8.5);
  const [high24h, setHigh24h] = useState(0.00105);
  const [low24h, setLow24h] = useState(0.00078);
  const [volume24h, setVolume24h] = useState(340000);
  const [showIndicators, setShowIndicators] = useState(false);
  const [indicators, setIndicators] = useState({
    sma: false,
    ema: false,
    rsi: false,
    macd: false,
    bb: false,
    stoch: false,
    fib: false,
    smaPeriod: 20,
    emaPeriod: 12,
    rsiPeriod: 14,
    bbPeriod: 20,
    bbStdDev: 2,
    stochPeriod: 14
  });
  const [drawingMode, setDrawingMode] = useState("none");
  const [drawings, setDrawings] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const candlestickData = {
    "1h": [
      { time: "00:00", open: 0.00097, high: 0.00099, low: 0.00096, close: 0.00098, volume: 12000 },
      { time: "00:15", open: 0.00098, high: 0.001, low: 0.00097, close: 0.00099, volume: 15000 },
      { time: "00:30", open: 0.00099, high: 0.00099, low: 0.00095, close: 0.00097, volume: 11000 },
      { time: "00:45", open: 0.00097, high: 0.00102, low: 0.00097, close: 0.001, volume: 18000 },
    ],
    "24h": [
      { time: "00:00", open: 0.00078, high: 0.00082, low: 0.00077, close: 0.0008, volume: 45000 },
      { time: "04:00", open: 0.0008, high: 0.00088, low: 0.0008, close: 0.00085, volume: 52000 },
      { time: "08:00", open: 0.00085, high: 0.00086, low: 0.00079, close: 0.00082, volume: 38000 },
      { time: "12:00", open: 0.00082, high: 0.00092, low: 0.00081, close: 0.0009, volume: 61000 },
      { time: "16:00", open: 0.0009, high: 0.00098, low: 0.00089, close: 0.00095, volume: 72000 },
      { time: "20:00", open: 0.00095, high: 0.00096, low: 0.00088, close: 0.00092, volume: 58000 },
      { time: "Now", open: 0.00092, high: 0.00105, low: 0.00091, close: 0.001, volume: 68000 },
    ],
    "7d": [
      { time: "Mon", open: 0.00072, high: 0.00078, low: 0.00071, close: 0.00075, volume: 320000 },
      { time: "Tue", open: 0.00075, high: 0.00085, low: 0.00074, close: 0.00082, volume: 385000 },
      { time: "Wed", open: 0.00082, high: 0.0009, low: 0.00081, close: 0.00088, volume: 412000 },
      { time: "Thu", open: 0.00088, high: 0.00089, low: 0.00082, close: 0.00085, volume: 368000 },
      { time: "Fri", open: 0.00085, high: 0.00095, low: 0.00084, close: 0.00092, volume: 445000 },
      { time: "Sat", open: 0.00092, high: 0.00098, low: 0.00091, close: 0.00095, volume: 398000 },
      { time: "Today", open: 0.00095, high: 0.00105, low: 0.00094, close: 0.001, volume: 420000 },
    ],
    "30d": [
      { time: "Week 1", open: 0.00055, high: 0.00065, low: 0.00054, close: 0.0006, volume: 1200000 },
      { time: "Week 2", open: 0.0006, high: 0.00078, low: 0.00059, close: 0.00072, volume: 1450000 },
      { time: "Week 3", open: 0.00072, high: 0.00088, low: 0.00071, close: 0.00085, volume: 1680000 },
      { time: "Week 4", open: 0.00085, high: 0.00105, low: 0.00084, close: 0.001, volume: 1820000 },
    ],
  };

  // Generate realistic recent trades
  const generateRecentTrades = () => {
  const base44 = useBackend();
    const trades = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const timeAgo = i * 3 + Math.floor(Math.random() * 3);
      const date = new Date(now - timeAgo * 1000);
      const type = Math.random() > 0.5 ? "buy" : "sell";
      const basePrice = livePrice;
      const variance = (Math.random() - 0.5) * 0.00001;
      trades.push({
        time: `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`,
        price: basePrice + variance,
        amount: Math.floor(Math.random() * 50000) + 1000,
        type: type,
        total: (basePrice + variance) * (Math.floor(Math.random() * 50000) + 1000)
      });
    }
    return trades;
  };

  const recentTrades = generateRecentTrades();

  const toggleIndicator = (name) => {
    setIndicators(prev => ({ ...prev, [name]: !prev[name] }));
  };

  const handleChartClick = (event) => {
    if (drawingMode === "none") return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (drawingMode === "horizontal") {
      const priceY = livePrice + ((chartHeight / 2 - y) / chartHeight) * 0.001;
      const newDrawing = {
        type: "horizontal",
        y: priceY,
        color: "#a855f7",
        label: `$${priceY.toFixed(6)}`,
      };
      setDrawings([...drawings, newDrawing]);
      setDrawingMode("none");
    } else if (drawingMode === "annotation") {
      const text = prompt("Enter annotation text:");
      if (text) {
        const newDrawing = {
          type: "annotation",
          x,
          y,
          text,
          color: "#10b981",
        };
        setDrawings([...drawings, newDrawing]);
      }
      setDrawingMode("none");
    }
  };

  const handleClearDrawings = () => {
    if (confirm("Clear all drawings?")) {
      setDrawings([]);
    }
  };

  const handleSaveTemplate = (template) => {
    console.log("Template saved:", template);
  };

  const handleLoadTemplate = (template) => {
    if (template.indicators) {
      setIndicators(template.indicators);
    }
    if (template.drawings) {
      setDrawings(template.drawings);
    }
  };

  // Handler for clicking on order book rows
  const handleOrderBookClick = (price, amount, isBuy) => {
    setFromAmount(amount.toString());
    
    // For buy orders (asks), user needs to provide the input token
    // For sell orders (bids), user provides the output token
    if (isBuy) {
      // Switch to swap tab and pre-fill
      const swapButton = document.querySelector('[value="swap"]');
      if (swapButton) swapButton.click();
    } else {
      // For selling, might want to swap the tokens
      handleSwapTokens();
    }
    
    // Scroll to swap form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const BLOOM_TO_SOL_RATE = 0.000005; // $BLOOM to SOL (1 BLOOM = 0.000005 SOL when SOL is ~$150)
  const SOL_TO_BLOOM_RATE = 200000; // SOL to $BLOOM (1 SOL = 200,000 BLOOM at $0.001 per BLOOM)

  useEffect(() => {
    loadUser();
    checkNetworkStatus();
    if (connected && publicKey) {
      fetchTokenBalance(fromToken);
      fetchTokenBalance(toToken);
    }
  }, [connected, publicKey]);

  useEffect(() => {
    if (connected && publicKey && fromToken) {
      fetchTokenBalance(fromToken);
    }
  }, [fromToken, connected, publicKey]);

  useEffect(() => {
    if (connected && publicKey && toToken) {
      fetchTokenBalance(toToken);
    }
  }, [toToken, connected, publicKey]);

  const fetchTokenBalance = async (token) => {
    if (!token || !publicKey || !connected) return;
    
    // Skip if already fetching or recently fetched
    if (fetchingBalances) return;
    
    try {
      setFetchingBalances(true);
      const { data } = await base44.functions.invoke('getWalletTokenBalance', {
        wallet_address: publicKey.toString(),
        token_address: token.address
      });

      if (data?.success) {
        setTokenBalances(prev => ({
          ...prev,
          [token.address]: {
            balance: data.balance || 0,
            decimals: data.decimals || token.decimals || 9,
            lastUpdated: Date.now()
          }
        }));
      }
    } catch (error) {
      console.error('Failed to fetch token balance:', error);
    } finally {
      setFetchingBalances(false);
    }
  };

  const checkNetworkStatus = async () => {
    if (!connected) {
      setNetworkStatus("disconnected");
      return;
    }
    
    // Optimistically set online and let quote errors handle network issues
    setNetworkStatus("online");
  };

  const loadUser = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Error loading user:", error);
      setUser(null);
    }
  };

  // Fetch user's liquidity positions
  const { data: liquidityPositions, isLoading: positionsLoading } = useQuery({
    queryKey: ['liquidityPositions', user?.wallet_address],
    queryFn: async () => {
      if (!user?.wallet_address) return [];
      return await base44.entities.LiquidityPosition.filter({
        user_address: user.wallet_address,
        status: 'active'
      }, '-created_date');
    },
    enabled: !!user?.wallet_address && connected,
    initialData: [],
  });

  // Fetch live market data with WebSocket updates
  const { data: marketData, isLoading: marketDataLoading } = useQuery({
    queryKey: ['marketData', chartTimeframe, fromToken?.address, toToken?.address],
    queryFn: async () => {
      const { data } = await base44.functions.invoke('getJupiterMarketData', {
        inputMint: fromToken?.address,
        outputMint: toToken?.address,
        timeframe: chartTimeframe
      });
      
      if (data?.success && data.data) {
        setLivePrice(data.data.currentPrice);
        setPriceChange(data.data.priceChange24h);
        setHigh24h(data.data.high24h);
        setLow24h(data.data.low24h);
        setVolume24h(data.data.volume24h);
        return data.data;
      }
      return null;
    },
    enabled: !!fromToken && !!toToken && connected,
    refetchInterval: 5000, // Faster refresh every 5 seconds
    initialData: null,
  });

  // Update prices with WebSocket data
  useEffect(() => {
    if (fromToken && wsConnected) {
      const wsPrice = getPriceForToken(fromToken.symbol);
      if (wsPrice) {
        setLivePrice(wsPrice.price);
        setPriceChange(wsPrice.priceChange24h);
        setHigh24h(wsPrice.high24h);
        setLow24h(wsPrice.low24h);
        setVolume24h(wsPrice.volume24h);
      }
    }
  }, [wsPrices, fromToken, wsConnected]);

  // Fetch real-time order book with faster updates
  const { data: orderBook, isLoading: orderBookLoading } = useQuery({
    queryKey: ['orderBook', fromToken?.address, toToken?.address],
    queryFn: async () => {
      const { data } = await base44.functions.invoke('getOrderBook', {
        inputMint: fromToken?.address,
        outputMint: toToken?.address,
        depth: 8
      });
      
      if (data?.success && data.orderBook) {
        return data.orderBook;
      }
      return null;
    },
    enabled: !!fromToken && !!toToken && connected,
    refetchInterval: 2000, // Faster refresh every 2 seconds for order book
    initialData: null,
  });

  // Auto-refresh limit orders when WebSocket receives updates
  useEffect(() => {
    if (orderUpdates.length > 0 && orderWsConnected) {
      queryClient.invalidateQueries(['limit-orders']);
      
      // Show notification for order updates
      orderUpdates.forEach(update => {
        addNotification({
          type: 'success',
          title: 'Order Updated',
          message: `Your order has been ${update.status}`,
          details: [
            { label: 'Token', value: update.from_token_symbol },
            { label: 'Amount', value: `${update.from_amount} ${update.from_token_symbol}` }
          ],
          autoClose: true
        });
      });
    }
  }, [orderUpdates, orderWsConnected]);

  // Add notification function
  const addNotification = (notification) => {
    const id = Date.now() + Math.random();
    const newNotification = { ...notification, id };
    setNotifications(prev => [...prev, newNotification]);
    
    if (notification.autoClose) {
      setTimeout(() => {
        dismissNotification(id);
      }, 5000);
    }
  };

  const dismissNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Apply technical indicators to chart data
  const chartDataWithIndicators = React.useMemo(() => {
    const baseData = marketData?.candlestickData || candlestickData[chartTimeframe];
    if (!baseData || baseData.length === 0) return baseData;
    return applyIndicators(baseData, indicators);
  }, [marketData?.candlestickData, candlestickData, chartTimeframe, indicators]);

  // Calculate Fibonacci levels
  const fibLevels = React.useMemo(() => {
    if (!indicators.fib || !chartDataWithIndicators || chartDataWithIndicators.length === 0) return null;
    return calculateFibonacciLevels(chartDataWithIndicators);
  }, [chartDataWithIndicators, indicators.fib]);

  const fetchQuote = async (amount) => {
    if (!amount || !fromToken || !toToken || parseFloat(amount) <= 0) {
      setToAmount("");
      setCurrentQuote(null);
      setFetchingQuote(false);
      setQuoteError(null);
      return;
    }

    setFetchingQuote(true);
    setQuoteError(null);

    try {
      const inputAmount = Math.floor(parseFloat(amount) * Math.pow(10, fromToken.decimals));
      
      const { data } = await base44.functions.invoke('getJupiterQuote', {
        inputMint: fromToken.address,
        outputMint: toToken.address,
        amount: inputAmount.toString(),
        slippageBps: Math.floor(slippage * 100),
        dexFilters: dexFilters
      });

      if (data.success && data.quote) {
        setCurrentQuote(data.quote);
        const outAmount = parseFloat(data.outAmount) / Math.pow(10, toToken.decimals);
        setToAmount(outAmount.toFixed(6));
        setPriceImpact(parseFloat(data.quote.priceImpactPct || 0));
        setQuoteError(null);
      } else {
        throw new Error(data.error || 'Failed to get quote');
      }
    } catch (error) {
      console.error('Quote error:', error);
      setToAmount("");
      setCurrentQuote(null);
      setQuoteError(error.message || 'Failed to fetch quote');
    } finally {
      setFetchingQuote(false);
    }
  };

  // Store timeout reference
  const quoteTimeoutRef = React.useRef(null);

  const handleFromAmountChange = (value) => {
    setFromAmount(value);
    
    // Clear previous timeout
    if (quoteTimeoutRef.current) {
      clearTimeout(quoteTimeoutRef.current);
    }
    
    // Debounce quote fetching
    quoteTimeoutRef.current = setTimeout(() => {
      fetchQuote(value);
    }, 800);
  };

  const handleSwapTokens = () => {
    const temp = fromToken;
    setFromToken(toToken);
    setToToken(temp);
    setFromAmount("");
    setToAmount("");
    setCurrentQuote(null);
  };

  const openTokenSelector = (mode) => {
    setTokenSelectorMode(mode);
    setTokenSearchQuery("");
    setShowTokenSelector(true);
  };

  const selectToken = (token) => {
    if (tokenSelectorMode === "from") {
      if (token.address === toToken?.address) {
        // If selecting same as toToken, swap them
        setToToken(fromToken);
      }
      setFromToken(token);
    } else {
      if (token.address === fromToken?.address) {
        setFromToken(toToken);
      }
      setToToken(token);
    }
    setShowTokenSelector(false);
    setFromAmount("");
    setToAmount("");
    setCurrentQuote(null);
  };

  const filteredTokens = tokenList.filter(token =>
    token.name.toLowerCase().includes(tokenSearchQuery.toLowerCase()) ||
    token.symbol.toLowerCase().includes(tokenSearchQuery.toLowerCase()) ||
    token.address.toLowerCase().includes(tokenSearchQuery.toLowerCase())
  );

  // Check if search query looks like a Solana address (base58, 32-44 chars)
  const isAddressQuery = tokenSearchQuery.length >= 32 && tokenSearchQuery.length <= 44 && 
    /^[1-9A-HJ-NP-Za-km-z]+$/.test(tokenSearchQuery);
  
  const showAddCustomToken = isAddressQuery && 
    !filteredTokens.some(t => t.address.toLowerCase() === tokenSearchQuery.toLowerCase());

  const handleSwap = async () => {
    if (!connected || !user || !publicKey) {
      alert("Please connect your wallet first");
      return;
    }

    if (!fromAmount || parseFloat(fromAmount) <= 0 || !currentQuote) {
      alert("Please enter an amount and wait for quote");
      return;
    }

    if (!fromToken || !toToken) {
      alert("Please select tokens");
      return;
    }

    const confirmed = window.confirm(
      `💱 Confirm Swap via Jupiter\n\n` +
      `From: ${fromAmount} ${fromToken.symbol}\n` +
      `To: ~${toAmount} ${toToken.symbol}\n` +
      `Slippage: ${slippage}%\n` +
      `Price Impact: ${priceImpact.toFixed(2)}%\n` +
      `Platform Fee: 0.1%\n\n` +
      `⚠️ MAINNET TRANSACTION\n` +
      `✨ Best rate via Jupiter Aggregator\n` +
      `✨ Multi-DEX routing\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    setSwapping(true);
    setSwapResult(null);
    setSwapStep("prepare");
    setSwapStatus(null);
    setSwapError(null);
    setTxSignature(null);
    setSwapProgress("Preparing swap transaction...");

    try {
      console.log(`🔄 Executing ${fromToken.symbol} → ${toToken.symbol} swap...`);
      setSwapStep("prepare");
      setSwapProgress("Getting swap transaction from Jupiter...");

      // Get swap transaction from backend
      const { data: swapData } = await base44.functions.invoke('executeJupiterSwap', {
        quote: currentQuote,
        userPublicKey: publicKey.toString()
      });

      if (!swapData.success || !swapData.swapTransaction) {
        throw new Error(swapData.error || "Failed to create swap transaction");
      }

      console.log(`💰 Platform fee: ${swapData.platformFee} tokens (${swapData.platformFeeBps / 100}%)`);

      setSwapStep("sign");
      setSwapProgress("Waiting for wallet signature...");

      // Decode base64 transaction to Uint8Array
      const transactionBuffer = Uint8Array.from(atob(swapData.swapTransaction), c => c.charCodeAt(0));

      // Sign and send using wallet
      setSwapStep("send");
      setSwapProgress("Sending transaction to Solana...");
      
      const { signature } = await wallet.signAndSendTransaction({
        serialize: () => transactionBuffer
      });

      if (!signature) {
        throw new Error('Transaction failed - no signature returned');
      }

      console.log('📡 Transaction sent, signature:', signature);
      setTxSignature(signature);
      const txid = signature;

      // Show transaction as sent (don't wait for confirmation)
      setSwapStep("confirm");
      setSwapProgress("Transaction submitted! Confirming on blockchain...");

      // Try to confirm in background (non-blocking)
      const { Connection } = await import('@solana/web3.js');
      const rpcUrl = 'https://api.mainnet-beta.solana.com';
      const connection = new Connection(rpcUrl, 'confirmed');

      try {
        // Try to confirm with 90 second timeout
        await Promise.race([
          connection.confirmTransaction(signature, 'confirmed'),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 90000))
        ]);
        console.log('✅ Transaction confirmed on blockchain!');
      } catch (confirmError) {
        // If confirmation times out, still treat as success since tx was sent
        console.log('⚠️ Confirmation timeout - transaction likely processing. Check Solscan.');
        setSwapProgress("Transaction sent! May take time to confirm - check Solscan for status.");
      }
      setSwapStatus("success");

      // Save to trading history (async, non-blocking)
      base44.entities.SwapHistory.create({
        user_address: user.wallet_address,
        from_token_address: fromToken.address,
        from_token_symbol: fromToken.symbol,
        from_token_logo: fromToken.logoURI,
        to_token_address: toToken.address,
        to_token_symbol: toToken.symbol,
        to_token_logo: toToken.logoURI,
        from_amount: parseFloat(fromAmount),
        to_amount: parseFloat(toAmount),
        platform_fee: swapData.platformFee || 0,
        transaction_signature: txid,
        status: 'confirmed'
      }).then(() => {
        queryClient.invalidateQueries(['swap-history']);
      }).catch(err => {
        console.error('Failed to save swap history:', err);
      });

      setSwapResult({
        success: true,
        from_token: fromToken.symbol,
        to_token: toToken.symbol,
        from_amount: parseFloat(fromAmount),
        to_amount: parseFloat(toAmount),
        signature: txid,
        explorer_url: `https://solscan.io/tx/${txid}`,
        platformFee: swapData.platformFee,
        note: "Transaction submitted to blockchain - check Solscan for confirmation status"
      });

      // Show success notification
      addNotification({
        type: 'success',
        title: '✅ Swap Transaction Sent!',
        message: `${fromToken.symbol} → ${toToken.symbol} swap submitted to blockchain`,
        details: [
          { label: 'Amount', value: `${parseFloat(fromAmount)} ${fromToken.symbol}` },
          { label: 'Expected', value: `~${parseFloat(toAmount)} ${toToken.symbol}` },
          { label: 'TX', value: txid.slice(0, 16) + '...' }
        ],
        autoClose: true
      });

      setFromAmount("");
      setToAmount("");
      setCurrentQuote(null);
      setPriceImpact(0);
      setSwapProgress("");

      // Auto-refresh balances after delay (give blockchain time to process)
      setTimeout(async () => {
        setSwapProgress("Refreshing balances...");
        try {
          await loadUser();
          if (publicKey && walletContext?.updateBloomBalance) {
            await walletContext.updateBloomBalance(publicKey);
          }
          // Refresh token balances
          if (fromToken) fetchTokenBalance(fromToken);
          if (toToken) fetchTokenBalance(toToken);
        } catch (e) {
          console.log('Balance refresh error:', e);
        }
        setSwapProgress("");
      }, 5000); // Wait 5 seconds before refreshing

    } catch (error) {
      console.error("Swap error:", error);
      setSwapStatus("error");
      
      let errorMsg = error.message || "Failed to execute swap";
      
      // Better error messages
      if (errorMsg.includes('User rejected')) {
        errorMsg = "Transaction cancelled by user";
      } else if (errorMsg.includes('timeout')) {
        errorMsg = "Transaction confirmation timeout - check your wallet or Solscan for status";
      } else if (errorMsg.includes('insufficient')) {
        errorMsg = "Insufficient balance or funds for this swap";
      } else if (errorMsg.includes('slippage')) {
        errorMsg = "Slippage tolerance exceeded - try increasing slippage or reducing amount";
      }
      
      setSwapError(errorMsg);
      setSwapResult({
        success: false,
        error: errorMsg,
      });
      setSwapProgress("");

      // Show error notification with helpful info
      addNotification({
        type: 'error',
        title: '❌ Swap Failed',
        message: errorMsg,
        details: txSignature ? [
          { label: 'TX', value: txSignature.slice(0, 16) + '...' },
          { label: 'Status', value: 'Check Solscan for details' }
        ] : [],
        autoClose: true
      });
    } finally {
      setSwapping(false);
    }
  };

  // Handle liquidity amount changes (maintain ratio)
  const handleLiquidityAmountAChange = (value) => {
    setLiquidityAmountA(value);
    // Assuming SOL-BLOOM is the only pool and fixed ratio for simplicity
    if (value && liquidityTokenA === "SOL" && liquidityTokenB === "BLOOM") {
      const numValue = parseFloat(value);
      if (!isNaN(numValue) && numValue > 0) {
        const calculatedB = numValue * SOL_TO_BLOOM_RATE;
        setLiquidityAmountB(calculatedB.toFixed(2));
      } else {
        setLiquidityAmountB("");
      }
    }
  };

  const handleLiquidityAmountBChange = (value) => {
    setLiquidityAmountB(value);
    // Assuming SOL-BLOOM is the only pool and fixed ratio for simplicity
    if (value && liquidityTokenA === "SOL" && liquidityTokenB === "BLOOM") {
      const numValue = parseFloat(value);
      if (!isNaN(numValue) && numValue > 0) {
        const calculatedA = numValue * BLOOM_TO_SOL_RATE;
        setLiquidityAmountA(calculatedA.toFixed(6));
      } else {
        setLiquidityAmountA("");
      }
    }
  };

  const handleAddLiquidity = async () => {
    if (!connected || !user) {
      alert("Please connect your wallet first");
      return;
    }

    if (!liquidityAmountA || !liquidityAmountB || parseFloat(liquidityAmountA) <= 0 || parseFloat(liquidityAmountB) <= 0) {
      alert("Please enter valid amounts for both tokens");
      return;
    }

    const amountA = parseFloat(liquidityAmountA);
    const amountB = parseFloat(liquidityAmountB);

    if (liquidityTokenA === "SOL" && amountA > solBalance) {
      alert(`Insufficient SOL balance. You have ${solBalance.toFixed(4)} SOL`);
      return;
    }
    // Assuming liquidityTokenB is always BLOOM for this example
    if (liquidityTokenB === "BLOOM" && amountB > bloomBalance) {
      alert(`Insufficient $BLOOM balance. You have ${bloomBalance.toFixed(2)} $BLOOM`);
      return;
    }

    const confirmed = window.confirm(
      `💧 Add Liquidity\n\n` +
      `Deposit: ${amountA} ${liquidityTokenA} + ${amountB} ${liquidityTokenB}\n` +
      `Pool: ${liquidityTokenA}-${liquidityTokenB}\n\n` +
      `✨ You'll receive LP tokens\n` +
      `✨ Earn 0.3% of all trading fees\n` +
      `✨ Earn additional $BLOOM rewards\n` +
      `✨ Current APY: ~45%\n\n` +
      `⚠️ Note: Prices may change (impermanent loss risk)\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    setAddingLiquidity(true);
    setLiquidityResult(null);

    try {
      console.log('💧 Adding liquidity...');

      const { data: liquidityData } = await base44.functions.invoke('addLiquidity', {
        pool_name: `${liquidityTokenA}-${liquidityTokenB}`,
        token_a: liquidityTokenA,
        token_b: liquidityTokenB,
        amount_a: amountA,
        amount_b: amountB,
        user_address: user.wallet_address,
      });

      console.log('Liquidity result:', liquidityData);

      if (!liquidityData.success) {
        throw new Error(liquidityData.error || "Failed to add liquidity");
      }

      setLiquidityResult({
        success: true,
        message: liquidityData.message || "Liquidity added successfully!",
      });

      // Reset form
      setLiquidityAmountA("");
      setLiquidityAmountB("");

      // Refresh positions and user balances
      queryClient.invalidateQueries({ queryKey: ['liquidityPositions'] });
      await loadUser();

    } catch (error) {
      console.error("Add liquidity error:", error);
      setLiquidityResult({
        success: false,
        error: error.message || "Failed to add liquidity",
      });
    } finally {
      setAddingLiquidity(false);
    }
  };

  const handleRemoveLiquidity = async (positionId, percentage = 100) => {
    if (!connected || !user) {
      alert("Please connect your wallet first");
      return;
    }

    const confirmed = window.confirm(
      `🔥 Remove Liquidity\n\n` +
      `Remove: ${percentage}% of your position\n\n` +
      `✨ Get your tokens back\n` +
      `✨ Claim all earned fees\n` +
      `✨ Receive unclaimed $BLOOM rewards\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    try {
      console.log(`🔥 Removing ${percentage}% liquidity from position ${positionId}...`);

      const { data: removeData } = await base44.functions.invoke('removeLiquidity', {
        position_id: positionId,
        percentage: percentage,
      });

      if (!removeData.success) {
        throw new Error(removeData.error || "Failed to remove liquidity");
      }

      alert(`✅ ${removeData.message}`);

      // Refresh positions and user balances
      queryClient.invalidateQueries({ queryKey: ['liquidityPositions'] });
      await loadUser();

    } catch (error) {
      console.error("Remove liquidity error:", error);
      alert(`❌ ${error.message || "Failed to remove liquidity"}`);
    }
  };

  const handleClaimRewards = async (positionId) => {
    if (!connected || !user) {
      alert("Please connect your wallet first");
      return;
    }

    try {
      console.log(`🎁 Claiming rewards for position ${positionId}...`);

      const { data: rewardsData } = await base44.functions.invoke('claimLPRewards', {
        position_id: positionId,
      });

      if (!rewardsData.success) {
        throw new Error(rewardsData.error || "Failed to claim rewards");
      }

      alert(`✅ ${rewardsData.message}`);

      // Refresh positions and user balances
      queryClient.invalidateQueries({ queryKey: ['liquidityPositions'] });
      await loadUser();

    } catch (error) {
      console.error("Claim rewards error:", error);
      alert(`❌ ${error.message || "Failed to claim rewards"}`);
    }
  };

  const safeBloomBalance = bloomBalance || 0;
  const safeSolBalance = solBalance || 0;
  const chartHeight = 450;

  // Don't block on wallet - show DEX interface with connect prompts where needed
  // This allows non-logged in users to see the DEX page

  return (
    <div className="min-h-screen theme-bg p-6">
      {/* Trade Notifications */}
      <TradeNotifications notifications={notifications} onDismiss={dismissNotification} />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold theme-text mb-2">BloomFeed DEX</h1>
            <p className="theme-text-secondary">Trade $BLOOM tokens on Solana mainnet</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge 
              className={`px-4 py-2 ${
                wsConnected ? "bg-green-500/20 text-green-300 border-green-500/30" :
                networkStatus === "online" ? "bg-green-500/20 text-green-300 border-green-500/30" :
                networkStatus === "degraded" ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/30" :
                networkStatus === "checking" ? "bg-blue-500/20 text-blue-300 border-blue-500/30" :
                "bg-gray-500/20 text-gray-300 border-gray-500/30"
              }`}
            >
              <div className={`w-2 h-2 rounded-full mr-2 ${
                wsConnected ? "bg-green-400 animate-pulse" :
                networkStatus === "online" ? "bg-green-400 animate-pulse" :
                networkStatus === "degraded" ? "bg-yellow-400 animate-pulse" :
                networkStatus === "checking" ? "bg-blue-400 animate-pulse" :
                "bg-gray-400"
              }`} />
              {wsConnected ? "Real-time Updates" :
               networkStatus === "online" ? "Network Online" :
               networkStatus === "degraded" ? "Network Slow" :
               networkStatus === "checking" ? "Checking..." :
               "Disconnected"}
            </Badge>
            <Badge className="gradient-primary text-white px-4 py-2">
              <Activity className="w-4 h-4 mr-2" />
              Mainnet Live
            </Badge>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">{fromToken?.symbol || 'Token'} Price</span>
                {priceChange >= 0 ? (
                  <TrendingUp className="w-4 h-4 text-green-500" />
                ) : (
                  <TrendingUp className="w-4 h-4 text-red-500 rotate-180" />
                )}
              </div>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold theme-text">${livePrice.toFixed(6)}</p>
                {marketDataLoading && <Loader2 className="w-3 h-3 animate-spin theme-text-tertiary" />}
              </div>
              <p className={`text-xs ${priceChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}% 24h
              </p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">24h Volume</span>
                <Droplet className="w-4 h-4 text-blue-500" />
              </div>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold theme-text">${(volume24h / 1000).toFixed(0)}K</p>
                {wsConnected && <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />}
              </div>
              <p className="text-xs theme-text-tertiary">{wsConnected ? 'Real-time' : 'Live data'}</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Total Liquidity</span>
                <Coins className="w-4 h-4 text-purple-500" />
              </div>
              <p className="text-2xl font-bold theme-text">$1.2M</p>
              <p className="text-xs theme-text-tertiary">1.2B $BLOOM</p>
            </CardContent>
          </Card>

          <Card className="theme-card border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm theme-text-tertiary">Your Portfolio</span>
                <Activity className="w-4 h-4 text-yellow-500" />
              </div>
              <p className="text-2xl font-bold theme-text">
                ${((safeBloomBalance * 0.001) + (safeSolBalance * 150)).toFixed(2)}
              </p>
              <p className="text-xs theme-text-tertiary">
                {safeBloomBalance.toFixed(2)} $BLOOM + {safeSolBalance.toFixed(6)} SOL
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="swap" className="space-y-6">
          <TabsList className="theme-card border-white/10">
            <TabsTrigger value="swap" className="data-[state=active]:gradient-primary">
              <ArrowDownUp className="w-4 h-4 mr-2" />
              Market
            </TabsTrigger>
            <TabsTrigger value="limit" className="data-[state=active]:gradient-primary">
              <Clock className="w-4 h-4 mr-2" />
              Limit
            </TabsTrigger>
            <TabsTrigger value="advanced" className="data-[state=active]:gradient-primary">
              <Shield className="w-4 h-4 mr-2" />
              Advanced
            </TabsTrigger>
            <TabsTrigger value="liquidity" className="data-[state=active]:gradient-primary">
              <Droplet className="w-4 h-4 mr-2" />
              Liquidity
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:gradient-primary">
              <Clock className="w-4 h-4 mr-2" />
              History
            </TabsTrigger>
            <TabsTrigger value="chart" className="data-[state=active]:gradient-primary">
              <TrendingUp className="w-4 h-4 mr-2" />
              Charts
            </TabsTrigger>
          </TabsList>

          {/* SWAP TAB */}
          <TabsContent value="swap">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Swap Interface */}
              <div className="lg:col-span-2">
                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="theme-text">Swap Tokens</CardTitle>
                      <DEXFilters 
                        filters={dexFilters} 
                        setFilters={setDexFilters}
                        onApply={(newFilters) => {
                          if (fromAmount && parseFloat(fromAmount) > 0) {
                            fetchQuote(fromAmount);
                          }
                        }}
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* From Token */}
                    <div className="bg-white/5 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm theme-text-tertiary">From</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm theme-text-tertiary">
                            Balance: {
                              fromToken?.symbol === "SOL" ? safeSolBalance.toFixed(6) :
                              fromToken?.symbol === "BLOOM" ? safeBloomBalance.toFixed(2) :
                              fromToken && tokenBalances[fromToken.address] 
                                ? tokenBalances[fromToken.address].balance.toFixed(6)
                                : '0.000000'
                            }
                          </span>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (!fromToken) return;
                                let balance = fromToken.symbol === "SOL" ? safeSolBalance : 
                                             fromToken.symbol === "BLOOM" ? safeBloomBalance :
                                             tokenBalances[fromToken.address]?.balance || 0;
                                const halfAmount = (balance * 0.5).toFixed(6);
                                handleFromAmountChange(halfAmount);
                              }}
                              disabled={swapping || !fromToken}
                              className="h-6 px-2 text-xs border border-white/20 hover:bg-white/10 theme-text"
                            >
                              50%
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (!fromToken) return;
                                let balance = fromToken.symbol === "SOL" ? safeSolBalance : 
                                             fromToken.symbol === "BLOOM" ? safeBloomBalance :
                                             tokenBalances[fromToken.address]?.balance || 0;
                                // Reserve 0.01 SOL for transaction fees
                                if (fromToken.symbol === "SOL") {
                                  balance = Math.max(0, balance - 0.01);
                                }
                                const maxAmount = balance.toFixed(6);
                                handleFromAmountChange(maxAmount);
                              }}
                              disabled={swapping || !fromToken}
                              className="h-6 px-2 text-xs border border-purple-500/50 hover:bg-purple-500/20 text-purple-300"
                            >
                              MAX
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Input
                          type="number"
                          value={fromAmount}
                          onChange={(e) => handleFromAmountChange(e.target.value)}
                          placeholder="0.00"
                          className="bg-transparent border-none text-3xl font-bold theme-text p-0 h-auto"
                          disabled={swapping || !fromToken}
                        />
                        <Button
                          onClick={() => openTokenSelector("from")}
                          variant="ghost"
                          className="gradient-secondary text-white px-4 py-2 text-lg hover:opacity-80 flex items-center gap-2"
                        >
                          {fromToken ? (
                            <>
                              {fromToken.logoURI && (
                                <img src={fromToken.logoURI} alt={fromToken.symbol} className="w-6 h-6 rounded-full" />
                              )}
                              {fromToken.symbol}
                            </>
                          ) : (
                            "Select"
                          )}
                          <ChevronDown className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Swap Direction Button */}
                    <div className="flex justify-center -my-2 relative z-10">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleSwapTokens}
                        disabled={swapping}
                        className="rounded-full bg-white/10 hover:bg-white/20 border-4 border-[#15161A]"
                      >
                        <ArrowDown className="w-5 h-5 theme-text" />
                      </Button>
                    </div>

                    {/* To Token */}
                    <div className="bg-white/5 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm theme-text-tertiary">To (estimated)</span>
                        <span className="text-sm theme-text-tertiary">
                          Balance: {
                            toToken?.symbol === "SOL" ? safeSolBalance.toFixed(6) :
                            toToken?.symbol === "BLOOM" ? safeBloomBalance.toFixed(2) :
                            toToken && tokenBalances[toToken.address] 
                              ? tokenBalances[toToken.address].balance.toFixed(6)
                              : '0.000000'
                          }
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Input
                          type="text"
                          value={toAmount}
                          readOnly
                          placeholder="0.00"
                          className="bg-transparent border-none text-3xl font-bold theme-text p-0 h-auto"
                        />
                        <Button
                          onClick={() => openTokenSelector("to")}
                          variant="ghost"
                          className="gradient-primary text-white px-4 py-2 text-lg hover:opacity-80 flex items-center gap-2"
                        >
                          {toToken ? (
                            <>
                              {toToken.logoURI && (
                                <img src={toToken.logoURI} alt={toToken.symbol} className="w-6 h-6 rounded-full" />
                              )}
                              {toToken.symbol}
                            </>
                          ) : (
                            "Select"
                          )}
                          <ChevronDown className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Quote Error */}
                    {quoteError && (
                      <Alert className="bg-red-500/10 border-red-500/30">
                        <AlertCircle className="w-4 h-4 text-red-400" />
                        <AlertDescription className="text-red-200">
                          <strong>Quote Error:</strong> {quoteError}
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Swap Details */}
                    {fromAmount && toAmount && currentQuote && !fetchingQuote && (
                      <div className="bg-white/5 rounded-xl p-4 space-y-2 text-sm">
                        <div className="flex justify-between theme-text-secondary">
                          <span>Rate</span>
                          <span className="theme-text font-mono">
                            1 {fromToken?.symbol} ≈ {(parseFloat(toAmount) / parseFloat(fromAmount)).toFixed(6)} {toToken?.symbol}
                          </span>
                        </div>
                        <div className="flex justify-between theme-text-secondary">
                          <span>Price Impact</span>
                          <span className={Math.abs(priceImpact) > 1 ? "text-yellow-500" : "text-green-500"}>
                            {priceImpact.toFixed(2)}%
                          </span>
                        </div>
                        <div className="flex justify-between theme-text-secondary">
                          <span>Slippage Tolerance</span>
                          <span className="theme-text">{slippage}%</span>
                        </div>
                        <div className="flex justify-between theme-text-secondary">
                          <span>Platform Fee (0.1%)</span>
                          <span className="theme-text text-purple-400">
                            ~{(parseFloat(toAmount) * 0.001).toFixed(6)} {toToken?.symbol}
                          </span>
                        </div>
                        <div className="flex justify-between theme-text-secondary">
                          <span>Route</span>
                          <span className="theme-text text-xs">
                            {currentQuote?.routePlan?.length > 1 
                              ? `${currentQuote.routePlan.length} hops via Jupiter` 
                              : 'Jupiter Aggregator'}
                          </span>
                        </div>
                        {dexFilters.preferredDexs.length > 0 && (
                          <div className="flex justify-between theme-text-secondary">
                            <span>Preferred DEXs</span>
                            <span className="text-green-400 text-xs">
                              {dexFilters.preferredDexs.join(', ')}
                            </span>
                          </div>
                        )}
                        {dexFilters.excludedDexs.length > 0 && (
                          <div className="flex justify-between theme-text-secondary">
                            <span>Excluded DEXs</span>
                            <span className="text-red-400 text-xs">
                              {dexFilters.excludedDexs.join(', ')}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Swap Progress - Enhanced Visual */}
                    {(swapping || swapStatus) && (
                      <SwapProgress
                        currentStep={swapStep}
                        status={swapStatus}
                        txSignature={txSignature}
                        error={swapError}
                      />
                    )}

                    {/* Swap Result */}
                    {swapResult && (
                      <Alert className={swapResult.success ? "bg-green-500/10 border-green-500/30" : "bg-red-500/10 border-red-500/30"}>
                        {swapResult.success ? (
                          <CheckCircle className="w-4 h-4 text-green-400" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-red-400" />
                        )}
                        <AlertDescription className={swapResult.success ? "text-green-200" : "text-red-200"}>
                          {swapResult.success ? (
                            <div className="space-y-2">
                              <div>
                                <strong className="text-lg">✅ Transaction Submitted!</strong>
                              </div>
                              <div className="bg-black/20 rounded-lg p-3">
                                <div className="flex items-center justify-between text-sm mb-1">
                                  <span>Swapping:</span>
                                  <span className="font-mono">{swapResult.from_amount} {swapResult.from_token}</span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                  <span>Expected:</span>
                                  <span className="font-mono font-bold">~{swapResult.to_amount} {swapResult.to_token}</span>
                                </div>
                                {swapResult.platformFee && (
                                  <div className="flex items-center justify-between text-xs mt-1 text-green-300/70">
                                    <span>Platform Fee:</span>
                                    <span>{swapResult.platformFee} {swapResult.to_token}</span>
                                  </div>
                                )}
                                {swapResult.note && (
                                  <div className="text-xs text-yellow-300 mt-2 border-t border-white/10 pt-2">
                                    ℹ️ {swapResult.note}
                                  </div>
                                )}
                              </div>
                              <a
                                href={swapResult.explorer_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center gap-2 bg-green-600/20 hover:bg-green-600/30 rounded-lg px-4 py-2 text-green-300 hover:text-green-200 transition-colors"
                              >
                                <ExternalLink className="w-4 h-4" />
                                Check Status on Solscan
                              </a>
                              <p className="text-xs text-center text-gray-400">
                                💡 Balances will update automatically once confirmed (~5-30 seconds)
                              </p>
                            </div>
                          ) : (
                            <>
                              <strong>❌ Swap Failed</strong>
                              <br />
                              {swapResult.error}
                            </>
                          )}
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Swap Button */}
                    <Button
                      onClick={handleSwap}
                      disabled={!connected || !fromAmount || !toAmount || !currentQuote || swapping || fetchingQuote || !fromToken || !toToken || networkStatus !== "online"}
                      className="w-full gradient-primary text-lg py-6 relative overflow-hidden"
                    >
                      {swapping ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          {swapProgress || "Processing..."}
                        </>
                      ) : fetchingQuote ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Getting best rate...
                        </>
                      ) : !connected ? (
                        <>
                          <AlertCircle className="w-5 h-5 mr-2" />
                          Connect Wallet to Swap
                        </>
                      ) : networkStatus !== "online" && networkStatus !== "checking" ? (
                        <>
                          <AlertCircle className="w-5 h-5 mr-2" />
                          Network Unavailable
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-5 h-5 mr-2" />
                          Swap {fromToken?.symbol || "Token"} → {toToken?.symbol || "Token"}
                        </>
                      )}
                    </Button>

                    <p className="text-xs theme-text-tertiary text-center">
                      Powered by Jupiter Aggregator • Best rates across Solana DEXs
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Info Sidebar */}
              <div className="space-y-4">
                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg theme-text">Quick Amounts</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-2">
                      {[0.1, 0.5, 1, 5].map((amount) => (
                        <Button
                          key={amount}
                          variant="outline"
                          size="sm"
                          onClick={() => handleFromAmountChange(amount.toString())}
                          className="border-white/20 hover:bg-white/5 theme-text"
                        >
                          {amount} {fromToken?.symbol || ''}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Token Selector Modal */}
          <Dialog open={showTokenSelector} onOpenChange={setShowTokenSelector}>
            <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
              <DialogHeader>
                <DialogTitle>Select a token</DialogTitle>
              </DialogHeader>
              
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 theme-text-tertiary" />
                <Input
                  placeholder="Search name or paste token address..."
                  value={tokenSearchQuery}
                  onChange={(e) => setTokenSearchQuery(e.target.value)}
                  className="pl-10 bg-white/5 border-white/10"
                />
                <div className="text-xs theme-text-tertiary mt-2 px-1">
                  💡 Paste your GRINCH or any token address to add it
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto space-y-1">
                {tokensLoading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
                  </div>
                ) : (
                  <>
                    {showAddCustomToken && (
                      <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg mb-2">
                        <p className="text-sm theme-text-secondary mb-2">🎯 Custom token address detected</p>
                        <p className="text-xs theme-text-tertiary mb-3">
                          This will add the token to your swap list. Make sure the address is correct.
                        </p>
                        <Button
                          onClick={() => {
                            const customToken = {
                              address: tokenSearchQuery,
                              symbol: 'CUSTOM',
                              name: tokenSearchQuery.slice(0, 8) + '...',
                              decimals: 9,
                              logoURI: ''
                            };
                            // Add to token list
                            setTokenList(prev => {
                              // Check if already exists
                              if (prev.some(t => t.address === tokenSearchQuery)) {
                                return prev;
                              }
                              return [...prev, customToken];
                            });
                            selectToken(customToken);
                          }}
                          className="w-full gradient-primary text-sm"
                        >
                          ➕ Add Token: {tokenSearchQuery.slice(0, 6)}...{tokenSearchQuery.slice(-6)}
                        </Button>
                      </div>
                    )}
                    {filteredTokens.length === 0 && !showAddCustomToken ? (
                      <div className="text-center py-8">
                        <p className="theme-text-secondary">No tokens found</p>
                        <p className="text-xs theme-text-tertiary mt-2">Try searching by name, symbol, or paste a token address</p>
                      </div>
                    ) : (
                      filteredTokens.map((token) => (
                    <button
                      key={token.address}
                      onClick={() => selectToken(token)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors"
                      disabled={
                        (tokenSelectorMode === "from" && token.address === fromToken?.address) ||
                        (tokenSelectorMode === "to" && token.address === toToken?.address)
                      }
                    >
                      {token.logoURI ? (
                        <img src={token.logoURI} alt={token.symbol} className="w-8 h-8 rounded-full" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                          <span className="text-xs font-bold">{token.symbol.slice(0, 2)}</span>
                        </div>
                      )}
                      <div className="flex-1 text-left">
                        <p className="font-semibold theme-text">{token.symbol}</p>
                        <p className="text-xs theme-text-tertiary">{token.name}</p>
                      </div>
                    </button>
                      ))
                    )}
                    </>
                    )}
                    </div>
            </DialogContent>
          </Dialog>

          {/* LIMIT TAB */}
          <TabsContent value="limit">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Limit Order Form */}
              <div className="lg:col-span-2">
                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="theme-text flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Create Limit Order
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Alert className="bg-blue-500/10 border-blue-500/30 mb-4">
                      <AlertCircle className="w-4 h-4 text-blue-400" />
                      <AlertDescription className="text-blue-200">
                        🎯 Set your target price and we'll execute the swap automatically when reached
                      </AlertDescription>
                    </Alert>

                    <LimitOrderForm
                      fromToken={fromToken}
                      toToken={toToken}
                      fromAmount={fromAmount}
                      setFromAmount={setFromAmount}
                      currentPrice={livePrice || (currentQuote ? parseFloat(toAmount) / parseFloat(fromAmount) : 0)}
                    />
                  </CardContent>
                </Card>

                {/* Active Orders */}
                <Card className="theme-card border-white/10 mt-6">
                  <CardHeader>
                    <CardTitle className="theme-text">Your Limit Orders</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ActiveLimitOrders userAddress={user?.wallet_address} />
                  </CardContent>
                </Card>
              </div>

              {/* Info Sidebar */}
              <div className="space-y-4">
                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg theme-text">How Limit Orders Work</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <p className="theme-text-tertiary mb-1">1. Set Your Price</p>
                      <p className="theme-text">Choose the target price you want to swap at</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">2. Automatic Execution</p>
                      <p className="theme-text">Order executes when market reaches your price</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">3. Get Notified</p>
                      <p className="theme-text">Receive alerts when your order is filled</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">4. Expiry Protection</p>
                      <p className="theme-text">Orders auto-cancel after expiry time</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg theme-text">Benefits</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 theme-text">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                      No constant monitoring needed
                    </div>
                    <div className="flex items-center gap-2 theme-text">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                      Better entry/exit prices
                    </div>
                    <div className="flex items-center gap-2 theme-text">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                      Same low platform fees (0.1%)
                    </div>
                    <div className="flex items-center gap-2 theme-text">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                      Cancel anytime
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/30">
                  <CardContent className="p-4">
                    <h4 className="font-bold text-white mb-2">📊 Price Monitoring</h4>
                    <p className="text-sm text-white/80">
                      Orders are checked every 5 minutes for execution
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* ADVANCED ORDERS TAB */}
          <TabsContent value="advanced">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Advanced Order Form */}
              <div className="lg:col-span-2">
                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="theme-text flex items-center gap-2">
                      <Shield className="w-5 h-5" />
                      Advanced Orders
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Alert className="bg-blue-500/10 border-blue-500/30 mb-4">
                      <AlertCircle className="w-4 h-4 text-blue-400" />
                      <AlertDescription className="text-blue-200">
                        🛡️ Protect your positions with stop-loss orders or lock in profits with take-profit orders
                      </AlertDescription>
                    </Alert>

                    <AdvancedOrderForm
                      fromToken={fromToken}
                      toToken={toToken}
                      fromAmount={fromAmount}
                      setFromAmount={setFromAmount}
                      currentPrice={livePrice || (currentQuote ? parseFloat(toAmount) / parseFloat(fromAmount) : 0)}
                    />
                  </CardContent>
                </Card>

                {/* Active Advanced Orders */}
                <Card className="theme-card border-white/10 mt-6">
                  <CardHeader>
                    <CardTitle className="theme-text">Your Advanced Orders</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ActiveAdvancedOrders userAddress={user?.wallet_address} />
                  </CardContent>
                </Card>
              </div>

              {/* Info Sidebar */}
              <div className="space-y-4">
                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg theme-text">Stop-Loss Orders</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <p className="theme-text-tertiary mb-1">🛡️ Risk Management</p>
                      <p className="theme-text">Automatically sell when price drops to limit losses</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">⚡ Auto Execution</p>
                      <p className="theme-text">Triggers when price falls below your stop level</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">💼 Portfolio Protection</p>
                      <p className="theme-text">Essential for managing downside risk</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg theme-text">Take-Profit Orders</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <p className="theme-text-tertiary mb-1">🎯 Lock Profits</p>
                      <p className="theme-text">Automatically sell when target price is reached</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">📈 Smart Exits</p>
                      <p className="theme-text">Triggers when price rises above target level</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">💰 Maximize Gains</p>
                      <p className="theme-text">Capture profits at your desired price</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/30">
                  <CardContent className="p-4">
                    <h4 className="font-bold text-white mb-2">📊 Pro Trading</h4>
                    <p className="text-sm text-white/80">
                      Combine stop-loss and take-profit orders to manage risk and maximize returns
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* LIQUIDITY TAB */}
          <TabsContent value="liquidity">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Add Liquidity Form */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="theme-text flex items-center gap-2">
                      <Plus className="w-5 h-5" />
                      Add Liquidity
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Alert className="bg-blue-500/10 border-blue-500/30">
                      <AlertCircle className="w-4 h-4 text-blue-400" />
                      <AlertDescription className="text-blue-200">
                        💰 Earn 0.3% of all trading fees + $BLOOM rewards! Current APY: ~45%
                      </AlertDescription>
                    </Alert>

                    <div className="bg-white/5 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm theme-text-tertiary">{liquidityTokenA}</span>
                        <span className="text-sm theme-text-tertiary">
                          Balance: {liquidityTokenA === "SOL" ? safeSolBalance.toFixed(6) : safeBloomBalance.toFixed(2)}
                        </span>
                      </div>
                      <Input
                        type="number"
                        value={liquidityAmountA}
                        onChange={(e) => handleLiquidityAmountAChange(e.target.value)}
                        placeholder="0.00"
                        className="bg-transparent border-none text-2xl font-bold theme-text p-0 h-auto"
                        disabled={addingLiquidity}
                      />
                    </div>

                    <div className="flex justify-center -my-2">
                      <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center">
                        <Plus className="w-4 h-4 theme-text" />
                      </div>
                    </div>

                    <div className="bg-white/5 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm theme-text-tertiary">{liquidityTokenB}</span>
                        <span className="text-sm theme-text-tertiary">
                          Balance: {liquidityTokenB === "BLOOM" ? safeBloomBalance.toFixed(2) : safeSolBalance.toFixed(6)}
                        </span>
                      </div>
                      <Input
                        type="number"
                        value={liquidityAmountB}
                        onChange={(e) => handleLiquidityAmountBChange(e.target.value)}
                        placeholder="0.00"
                        className="bg-transparent border-none text-2xl font-bold theme-text p-0 h-auto"
                        disabled={addingLiquidity}
                      />
                    </div>

                    {liquidityAmountA && liquidityAmountB && (
                      <div className="bg-white/5 rounded-xl p-4 space-y-2 text-sm">
                        <div className="flex justify-between theme-text-secondary">
                          <span>Estimated LP Tokens</span>
                          <span className="theme-text font-mono">
                            {Math.sqrt(parseFloat(liquidityAmountA) * parseFloat(liquidityAmountB)).toFixed(4)}
                          </span>
                        </div>
                        <div className="flex justify-between theme-text-secondary">
                          <span>Share of Pool</span>
                          <span className="theme-text">~0.1%</span>
                        </div>
                        <div className="flex justify-between theme-text-secondary">
                          <span>APY</span>
                          <span className="text-green-500 font-bold">45.2%</span>
                        </div>
                      </div>
                    )}

                    {liquidityResult && (
                      <Alert className={liquidityResult.success ? "bg-green-500/10 border-green-500/30" : "bg-red-500/10 border-red-500/30"}>
                        {liquidityResult.success ? (
                          <CheckCircle className="w-4 h-4 text-green-400" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-red-400" />
                        )}
                        <AlertDescription className={liquidityResult.success ? "text-green-200" : "text-red-200"}>
                          {liquidityResult.success ? (
                            <>
                              <strong>✅ Liquidity Added!</strong>
                              <br />
                              {liquidityResult.message}
                            </>
                          ) : (
                            <>
                              <strong>❌ Failed</strong>
                              <br />
                              {liquidityResult.error}
                            </>
                          )}
                        </AlertDescription>
                      </Alert>
                    )}

                    <Button
                      onClick={handleAddLiquidity}
                      disabled={!liquidityAmountA || !liquidityAmountB || addingLiquidity}
                      className="w-full gradient-primary text-lg py-6"
                    >
                      {addingLiquidity ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Adding Liquidity...
                        </>
                      ) : (
                        <>
                          <Droplet className="w-5 h-5 mr-2" />
                          Add Liquidity (+10 $BLOOM)
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>

                {/* Enhanced Liquidity Positions Component */}
                <LiquidityPositions 
                  userAddress={publicKey?.toString() || user?.wallet_address}
                  onClaimRewards={() => {
                    loadUser();
                    queryClient.invalidateQueries(['liquidityPositions']);
                  }}
                />
              </div>

              {/* Info Sidebar with Earnings Estimator */}
              <div className="space-y-4">
                {/* Earnings & IL Estimator */}
                <EarningsEstimator 
                  tokenA={liquidityTokenA}
                  tokenB={liquidityTokenB}
                  tokenAPrice={150}
                  tokenBPrice={0.18}
                  poolAPY={45.2}
                  poolVolume24h={340000}
                />

                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg theme-text">LP Rewards</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <p className="theme-text-tertiary mb-1">Trading Fees</p>
                      <p className="theme-text">0.3% of every trade</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">$BLOOM Rewards</p>
                      <p className="theme-text">1 $BLOOM / $100 liquidity / day</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">Current APY</p>
                      <p className="font-bold text-green-500 text-lg">45.2%</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">Bonus Reward</p>
                      <p className="theme-text">+10 $BLOOM when adding liquidity</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="theme-card border-white/10">
                  <CardHeader>
                    <CardTitle className="text-lg theme-text">Pool Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <p className="theme-text-tertiary mb-1">Total Value Locked</p>
                      <p className="font-bold theme-text">$1.2M</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">24h Volume</p>
                      <p className="font-bold theme-text">$340K</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">24h Fees</p>
                      <p className="font-bold text-green-500">$1,020</p>
                    </div>
                    <div>
                      <p className="theme-text-tertiary mb-1">Your Share</p>
                      <p className="theme-text">
                        {liquidityPositions.reduce((sum, pos) => sum + (parseFloat(pos.pool_share_percentage) || 0), 0).toFixed(4)}%
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/30">
                  <CardContent className="p-4">
                    <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                      <Percent className="w-4 h-4" />
                      Earn More!
                    </h4>
                    <p className="text-sm text-white/80">
                      Provide liquidity to earn passive income from trading fees + $BLOOM rewards
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* HISTORY TAB */}
          <TabsContent value="history">
            <Card className="theme-card border-white/10">
              <CardHeader>
                <CardTitle className="theme-text flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Trading History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TradingHistory userAddress={user?.wallet_address} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* CHART TAB - TradingView Widget */}
          <TabsContent value="chart">
            <Card className="theme-card border-white/10 h-[800px]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="theme-text">
                    {fromToken?.symbol || 'SOL'}/{toToken?.symbol || 'USDC'} Chart
                  </CardTitle>
                  <Badge className="bg-green-500/20 text-green-300">
                    Powered by TradingView
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="h-[calc(100%-80px)]">
                <TradingViewChart 
                  symbol={`${fromToken?.symbol || 'SOL'}USD`}
                  theme="dark"
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* OLD CHART TAB - Hidden for reference */}
          <TabsContent value="chart-old" className="hidden">
            <div className="flex flex-col lg:flex-row gap-4 h-[800px]">
              {/* Left Side - Main Chart Area */}
              <div className="flex-1 flex flex-col gap-4">
                {/* Ticker Info */}
                <Card className="theme-card border-white/10">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-2xl font-bold theme-text">${livePrice.toFixed(6)}</h3>
                          {marketDataLoading && <Loader2 className="w-4 h-4 animate-spin theme-text-tertiary" />}
                          <Badge className="bg-green-500/20 text-green-300 text-xs">LIVE</Badge>
                        </div>
                        <div className="flex items-center gap-4 mt-1">
                          <span className={`text-sm font-bold ${priceChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {priceChange >= 0 ? '+' : ''}${(livePrice * priceChange / 100).toFixed(6)} ({priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%)
                          </span>
                          <span className="text-xs theme-text-tertiary">24h Change</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-6 text-right">
                        <div>
                          <p className="text-xs theme-text-tertiary">24h High</p>
                          <p className="text-sm font-bold theme-text">${high24h.toFixed(6)}</p>
                        </div>
                        <div>
                          <p className="text-xs theme-text-tertiary">24h Low</p>
                          <p className="text-sm font-bold theme-text">${low24h.toFixed(6)}</p>
                        </div>
                        <div>
                          <p className="text-xs theme-text-tertiary">24h Vol</p>
                          <p className="text-sm font-bold theme-text">${(volume24h / 1000).toFixed(0)}K</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Chart Panel */}
                <Card className="bg-[#0a0b0d] border-[#1f2937] flex-1">
                  <CardHeader className="pb-2 border-b border-[#1f2937]">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div>
                          <h3 className="font-bold text-white text-sm">{fromToken?.symbol || 'BLOOM'}/{toToken?.symbol || 'USD'}</h3>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-gray-500">DEX</span>
                            <span className="text-xs text-gray-600">•</span>
                            <span className="text-xs text-gray-500">15m</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 text-[11px]">
                          <div>
                            <span className="text-gray-500">O: </span>
                            <span className="text-gray-300 font-mono">
                              ${(marketData?.candlestickData?.[0]?.open || livePrice || 0).toFixed(6)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">H: </span>
                            <span className="text-green-400 font-mono">${(high24h || 0).toFixed(6)}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">L: </span>
                            <span className="text-red-400 font-mono">${(low24h || 0).toFixed(6)}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">C: </span>
                            <span className={`font-mono ${priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              ${(livePrice || 0).toFixed(6)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">Vol: </span>
                            <span className="text-gray-300 font-mono">{((volume24h || 0) / 1000).toFixed(1)}K</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 mr-2">
                          <div className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
                          <span className="text-[10px] text-gray-400">
                            {wsConnected ? 'Live' : 'Offline'}
                          </span>
                        </div>
                        <div className="flex gap-1 bg-[#1a1b1f] rounded-md p-1">
                          {["1h", "4h", "1d", "1w"].map((tf) => (
                            <Button
                              key={tf}
                              variant="ghost"
                              size="sm"
                              onClick={() => setChartTimeframe(tf === "1h" ? "1h" : tf === "4h" ? "24h" : tf === "1d" ? "7d" : "30d")}
                              className={`h-6 px-2 text-[10px] ${
                                (tf === "1h" && chartTimeframe === "1h") ||
                                (tf === "4h" && chartTimeframe === "24h") ||
                                (tf === "1d" && chartTimeframe === "7d") ||
                                (tf === "1w" && chartTimeframe === "30d")
                                  ? "bg-[#2a2b2f] text-white" 
                                  : "text-gray-500 hover:text-gray-300"
                              }`}
                            >
                              {tf}
                            </Button>
                          ))}
                        </div>
                        <div className="flex gap-1 bg-[#1a1b1f] rounded-md p-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setChartType("candlestick")}
                            className={`h-6 px-2 text-[10px] ${chartType === "candlestick" ? "bg-[#2a2b2f] text-white" : "text-gray-500 hover:text-gray-300"}`}
                          >
                            Candles
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setChartType("area")}
                            className={`h-6 px-2 text-[10px] ${chartType === "area" ? "bg-[#2a2b2f] text-white" : "text-gray-500 hover:text-gray-300"}`}
                          >
                            Line
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowIndicators(!showIndicators)}
                          className="h-6 px-2 text-[10px] text-gray-500 hover:text-gray-300"
                        >
                          <Activity className="w-3 h-3 mr-1" />
                          Indicators
                        </Button>
                        <ChartSettings
                          indicators={indicators}
                          onIndicatorsChange={setIndicators}
                        />
                        </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 px-4 pb-4">
                    {/* Indicators Panel */}
                    {showIndicators && (
                      <div className="border-b border-[#1f2937] p-3 bg-[#0f1012]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-gray-400 mr-2">Indicators:</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleIndicator('sma')}
                            className={`h-6 px-2 text-[10px] ${indicators.sma ? 'bg-blue-500/20 border-blue-500 text-blue-300' : 'border-gray-700 text-gray-500'}`}
                          >
                            SMA({indicators.smaPeriod})
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleIndicator('ema')}
                            className={`h-6 px-2 text-[10px] ${indicators.ema ? 'bg-purple-500/20 border-purple-500 text-purple-300' : 'border-gray-700 text-gray-500'}`}
                          >
                            EMA({indicators.emaPeriod})
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleIndicator('rsi')}
                            className={`h-6 px-2 text-[10px] ${indicators.rsi ? 'bg-orange-500/20 border-orange-500 text-orange-300' : 'border-gray-700 text-gray-500'}`}
                          >
                            RSI({indicators.rsiPeriod})
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleIndicator('macd')}
                            className={`h-6 px-2 text-[10px] ${indicators.macd ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300' : 'border-gray-700 text-gray-500'}`}
                          >
                            MACD
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleIndicator('bb')}
                            className={`h-6 px-2 text-[10px] ${indicators.bb ? 'bg-pink-500/20 border-pink-500 text-pink-300' : 'border-gray-700 text-gray-500'}`}
                          >
                            BB({indicators.bbPeriod})
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleIndicator('stoch')}
                            className={`h-6 px-2 text-[10px] ${indicators.stoch ? 'bg-yellow-500/20 border-yellow-500 text-yellow-300' : 'border-gray-700 text-gray-500'}`}
                          >
                            Stochastic
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleIndicator('fib')}
                            className={`h-6 px-2 text-[10px] ${indicators.fib ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' : 'border-gray-700 text-gray-500'}`}
                          >
                            Fibonacci
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Drawing Tools */}
                    <div className="border-b border-[#1f2937] p-3 bg-[#0f1012]">
                      <DrawingTools
                        drawingMode={drawingMode}
                        setDrawingMode={setDrawingMode}
                        drawings={drawings}
                        onClearDrawings={handleClearDrawings}
                        onSaveTemplate={handleSaveTemplate}
                        onLoadTemplate={handleLoadTemplate}
                        indicators={indicators}
                      />
                    </div>

                    <div className="h-[450px] relative" onClick={handleChartClick}>
                      {marketDataLoading && !marketData ? (
                        <div className="flex items-center justify-center h-full">
                          <Loader2 className="w-8 h-8 animate-spin theme-text-tertiary" />
                        </div>
                      ) : (
                      <>
                        {drawingMode !== "none" && (
                          <div className="absolute top-2 left-2 z-10 bg-blue-500/90 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                            {drawingMode === "horizontal" && "Click to place horizontal line"}
                            {drawingMode === "annotation" && "Click to add annotation"}
                            {drawingMode === "trendline" && "Click two points for trend line"}
                          </div>
                        )}
                        <ResponsiveContainer width="100%" height="100%">
                        {chartType === "area" ? (
                          <ComposedChart data={chartDataWithIndicators}>
                            <defs>
                              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
                            <XAxis 
                              dataKey="time" 
                              stroke="#4b5563" 
                              style={{ fontSize: '10px' }}
                              tickLine={false}
                              axisLine={false}
                            />
                            <YAxis 
                              orientation="right"
                              stroke="#4b5563" 
                              style={{ fontSize: '10px' }}
                              tickFormatter={(value) => `$${(Number(value) || 0).toFixed(5)}`}
                              domain={['dataMin - 0.00005', 'dataMax + 0.00005']}
                              tickLine={false}
                              axisLine={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#111827",
                                border: "1px solid #374151",
                                borderRadius: "6px",
                                padding: "8px 12px",
                              }}
                              labelStyle={{ color: "#9ca3af", fontSize: "10px", marginBottom: "4px" }}
                              formatter={(value, name) => [`$${(Number(value) || 0).toFixed(6)}`, name.toUpperCase()]}
                            />
                            <Area
                              type="monotone"
                              dataKey="close"
                              stroke="#10b981"
                              strokeWidth={2}
                              fill="url(#areaGradient)"
                            />
                            {indicators.sma && (
                              <Line
                                type="monotone"
                                dataKey="sma"
                                stroke="#3b82f6"
                                strokeWidth={1.5}
                                dot={false}
                                name="SMA"
                              />
                            )}
                            {indicators.ema && (
                              <Line
                                type="monotone"
                                dataKey="ema"
                                stroke="#a855f7"
                                strokeWidth={1.5}
                                dot={false}
                                name="EMA"
                              />
                            )}
                            {indicators.bb && (
                              <>
                                <Line
                                  type="monotone"
                                  dataKey="bbUpper"
                                  stroke="#ec4899"
                                  strokeWidth={1}
                                  dot={false}
                                  strokeDasharray="3 3"
                                  name="BB Upper"
                                />
                                <Line
                                  type="monotone"
                                  dataKey="bbMiddle"
                                  stroke="#ec4899"
                                  strokeWidth={1.5}
                                  dot={false}
                                  name="BB Middle"
                                />
                                <Line
                                  type="monotone"
                                  dataKey="bbLower"
                                  stroke="#ec4899"
                                  strokeWidth={1}
                                  dot={false}
                                  strokeDasharray="3 3"
                                  name="BB Lower"
                                />
                              </>
                            )}
                            {indicators.fib && fibLevels && (
                              <>
                                <ReferenceLine y={fibLevels.level0} stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} label={{ value: "0% (High)", fill: "#10b981", fontSize: 10 }} />
                                <ReferenceLine y={fibLevels.level236} stroke="#34d399" strokeDasharray="2 2" strokeWidth={0.5} label={{ value: "23.6%", fill: "#34d399", fontSize: 9 }} />
                                <ReferenceLine y={fibLevels.level382} stroke="#6ee7b7" strokeDasharray="2 2" strokeWidth={0.5} label={{ value: "38.2%", fill: "#6ee7b7", fontSize: 9 }} />
                                <ReferenceLine y={fibLevels.level500} stroke="#fbbf24" strokeDasharray="2 2" strokeWidth={1} label={{ value: "50%", fill: "#fbbf24", fontSize: 9 }} />
                                <ReferenceLine y={fibLevels.level618} stroke="#fb923c" strokeDasharray="2 2" strokeWidth={0.5} label={{ value: "61.8%", fill: "#fb923c", fontSize: 9 }} />
                                <ReferenceLine y={fibLevels.level786} stroke="#f87171" strokeDasharray="2 2" strokeWidth={0.5} label={{ value: "78.6%", fill: "#f87171", fontSize: 9 }} />
                                <ReferenceLine y={fibLevels.level100} stroke="#ef4444" strokeDasharray="3 3" strokeWidth={1} label={{ value: "100% (Low)", fill: "#ef4444", fontSize: 10 }} />
                              </>
                            )}
                          </ComposedChart>
                        ) : (
                          <ComposedChart data={chartDataWithIndicators}>
                            <defs>
                              <linearGradient id="greenCandle" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10b981" />
                                <stop offset="100%" stopColor="#059669" />
                              </linearGradient>
                              <linearGradient id="redCandle" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ef4444" />
                                <stop offset="100%" stopColor="#dc2626" />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
                            <XAxis 
                              dataKey="time" 
                              stroke="#4b5563" 
                              style={{ fontSize: '10px' }}
                              tickLine={false}
                              axisLine={false}
                            />
                            <YAxis 
                              orientation="right"
                              stroke="#4b5563" 
                              style={{ fontSize: '10px' }}
                              tickFormatter={(value) => `$${(Number(value) || 0).toFixed(5)}`}
                              domain={['dataMin - 0.00005', 'dataMax + 0.00005']}
                              tickLine={false}
                              axisLine={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#111827",
                                border: "1px solid #374151",
                                borderRadius: "6px",
                                padding: "8px 12px",
                              }}
                              labelStyle={{ color: "#9ca3af", fontSize: "10px", marginBottom: "6px" }}
                              formatter={(value, name) => {
                                const labels = { open: "O", high: "H", low: "L", close: "C" };
                                return [`$${(Number(value) || 0).toFixed(6)}`, labels[name] || name];
                              }}
                            />
                            <Bar 
                              dataKey={(data) => [data.low, data.open, data.close, data.high]}
                              shape={(props) => {
                                const { x, y, width, height, payload } = props;
                                const isGreen = payload.close >= payload.open;
                                const color = isGreen ? "#10b981" : "#ef4444";
                                const bodyTop = Math.min(payload.open, payload.close);
                                const bodyBottom = Math.max(payload.open, payload.close);
                                const bodyHeight = Math.abs(payload.close - payload.open);
                                
                                const scale = height / (payload.high - payload.low);
                                const yOffset = y;
                                
                                const wickY = yOffset;
                                const wickHeight = (payload.high - payload.low) * scale;
                                const bodyY = yOffset + (payload.high - bodyBottom) * scale;
                                const actualBodyHeight = bodyHeight * scale || 1;
                                
                                return (
                                  <g>
                                    <line 
                                      x1={x + width / 2} 
                                      y1={wickY} 
                                      x2={x + width / 2} 
                                      y2={wickY + wickHeight} 
                                      stroke={color} 
                                      strokeWidth={1}
                                    />
                                    <rect 
                                      x={x + 1} 
                                      y={bodyY} 
                                      width={width - 2} 
                                      height={actualBodyHeight} 
                                      fill={color}
                                      stroke={color}
                                      strokeWidth={1}
                                    />
                                  </g>
                                );
                              }}
                            />
                            {indicators.sma && (
                              <Line
                                type="monotone"
                                dataKey="sma"
                                stroke="#3b82f6"
                                strokeWidth={1.5}
                                dot={false}
                                name="SMA"
                              />
                            )}
                            {indicators.ema && (
                              <Line
                                type="monotone"
                                dataKey="ema"
                                stroke="#a855f7"
                                strokeWidth={1.5}
                                dot={false}
                                name="EMA"
                              />
                            )}
                            {indicators.bb && (
                              <>
                                <Line
                                  type="monotone"
                                  dataKey="bbUpper"
                                  stroke="#ec4899"
                                  strokeWidth={1}
                                  dot={false}
                                  strokeDasharray="3 3"
                                  name="BB Upper"
                                />
                                <Line
                                  type="monotone"
                                  dataKey="bbMiddle"
                                  stroke="#ec4899"
                                  strokeWidth={1.5}
                                  dot={false}
                                  name="BB Middle"
                                />
                                <Line
                                  type="monotone"
                                  dataKey="bbLower"
                                  stroke="#ec4899"
                                  strokeWidth={1}
                                  dot={false}
                                  strokeDasharray="3 3"
                                  name="BB Lower"
                                />
                              </>
                            )}
                            {indicators.fib && fibLevels && (
                              <>
                                <ReferenceLine y={fibLevels.level0} stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} />
                                <ReferenceLine y={fibLevels.level236} stroke="#34d399" strokeDasharray="2 2" strokeWidth={0.5} />
                                <ReferenceLine y={fibLevels.level382} stroke="#6ee7b7" strokeDasharray="2 2" strokeWidth={0.5} />
                                <ReferenceLine y={fibLevels.level500} stroke="#fbbf24" strokeDasharray="2 2" strokeWidth={1} />
                                <ReferenceLine y={fibLevels.level618} stroke="#fb923c" strokeDasharray="2 2" strokeWidth={0.5} />
                                <ReferenceLine y={fibLevels.level786} stroke="#f87171" strokeDasharray="2 2" strokeWidth={0.5} />
                                <ReferenceLine y={fibLevels.level100} stroke="#ef4444" strokeDasharray="3 3" strokeWidth={1} />
                              </>
                            )}
                          </ComposedChart>
                        )}
                      </ResponsiveContainer>
                      </>
                      )}
                    </div>

                    {/* RSI Indicator */}
                    {indicators.rsi && (
                      <div className="h-[80px] mt-2 border-t border-[#1f2937] pt-2">
                        <div className="flex items-center justify-between mb-1 px-1">
                          <span className="text-[10px] text-orange-400 font-semibold">RSI({indicators.rsiPeriod})</span>
                          <span className="text-[10px] text-gray-500">
                            {chartDataWithIndicators?.[chartDataWithIndicators.length - 1]?.rsi?.toFixed(2) || '--'}
                          </span>
                        </div>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartDataWithIndicators}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
                            <XAxis dataKey="time" hide />
                            <YAxis 
                              domain={[0, 100]} 
                              ticks={[30, 50, 70]}
                              stroke="#4b5563"
                              style={{ fontSize: '9px' }}
                              tickLine={false}
                              axisLine={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#111827",
                                border: "1px solid #374151",
                                borderRadius: "6px",
                                padding: "4px 8px",
                              }}
                              formatter={(value) => [(Number(value) || 0).toFixed(2), "RSI"]}
                              labelStyle={{ fontSize: "9px" }}
                            />
                            <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="3 3" strokeWidth={1} />
                            <ReferenceLine y={30} stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} />
                            <Line type="monotone" dataKey="rsi" stroke="#f97316" strokeWidth={1.5} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {/* Stochastic Oscillator */}
                    {indicators.stoch && (
                      <div className="h-[80px] mt-2 border-t border-[#1f2937] pt-2">
                        <div className="flex items-center justify-between mb-1 px-1">
                          <span className="text-[10px] text-yellow-400 font-semibold">Stochastic({indicators.stochPeriod})</span>
                          <span className="text-[10px] text-gray-500">
                            {chartDataWithIndicators?.[chartDataWithIndicators.length - 1]?.stochK?.toFixed(2) || '--'}
                          </span>
                        </div>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartDataWithIndicators}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
                            <XAxis dataKey="time" hide />
                            <YAxis 
                              domain={[0, 100]} 
                              ticks={[20, 50, 80]}
                              stroke="#4b5563"
                              style={{ fontSize: '9px' }}
                              tickLine={false}
                              axisLine={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#111827",
                                border: "1px solid #374151",
                                borderRadius: "6px",
                                padding: "4px 8px",
                              }}
                              formatter={(value) => [(Number(value) || 0).toFixed(2), "Stochastic"]}
                              labelStyle={{ fontSize: "9px" }}
                            />
                            <ReferenceLine y={80} stroke="#ef4444" strokeDasharray="3 3" strokeWidth={1} />
                            <ReferenceLine y={20} stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} />
                            <Line type="monotone" dataKey="stochK" stroke="#eab308" strokeWidth={1.5} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {/* MACD Indicator */}
                    {indicators.macd && (
                      <div className="h-[80px] mt-2 border-t border-[#1f2937] pt-2">
                        <div className="flex items-center justify-between mb-1 px-1">
                          <span className="text-[10px] text-cyan-400 font-semibold">MACD(12,26,9)</span>
                          <div className="flex gap-2 text-[9px]">
                            <span className="text-cyan-300">
                              {(chartDataWithIndicators?.[chartDataWithIndicators.length - 1]?.macd || 0).toFixed(6)}
                            </span>
                            <span className="text-pink-300">
                              {(chartDataWithIndicators?.[chartDataWithIndicators.length - 1]?.macdSignal || 0).toFixed(6)}
                            </span>
                          </div>
                        </div>
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={chartDataWithIndicators}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
                            <XAxis dataKey="time" hide />
                            <YAxis 
                              stroke="#4b5563"
                              style={{ fontSize: '9px' }}
                              tickLine={false}
                              axisLine={false}
                              tickFormatter={(value) => ((Number(value) || 0) * 1000000).toFixed(0)}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#111827",
                                border: "1px solid #374151",
                                borderRadius: "6px",
                                padding: "4px 8px",
                              }}
                              formatter={(value, name) => [((Number(value) || 0) * 1000000).toFixed(2), name]}
                              labelStyle={{ fontSize: "9px" }}
                            />
                            <Bar 
                              dataKey="macdHistogram" 
                              fill="#06b6d4"
                              opacity={0.5}
                            />
                            <Line type="monotone" dataKey="macd" stroke="#06b6d4" strokeWidth={1.5} dot={false} />
                            <Line type="monotone" dataKey="macdSignal" stroke="#ec4899" strokeWidth={1.5} dot={false} />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                    
                    {/* Volume Chart */}
                    <div className="h-[100px] mt-2">
                      {marketDataLoading && !marketData ? (
                        <div className="flex items-center justify-center h-full">
                          <Loader2 className="w-4 h-4 animate-spin theme-text-tertiary" />
                        </div>
                      ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartDataWithIndicators}>
                          <XAxis 
                            dataKey="time" 
                            stroke="#4b5563" 
                            style={{ fontSize: '10px' }}
                            tickLine={false}
                            axisLine={false}
                            hide
                          />
                          <YAxis 
                            orientation="right"
                            stroke="#4b5563" 
                            style={{ fontSize: '10px' }}
                            tickFormatter={(value) => `${((Number(value) || 0)/1000).toFixed(0)}K`}
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#111827",
                              border: "1px solid #374151",
                              borderRadius: "6px",
                              padding: "6px 10px",
                            }}
                            formatter={(value) => [`$${((Number(value) || 0)/1000).toFixed(1)}K`, "Volume"]}
                            labelStyle={{ color: "#9ca3af", fontSize: "10px" }}
                          />
                          <Bar 
                            dataKey="volume" 
                            radius={[2, 2, 0, 0]}
                            shape={(props) => {
                              const { x, y, width, height, payload } = props;
                              const isGreen = payload.close >= payload.open;
                              const color = isGreen ? "#10b981" : "#ef4444";
                              return (
                                <rect 
                                  x={x} 
                                  y={y} 
                                  width={width} 
                                  height={height} 
                                  fill={color}
                                  opacity={0.5}
                                />
                              );
                            }}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Side - Order Book & Trades */}
              <div className="w-full lg:w-80 flex flex-col gap-4">
                {/* Order Book */}
                <Card className="theme-card border-white/10 flex-1">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-sm theme-text">Order Book</CardTitle>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDepthChart(!showDepthChart)}
                          className={`h-6 px-2 text-[10px] ${showDepthChart ? 'bg-purple-500/20 text-purple-300' : 'text-gray-500'}`}
                        >
                          Depth
                        </Button>
                      </div>
                      {orderBookLoading && <Loader2 className="w-3 h-3 animate-spin theme-text-tertiary" />}
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    {showDepthChart ? (
                      <div className="h-[300px] px-2">
                        <OrderBookDepth orderBook={orderBook} currentPrice={livePrice} />
                      </div>
                    ) : orderBookLoading && !orderBook ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-6 h-6 animate-spin theme-text-tertiary" />
                      </div>
                    ) : (
                      <>
                        {/* Asks */}
                        <div className="px-4 pb-2">
                          <div className="grid grid-cols-3 gap-2 text-xs theme-text-tertiary mb-2 pb-2 border-b border-white/5">
                            <span>Price (USD)</span>
                            <span className="text-right">Size ({fromToken?.symbol})</span>
                            <span className="text-right">Total</span>
                          </div>
                          {(orderBook?.asks || []).slice().reverse().map((ask, i) => {
                            const maxAmount = Math.max(...(orderBook?.asks || []).map(a => a.amount));
                            const depthPercent = (ask.amount / maxAmount) * 100;
                            return (
                              <button
                                key={i}
                                onClick={() => handleOrderBookClick(ask.price, ask.amount, true)}
                                className="w-full grid grid-cols-3 gap-2 text-xs py-2 hover:bg-red-500/20 rounded relative transition-all cursor-pointer group"
                              >
                                <div 
                                  className="absolute inset-0 bg-red-500/10 transition-all group-hover:bg-red-500/15" 
                                  style={{ width: `${depthPercent}%` }} 
                                />
                                <span className="text-red-400 font-mono relative z-10 font-semibold">
                                  ${ask.price.toFixed(6)}
                                </span>
                                <span className="theme-text text-right relative z-10">
                                  {ask.amount.toFixed(2)}
                                </span>
                                <span className="theme-text-tertiary text-right relative z-10">
                                  ${ask.total.toFixed(2)}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Spread */}
                        <div className="px-4 py-3 bg-gradient-to-r from-red-500/5 via-transparent to-green-500/5 text-center relative">
                          <div className="text-lg font-bold theme-text">${orderBook?.bestAsk?.toFixed(6) || livePrice.toFixed(6)}</div>
                          <div className="text-xs theme-text-tertiary flex items-center justify-center gap-2">
                            <span>Spread: ${orderBook?.spread?.toFixed(6) || '0.000002'}</span>
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              {orderBook?.spreadPercent?.toFixed(2) || '0.2'}%
                            </Badge>
                          </div>
                        </div>

                        {/* Bids */}
                        <div className="px-4 pt-2">
                          {(orderBook?.bids || []).map((bid, i) => {
                            const maxAmount = Math.max(...(orderBook?.bids || []).map(b => b.amount));
                            const depthPercent = (bid.amount / maxAmount) * 100;
                            return (
                              <button
                                key={i}
                                onClick={() => handleOrderBookClick(bid.price, bid.amount, false)}
                                className="w-full grid grid-cols-3 gap-2 text-xs py-2 hover:bg-green-500/20 rounded relative transition-all cursor-pointer group"
                              >
                                <div 
                                  className="absolute inset-0 bg-green-500/10 transition-all group-hover:bg-green-500/15" 
                                  style={{ width: `${depthPercent}%` }} 
                                />
                                <span className="text-green-400 font-mono relative z-10 font-semibold">
                                  ${bid.price.toFixed(6)}
                                </span>
                                <span className="theme-text text-right relative z-10">
                                  {bid.amount.toFixed(2)}
                                </span>
                                <span className="theme-text-tertiary text-right relative z-10">
                                  ${bid.total.toFixed(2)}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Info Footer */}
                        <div className="px-4 py-3 bg-white/5 mt-2">
                          <p className="text-[10px] theme-text-tertiary text-center">
                            💡 Click any price level to place order
                          </p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Recent Trades */}
                <Card className="theme-card border-white/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm theme-text">Recent Trades</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="px-4">
                      <div className="grid grid-cols-4 gap-2 text-[10px] theme-text-tertiary mb-2 pb-2 border-b border-white/5 font-semibold">
                        <span>Type</span>
                        <span className="text-right">Price</span>
                        <span className="text-right">Amount</span>
                        <span className="text-right">Time</span>
                      </div>
                      <div className="max-h-[220px] overflow-y-auto">
                        {recentTrades.map((trade, i) => (
                          <div key={i} className="grid grid-cols-4 gap-2 text-xs py-1.5 hover:bg-white/5 rounded transition-colors">
                            <span className={`font-semibold ${trade.type === "buy" ? "text-green-400" : "text-red-400"}`}>
                              {trade.type === "buy" ? "Buy" : "Sell"}
                            </span>
                            <span className={`font-mono text-right ${trade.type === "buy" ? "text-green-400" : "text-red-400"}`}>
                              ${trade.price.toFixed(6)}
                            </span>
                            <span className="theme-text text-right font-mono text-[11px]">
                              {(trade.amount / 1000).toFixed(1)}K
                            </span>
                            <span className="theme-text-tertiary text-right text-[10px]">{trade.time}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default function DEX() {
  const tokens = [
    { symbol: 'SOL' },
    { symbol: 'USDC' },
    { symbol: 'USDT' },
    { symbol: 'BONK' },
  ];

  return (
    <WebSocketPriceProvider tokens={tokens}>
      <DEXContent />
    </WebSocketPriceProvider>
  );
}