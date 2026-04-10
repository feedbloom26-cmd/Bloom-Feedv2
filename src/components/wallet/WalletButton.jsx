import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Wallet, LogOut, Copy, ExternalLink, Check, Smartphone, Send, Download, QrCode, Lock, Fingerprint, Clock } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSolanaWallet } from "./SolanaWalletProvider";
import InAppWallet from "./InAppWallet";
import EnhancedSendTokensModal from "./EnhancedSendTokensModal";
import BiometricSetup from "./BiometricSetup";
import AccountSwitcher from "./AccountSwitcher";
import { useBiometricAuth } from "./useBiometricAuth";

export default function WalletButton() {
  const { 
    connected, 
    connecting, 
    publicKey, 
    balance, 
    walletType,
    hasInAppWallet,
    connectWallet, 
    disconnectWallet,
    connectInAppWallet,
    isLocked,
    unlockWallet,
    autoLockTimeout,
    setAutoLockTimeout
  } = useSolanaWallet();
  const [copied, setCopied] = useState(false);
  const [showWalletOptions, setShowWalletOptions] = useState(false);
  const [showInAppWallet, setShowInAppWallet] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [showBiometricSetup, setShowBiometricSetup] = useState(false);
  const [showLockSettings, setShowLockSettings] = useState(false);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);

  const { isAvailable: biometricAvailable, authenticate: authenticateBiometric } = useBiometricAuth();

  const shortenAddress = (address) => {
    if (!address) return "";
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  const copyAddress = () => {
    if (publicKey) {
      navigator.clipboard.writeText(publicKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDisconnect = async () => {
    await disconnectWallet();
    // Use direct logout without SDK to avoid User permission issues
    localStorage.removeItem('bloomfeed_token');
    window.location.reload();
  };

  const handleUnlock = async () => {
    if (biometricAvailable) {
      const authenticated = await authenticateBiometric();
      if (authenticated) {
        await unlockWallet(true);
        return;
      }
    }
    // Fall back to password prompt
    const password = prompt('Enter your wallet password to unlock:');
    if (password) {
      await unlockWallet(false);
    }
  };

  // Show connect options when not connected
  if (!connected) {
    return (
      <>
        <Button 
          onClick={() => setShowWalletOptions(true)} 
          disabled={connecting}
          className="gradient-primary glow-border"
          size="lg"
        >
          <Wallet className="w-5 h-5 mr-2" />
          {connecting ? "Connecting..." : "Connect Wallet"}
        </Button>

        {/* Wallet Options Dialog */}
        <Dialog open={showWalletOptions} onOpenChange={setShowWalletOptions}>
          <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-center">Connect Wallet</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-3 pt-4">
              {/* Phantom Wallet Option */}
              <Button
                onClick={() => {
                  setShowWalletOptions(false);
                  connectWallet();
                }}
                disabled={connecting}
                className="w-full py-6 bg-purple-600 hover:bg-purple-700 justify-start gap-3"
              >
                <img 
                  src="https://phantom.app/img/logo.png" 
                  alt="Phantom" 
                  className="w-8 h-8 rounded-lg"
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
                <div className="text-left">
                  <p className="font-semibold">Phantom Wallet</p>
                  <p className="text-xs text-white/70">Browser extension or mobile app</p>
                </div>
              </Button>

              {/* In-App Wallet Option */}
              <Button
                onClick={() => {
                  setShowWalletOptions(false);
                  setShowInAppWallet(true);
                }}
                className="w-full py-6 bg-gradient-to-r from-pink-600 to-purple-600 hover:opacity-90 justify-start gap-3"
              >
                <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="font-semibold">In-App Wallet</p>
                  <p className="text-xs text-white/70">Password-protected • No extension needed</p>
                </div>
              </Button>

              <Alert className="bg-blue-500/10 border-blue-500/30 text-xs">
                <AlertDescription className="text-blue-200">
                  <strong>Note:</strong> In-app wallet requires a BloomFeed account. You'll be prompted to create one if you don't have it yet.
                </AlertDescription>
              </Alert>
            </div>
          </DialogContent>
        </Dialog>

        {/* In-App Wallet Modal */}
        <InAppWallet
          isOpen={showInAppWallet}
          onClose={() => setShowInAppWallet(false)}
          onWalletCreated={(data) => {
            connectInAppWallet(data);
            setShowInAppWallet(false);
          }}
          onWalletConnected={(data) => {
            connectInAppWallet(data);
            setShowInAppWallet(false);
          }}
        />
      </>
    );
  }

  // Show unlock button if wallet is locked
  if (isLocked) {
    return (
      <Button
        onClick={handleUnlock}
        size="lg"
        className="bg-yellow-600 hover:bg-yellow-700"
      >
        <Lock className="w-4 h-4 mr-2" />
        Unlock Wallet
      </Button>
    );
  }

  // Show wallet info when connected
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button className="gradient-primary" size="lg">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              <div className="flex flex-col items-start">
                <span className="text-xs opacity-75">{balance} SOL</span>
                <span className="font-mono text-sm">{shortenAddress(publicKey)}</span>
              </div>
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="glass-effect border-white/10 w-64">
          <div className="p-3">
            <p className="text-xs text-gray-400 mb-1">Wallet Address</p>
            <div className="flex items-center justify-between">
              <p className="text-white font-mono text-sm">{shortenAddress(publicKey)}</p>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={copyAddress}
                  className="h-8 w-8"
                >
                  {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => window.open(`https://solscan.io/account/${publicKey}`, "_blank")}
                  className="h-8 w-8"
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
          
          <DropdownMenuSeparator className="bg-white/10" />
          
          <div className="p-3">
            <div className="flex justify-between mb-2">
              <span className="text-gray-400 text-sm">SOL Balance</span>
              <span className="text-white font-semibold">{balance}</span>
            </div>
            <div className="flex justify-between mb-2">
              <span className="text-gray-400 text-sm">Network</span>
              <span className="text-green-400 font-semibold">Mainnet-Beta</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 text-sm">Wallet Type</span>
              <span className="text-purple-400 font-semibold capitalize">
                {walletType === 'inapp' ? '📱 In-App' : '👻 Phantom'}
              </span>
            </div>
          </div>

          <DropdownMenuSeparator className="bg-white/10" />

          {/* Quick Actions */}
          <div className="p-2 grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowReceiveModal(true)}
              className="border-white/10 hover:bg-white/5 text-xs"
            >
              <Download className="w-3 h-3 mr-1" />
              Receive
            </Button>
            <Button
              size="sm"
              onClick={() => setShowSendModal(true)}
              className="bg-purple-600 hover:bg-purple-700 text-xs"
            >
              <Send className="w-3 h-3 mr-1" />
              Send
            </Button>
          </div>

          {/* Security Options (In-App Wallet only) */}
          {walletType === 'inapp' && (
            <>
              <DropdownMenuSeparator className="bg-white/10" />
              
              <DropdownMenuItem onClick={() => setShowBiometricSetup(true)} className="cursor-pointer">
                <Fingerprint className="w-4 h-4 mr-2" />
                Biometric Auth
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => setShowLockSettings(true)} className="cursor-pointer">
                <Clock className="w-4 h-4 mr-2" />
                Auto-Lock Settings
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => setShowAccountSwitcher(true)} className="cursor-pointer">
                <Wallet className="w-4 h-4 mr-2" />
                Manage Accounts
              </DropdownMenuItem>
            </>
          )}

          <DropdownMenuSeparator className="bg-white/10" />

          <DropdownMenuItem onClick={handleDisconnect} className="cursor-pointer text-red-400">
            <LogOut className="w-4 h-4 mr-2" />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Send Modal */}
      <EnhancedSendTokensModal 
        isOpen={showSendModal} 
        onClose={() => setShowSendModal(false)} 
      />

      {/* Account Switcher */}
      <AccountSwitcher
        isOpen={showAccountSwitcher}
        onClose={() => setShowAccountSwitcher(false)}
      />

      {/* Receive Modal */}
      <Dialog open={showReceiveModal} onOpenChange={setShowReceiveModal}>
        <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="w-5 h-5 text-green-400" />
              Receive SOL
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-2">
            <p className="text-sm theme-text-secondary text-center">
              Send SOL to this address to fund your wallet
            </p>

            {/* QR Code Placeholder - could add real QR in future */}
            <div className="bg-white rounded-xl p-4 mx-auto w-48 h-48 flex items-center justify-center">
              <div className="text-center">
                <QrCode className="w-24 h-24 text-gray-800 mx-auto mb-2" />
                <p className="text-xs text-gray-500">Scan to receive</p>
              </div>
            </div>

            <div className="bg-white/5 rounded-lg p-3">
              <p className="text-xs theme-text-tertiary mb-2">Your Wallet Address</p>
              <div className="flex items-center gap-2">
                <code className="text-xs theme-text font-mono break-all flex-1">
                  {publicKey}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={copyAddress}
                  className="h-8 w-8 flex-shrink-0"
                >
                  {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <Button
              onClick={copyAddress}
              className="w-full gradient-primary"
            >
              <Copy className="w-4 h-4 mr-2" />
              {copied ? "Copied!" : "Copy Address"}
            </Button>

            <p className="text-xs text-center theme-text-tertiary">
              Only send SOL or SPL tokens on Solana network
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Biometric Setup Modal */}
      <BiometricSetup
        isOpen={showBiometricSetup}
        onClose={() => setShowBiometricSetup(false)}
        walletAddress={publicKey}
      />

      {/* Auto-Lock Settings Modal */}
      <Dialog open={showLockSettings} onOpenChange={setShowLockSettings}>
        <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-400" />
              Auto-Lock Settings
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-sm text-gray-400">
              Your wallet will automatically lock after this period of inactivity
            </p>

            <div className="space-y-2">
              {[5, 10, 15, 30, 60].map((minutes) => (
                <Button
                  key={minutes}
                  onClick={() => setAutoLockTimeout(minutes)}
                  variant={autoLockTimeout === minutes ? "default" : "outline"}
                  className={`w-full justify-start ${
                    autoLockTimeout === minutes 
                      ? "gradient-primary" 
                      : "border-white/20 hover:bg-white/5"
                  }`}
                >
                  {autoLockTimeout === minutes && <Check className="w-4 h-4 mr-2" />}
                  {minutes} minutes
                </Button>
              ))}
            </div>

            <Alert className="bg-blue-500/10 border-blue-500/30">
              <AlertDescription className="text-blue-200 text-sm">
                Current setting: Lock after {autoLockTimeout} minutes of inactivity
              </AlertDescription>
            </Alert>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}