import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBackend } from "@/hooks/useBackend";
import { Loader2, Zap, Info, Wallet } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import { Transaction } from "@solana/web3.js";

export default function CreateCollectionModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    collectionName: "",
    collectionSymbol: "",
    maxDepth: 14, // ~16k NFTs
    maxBufferSize: 64,
    canopyDepth: 11,
  });
  const { signTransaction } = useSolanaWallet();

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);

    try {
      // Step 1: Get unsigned transaction from backend
      const result = await base44.functions.invoke('createMerkleTree', formData);

      if (result?.data?.unsignedTransaction) {
        // Step 2: User signs the transaction
        const txBuffer = Buffer.from(result.data.unsignedTransaction, 'base64');
        const tx = Transaction.from(txBuffer);
        
        const signedTx = await signTransaction(tx);
        const signedTxBase64 = signedTx.serialize().toString('base64');

        // Step 3: Send signed transaction back to backend for submission
        const finalResult = await base44.functions.invoke('createMerkleTree', {
          ...formData,
          signedTransaction: signedTxBase64
        });

        if (finalResult?.data?.success) {
          alert(`✅ Collection created!\n\nTree Address: ${finalResult.data.treeAddress}\nCapacity: ${finalResult.data.maxCapacity} NFTs\nCost: ${result.data.estimatedCost}\n\nYou can now mint compressed NFTs at ~0.0001 SOL each!`);
          onSuccess?.(finalResult.data);
          onClose();
        } else {
          throw new Error(finalResult?.data?.error || 'Failed to submit transaction');
        }
      } else {
        throw new Error(result?.data?.error || 'Failed to create transaction');
      }
    } catch (error) {
      console.error('Collection creation error:', error);
      const errorMessage = error?.message || 'Unknown error occurred';
      alert(`❌ Failed to create collection:\n\n${errorMessage}\n\nMake sure you have enough SOL (~1.13 SOL) in your wallet.`);
    } finally {
      setCreating(false);
    }
  };

  const estimatedCapacity = Math.pow(2, formData.maxDepth);
  const estimatedCost = 0.01 + (formData.maxDepth * 0.001); // Rough estimate

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent 
        className="theme-card border-white/10 max-w-2xl" 
        style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', transition: 'none' }}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold theme-text flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-400" />
            Create Compressed NFT Collection
          </DialogTitle>
        </DialogHeader>

        <Alert className="bg-blue-500/10 border-blue-500/30">
          <Info className="w-4 h-4 text-blue-400" />
          <AlertDescription className="text-blue-200 text-sm">
            Compressed NFTs cost ~0.0001 SOL per mint (1000x cheaper than regular NFTs). Perfect for large collections!
          </AlertDescription>
        </Alert>

        <Alert className="bg-yellow-500/10 border-yellow-500/30">
          <Wallet className="w-4 h-4 text-yellow-400" />
          <AlertDescription className="text-yellow-200 text-sm">
            <strong>You pay once:</strong> ~{estimatedCost.toFixed(4)} SOL to create the collection tree. Then mint thousands of NFTs at just 0.0001 SOL each!
          </AlertDescription>
        </Alert>

        <form onSubmit={handleCreate} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="theme-text">Collection Name</Label>
              <Input
                value={formData.collectionName}
                onChange={(e) => setFormData({ ...formData, collectionName: e.target.value })}
                placeholder="My Genesis Collection"
                required
                className="theme-card border-white/10 theme-text"
              />
            </div>
            <div>
              <Label className="theme-text">Symbol</Label>
              <Input
                value={formData.collectionSymbol}
                onChange={(e) => setFormData({ ...formData, collectionSymbol: e.target.value.toUpperCase() })}
                placeholder="GEN"
                maxLength={10}
                required
                className="theme-card border-white/10 theme-text"
              />
            </div>
          </div>

          <div className="space-y-4 p-4 bg-white/5 rounded-lg">
            <h3 className="font-semibold theme-text">Tree Configuration</h3>
            
            <div>
              <Label className="theme-text flex items-center gap-2">
                Max Depth (Collection Size)
                <span className="text-xs theme-text-tertiary">Depth {formData.maxDepth} = {estimatedCapacity.toLocaleString()} NFTs</span>
              </Label>
              <Input
                type="number"
                value={formData.maxDepth}
                onChange={(e) => setFormData({ ...formData, maxDepth: parseInt(e.target.value) })}
                min={14}
                max={30}
                className="theme-card border-white/10 theme-text"
              />
              <p className="text-xs theme-text-tertiary mt-1">
                14 = 16k NFTs (recommended), 20 = 1M NFTs, 30 = 1B NFTs
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="theme-text">Max Buffer Size</Label>
                <Input
                  type="number"
                  value={formData.maxBufferSize}
                  onChange={(e) => setFormData({ ...formData, maxBufferSize: parseInt(e.target.value) })}
                  min={8}
                  max={256}
                  className="theme-card border-white/10 theme-text"
                />
                <p className="text-xs theme-text-tertiary mt-1">64 = standard</p>
              </div>
              <div>
                <Label className="theme-text">Canopy Depth</Label>
                <Input
                  type="number"
                  value={formData.canopyDepth}
                  onChange={(e) => setFormData({ ...formData, canopyDepth: parseInt(e.target.value) })}
                  min={0}
                  max={formData.maxDepth}
                  className="theme-card border-white/10 theme-text"
                />
                <p className="text-xs theme-text-tertiary mt-1">Higher = faster proofs</p>
              </div>
            </div>
          </div>

          <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="font-semibold text-white">Estimated Capacity:</span>
              <span className="text-purple-300 text-lg font-bold">{estimatedCapacity.toLocaleString()} NFTs</span>
            </div>
            <div className="flex justify-between items-center mb-2">
              <span className="font-semibold text-white">Tree Creation Cost:</span>
              <span className="text-yellow-300 font-bold">~{estimatedCost.toFixed(4)} SOL</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-white">Per Mint Cost:</span>
              <span className="text-green-300 font-bold">~0.0001 SOL</span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/20 hover:bg-white/5"
              disabled={creating}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={creating}
              className="flex-1 gradient-primary"
            >
              {creating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Collection...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  Create Collection
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}