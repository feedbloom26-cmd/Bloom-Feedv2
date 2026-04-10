import React, { useState, useEffect } from "react";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  Loader2, 
  Upload, 
  CheckCircle, 
  Coins, 
  AlertCircle, 
  Wallet,
  TrendingUp,
  Info,
  Sparkles // Added Sparkles import
} from "lucide-react";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import AIContentAssistant from "@/components/ai/AIContentAssistant"; // Assuming this path for the AI component

export default function SolanaNFTMinter({ onMintSuccess }) {
  const base44 = useBackend(); // Added onMintSuccess prop
  const [formData, setFormData] = useState({
    title: "",
    // description: "", // description is now managed by its own state
    price: "",
    category: "art",
    royalty: 5,
    collection_name: "",
  });
  
  const [description, setDescription] = useState(""); // New state for description
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [minting, setMinting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [mintedNFT, setMintedNFT] = useState(null);
  const [user, setUser] = useState(null);
  const [estimatedCosts, setEstimatedCosts] = useState(null);
  const [batchSize, setBatchSize] = useState(1);
  const [solanaWeb3, setSolanaWeb3] = useState(null);
  const [showAIAssistant, setShowAIAssistant] = useState(false); // New state for AI assistant visibility
  
  const { connected, publicKey, wallet } = useSolanaWallet();

  useEffect(() => {
    loadUser();
    loadSolanaWeb3();
  }, [connected]);

  useEffect(() => {
    if (connected) {
      calculateCosts();
    }
  }, [connected, batchSize]);

  const loadSolanaWeb3 = async () => {
    try {
      // Load @solana/web3.js from CDN
      if (!window.solanaWeb3) {
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/@solana/web3.js@1.87.6/lib/index.iife.min.js';
        script.async = true;
        script.onload = () => {
          console.log('✅ Solana Web3.js loaded from CDN');
          setSolanaWeb3(window.solanaWeb3);
        };
        script.onerror = () => {
          console.error('❌ Failed to load Solana Web3.js');
        };
        document.body.appendChild(script);
      } else {
        setSolanaWeb3(window.solanaWeb3);
      }
    } catch (error) {
      console.error('Error loading Solana Web3:', error);
    }
  };

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const calculateCosts = async () => {
    if (!connected || !publicKey) return;

    try {
      const rentSOL = 0.002;
      const priorityFeeSOL = 0.002;
      const baseFeeSOL = 0.000005;
      const gasPerNFT = rentSOL + priorityFeeSOL + baseFeeSOL;
      
      const platformFeeUSD = batchSize === 1 ? 0.50 : 2.00;
      const solPriceUSD = 120; // Placeholder for real-time SOL price
      const platformFeeSOL = platformFeeUSD / solPriceUSD;
      
      const totalGasCost = gasPerNFT * batchSize;
      const totalCost = totalGasCost + platformFeeSOL;
      
      setEstimatedCosts({
        gasPerNFT,
        totalGasCost,
        platformFeeSOL,
        platformFeeUSD,
        totalCostSOL: totalCost,
        totalCostUSD: totalCost * solPriceUSD,
        rentSOL,
        priorityFeeSOL,
        baseFeeSOL,
      });
      
    } catch (error) {
      console.error('Error calculating costs:', error);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setError("");
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleApplyDescription = (generatedDescription) => {
    setDescription(generatedDescription);
    alert("✨ AI description applied! You can edit it before minting.");
  };

  const handleMint = async () => {
    if (!connected || !publicKey) {
      setError("Please connect your wallet first");
      return;
    }

    if (!solanaWeb3) {
      setError("Loading Solana Web3... Please wait and try again.");
      return;
    }

    if (!imageFile) {
      setError("Please upload an image");
      return;
    }

    if (!formData.title || !formData.price) {
      setError("Please fill in all required fields (Title, Price)");
      return;
    }

    setMinting(true);
    setError("");
    setSuccess(false);

    try {
      console.log('🚀 Starting mint process...');
      console.log('📦 Solana Web3 loaded:', !!solanaWeb3);
      
      // Step 1: Upload image
      console.log('📤 Uploading image...');
      setUploading(true);
      
      const uploadResult = await base44.integrations.Core.UploadFile({
        file: imageFile
      });
      
      console.log('📦 Upload result:', uploadResult);
      
      if (!uploadResult?.file_url) {
        throw new Error('Upload succeeded but no file_url returned');
      }
      
      const imageUrl = uploadResult.file_url;
      console.log('✅ Image uploaded:', imageUrl);
      setUploading(false);

      // Step 2: Request backend to prepare transaction
      console.log('🔨 Preparing transaction...');
      
      const prepareResult = await base44.functions.invoke('mintNFT', {
        action: 'prepare',
        title: formData.title,
        description: description, // Using the new description state
        image_url: imageUrl,
        metadata_uri: imageUrl,
        price: parseFloat(formData.price),
        category: formData.category,
        royalty: parseInt(formData.royalty),
        collection_name: formData.collection_name,
        batch_size: batchSize,
      });

      console.log('📦 Backend prepare response:', prepareResult);

      if (!prepareResult?.data?.success) {
        const backendError = prepareResult?.data?.error || 
                            prepareResult?.data?.details || 
                            'Transaction preparation failed';
        throw new Error(`Backend error: ${backendError}`);
      }

      if (!prepareResult.data.transaction) {
        throw new Error('Backend did not return transaction data');
      }

      const prepareData = prepareResult.data;
      console.log('✅ Transaction prepared');
      console.log('💰 Platform fee:', prepareData.platform_fee_usd, 'USD');
      console.log('🎯 Mint address:', prepareData.mint_address);

      // Step 3: Deserialize and sign transaction with Phantom
      console.log('🔐 Deserializing transaction...');
      console.log('📦 Transaction base64 length:', prepareData.transaction.length);

      // Decode base64 to Uint8Array
      const binaryString = atob(prepareData.transaction);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      console.log('📦 Transaction bytes length:', bytes.length);

      // Deserialize using Solana Web3
      const { Transaction } = solanaWeb3;
      const transaction = Transaction.from(bytes);
      console.log('✅ Transaction deserialized');

      // Request signature from Phantom
      console.log('🦊 Requesting Phantom signature...');
      console.log('🔍 Wallet available:', !!wallet);
      console.log('🔍 signTransaction method available:', !!wallet?.signTransaction);
      
      if (!wallet || !wallet.signTransaction) {
        throw new Error('Phantom wallet not properly connected. Please reconnect your wallet.');
      }

      console.log('📝 Calling wallet.signTransaction()...');
      const signedTransaction = await wallet.signTransaction(transaction);
      console.log('✅ Transaction signed by user!');

      // Step 4: Serialize signed transaction and send to backend
      console.log('📡 Confirming mint on blockchain...');

      const signedBytes = signedTransaction.serialize();
      const signedBase64 = btoa(String.fromCharCode(...signedBytes));
      console.log('📦 Signed transaction base64 length:', signedBase64.length);

      const confirmResult = await base44.functions.invoke('mintNFT', {
        action: 'confirm',
        title: formData.title,
        description: description, // Using the new description state
        image_url: imageUrl,
        metadata_uri: imageUrl,
        price: parseFloat(formData.price),
        category: formData.category,
        royalty: parseInt(formData.royalty),
        collection_name: formData.collection_name,
        batch_size: batchSize,
        mint_address: prepareData.mint_address,
        serialized_transaction: signedBase64,
      });

      console.log('📦 Confirm response:', confirmResult);

      if (confirmResult?.data?.success) {
        console.log('✅ Mint successful!');
        
        // Auto-list to escrow for instant purchase
        const nftId = confirmResult.data.nft_id;
        if (nftId && formData.price) {
          console.log('📦 Auto-listing NFT to escrow...');
          try {
            const listResult = await base44.functions.invoke('listNFTWithEscrow', {
              nft_id: nftId,
              price: parseFloat(formData.price),
            });
            
            console.log('📦 List result:', listResult);
            
            if (listResult?.data?.success && listResult.data.requires_signature) {
              // Sign the escrow transaction
              const listTxBytes = Uint8Array.from(atob(listResult.data.transaction), c => c.charCodeAt(0));
              const listTransaction = solanaWeb3.Transaction.from(listTxBytes);
              
              console.log('🔐 Signing escrow transaction...');
              const signedListTx = await wallet.signTransaction(listTransaction);
              const signedListBytes = signedListTx.serialize();
              const signedListBase64 = btoa(String.fromCharCode(...signedListBytes));
              
              // Confirm the escrow listing
              const confirmListResult = await base44.functions.invoke('confirmListingEscrow', {
                nft_id: nftId,
                price: parseFloat(formData.price),
                signed_transaction: signedListBase64,
              });
              
              console.log('✅ Escrow listing confirmed:', confirmListResult);
            }
          } catch (listError) {
            console.error('⚠️ Auto-escrow failed (NFT still minted):', listError);
            // Don't fail the whole process, just log the error
          }
        }
        
        setSuccess(true);
        setMintedNFT(confirmResult.data);
        
        // Call onMintSuccess if provided
        if (onMintSuccess) {
          onMintSuccess(confirmResult.data);
        }

        // Reset form
        setFormData({
          title: "",
          price: "",
          category: "art",
          royalty: 5,
          collection_name: "",
        });
        setDescription(""); // Reset description state
        setImageFile(null);
        setImagePreview("");
      } else {
        throw new Error(confirmResult?.data?.error || 'Minting failed');
      }

    } catch (error) {
      console.error('❌ Final minting error:', error);
      if (error.stack) {
        console.error('❌ Error stack:', error.stack);
      }
      setError(error.message || 'Failed to mint NFT. Please try again.');
    } finally {
      setMinting(false);
      setUploading(false);
    }
  };

  if (!connected) {
    return (
      <Card className="bg-[#15161A] border-white/10">
        <CardContent className="p-8 text-center">
          <Wallet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Connect Your Wallet</h3>
          <p className="text-gray-400 mb-4">
            Connect your Phantom wallet to start minting NFTs on Solana Mainnet
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Loading Solana Web3 indicator */}
      {!solanaWeb3 && (
        <Alert className="bg-yellow-500/10 border-yellow-500/30">
          <Info className="w-4 h-4 text-yellow-400" />
          <AlertDescription className="text-yellow-300">
            Loading Solana Web3.js library... Please wait.
          </AlertDescription>
        </Alert>
      )}

      {/* Cost Breakdown Card */}
      {estimatedCosts && (
        <Card className="bg-gradient-to-r from-purple-900/20 to-pink-900/20 border-purple-500/30">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Coins className="w-5 h-5 text-yellow-400" />
              Fee Breakdown (Minting {batchSize} NFT{batchSize > 1 ? 's' : ''})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Gas Fees (per NFT):</span>
                  <span className="text-white font-mono">
                    {estimatedCosts.gasPerNFT.toFixed(4)} SOL
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400 pl-4">• Rent:</span>
                  <span className="text-gray-400 font-mono text-xs">
                    {estimatedCosts.rentSOL.toFixed(4)} SOL
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400 pl-4">• Priority Fee:</span>
                  <span className="text-gray-400 font-mono text-xs">
                    {estimatedCosts.priorityFeeSOL.toFixed(4)} SOL
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400 pl-4">• Base Fee:</span>
                  <span className="text-gray-400 font-mono text-xs">
                    {estimatedCosts.baseFeeSOL.toFixed(6)} SOL
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Total Gas ({batchSize} NFT{batchSize > 1 ? 's' : ''}):</span>
                  <span className="text-white font-mono">
                    {estimatedCosts.totalGasCost.toFixed(4)} SOL
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-purple-400 font-semibold">Platform Fee:</span>
                  <span className="text-purple-400 font-mono font-semibold">
                    ${estimatedCosts.platformFeeUSD.toFixed(2)} ({estimatedCosts.platformFeeSOL.toFixed(4)} SOL)
                  </span>
                </div>
                <div className="h-px bg-white/10 my-2" />
                <div className="flex justify-between">
                  <span className="text-white font-bold">Total Cost:</span>
                  <div className="text-right">
                    <div className="text-white font-bold font-mono">
                      {estimatedCosts.totalCostSOL.toFixed(4)} SOL
                    </div>
                    <div className="text-gray-400 text-xs">
                      ≈ ${estimatedCosts.totalCostUSD.toFixed(2)} USD
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Alert className="mt-4 bg-blue-500/10 border-blue-500/30">
              <Info className="w-4 h-4 text-blue-400" />
              <AlertDescription className="text-blue-300 text-sm">
                {batchSize === 1 ? (
                  <>Platform fee: <strong>$0.50</strong> for single NFT mint</>
                ) : (
                  <>Platform fee: <strong>$2.00 flat</strong> for batch mint ({batchSize} NFTs = ${(2 / batchSize).toFixed(2)} per NFT)</>
                )}
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}

      {/* Success Message */}
      {success && mintedNFT && (
        <Alert className="bg-green-500/10 border-green-500/30">
          <CheckCircle className="w-5 h-5 text-green-400" />
          <AlertDescription className="text-green-300">
            <strong>NFT Minted Successfully!</strong>
            <div className="mt-2 space-y-1 text-sm">
              <div>• Earned 5 $BLOOM tokens</div>
              <div>• You paid gas fees + platform fee</div>
              <div>• Platform collected ${estimatedCosts?.platformFeeUSD.toFixed(2)}</div>
              <a 
                href={mintedNFT.explorer_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-400 hover:text-green-300 underline block mt-2"
              >
                View on Solscan →
              </a>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Error Message */}
      {error && (
        <Alert className="bg-red-500/10 border-red-500/30">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <AlertDescription className="text-red-300">{error}</AlertDescription>
        </Alert>
      )}

      {/* Mint Form */}
      <Card className="theme-card border-white/10 max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="theme-text text-2xl">Mint Your NFT on Solana</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Batch Size */}
          <div>
            <Label className="text-white">Number of NFTs to Mint</Label>
            <Input
              type="number"
              min="1"
              max="100"
              value={batchSize}
              onChange={(e) => setBatchSize(parseInt(e.target.value) || 1)}
              className="bg-[#1A1B1F] border-white/10 text-white"
            />
            <p className="text-xs text-gray-400 mt-1">
              {batchSize === 1 ? 'Platform fee: $0.50' : `Platform fee: $2.00 (${batchSize} NFTs = $${(2 / batchSize).toFixed(2)}/NFT)`}
            </p>
          </div>

          {/* Image Upload */}
          <div>
            <Label className="text-white">NFT Image *</Label>
            <div className="mt-2">
              {imagePreview ? (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-64 object-cover rounded-lg"
                  />
                  <Button
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview("");
                    }}
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                  >
                    Remove
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-white/20 rounded-lg cursor-pointer hover:border-purple-500/50 transition-colors">
                  <Upload className="w-12 h-12 text-gray-400 mb-2" />
                  <span className="text-gray-400">Click to upload image</span>
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Title *</Label>
              <Input
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="My Awesome NFT"
                className="bg-[#1A1B1F] border-white/10 text-white"
              />
            </div>

            <div>
              <Label className="text-white">Price (SOL) *</Label>
              <Input
                name="price"
                type="number"
                step="0.001"
                value={formData.price}
                onChange={handleInputChange}
                placeholder="0.1"
                className="bg-[#1A1B1F] border-white/10 text-white"
              />
            </div>
          </div>

          {/* Description with AI */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="description" className="theme-text">Description</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowAIAssistant(!showAIAssistant)}
                className="border-purple-500/30 hover:bg-purple-500/10 text-purple-400"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                AI Assistant
              </Button>
            </div>
            <Textarea
              id="description"
              value={description} // Using the new description state
              onChange={(e) => setDescription(e.target.value)} // Direct state update
              placeholder="Describe your NFT..."
              className="bg-white/5 border-white/10 theme-text min-h-32"
            />
          </div>

          {/* AI Assistant Section */}
          {showAIAssistant && (
            <div className="border border-purple-500/30 rounded-lg p-4 bg-purple-500/5">
              <AIContentAssistant
                onApplyCaption={handleApplyDescription}
                onApplyHashtags={(tags) => { /* Handle hashtags if needed */ }}
                contentType="nft"
                existingCaption={description}
                imageUrl={imagePreview}
              />
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Category</Label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="w-full bg-[#1A1B1F] border border-white/10 text-white rounded-md p-2"
              >
                <option value="art">Art</option>
                <option value="photography">Photography</option>
                <option value="gaming">Gaming</option>
                <option value="music">Music</option>
                <option value="collectibles">Collectibles</option>
              </select>
            </div>

            <div>
              <Label className="text-white">Royalty (%)</Label>
              <Input
                name="royalty"
                type="number"
                min="0"
                max="50"
                value={formData.royalty}
                onChange={handleInputChange}
                className="bg-[#1A1B1F] border-white/10 text-white"
              />
            </div>
          </div>

          <div>
            <Label className="text-white">Collection Name (Optional)</Label>
            <Input
              name="collection_name"
              value={formData.collection_name}
              onChange={handleInputChange}
              placeholder="My Collection"
              className="bg-[#1A1B1F] border-white/10 text-white"
            />
          </div>

          {/* Mint Button */}
          <Button
            onClick={handleMint}
            disabled={minting || uploading || !imageFile || !solanaWeb3}
            className="w-full gradient-primary text-lg py-6"
          >
            {minting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                {uploading ? 'Uploading Image...' : 'Minting NFT...'}
              </>
            ) : (
              <>
                <TrendingUp className="w-5 h-5 mr-2" />
                Mint NFT {estimatedCosts ? `(Pay ${estimatedCosts.totalCostSOL.toFixed(4)} SOL)` : ''}
              </>
            )}
          </Button>

          <p className="text-xs text-gray-400 text-center">
            You'll approve the transaction in your Phantom wallet. 
            Gas fees + platform fee will be deducted from your wallet.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}