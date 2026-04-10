import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsTrigger, TabsList } from "@/components/ui/tabs";
import { Heart, Share2, Flag, TrendingUp, Eye, Clock, Loader2, CheckCircle, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { useSolanaWallet } from "../components/wallet/SolanaWalletProvider";

import MakeOfferModal from "../components/marketplace/MakeOfferModal";
import ListNFTModal from "../components/marketplace/ListNFTModal";
import PricingOptimizer from "../components/marketplace/PricingOptimizer";

// Helper to make API calls using direct fetch with auth token
// This completely bypasses the SDK to avoid any User entity permission issues
const apiCall = async (functionName, data) => {
  console.log(`[API] Calling ${functionName}`, data);
  try {
    // Get auth token from localStorage (where base44 stores it)
    const token = localStorage.getItem('bloomfeed_token');
    
    const response = await fetch(`/api/functions/${functionName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(data),
    });
    
    const result = await response.json();
    console.log(`[API] Response from ${functionName}:`, result);
    return result;
  } catch (error) {
    console.error(`[API] Error calling ${functionName}:`, error);
    throw error;
  }
};



export default function NFTDetail() {
  const location = useLocation();
  const [nft, setNft] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [user, setUser] = useState(null);
  const [buying, setBuying] = useState(false);
  const [following, setFollowing] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [showPricingOptimizer, setShowPricingOptimizer] = useState(false);
  const [showFeatureRequest, setShowFeatureRequest] = useState(false);
  const [featureReason, setFeatureReason] = useState("");
  const [requestingFeature, setRequestingFeature] = useState(false);
  
  const walletContext = useSolanaWallet();
  const { connected, publicKey, wallet, walletType } = walletContext;
  const inAppWalletPublicKey = walletContext.inAppWalletPublicKey || (walletType === 'inapp' ? publicKey : null);

  // Load NFT and user in parallel for faster loading
  useEffect(() => {
    const init = async () => {
      await Promise.all([loadNft(), loadUser()]);
    };
    init();
  }, [location.search]);

  const loadUser = async () => {
    try {
      // Check if token exists in localStorage to avoid SDK calls
      const token = localStorage.getItem('bloomfeed_token');
      if (!token) {
        setUser(null);
        return;
      }
      
      // Fetch user data via direct API call to avoid SDK User entity queries
      const response = await fetch('/api/functions/getCurrentUser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      
      if (data?.success && data?.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.log("User not authenticated");
      setUser(null);
    }
  };

  const loadNft = async () => {
    const urlParams = new URLSearchParams(location.search);
    const nftId = urlParams.get("id");
    
    if (nftId) {
      try {
        // Use helper function for API call
        const data = await apiCall('getNFTById', { nft_id: nftId });
        const foundNft = data?.success ? data.nft : null;
        setNft(foundNft);
        
        // Check if user liked this NFT (only if we already have user loaded)
        if (foundNft && user) {
          setIsLiked(foundNft.likes?.includes(user.wallet_address || user.email) || false);
          const userFollowing = user.following || [];
          setIsFollowing(userFollowing.includes(foundNft.creator));
        }
      } catch (error) {
        console.error("Error loading NFT:", error);
      }
    }
    setIsLoading(false);
  };

  const handleLike = async () => {
    if (!user) {
      alert("Please log in to like NFTs");
      return;
    }
    
    try {
      const userIdentifier = user.wallet_address || user.email;
      const likes = nft.likes || [];
      const newLikes = isLiked
        ? likes.filter(l => l !== userIdentifier)
        : [...likes, userIdentifier];
      
      await apiCall('updateNFTLikes', { nft_id: nft.id, likes: newLikes });
      
      setIsLiked(!isLiked);
      setNft({ ...nft, likes: newLikes });
    } catch (error) {
      console.error("Error liking NFT:", error);
    }
  };

  const handleFollow = async () => {
    if (!user) {
      alert("Please log in to follow creators");
      return;
    }
    
    setFollowing(true);
    try {
      const currentFollowing = user.following || [];
      const newFollowing = isFollowing
        ? currentFollowing.filter(f => f !== nft.creator)
        : [...currentFollowing, nft.creator];
      
      // Use direct fetch to update user
      const token = localStorage.getItem('bloomfeed_token');
      await fetch('/api/functions/updateUserFollowing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ following: newFollowing }),
      });
      
      setIsFollowing(!isFollowing);
      setUser({ ...user, following: newFollowing });
    } catch (error) {
      console.error("Error following creator:", error);
      alert("Failed to follow creator");
    }
    setFollowing(false);
  };

  const handleBuyNow = async () => {
    // Check if user has any wallet connected (Phantom or in-app)
    const userPublicKey = publicKey || inAppWalletPublicKey;

    if (!connected || !userPublicKey) {
      alert("Please connect your wallet to buy NFTs");
      return;
    }

    if (nft.owner === userPublicKey) {
      alert("You already own this NFT");
      return;
    }

    if (!nft.in_escrow) {
      alert(
        "This NFT is not in escrow yet.\n\n" +
        "The owner needs to list it for sale first, which deposits it into our secure escrow.\n\n" +
        "You can:\n" +
        "• Make an offer to the owner\n" +
        "• Check back later when it's listed"
      );
      return;
    }

    const platformFee = nft.price * 0.025;
    const royaltyFee = nft.price * (nft.royalty / 100);
    const total = nft.price + platformFee + royaltyFee;

    const currentWalletType = walletType || 'phantom';
    const walletName = currentWalletType === 'inapp' ? 'In-App Wallet' : 'Phantom Wallet';
    const isInAppWallet = currentWalletType === 'inapp';

    // For in-app wallet, ask for password
    let password = null;
    if (isInAppWallet) {
      password = window.prompt(
        `🔐 Enter your wallet password to buy "${nft.title}"\n\n` +
        `Total: ${total.toFixed(3)} SOL`
      );
      if (!password) {
        return; // User cancelled
      }
    }

    const confirmed = window.confirm(
      `🛒 Buy "${nft.title}"?\n\n` +
      `NFT Price: ${nft.price} SOL\n` +
      `Platform Fee (2.5%): ${platformFee.toFixed(3)} SOL\n` +
      `Creator Royalty (${nft.royalty}%): ${royaltyFee.toFixed(3)} SOL\n` +
      `──────────────────\n` +
      `Total: ${total.toFixed(3)} SOL\n\n` +
      `⚠️ MAINNET TRANSACTION\n` +
      `✅ Using: ${walletName}\n` +
      `✅ Real SOL payment required\n` +
      `✅ Secure escrow system\n` +
      `✅ Instant NFT transfer\n\n` +
      `This uses real SOL. Transaction is irreversible.\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    setBuying(true);
    try {
      console.log('=== NFT PURCHASE DEBUG START ===');
      console.log('1. Starting mainnet escrow purchase...');
      console.log('2. Wallet type:', currentWalletType);
      console.log('3. Buyer wallet:', userPublicKey);
      console.log('4. NFT ID:', nft.id);
      console.log('5. About to call purchaseNFT API (direct fetch only, no SDK)...');

      let signedPaymentTransaction = null;

      // For Phantom wallet, build and sign transaction with fresh blockhash
      if (!isInAppWallet && wallet) {
        console.log('6. Preparing payment for Phantom wallet...');

        // Get price info from backend
        const prepareData = await apiCall('purchaseNFT', {
          action: 'prepare',
          nft_id: nft.id,
          buyer_wallet: userPublicKey,
        });
        console.log('7. Prepare response:', prepareData);
        if (!prepareData?.success) {
          throw new Error(prepareData?.error || 'Failed to prepare purchase');
        }

        console.log('8. Building fresh transaction for Phantom...');

        // Load Buffer polyfill if needed (required for Solana web3)
        if (!window.Buffer) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://bundle.run/buffer@6.0.3';
            script.onload = () => {
              window.Buffer = window.buffer.Buffer;
              resolve();
            };
            script.onerror = reject;
            document.body.appendChild(script);
          });
        }

        // Load Solana web3 if needed
        if (!window.solanaWeb3) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/@solana/web3.js@1.87.6/lib/index.iife.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.body.appendChild(script);
          });
        }

        const { Connection, Transaction, SystemProgram, PublicKey, LAMPORTS_PER_SOL } = window.solanaWeb3;

        // Connect to Solana mainnet via public RPC
        const connection = new Connection('https://solana-mainnet.g.alchemy.com/v2/demo', 'confirmed');

        // Build transaction with fresh blockhash
        const transaction = new Transaction();
        const buyerPubkey = new PublicKey(userPublicKey);
        const sellerPubkey = new PublicKey(prepareData.seller_wallet);
        const platformPubkey = new PublicKey(prepareData.platform_wallet);
        const creatorPubkey = new PublicKey(prepareData.creator_wallet);

        const sellerLamports = Math.floor(prepareData.seller_amount * LAMPORTS_PER_SOL);
        const platformLamports = Math.floor(prepareData.platform_fee * LAMPORTS_PER_SOL);
        const royaltyLamports = Math.floor(prepareData.royalty_fee * LAMPORTS_PER_SOL);

        // Pay seller
        transaction.add(SystemProgram.transfer({
          fromPubkey: buyerPubkey,
          toPubkey: sellerPubkey,
          lamports: sellerLamports,
        }));

        // Pay platform fee
        transaction.add(SystemProgram.transfer({
          fromPubkey: buyerPubkey,
          toPubkey: platformPubkey,
          lamports: platformLamports,
        }));

        // Pay creator royalty (if different from seller)
        if (prepareData.creator_wallet !== prepareData.seller_wallet && royaltyLamports > 0) {
          transaction.add(SystemProgram.transfer({
            fromPubkey: buyerPubkey,
            toPubkey: creatorPubkey,
            lamports: royaltyLamports,
          }));
        }

        // Get fresh blockhash
        const { blockhash } = await connection.getLatestBlockhash('confirmed');
        transaction.recentBlockhash = blockhash;
        transaction.feePayer = buyerPubkey;

        console.log('9. Requesting Phantom signature...');

        // Sign with Phantom
        const signedTransaction = await wallet.signTransaction(transaction);
        const signedBytes = signedTransaction.serialize();
        signedPaymentTransaction = btoa(String.fromCharCode(...signedBytes));

        console.log('10. Transaction signed, sending to backend...');
      }

      // Call the unified purchase function
      console.log('11. Calling purchaseNFT execute action...');
      const data = await apiCall('purchaseNFT', {
        action: 'execute',
        nft_id: nft.id,
        buyer_wallet: userPublicKey,
        wallet_type: currentWalletType,
        signed_payment_transaction: signedPaymentTransaction,
        password: password, // For in-app wallet
      });
      console.log('12. purchaseNFT execute response:', data);
      
      if (!data?.success) {
        throw new Error(data?.error || data?.details || 'Purchase failed');
      }

      console.log('Purchase completed successfully');

      alert(
        `✅ NFT Purchased!\n\n` +
        `"${nft.title}" is now yours!\n\n` +
        `• Check your profile to see the NFT\n` +
        `• Network: Solana Mainnet\n` +
        `• Wallet: ${walletName}\n\n` +
        `Transaction: ${data.signature || 'Completed'}`
      );
      
      await loadNft();
      setBuying(false);
      return;
      
    } catch (error) {
      console.error("Error buying NFT:", error);
      alert(`Failed to purchase NFT: ${error.message}`);
    }
    setBuying(false);
  };

  const handleApplyAIPrice = async (newPrice) => {
    try {
      // Ensure newPrice is a number
      const parsedNewPrice = parseFloat(newPrice);
      if (isNaN(parsedNewPrice)) {
        throw new Error("Invalid price received from AI optimizer.");
      }

      const currentPrice = nft.price || 0;
      const priceChange24h = currentPrice !== 0 ? ((parsedNewPrice - currentPrice) / currentPrice) * 100 : 0;
      
      await apiCall('updateNFTPrice', {
        nft_id: nft.id,
        price: parsedNewPrice,
        previous_price: currentPrice,
        price_change_24h: priceChange24h,
      });

      await loadNft();
      alert(`✅ Price updated to ${parsedNewPrice} SOL using AI recommendation!`);
      setShowPricingOptimizer(false);
    } catch (error) {
      console.error("Error updating price:", error);
      alert(`Failed to update price: ${error.message}`);
    }
  };

  const handleRequestFeatured = async () => {
    if (!featureReason.trim() || featureReason.trim().length < 20) {
      alert("Please provide a reason why this NFT should be featured (minimum 20 characters).");
      return;
    }

    setRequestingFeature(true);
    try {
      const data = await apiCall('requestFeaturedNFT', {
        nft_id: nft.id,
        nft_title: nft.title,
        nft_image: nft.image_url,
        nft_creator: nft.creator,
        creator_name: user?.full_name || user?.username || nft.creator_name || "Anonymous",
        reason: featureReason,
      });
      
      if (data.already_exists) {
        alert("You already have a pending featured request for this NFT.");
        setRequestingFeature(false);
        return;
      }

      if (data.success) {
        alert("✅ Featured request submitted! Admins will review it soon.");
        setShowFeatureRequest(false);
        setFeatureReason("");
      } else {
        throw new Error(data.error || "Failed to submit request");
      }
    } catch (error) {
      console.error("Error submitting featured request:", error);
      alert("Failed to submit featured request. Please try again.");
    }
    setRequestingFeature(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0A0B0D] p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8">
            <Skeleton className="aspect-square bg-white/5 rounded-xl" />
            <div className="space-y-6">
              <Skeleton className="h-12 bg-white/5" />
              <Skeleton className="h-24 bg-white/5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!nft) {
    return (
      <div className="min-h-screen bg-[#0A0B0D] flex items-center justify-center">
        <p className="text-gray-400 text-lg">NFT not found</p>
      </div>
    );
  }

  // Check ownership - connected wallet is the source of truth
  // User owns NFT if their connected wallet matches owner OR creator (for original minter)
  const connectedWallet = publicKey || user?.wallet_address;
  const isOwner = connectedWallet && (nft.owner === connectedWallet || nft.creator === connectedWallet);
  
  // Debug ownership
  console.log('Ownership check:', { connectedWallet, nftOwner: nft.owner, nftCreator: nft.creator, isOwner });


  return (
    <div className="min-h-screen bg-[#0A0B0D] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Image */}
          <div className="relative">
            <Card className="overflow-hidden bg-[#15161A] border-white/10 p-4">
              <img
                src={nft.image_url}
                alt={nft.title}
                className="w-full rounded-lg"
              />
              {nft.featured && (
                <div className="absolute top-6 right-6">
                  <Badge className="bg-yellow-500/90 text-white backdrop-blur-sm px-3 py-1">
                    <Sparkles className="w-4 h-4 mr-1 fill-white" />
                    Featured
                  </Badge>
                </div>
              )}
            </Card>

            {/* Quick Actions */}
            <div className="flex gap-3 mt-4">
              <Button
                variant="outline"
                className="flex-1 border-white/20 text-white"
                onClick={handleLike}
              >
                <Heart className={`w-5 h-5 mr-2 ${isLiked ? "fill-pink-500 text-pink-500" : ""}`} />
                {nft.likes?.length || 0} Likes
              </Button>
              <Button variant="outline" className="border-white/20 text-white">
                <Share2 className="w-5 h-5" />
              </Button>
              <Button variant="outline" className="border-white/20 text-white">
                <Flag className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Details */}
          <div className="space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary" className="bg-purple-500/20 text-purple-400">
                  {nft.category}
                </Badge>
                <Badge variant="outline" className="border-white/20 text-gray-400">
                  {nft.collection}
                </Badge>
                {nft.is_verified && (
                  <img 
                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68eb13a81222896c87c279fe/228703cb2_modern--removebg-preview.png"
                    alt="Verified"
                    className="w-5 h-5 flex-shrink-0"
                  />
                )}
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">{nft.title}</h1>
              <div className="flex items-center gap-4 text-gray-400">
                <span className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {nft.views || 0} views
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {formatDistanceToNow(new Date(nft.created_date), { addSuffix: true })}
                </span>
              </div>
            </div>

            {/* Price Card */}
            {nft.is_listed && (
              <Card className="bg-[#15161A] border-white/10 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-gray-400">Current Price</p>
                    <p className="text-3xl font-bold text-white">{nft.price} SOL</p>
                    <p className="text-sm text-gray-400">~${(nft.price * 125).toFixed(2)} USD</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-green-400" />
                </div>

                {/* Escrow Status */}
                {nft.in_escrow ? (
                  <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 mb-4">
                    <p className="text-green-300 text-sm flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      <span>In Secure Escrow - Ready for instant purchase</span>
                    </p>
                  </div>
                ) : (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 mb-4">
                    <p className="text-yellow-300 text-sm">
                      ⚠️ Not in escrow - Owner needs to deposit to enable instant buy
                    </p>
                  </div>
                )}
                
                {isOwner ? (
                  <Button 
                    className="w-full gradient-primary text-lg py-6"
                    onClick={() => setShowListModal(true)}
                  >
                    {nft.in_escrow ? "Update Listing" : "Deposit to Escrow & List"}
                  </Button>
                ) : (
                  <div className="flex gap-3">
                    <Button 
                      className="flex-1 gradient-primary glow-border text-lg py-6"
                      onClick={handleBuyNow}
                      disabled={buying || !connected || !nft.in_escrow}
                    >
                      {buying ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : !connected ? (
                        "Connect Wallet"
                      ) : !nft.in_escrow ? (
                        "Not Available"
                      ) : (
                        `Buy Now${walletType === 'inapp' ? ' (In-App)' : ''}`
                      )}
                    </Button>
                    <Button 
                      variant="outline" 
                      className="border-white/20 text-white"
                      onClick={() => setShowOfferModal(true)}
                      disabled={!connected}
                    >
                      Make Offer
                    </Button>
                  </div>
                )}
              </Card>
            )}

            {!nft.is_listed && isOwner && (
              <Card className="bg-[#15161A] border-white/10 p-6">
                <p className="text-gray-400 mb-4">This NFT is not currently listed for sale</p>
                <Button 
                  className="w-full gradient-primary text-lg py-6"
                  onClick={() => setShowListModal(true)}
                >
                  List for Sale
                </Button>
              </Card>
            )}

            {/* Owner Actions with AI Pricing */}
            {isOwner && (
              <div className="space-y-3">
                {/* AI Pricing Optimizer Button */}
                <Button
                  onClick={() => setShowPricingOptimizer(true)}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  <Sparkles className="w-5 h-5 mr-2" />
                  AI Pricing Optimizer
                </Button>

                {/* Request Featured Button */}
                {!nft.featured && (
                  <Button
                    onClick={() => setShowFeatureRequest(true)}
                    className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700"
                  >
                    <Sparkles className="w-5 h-5 mr-2" />
                    Request Featured Status
                  </Button>
                )}

                {nft.featured && (
                  <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/30 p-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-yellow-500" />
                      <p className="text-yellow-300 font-semibold">
                        This NFT is currently featured! 🎉
                      </p>
                    </div>
                  </Card>
                )}
              </div>
            )}


            {/* Creator Info */}
            <Card className="bg-[#15161A] border-white/10 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 gradient-secondary rounded-full" />
                  <div>
                    <p className="text-sm text-gray-400">Creator</p>
                    <p className="font-semibold text-white">
                      {nft.creator_name || `@${nft.creator?.slice(0, 8)}`}
                    </p>
                  </div>
                </div>
                {!isOwner && (
                  <Button 
                    variant="outline" 
                    className="border-white/20 text-white"
                    onClick={handleFollow}
                    disabled={following || !user}
                  >
                    {following ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {isFollowing ? "Unfollowing..." : "Following..."}
                      </>
                    ) : (
                      isFollowing ? "Unfollow" : "Follow"
                    )}
                  </Button>
                )}
              </div>
            </Card>

            {/* Tabs */}
            <Tabs defaultValue="details">
              <TabsList className="bg-white/5 border border-white/10 w-full">
                <TabsTrigger value="details" className="flex-1 data-[state=active]:bg-purple-500">
                  Details
                </TabsTrigger>
                <TabsTrigger value="traits" className="flex-1 data-[state=active]:bg-purple-500">
                  Traits
                </TabsTrigger>
                <TabsTrigger value="history" className="flex-1 data-[state=active]:bg-purple-500">
                  History
                </TabsTrigger>
              </TabsList>

              <TabsContent value="details">
                <Card className="bg-[#15161A] border-white/10 p-6">
                  <p className="text-white mb-4">
                    {nft.description || "No description provided."}
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Contract Address</span>
                      <span className="text-white font-mono text-xs">{nft.contract_address?.slice(0, 16)}...</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Token ID</span>
                      <span className="text-white">#{nft.id?.slice(0, 8)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Royalty</span>
                      <span className="text-white">{nft.royalty}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Blockchain</span>
                      <span className="text-white">{nft.blockchain}</span>
                    </div>
                  </div>
                </Card>
              </TabsContent>

              <TabsContent value="traits">
                <Card className="bg-[#15161A] border-white/10 p-6">
                  {nft.traits && nft.traits.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {nft.traits.map((trait, i) => (
                        <div key={i} className="bg-white/5 rounded-lg p-3">
                          <p className="text-sm text-gray-400">{trait.trait_type}</p>
                          <p className="font-semibold text-white">{trait.value}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-400">No traits available</p>
                  )}
                </Card>
              </TabsContent>

              <TabsContent value="history">
                <Card className="bg-[#15161A] border-white/10 p-6">
                  <p className="text-gray-400">Transaction history will appear here</p>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Modals */}
      <MakeOfferModal
        open={showOfferModal}
        onClose={() => setShowOfferModal(false)}
        nft={nft}
        onSuccess={loadNft}
      />
      
      <ListNFTModal
        open={showListModal}
        onClose={() => setShowListModal(false)}
        nft={nft}
        onSuccess={loadNft}
      />

      {/* AI Pricing Optimizer Modal */}
      <PricingOptimizer
        nft={nft}
        open={showPricingOptimizer}
        onClose={() => setShowPricingOptimizer(false)}
        onApplyPrice={handleApplyAIPrice}
      />

      {/* Feature Request Modal */}
      {showFeatureRequest && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <Card className="bg-[#15161A] border-white/10 max-w-lg w-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-yellow-500" />
                  Request Featured Status
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowFeatureRequest(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <Flag className="w-5 h-5" />
                </Button>
              </div>

              <div className="space-y-4">
                <div className="bg-white/5 rounded-lg p-4 flex items-start gap-3">
                  <img
                    src={nft.image_url}
                    alt={nft.title}
                    className="w-20 h-20 rounded-lg object-cover"
                  />
                  <div>
                    <h4 className="font-bold text-white">{nft.title}</h4>
                    <p className="text-sm text-gray-400">by {nft.creator_name}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Why should this NFT be featured? *
                  </label>
                  <textarea
                    value={featureReason}
                    onChange={(e) => setFeatureReason(e.target.value)}
                    placeholder="Tell us what makes this NFT special... (e.g., unique artwork, popular collection, high engagement, etc.)"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 h-32"
                    disabled={requestingFeature}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Minimum 20 characters. Be specific and detailed.
                  </p>
                </div>

                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                  <p className="text-sm text-blue-300">
                    ℹ️ Featured NFTs appear at the top of the marketplace and get priority visibility. Our team reviews all requests.
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowFeatureRequest(false)}
                    className="flex-1 border-white/20 text-white"
                    disabled={requestingFeature}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleRequestFeatured}
                    disabled={requestingFeature || featureReason.trim().length < 20}
                    className="flex-1 gradient-primary"
                  >
                    {requestingFeature ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Request"
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}