import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Wallet, 
  Plus, 
  Key, 
  Copy, 
  Check, 
  Eye, 
  EyeOff, 
  Shield, 
  AlertTriangle,
  Download,
  Loader2
} from "lucide-react";

export default function InAppWallet({ 
  onWalletCreated, 
  onWalletConnected, 
  isOpen, 
  onClose 
}) {
  const base44 = useBackend();
  const [step, setStep] = useState("choose"); // choose, create, import, password, backup, complete
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryPhrase, setRecoveryPhrase] = useState("");
  const [importPhrase, setImportPhrase] = useState("");
  const [showPhrase, setShowPhrase] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [walletData, setWalletData] = useState(null);
  const [backedUp, setBackedUp] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasExistingWallet, setHasExistingWallet] = useState(false);
  const [existingWalletAddress, setExistingWalletAddress] = useState("");

  // Check authentication and existing wallet when modal opens
  useEffect(() => {
    if (isOpen) {
      checkAuthAndWallet();
    }
  }, [isOpen]);

  const checkAuthAndWallet = async () => {
    try {
      
      const isAuth = await base44.auth.isAuthenticated();
      setIsAuthenticated(isAuth);
      
      console.log('🔐 InAppWallet Auth Check:', { isAuth });

      if (!isAuth) {
        return;
      }

      // Check for existing wallet
      const currentUser = await base44.auth.me();
      console.log('👤 Current User:', { email: currentUser?.email, hasInAppWallet: currentUser?.has_in_app_wallet });

      if (currentUser?.has_in_app_wallet) {
        // User has a wallet - show unlock screen
        setHasExistingWallet(true);
        
        // Try to get wallet info to show address
        const response = await fetch('/api/functions/getInAppWalletBalance', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        });
        const data = await response.json();

        if (data?.success && data?.hasWallet) {
          setExistingWalletAddress(data.walletAddress);
          // If already connected, close modal
          if (data.isUnlocked) {
            console.log('✅ Wallet already unlocked');
            onWalletConnected({
              publicKey: data.walletAddress,
              solBalance: data.solBalance,
              bloomBalance: data.bloomBalance,
            });
            onClose();
          } else {
            // Show unlock screen
            setStep("unlock");
          }
        } else {
          // Wallet exists but needs password
          setStep("unlock");
        }
      }
    } catch (err) {
      console.error('Auth check error:', err);
      setIsAuthenticated(false);
    }
  };

  // Generate wallet via backend
  const handleCreateWallet = async () => {
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);
    setError("");

    try {
      console.log('🔑 Creating wallet...');
      
      
      const response = await base44.functions.invoke('createInAppWallet', { password });
      
      console.log('📦 Create wallet response:', response.data);

      const data = response.data;
      if (!data.success) {
        if (data.hasExistingWallet) {
          setError(data.error + " Use 'Import Wallet' if you have your recovery phrase, or contact support.");
          return;
        }
        throw new Error(data.error || "Failed to create wallet");
      }

      setWalletData(data);
      setRecoveryPhrase(data.mnemonic);
      setStep("backup");
    } catch (err) {
      console.error('❌ Wallet creation error:', err);
      setError(err.message || "Failed to create wallet. Please make sure you're logged in.");
    } finally {
      setLoading(false);
    }
  };

  // Import wallet from recovery phrase
  const handleImportWallet = async () => {
    if (!importPhrase.trim()) {
      setError("Please enter your recovery phrase");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    setError("");

    try {
      console.log('📥 Importing wallet...');
      
      
      const response = await base44.functions.invoke('importInAppWallet', {
        mnemonic: importPhrase.trim(),
        password: password
      });

      console.log('📦 Import wallet response:', response.data);

      const data = response.data;
      if (!data.success) {
        throw new Error(data.error || "Failed to import wallet");
      }

      // Save session data to localStorage for persistence
      localStorage.setItem('wallet_type', 'in-app');
      localStorage.setItem('wallet_session', JSON.stringify({
        publicKey: data.publicKey,
        timestamp: Date.now()
      }));

      setWalletData(data);
      onWalletConnected(data);
      onClose();
    } catch (err) {
      console.error('❌ Wallet import error:', err);
      setError(err.message || "Failed to import wallet. Please make sure you're logged in.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPhrase = () => {
    navigator.clipboard.writeText(recoveryPhrase);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleBackupComplete = async () => {
    if (!backedUp) {
      setError("Please confirm you've saved your recovery phrase");
      return;
    }

    try {
      
      await base44.functions.invoke('markWalletBackedUp', { 
        walletAddress: walletData.publicKey 
      });

      onWalletCreated(walletData);
      onClose();
    } catch (err) {
      console.error("Backup confirmation error:", err);
      onWalletCreated(walletData);
      onClose();
    }
  };

  const handleUnlockWallet = async () => {
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    setError("");

    try {
      console.log('🔓 Unlocking wallet...');
      
      
      const response = await base44.functions.invoke('getInAppWalletBalance', {
        password: password
      });

      console.log('📦 Unlock response:', response.data);

      const data = response.data;
      if (!data.success) {
        throw new Error(data.error || "Failed to unlock wallet");
      }

      // Save session data
      localStorage.setItem('wallet_type', 'in-app');
      localStorage.setItem('wallet_session', JSON.stringify({
        publicKey: data.walletAddress,
        timestamp: Date.now()
      }));

      onWalletConnected({
        publicKey: data.walletAddress,
        solBalance: data.solBalance,
        bloomBalance: data.bloomBalance,
      });
      onClose();
    } catch (err) {
      console.error('❌ Unlock error:', err);
      setError(err.message || "Incorrect password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case "unlock":
        return (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Key className="w-8 h-8 text-purple-400" />
              </div>
              <p className="theme-text-secondary">
                Enter your password to unlock your wallet
              </p>
              {existingWalletAddress && (
                <p className="text-xs theme-text-tertiary mt-2 font-mono">
                  {existingWalletAddress.slice(0, 8)}...{existingWalletAddress.slice(-8)}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm theme-text-secondary mb-1 block">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleUnlockWallet()}
                placeholder="Enter your wallet password"
                className="bg-white/5 border-white/10"
                autoFocus
              />
            </div>

            {error && (
              <Alert className="bg-red-500/10 border-red-500/30">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <AlertDescription className="text-red-200">{error}</AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleUnlockWallet}
              disabled={loading || !password}
              className="w-full gradient-primary py-6"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Unlock Wallet"}
            </Button>

            <div className="text-center pt-2">
              <Button variant="ghost"
                onClick={() => { setStep("import"); setError(""); setPassword(""); }}
                className="text-sm theme-text-tertiary hover:text-purple-400"
              >
                Forgot password? Import with recovery phrase
              </Button>
            </div>
          </div>
        );

      case "choose":
        return (
          <div className="space-y-4">
            {!isAuthenticated ? (
              <>
                <Alert className="bg-yellow-500/10 border-yellow-500/30">
                  <AlertTriangle className="w-4 h-4 text-yellow-400" />
                  <AlertDescription className="text-yellow-200">
                    <strong>Create your BloomFeed account first</strong>
                    <p className="mt-2 text-sm">
                      An in-app wallet is secured by your BloomFeed account. You need to create/login to your BloomFeed account before creating an in-app wallet.
                    </p>
                    <p className="mt-2 text-sm font-semibold">
                      Already have Phantom? You can connect it without logging in!
                    </p>
                  </AlertDescription>
                </Alert>

                <Button
                  onClick={async () => {
                    onClose();
                    // Trigger Base44 login
                    
                    base44.auth.redirectToLogin(window.location.pathname);
                  }}
                  className="w-full gradient-primary py-6"
                >
                  Create BloomFeed Account / Login
                </Button>

                <Button
                  variant="outline"
                  onClick={onClose}
                  className="w-full border-white/20"
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <p className="text-center theme-text-secondary mb-6">
                  Create a new wallet or import an existing one
                </p>

                <Button
                  onClick={() => setStep("create")}
                  className="w-full gradient-primary py-6 text-lg"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Create New Wallet
                </Button>

                <Button
                  onClick={() => setStep("import")}
                  variant="outline"
                  className="w-full py-6 text-lg border-white/20 hover:bg-white/5"
                >
                  <Key className="w-5 h-5 mr-2" />
                  Import Existing Wallet
                </Button>

                <Alert className="bg-blue-500/10 border-blue-500/30 mt-4">
                  <Shield className="w-4 h-4 text-blue-400" />
                  <AlertDescription className="text-blue-200 text-sm">
                    Your wallet is secured with a password and stored encrypted. Only you have access to your funds.
                  </AlertDescription>
                </Alert>

                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-center theme-text-tertiary mb-2">
                    Getting "wallet already exists" error but don't have one?
                  </p>
                  <Button
                    onClick={async () => {
                      if (!confirm('This will delete any wallet data associated with your account. You can create a fresh wallet after this. Continue?')) return;
                      setLoading(true);
                      try {
                        
                        const response = await base44.functions.invoke('debugWallet', { action: 'delete_all' });
                        console.log('Reset result:', response.data);
                        if (response.data.success) {
                          alert('Wallet data cleared! You can now create a new wallet.');
                          window.location.reload();
                        }
                      } catch (err) {
                        console.error('Reset error:', err);
                        alert('Failed to reset: ' + err.message);
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                    variant="outline"
                    className="w-full border-red-500/30 text-red-400 hover:bg-red-500/10"
                  >
                    {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "🗑️"} Reset Wallet Data
                  </Button>
                </div>
              </>
            )}
          </div>
        );

      case "create":
        return (
          <div className="space-y-4">
            <p className="text-center theme-text-secondary mb-4">
              Set a strong password to protect your wallet
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-sm theme-text-secondary mb-1 block">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div>
                <label className="text-sm theme-text-secondary mb-1 block">Confirm Password</label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>

            {error && (
              <Alert className="bg-red-500/10 border-red-500/30">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <AlertDescription className="text-red-200">{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => { setStep("choose"); setError(""); }}
                className="flex-1 border-white/20"
              >
                Back
              </Button>
              <Button
                onClick={handleCreateWallet}
                disabled={loading}
                className="flex-1 gradient-primary"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Wallet"}
              </Button>
            </div>
          </div>
        );

      case "import":
        return (
          <div className="space-y-4">
            <p className="text-center theme-text-secondary mb-4">
              Enter your 12 or 24 word recovery phrase
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-sm theme-text-secondary mb-1 block">Recovery Phrase</label>
                <textarea
                  value={importPhrase}
                  onChange={(e) => setImportPhrase(e.target.value)}
                  placeholder="Enter your recovery phrase words separated by spaces"
                  className="w-full h-24 bg-white/5 border border-white/10 rounded-lg p-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="text-sm theme-text-secondary mb-1 block">New Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>

            {error && (
              <Alert className="bg-red-500/10 border-red-500/30">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <AlertDescription className="text-red-200">{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => { setStep("choose"); setError(""); }}
                className="flex-1 border-white/20"
              >
                Back
              </Button>
              <Button
                onClick={handleImportWallet}
                disabled={loading}
                className="flex-1 gradient-primary"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Import Wallet"}
              </Button>
            </div>
          </div>
        );

      case "backup":
        return (
          <div className="space-y-4">
            <Alert className="bg-yellow-500/10 border-yellow-500/30">
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
              <AlertDescription className="text-yellow-200">
                <strong>Important!</strong> Write down these words in order and store them safely. This is the only way to recover your wallet.
              </AlertDescription>
            </Alert>

            <div className="bg-black/30 rounded-xl p-4 relative">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm theme-text-secondary">Recovery Phrase</span>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPhrase(!showPhrase)}
                    className="h-8 px-2 theme-text-secondary"
                  >
                    {showPhrase ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyPhrase}
                    className="h-8 px-2 theme-text-secondary"
                  >
                    {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              
              {showPhrase ? (
                <div className="grid grid-cols-3 gap-2">
                  {recoveryPhrase.split(" ").map((word, i) => (
                    <div key={i} className="bg-white/5 rounded px-2 py-1 text-sm">
                      <span className="text-purple-400 mr-1">{i + 1}.</span>
                      <span className="theme-text font-mono">{word}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 theme-text-tertiary">
                  Click the eye icon to reveal your recovery phrase
                </div>
              )}
            </div>

            <div className="bg-white/5 rounded-lg p-3">
              <p className="text-sm theme-text font-semibold mb-2">Your Wallet Address:</p>
              <code className="text-xs theme-text-secondary break-all">{walletData?.publicKey}</code>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <Input
                type="checkbox"
                checked={backedUp}
                onChange={(e) => setBackedUp(e.target.checked)}
                className="w-5 h-5 rounded border-white/20 bg-white/5"
              />
              <span className="text-sm theme-text">
                I have saved my recovery phrase in a safe place
              </span>
            </label>

            {error && (
              <Alert className="bg-red-500/10 border-red-500/30">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <AlertDescription className="text-red-200">{error}</AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleBackupComplete}
              disabled={!backedUp}
              className="w-full gradient-primary py-6"
            >
              <Check className="w-5 h-5 mr-2" />
              I've Backed Up My Phrase
            </Button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-purple-400" />
            {step === "unlock" && "Unlock Wallet"}
            {step === "choose" && "In-App Wallet"}
            {step === "create" && "Create Wallet"}
            {step === "import" && "Import Wallet"}
            {step === "backup" && "Backup Recovery Phrase"}
          </DialogTitle>
        </DialogHeader>
        
        {renderStep()}
      </DialogContent>
    </Dialog>
  );
}