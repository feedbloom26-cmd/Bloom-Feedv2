import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Send, 
  Loader2, 
  AlertTriangle,
  Check,
  ExternalLink,
  ChevronDown,
  Search
} from "lucide-react";
import { useSolanaWallet } from "./SolanaWalletProvider";
import TransactionConfirmModal from "./TransactionConfirmModal";
import { useBackend } from "@/hooks/useBackend";

export default function EnhancedSendTokensModal({ isOpen, onClose }) {
  const base44 = useBackend();
  const { publicKey, balance, bloomBalance, walletType, updateBalance, refreshInAppBalance } = useSolanaWallet();
  const [selectedToken, setSelectedToken] = useState("SOL");
  const [tokens, setTokens] = useState([]);
  const [loadingTokens, setLoadingTokens] = useState(false);
  const [recipientAddress, setRecipientAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [transactionDetails, setTransactionDetails] = useState(null);

  useEffect(() => {
    if (isOpen) {
      // Refresh in-app balance first if using in-app wallet
      if (walletType === 'inapp' && refreshInAppBalance) {
        refreshInAppBalance().then(() => {
          setTimeout(() => loadTokenBalances(), 300);
        });
      } else {
        loadTokenBalances();
      }
    }
  }, [isOpen, publicKey, walletType]);

  const loadTokenBalances = async () => {
    setLoadingTokens(true);
    try {
      // Always add SOL and BLOOM first with current balances from context
      const baseTokens = [
        {
          symbol: "SOL",
          name: "Solana",
          balance: parseFloat(balance) || 0,
          mint: "So11111111111111111111111111111111111111112",
          decimals: 9,
          logo: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png"
        },
        {
          symbol: "BLOOM",
          name: "Bloom Token",
          balance: bloomBalance || 0,
          mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
          decimals: 9,
          logo: ""
        }
      ];

      console.log('Loading tokens with balances - SOL:', balance, 'BLOOM:', bloomBalance);

      // Try to fetch additional SPL tokens
      try {
        const token = localStorage.getItem('bloomfeed_token');
        const response = await fetch('/api/functions/getTokenBalances', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ walletAddress: publicKey }),
        });
        const data = await response.json();

        if (data?.success && data.tokens?.length > 0) {
          setTokens([...baseTokens, ...data.tokens]);
        } else {
          setTokens(baseTokens);
        }
      } catch (err) {
        console.error("Error fetching SPL tokens:", err);
        // Still set base tokens even if API fails
        setTokens(baseTokens);
      }
    } catch (err) {
      console.error("Error loading tokens:", err);
      // Fallback to just SOL and BLOOM
      setTokens([
        {
          symbol: "SOL",
          name: "Solana",
          balance: parseFloat(balance) || 0,
          mint: "So11111111111111111111111111111111111111112",
          decimals: 9,
          logo: ""
        }
      ]);
    } finally {
      setLoadingTokens(false);
    }
  };

  const getTokenBalance = () => {
    const token = tokens.find(t => t.symbol === selectedToken);
    return token?.balance || 0;
  };

  const handleSend = () => {
    if (!recipientAddress || !amount) {
      setError("Please fill in all fields");
      return;
    }

    const sendAmount = parseFloat(amount);
    if (isNaN(sendAmount) || sendAmount <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    const tokenBalance = getTokenBalance();
    if (sendAmount > tokenBalance) {
      setError("Insufficient balance");
      return;
    }

    // Validate Solana address format
    if (recipientAddress.length < 32 || recipientAddress.length > 44) {
      setError("Invalid Solana address");
      return;
    }

    // Show confirmation modal
    setTransactionDetails({
      type: "Send",
      from: publicKey,
      to: recipientAddress,
      amount: sendAmount,
      token: selectedToken,
      networkFee: 0.000005,
      description: `Send ${sendAmount} ${selectedToken} to recipient`,
      requiresPassword: walletType === 'inapp'
    });
    setShowConfirm(true);
  };

  const handleConfirmSend = async (password) => {
    setLoading(true);
    setError("");
    setSuccess(null);

    try {
      // Import base44 client for authenticated API calls
      
      const endpoint = selectedToken === 'SOL' ? 'sendSolTokens' : 'sendSPLToken';
      
      const payload = {
        toAddress: recipientAddress,
        amount: parseFloat(amount),
        tokenMint: selectedToken !== 'SOL' ? tokens.find(t => t.symbol === selectedToken)?.mint : undefined,
        password: walletType === 'inapp' ? password : undefined,
        fromAddress: walletType === 'inapp' ? publicKey : undefined
      };
      
      console.log('Sending transaction with payload:', { ...payload, password: '***' });
      
      const response = await base44.functions.invoke(endpoint, payload);
      const data = response?.data || response;

      if (!data.success) {
        throw new Error(data.error || "Transaction failed");
      }

      setSuccess({
        signature: data.signature,
        amount: parseFloat(amount),
        token: selectedToken,
        to: recipientAddress
      });

      // Refresh balances
      if (walletType === 'inapp' && refreshInAppBalance) {
        await refreshInAppBalance();
      } else if (updateBalance) {
        updateBalance(publicKey);
      }
      await loadTokenBalances();

      // Reset form
      setRecipientAddress("");
      setAmount("");
      setShowConfirm(false);

    } catch (err) {
      const serverMsg = err?.response?.data?.error || err?.response?.data?.message;
      const message = serverMsg || err?.message || 'Transaction failed';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setRecipientAddress("");
    setAmount("");
    setError("");
    setSuccess(null);
    setShowConfirm(false);
    onClose();
  };

  const selectedTokenData = tokens.find(t => t.symbol === selectedToken);

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="w-5 h-5 text-purple-400" />
              Send Tokens
            </DialogTitle>
          </DialogHeader>

          {success ? (
            <div className="space-y-4 py-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-green-400" />
                </div>
                <h3 className="text-xl font-bold text-green-400 mb-2">Transaction Sent!</h3>
                <p className="theme-text-secondary">
                  {success.amount} {success.token} sent successfully
                </p>
              </div>

              <div className="bg-white/5 rounded-lg p-3 space-y-2">
                <div>
                  <p className="text-xs theme-text-tertiary">To</p>
                  <p className="text-sm font-mono theme-text break-all">{success.to}</p>
                </div>
                <div>
                  <p className="text-xs theme-text-tertiary">Transaction</p>
                  <a 
                    href={`https://solscan.io/tx/${success.signature}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-purple-400 hover:underline flex items-center gap-1"
                  >
                    View on Solscan <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <Button onClick={handleClose} className="w-full">
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Token Selector */}
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">Select Token</label>
                <Select value={selectedToken} onValueChange={setSelectedToken}>
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#15161A] border-white/10">
                    {tokens.map((token) => (
                      <SelectItem key={token.symbol} value={token.symbol}>
                        <div className="flex items-center gap-2">
                          {token.logo && (
                            <img src={token.logo} alt={token.symbol} className="w-5 h-5 rounded-full" />
                          )}
                          <span>{token.symbol}</span>
                          <span className="text-xs text-gray-400 ml-auto">
                            {token.balance.toFixed(4)}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Balance Display */}
              <div className="bg-white/5 rounded-lg p-3">
                <p className="text-xs theme-text-tertiary mb-1">Available Balance</p>
                <p className="text-2xl font-bold theme-text">
                  {getTokenBalance().toFixed(4)} {selectedToken}
                </p>
              </div>

              {/* Recipient Address */}
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">Recipient Address</label>
                <Input
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  placeholder="Enter Solana wallet address"
                  className="bg-white/5 border-white/10 font-mono text-sm"
                />
              </div>

              {/* Amount */}
              <div>
                <label className="text-sm theme-text-secondary mb-2 block">Amount</label>
                <div className="relative">
                  <Input
                    type="number"
                    step="0.000001"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.0"
                    className="bg-white/5 border-white/10 pr-16"
                  />
                  <Button variant="ghost"
                    onClick={() => setAmount(getTokenBalance().toString())}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-purple-400 hover:text-purple-300"
                  >
                    MAX
                  </Button>
                </div>
              </div>

              {error && (
                <Alert className="bg-red-500/10 border-red-500/30">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <AlertDescription className="text-red-200">{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex flex-col gap-3 pt-2">
                <Button
                  onClick={handleSend}
                  disabled={loading || !recipientAddress || !amount}
                  className="w-full gradient-primary h-12 text-base font-semibold"
                >
                  <Send className="w-5 h-5 mr-2" />
                  Review Transaction
                </Button>
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="w-full border-white/20 h-10"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <TransactionConfirmModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmSend}
        transactionDetails={transactionDetails}
      />
    </>
  );
}