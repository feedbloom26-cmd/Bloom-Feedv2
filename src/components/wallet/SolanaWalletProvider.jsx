import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

// Session timeout constants
const SESSION_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const SESSION_CHECK_INTERVAL = 60 * 1000; // Check every minute

// Solana Wallet Context
const WalletContext = createContext(null);

export const useSolanaWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    // Return default values instead of throwing to prevent blank pages
    return {
      wallet: null,
      connected: false,
      connecting: false,
      balance: "0.00",
      bloomBalance: 0,
      publicKey: null,
      isMobile: false,
      walletType: null,
      hasInAppWallet: false,
      inAppWalletData: null,
      sessionActive: false,
      connectWallet: () => {},
      disconnectWallet: () => {},
      connectInAppWallet: () => {},
      signTransactionInApp: () => Promise.resolve({}),
      refreshInAppWallet: () => {},
      updateBalance: () => {},
      updateBloomBalance: () => {},
      signTransaction: () => Promise.resolve(null),
      signAndSendTransaction: () => Promise.resolve(null),
      updateLastActivity: () => {},
      solBalance: 0,
    };
  }
  return context;
};

export default function SolanaWalletProvider({ children }) {
  const [wallet, setWallet] = useState(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [balance, setBalance] = useState("0.00");
  const [bloomBalance, setBloomBalance] = useState(0);
  const [publicKey, setPublicKey] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [walletType, setWalletType] = useState(null); // 'phantom' or 'inapp'
  const [hasInAppWallet, setHasInAppWallet] = useState(false);
  const [inAppWalletData, setInAppWalletData] = useState(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [lastActivity, setLastActivity] = useState(Date.now());
  const [autoLockTimeout, setAutoLockTimeout] = useState(15); // minutes
  const [isLocked, setIsLocked] = useState(false);

  // Load auto-lock timeout from localStorage
  useEffect(() => {
    const savedTimeout = localStorage.getItem('wallet_auto_lock_timeout');
    if (savedTimeout) {
      setAutoLockTimeout(parseInt(savedTimeout));
    }
  }, []);

  // Session management for in-app wallet
  const updateLastActivity = useCallback(() => {
    setLastActivity(Date.now());
    if (isLocked) {
      setIsLocked(false);
    }
    if (walletType === 'inapp') {
      sessionStorage.setItem('bloomfeed_wallet_session', JSON.stringify({
        timestamp: Date.now(),
        walletAddress: publicKey
      }));
    }
  }, [walletType, publicKey, isLocked]);

  // Check session timeout and auto-lock
  useEffect(() => {
    if (walletType !== 'inapp' || !connected) return;

    const checkSession = () => {
      const now = Date.now();
      const lockDuration = autoLockTimeout * 60 * 1000;
      
      if (now - lastActivity > SESSION_TIMEOUT_MS) {
        // Hard session timeout - full disconnect
        setSessionActive(false);
        disconnectWallet();
        console.log("⏱️ Session expired - disconnected");
      } else if (now - lastActivity > lockDuration && !isLocked) {
        // Soft lock - wallet locked but session active
        setIsLocked(true);
        console.log("🔒 Wallet auto-locked");
      }
    };

    const interval = setInterval(checkSession, SESSION_CHECK_INTERVAL);
    
    // Add activity listeners
    const handleActivity = () => updateLastActivity();
    window.addEventListener('click', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity);
    window.addEventListener('touchstart', handleActivity);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
    };
  }, [walletType, connected, lastActivity, autoLockTimeout, isLocked, updateLastActivity]);

  // Detect if user is on mobile
  useEffect(() => {
    const checkMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    setIsMobile(checkMobile);
  }, []);

  // Check for existing in-app wallet on load
  const checkInAppWallet = async () => {
    try {
      // Check if token exists - use localStorage directly, NOT SDK
      const token = localStorage.getItem('bloomfeed_token');
      if (!token) {
        console.log("No token found, skipping wallet check");
        return;
      }

      console.log("🔍 Checking for in-app wallet...");

      // Use direct fetch to completely bypass SDK and avoid User permission issues
      const response = await fetch('/api/functions/getInAppWalletBalance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      console.log("📦 In-app wallet check response:", data);

      if (data?.success && data?.hasWallet) {
        console.log("✅ Found in-app wallet:", data.walletAddress);
        setHasInAppWallet(true);
        setInAppWalletData(data);
        // Auto-connect if user has an in-app wallet
        setPublicKey(data.walletAddress);
        setConnected(true);
        setWalletType('inapp');
        setBalance(data.solBalance?.toFixed(6) || "0.000000");
        setBloomBalance(data.bloomBalance || 0);
        setSessionActive(true);

        // Also fetch fresh balance from blockchain
        if (data.walletAddress) {
          setTimeout(() => updateBalance(data.walletAddress), 500);
        }
      } else {
        console.log("❌ No in-app wallet found:", data?.error);
      }
    } catch (err) {
      console.log("No in-app wallet found or not authenticated:", err.message);
    }
  };

  useEffect(() => {
    checkInAppWallet();
  }, []);

  // Check if Phantom wallet is installed
  const getProvider = () => {
    // Wait for Phantom to be fully loaded
    if ("phantom" in window) {
      // @ts-ignore
      const provider = window['phantom']?.solana;
      if (provider?.isPhantom) {
        console.log("✅ Found Phantom via window.phantom.solana");
        return provider;
      }
    }
    
    // @ts-ignore
    if (window['solana']?.isPhantom) {
      console.log("✅ Found Phantom via window.solana");
      // @ts-ignore
      return window['solana'];
    }
    
    console.log("❌ Phantom not detected");
    return null;
  };

  // Get SOL balance from backend (non-blocking)
  const updateBalance = async (walletAddress) => {
    try {
      // Use direct fetch to completely bypass SDK
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/getSolanaBalance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ wallet_address: walletAddress }),
      });
      const result = await response.json();
      console.log('💰 Balance result:', result);
      
      if (result?.success && result.balance_sol !== undefined) {
        setBalance(result.balance_sol.toFixed(4));
      } else {
        console.log("Balance data not available yet, using default");
        setBalance("0.00");
      }
    } catch (error) {
      console.error("Error fetching balance:", error);
      setBalance("0.00");
    }
  };

  // Get $BLOOM token balance (non-blocking)
  // Uses blockchain balance directly to avoid User entity permission issues
  const updateBloomBalance = async (walletAddress) => {
    if (!walletAddress) return;
    
    try {
      // Use direct fetch to completely bypass SDK
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/getBloomBalance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ wallet_address: walletAddress }),
      });
      const result = await response.json();
      console.log('🪙 $BLOOM result:', result);
      
      if (result?.success && result.balance !== undefined) {
        setBloomBalance(result.balance || 0);
      } else {
        console.log("$BLOOM balance data not available yet, using default");
        setBloomBalance(0);
      }
    } catch (error) {
      console.log("$BLOOM balance fetch skipped:", error.message);
      setBloomBalance(0);
    }
  };

  // Connect wallet with mainnet
  const connectWallet = async () => {
    if (connecting) return; // Prevent double clicks

    setConnecting(true);

    try {
      // Wait a bit for Phantom to fully initialize
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const provider = getProvider();

      if (!provider) {
        setConnecting(false);

        if (isMobile) {
          const confirmed = window.confirm(
            "📱 Phantom Wallet Not Detected\n\n" +
            "To use BloomFeed on mobile:\n\n" +
            "1. Install Phantom wallet app\n" +
            "2. Open BloomFeed inside Phantom's browser\n\n" +
            "Click OK to install Phantom"
          );

          if (confirmed) {
            const deepLink = `https://phantom.app/ul/browse/${encodeURIComponent(window.location.href)}?ref=bloomfeed`;
            window.location.href = deepLink;
          }
        } else {
          const confirmed = window.confirm(
            "Phantom Wallet Not Detected\n\n" +
            "Click OK to install Phantom browser extension"
          );
          if (confirmed) {
            window.open("https://phantom.app/", "_blank");
          }
        }
        return;
      }

      // Verify provider is ready
      if (!provider.isConnected && !provider.connect) {
        throw new Error("Phantom wallet is not ready. Please refresh the page.");
      }

      // Connect to Phantom wallet
      console.log("🔌 Connecting to Phantom...", {
        isConnected: provider.isConnected,
        publicKey: provider.publicKey?.toString()
      });
      
      const response = await provider.connect();

      const pubKey = response.publicKey.toString();

      console.log("✅ Wallet connected (MAINNET):", pubKey); // Updated log message

      setWallet(provider);
      setPublicKey(pubKey);
      setConnected(true);
      setConnecting(false);
      setWalletType('phantom');

      // CRITICAL: Skip ALL user entity operations to avoid permission errors
      // Never call base44.entities.User.filter() or User.list() anywhere
      // Wallet address will be synced when user performs actions through backend functions

      console.log('🔗 Wallet connected, skipping User entity operations');

      // Fetch balances in background with retry
      const fetchBalances = async (retries = 3) => {
        try {
          await updateBalance(pubKey);
          await updateBloomBalance(pubKey);
        } catch (err) {
          console.log(`Balance fetch failed, retries left: ${retries}`, err);
          if (retries > 0) {
            setTimeout(() => fetchBalances(retries - 1), 2000);
          }
        }
      };

      setTimeout(() => fetchBalances(), 500);

      alert( // Updated alert message
        `✅ Wallet Connected to Mainnet!\n\n` +
        `${pubKey.slice(0, 8)}...${pubKey.slice(-8)}\n\n` +
        `⚠️ You are now on MAINNET\n` +
        `All transactions use real SOL\n\n` +
        `Loading your balances...`
      );

    } catch (error) {
      setConnecting(false);
      console.error("Connection error details:", {
        message: error.message,
        code: error.code,
        name: error.name,
        isInIframe: window.self !== window.top
      });

      if (error.code === 4001 || error.message?.includes("User rejected")) {
        alert("❌ Connection Cancelled\n\nYou rejected the connection request in Phantom wallet.");
      } else if (error.code === -32603 || error.message?.includes("Unexpected error")) {
        // Phantom internal error - check common causes
        alert(
          "❌ Phantom Wallet Error\n\n" +
          "Please try these steps IN ORDER:\n\n" +
          "1. Open Phantom extension and make sure it's UNLOCKED\n" +
          "2. Click Phantom icon → Settings → Check you're on MAINNET (not Devnet/Testnet)\n" +
          "3. In Phantom Settings → Trusted Apps → Disconnect all other sites\n" +
          "4. Close and reopen Phantom extension\n" +
          "5. Refresh this page and try again\n\n" +
          "If still not working:\n" +
          "• Try clearing browser cache\n" +
          "• Or use In-App Wallet: Go to Profile → Create In-App Wallet"
        );
      } else if (error.message?.includes("timeout")) {
        alert(
          "⏱️ Connection Timeout\n\n" +
          "Please try again and make sure Phantom wallet is unlocked."
        );
      } else {
        // Generic error - provide clear troubleshooting
        alert(
          "❌ Failed to Connect Wallet\n\n" +
          "Troubleshooting:\n" +
          "1. Make sure Phantom wallet is installed and unlocked\n" +
          "2. Try refreshing this page\n" +
          "3. Check if Phantom extension is enabled in your browser\n" +
          "4. Try disconnecting from other sites in Phantom settings\n\n" +
          `Error: ${error.message || 'Unknown error'}`
        );
      }
    }
  };

  // Disconnect wallet
  const disconnectWallet = async () => {
    try {
      if (wallet && walletType === 'phantom') {
        await wallet.disconnect();
      }
    } catch (error) {
      console.error("Error disconnecting:", error);
    } finally {
      setWallet(null);
      setPublicKey(null);
      setConnected(false);
      setBalance("0.00");
      setBloomBalance(0);
      setWalletType(null);

      // Skip user entity updates to avoid permission errors
    }
  };

  // Connect with in-app wallet
  const connectInAppWallet = async (walletData) => {
    const walletAddress = walletData.publicKey || walletData.walletAddress;
    console.log("🔗 Connecting in-app wallet:", walletAddress);
    
    setPublicKey(walletAddress);
    setConnected(true);
    setWalletType('inapp');
    setHasInAppWallet(true);
    setSessionActive(true);
    updateLastActivity();
    
    // Set initial balances from walletData if available
    if (walletData.solBalance !== undefined) {
      setBalance(walletData.solBalance?.toFixed(6) || "0.000000");
    }
    if (walletData.bloomBalance !== undefined) {
      setBloomBalance(walletData.bloomBalance || 0);
    }
    setInAppWalletData(walletData);
    
    // Fetch fresh balance directly from blockchain
    if (walletAddress) {
      setTimeout(() => {
        console.log("🔄 Fetching fresh balance for:", walletAddress);
        updateBalance(walletAddress);
        updateBloomBalance(walletAddress);
      }, 500);
    }
  };

  // Sign transaction with in-app wallet (requires password)
  const signTransactionInApp = async (transactionBase64, password, sendTransaction = true) => {
    // Use direct fetch to completely bypass SDK
    const token = localStorage.getItem('bloomfeed_token');
    const response = await fetch('/api/functions/signTransactionInApp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ transactionBase64, password, sendTransaction }),
    });
    const data = await response.json();
    if (!data.success) {
      throw new Error(data.error || "Failed to sign transaction");
    }
    return data;
  };

  // Refresh in-app wallet balances
  const refreshInAppWallet = async () => {
    if (walletType !== 'inapp') return;
    
    try {
      // Use direct fetch to completely bypass SDK
      const token = localStorage.getItem('bloomfeed_token');
      const response = await fetch('/api/functions/getInAppWalletBalance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      console.log('Refresh balance response:', data);
      if (data?.success) {
        const sol = data.solBalance?.toFixed(4) || "0.00";
        const bloom = data.bloomBalance || 0;
        console.log('Setting balances - SOL:', sol, 'BLOOM:', bloom);
        setBalance(sol);
        setBloomBalance(bloom);
        setInAppWalletData(data);
      } else {
        console.error('Balance fetch failed:', data?.error);
      }
    } catch (err) {
      console.error("Error refreshing in-app wallet:", err);
    }
  };

  // Auto-connect on page load
  useEffect(() => {
    const provider = getProvider();
    if (!provider) return;

    provider.on("connect", async (publicKey) => {
      const pubKey = publicKey.toString();
      console.log("Auto-connected:", pubKey);
      setPublicKey(pubKey);
      setConnected(true);
      setWallet(provider);
      setWalletType('phantom');

      // Background updates - skip user entity updates to avoid permission errors
      setTimeout(() => {
        updateBalance(pubKey).catch(() => {});
        updateBloomBalance(pubKey).catch(() => {});
      }, 500);
    });

    provider.on("disconnect", () => {
      console.log("Wallet disconnected");
      setConnected(false);
      setWallet(null);
      setPublicKey(null);
      setBalance("0.00");
      setBloomBalance(0);
    });

    provider.on("accountChanged", async (publicKey) => {
      if (publicKey) {
        const pubKey = publicKey.toString();
        console.log("Account changed:", pubKey);
        setPublicKey(pubKey);

        // Background updates - skip user entity updates to avoid permission errors
        setTimeout(() => {
          updateBalance(pubKey).catch(() => {});
          updateBloomBalance(pubKey).catch(() => {});
        }, 500);
      } else {
        setConnected(false);
        setPublicKey(null);
        setBalance("0.00");
        setBloomBalance(0);
      }
    });

    // Try to eagerly connect
    provider.connect({ onlyIfTrusted: true }).catch(() => {});

    return () => {
      provider.removeAllListeners?.();
    };
  }, [isMobile]);

  // Sign a transaction using the connected wallet
  const signTransaction = async (transaction) => {
    if (!wallet) {
      throw new Error("Wallet not connected");
    }
    
    // If transaction is a Uint8Array (serialized), we need to deserialize it
    // Phantom's signTransaction expects a Transaction object
    if (transaction instanceof Uint8Array) {
      // Use Phantom's native signTransaction which can handle raw bytes
      const signedTx = await wallet.signTransaction(transaction);
      return signedTx;
    }
    
    // If it's already a transaction object
    return await wallet.signTransaction(transaction);
  };

  // Sign and send a transaction
  const signAndSendTransaction = async (transaction) => {
    if (!wallet) {
      throw new Error("Wallet not connected");
    }
    return await wallet.signAndSendTransaction(transaction);
  };

  const setAutoLockTimeoutMinutes = (minutes) => {
    setAutoLockTimeout(minutes);
    localStorage.setItem('wallet_auto_lock_timeout', minutes.toString());
  };

  const unlockWallet = async (useBiometric = false) => {
    if (useBiometric) {
      // Biometric unlock will be handled by the component
      setIsLocked(false);
      setLastActivity(Date.now());
      return true;
    }
    setIsLocked(false);
    setLastActivity(Date.now());
    return true;
  };

  const value = {
    wallet,
    connected,
    connecting,
    balance,
    bloomBalance,
    publicKey,
    inAppWalletPublicKey: walletType === 'inapp' ? publicKey : null,
    isMobile,
    walletType,
    hasInAppWallet,
    inAppWalletData,
    sessionActive,
    connectWallet,
    disconnectWallet,
    connectInAppWallet,
    signTransactionInApp,
    refreshInAppBalance: refreshInAppWallet,
    refreshInAppWallet,
    updateBalance,
    updateBloomBalance,
    signTransaction,
    signAndSendTransaction,
    updateLastActivity,
    solBalance: parseFloat(balance) || 0,
    isLocked,
    unlockWallet,
    autoLockTimeout,
    setAutoLockTimeout: setAutoLockTimeoutMinutes,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}