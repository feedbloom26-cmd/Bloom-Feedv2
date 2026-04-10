import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Wallet, 
  Shield, 
  Info, 
  ExternalLink,
  AlertTriangle,
  CheckCircle,
  Coins,
  Lock
} from "lucide-react";
import { Button } from "@/components/ui/button";

export function MainnetWarning() {
  return (
    <Alert className="bg-orange-500/10 border-orange-500/50">
      <AlertTriangle className="h-5 w-5 text-orange-400" />
      <AlertDescription className="text-orange-200">
        <strong>⚠️ Mainnet Active</strong> - All transactions use real SOL and are irreversible. 
        Always verify addresses and amounts before confirming transactions.
      </AlertDescription>
    </Alert>
  );
}

export function WalletSafetyTips() {
  return (
    <Card className="theme-card">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-6 h-6 text-purple-400" />
          <h3 className="text-lg font-bold theme-text">Wallet Safety Tips</h3>
        </div>
        
        <div className="space-y-3">
          <SafetyTip 
            icon={<Lock className="w-4 h-4 text-green-400" />}
            text="Never share your seed phrase or private keys with anyone"
          />
          <SafetyTip 
            icon={<Shield className="w-4 h-4 text-blue-400" />}
            text="Always verify the website URL before connecting wallet"
          />
          <SafetyTip 
            icon={<AlertTriangle className="w-4 h-4 text-yellow-400" />}
            text="Double-check transaction details before signing"
          />
          <SafetyTip 
            icon={<Wallet className="w-4 h-4 text-purple-400" />}
            text="Use hardware wallets for large amounts"
          />
          <SafetyTip 
            icon={<CheckCircle className="w-4 h-4 text-green-400" />}
            text="Keep your wallet software updated"
          />
        </div>

        <Button
          variant="outline"
          className="w-full mt-4 border-purple-500/50 text-purple-400"
          onClick={() => window.open('https://phantom.app/learn/security', '_blank')}
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          Learn More About Security
        </Button>
      </CardContent>
    </Card>
  );
}

export function TransactionCostInfo() {
  return (
    <Card className="theme-card">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Coins className="w-6 h-6 text-yellow-400" />
          <h3 className="text-lg font-bold theme-text">Transaction Costs</h3>
        </div>
        
        <div className="space-y-3 text-sm">
          <CostItem 
            action="Mint NFT"
            cost="~0.012 SOL"
            usd="~$1.50"
            description="One-time cost to create NFT on blockchain"
          />
          <CostItem 
            action="Transfer $BLOOM"
            cost="~0.00005 SOL"
            usd="~$0.006"
            description="Platform covers gas fees for tips"
          />
          <CostItem 
            action="Buy NFT"
            cost="Price + 2.5% fee"
            usd="Variable"
            description="Includes platform fee and creator royalties"
          />
          <CostItem 
            action="List NFT"
            cost="~0.002 SOL"
            usd="~$0.25"
            description="Setup escrow for instant purchases"
          />
        </div>

        <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
          <p className="text-xs text-blue-200">
            💡 <strong>Tip:</strong> Keep at least 0.1 SOL in your wallet to cover transaction fees
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function HowToGetStarted() {
  return (
    <Card className="theme-card">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Info className="w-6 h-6 text-blue-400" />
          <h3 className="text-lg font-bold theme-text">Getting Started</h3>
        </div>
        
        <div className="space-y-4">
          <Step 
            number={1}
            title="Install Phantom Wallet"
            description="Download the Phantom wallet extension for your browser"
            action={
              <Button
                size="sm"
                variant="outline"
                className="border-purple-500/50 text-purple-400"
                onClick={() => window.open('https://phantom.app/', '_blank')}
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                Get Phantom
              </Button>
            }
          />
          
          <Step 
            number={2}
            title="Fund Your Wallet"
            description="Buy SOL from an exchange and transfer to your wallet"
            action={
              <Button
                size="sm"
                variant="outline"
                className="border-blue-500/50 text-blue-400"
                onClick={() => window.open('https://coinbase.com/price/solana', '_blank')}
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                Buy SOL
              </Button>
            }
          />
          
          <Step 
            number={3}
            title="Connect to BloomFeed"
            description="Click 'Connect Wallet' and approve the connection"
          />
          
          <Step 
            number={4}
            title="Start Creating"
            description="Mint NFTs, trade, stream, and earn $BLOOM tokens!"
          />
        </div>
      </CardContent>
    </Card>
  );
}

function SafetyTip({ icon, text }) {
  return (
    <div className="flex items-start gap-2">
      {icon}
      <p className="theme-text-secondary text-sm">{text}</p>
    </div>
  );
}

function CostItem({ action, cost, usd, description }) {
  return (
    <div className="flex items-start justify-between p-3 bg-white/5 rounded-lg">
      <div className="flex-1">
        <p className="theme-text font-semibold text-sm">{action}</p>
        <p className="theme-text-tertiary text-xs">{description}</p>
      </div>
      <div className="text-right">
        <p className="theme-text font-semibold text-sm">{cost}</p>
        <p className="theme-text-tertiary text-xs">{usd}</p>
      </div>
    </div>
  );
}

function Step({ number, title, description, action }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center flex-shrink-0">
        <span className="text-white font-bold text-sm">{number}</span>
      </div>
      <div className="flex-1">
        <p className="theme-text font-semibold mb-1">{title}</p>
        <p className="theme-text-secondary text-sm mb-2">{description}</p>
        {action}
      </div>
    </div>
  );
}