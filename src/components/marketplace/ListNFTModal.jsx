import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Shield, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";

export default function ListNFTModal({ open, onClose, nft, onSuccess }) {
  const [price, setPrice] = useState(nft?.price || "");
  const [listing, setListing] = useState(false);
  const [step, setStep] = useState(1);
  const [error, setError] = useState(null);
  const walletContext = useSolanaWallet();
  const wallet = walletContext?.wallet;
  const connected = walletContext?.connected || false;
  const publicKey = walletContext?.publicKey;
  const walletType = walletContext?.walletType;
  
  // The connected wallet is the owner now (after purchase)
  const ownerWallet = publicKey;

  const handleList = async () => {
    if (!price || parseFloat(price) <= 0) {
      setError("Please enter a valid price");
      return;
    }

    if (!connected) {
      setError("Please connect your wallet");
      return;
    }

    const isInAppWallet = walletType === 'inapp';
    
    // For in-app wallet, ask for password
    let password = null;
    if (isInAppWallet) {
      password = window.prompt(
        `🔐 Enter your wallet password to list "${nft.title}" for ${price} SOL`
      );
      if (!password) {
        return; // User cancelled
      }
    }

    setListing(true);
    setStep(2);
    setError(null);

    try {
      console.log('Preparing escrow listing...');
      console.log('NFT contract_address:', nft.contract_address);
      console.log('Connected wallet:', publicKey);
      console.log('NFT owner:', nft.owner);
      console.log('Wallet type:', walletType);
      
      const token = localStorage.getItem('bloomfeed_token');
      const listResponse = await fetch('/api/functions/listNFTWithEscrow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          nft_id: nft.id,
          price: parseFloat(price),
          wallet_type: walletType,
          password: password,
          owner_wallet: ownerWallet,
          force_owner_update: true, // Tell backend to update owner based on on-chain verification
        }),
      });
      const data = await listResponse.json();
      console.log('listNFTWithEscrow response:', data);

      if (!data.success) {
        throw new Error(data.error || data.details || "Failed to prepare listing");
      }

      // If no signature required (in-app wallet handled server-side), show success
      if (!data.requires_signature) {
        alert(
          `✅ NFT Listed Successfully!\n\n` +
          `"${nft.title}" is now in secure escrow and listed for ${price} SOL\n\n` +
          `Transaction: ${data.signature || 'Completed'}\n\n` +
          `Buyers can now purchase your NFT securely!`
        );
        onSuccess?.();
        onClose();
        setListing(false);
        setStep(1);
        return;
      }

      // Phantom wallet: sign transaction in frontend
      console.log('Transaction prepared, requesting signature...');

      if (!wallet) {
        throw new Error("Phantom wallet not connected");
      }

      // Load Solana web3 if not loaded
      if (!window.solanaWeb3) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/@solana/web3.js@1.87.6/lib/index.iife.min.js';
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }

      // Decode base64 transaction
      const binaryString = atob(data.transaction);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      const { Transaction } = window.solanaWeb3;
      const transaction = Transaction.from(bytes);
      
      // Request signature from Phantom wallet
      const signedTransaction = await wallet.signTransaction(transaction);
      
      console.log('Transaction signed by user');
      setStep(3);

      const signedBytes = signedTransaction.serialize();
      const signedBase64 = btoa(String.fromCharCode(...signedBytes));

      const confirmResponse = await fetch('/api/functions/confirmListingEscrow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          nft_id: nft.id,
          price: parseFloat(price),
          signed_transaction: signedBase64,
        }),
      });
      const confirmData = await confirmResponse.json();

      if (confirmData.success) {
        alert(
          `✅ NFT Listed Successfully!\n\n` +
          `"${nft.title}" is now in secure escrow and listed for ${price} SOL\n\n` +
          `Transaction: ${confirmData.signature}\n\n` +
          `Buyers can now purchase your NFT securely!`
        );
        onSuccess?.();
        onClose();
      } else {
        throw new Error(confirmData.error || "Failed to confirm listing");
      }
    } catch (error) {
      console.error("Error listing NFT:", error);
      
      const errorDetails = error.response?.data?.details || error.response?.data?.error || error.message;
      
      if (error.message?.includes('User rejected')) {
        setError("You rejected the transaction. Please try again.");
      } else {
        setError(errorDetails || "Failed to list NFT");
      }
    }
    
    setListing(false);
    setStep(1);
  };

  const handleUnlist = async () => {
    if (!nft.in_escrow) {
      setListing(true);
      try {
        // Use direct fetch to completely bypass SDK
        const token = localStorage.getItem('bloomfeed_token');
        await fetch('/api/functions/updateNFTListing', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            nft_id: nft.id,
            is_listed: false,
            status: "not_listed",
          }),
        });

        alert(`✅ NFT Unlisted Successfully!\n\n"${nft.title}" is no longer for sale`);
        onSuccess?.();
        onClose();
      } catch (error) {
        console.error("Error unlisting NFT:", error);
        alert("Failed to unlist NFT");
      }
      setListing(false);
      return;
    }

    const confirmed = window.confirm(
      `Cancel listing and return NFT from escrow?\n\n` +
      `This will return "${nft.title}" to your wallet.`
    );

    if (!confirmed) return;

    setListing(true);
    try {
      // Use direct fetch to completely bypass SDK
      const token = localStorage.getItem('bloomfeed_token');
      const cancelResponse = await fetch('/api/functions/cancelListingEscrow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          nft_id: nft.id,
        }),
      });
      const data = await cancelResponse.json();

      if (data.success) {
        alert(
          `✅ Listing Canceled!\n\n` +
          `"${nft.title}" has been returned to your wallet\n\n` +
          `Transaction: ${data.signature}`
        );
        onSuccess?.();
        onClose();
      } else {
        throw new Error(data.error || "Failed to cancel listing");
      }
    } catch (error) {
      console.error("Error canceling listing:", error);
      alert(`Failed to cancel listing: ${error.message}`);
    }
    setListing(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Shield className="w-6 h-6 text-purple-400" />
            {nft?.is_listed ? "Update Listing" : "List NFT for Sale"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert className="bg-red-500/10 border-red-500/30 mb-4">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <AlertDescription className="text-sm text-red-200">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <Alert className="bg-purple-500/10 border-purple-500/20">
            <Shield className="w-4 h-4 text-purple-400" />
            <AlertDescription className="text-sm text-gray-300">
              🔒 <strong>Secure Escrow System:</strong> Your NFT will be held in our secure platform escrow. 
              Buyers can purchase instantly, and you'll receive payment immediately when sold.
            </AlertDescription>
          </Alert>

          {/* Show NFT on-chain status */}
          {nft?.contract_address && nft.contract_address !== 'unknown' ? (
            <Alert className="bg-green-500/10 border-green-500/20 mt-2">
              <AlertDescription className="text-xs text-green-300">
                ✅ On-chain NFT: {nft.contract_address.slice(0,8)}...{nft.contract_address.slice(-8)}
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="bg-yellow-500/10 border-yellow-500/20 mt-2">
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
              <AlertDescription className="text-xs text-yellow-300">
                ⚠️ This NFT may not be minted on-chain yet. Escrow listing requires an on-chain NFT.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <img src={nft?.image_url} alt={nft?.title} className="w-16 h-16 rounded-lg object-cover" />
            <div>
              <p className="font-semibold text-white">{nft?.title}</p>
              <p className="text-sm text-gray-400">{nft?.collection}</p>
            </div>
          </div>

          <div>
            <Label htmlFor="price">Price (SOL)</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.5"
              className="bg-white/5 border-white/10 text-white mt-2"
              disabled={listing}
            />
            <p className="text-xs text-gray-400 mt-1">
              Platform fee: 2.5% • Creator royalty: {nft?.royalty}%
            </p>
          </div>

          {listing && (
            <Alert className="bg-blue-500/10 border-blue-500/20">
              <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
              <AlertDescription className="text-sm text-gray-300">
                {step === 2 && "⏳ Please sign the transaction in your wallet..."}
                {step === 3 && "🔄 Confirming on blockchain..."}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3">
            {nft?.is_listed && (
              <Button
                variant="outline"
                onClick={handleUnlist}
                disabled={listing}
                className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                {listing ? "Unlisting..." : nft.in_escrow ? "Cancel & Return from Escrow" : "Unlist NFT"}
              </Button>
            )}
            <Button
              onClick={handleList}
              disabled={listing || !price || !connected}
              className="flex-1 gradient-primary"
            >
              {listing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {step === 2 ? "Waiting for Signature..." : step === 3 ? "Confirming..." : "Listing..."}
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 mr-2" />
                  {nft?.is_listed ? "Update Price" : "List with Escrow"}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}